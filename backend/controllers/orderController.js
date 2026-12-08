const crypto = require('crypto');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Cart = require('../models/Cart');
const Prescription = require('../models/Prescription');
const Payment = require('../models/Payment');
const StoreSetting = require('../models/StoreSetting');
const Notification = require('../models/Notification');
const { isValidEmail, isValidIndianPhone, isValidPinCode } = require('../middleware/validate');
const { buildHydratedCart } = require('./cartController');
const { allocateAndDeductStockFEFO, restoreStockFromOrder } = require('../services/inventoryService');
const { createGatewayOrder } = require('../services/paymentService');
const { generateInvoicePdfBuffer } = require('../services/invoiceService');
const { sendEmail } = require('../services/emailService');
const { logAudit } = require('../services/auditService');

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MC-${datePart}-${rand}`;
}

exports.placeOrder = async (req, res, next) => {
  try {
    const {
      customerDetails = {},
      paymentMethod = 'COD',
      prescriptionId = null,
      notes = '',
    } = req.body;

    const { name, mobile, email, addressLine, city, state, pinCode } = customerDetails;
    if (!name || !mobile || !email || !addressLine || !city || !state || !pinCode) {
      return res.status(400).json({
        success: false,
        message: 'Complete delivery details (name, mobile, email, address, city, state, PIN code) are required.',
      });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Invalid delivery email address.' });
    }
    if (!isValidIndianPhone(mobile)) {
      return res.status(400).json({ success: false, message: 'Invalid 10-digit Indian mobile number.' });
    }
    if (!isValidPinCode(pinCode)) {
      return res.status(400).json({ success: false, message: 'PIN code must be 6 digits.' });
    }

    const method = String(paymentMethod).toUpperCase();
    if (!['COD', 'UPI', 'CARD', 'RAZORPAY'].includes(method)) {
      return res.status(400).json({ success: false, message: 'Unsupported payment method.' });
    }

    const cartData = await buildHydratedCart(req.user._id);
    if (!cartData.items.length) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    for (const item of cartData.items) {
      if (!item.inStock || item.quantity > item.maxStock) {
        return res.status(400).json({
          success: false,
          message: `"${item.medicine.name}" does not have sufficient non-expired stock.`,
        });
      }
    }

    let linkedPrescription = null;
    let rxStatus = 'NOT_REQUIRED';
    if (cartData.summary.requiresPrescription) {
      if (!prescriptionId) {
        return res.status(400).json({
          success: false,
          message: 'One or more medicines in your cart require a valid doctor prescription. Please upload or select one.',
        });
      }
      linkedPrescription = await Prescription.findOne({
        _id: String(prescriptionId),
        user: String(req.user._id),
      });
      if (!linkedPrescription) {
        return res.status(404).json({ success: false, message: 'Selected prescription was not found.' });
      }
      if (linkedPrescription.status === 'REJECTED') {
        return res.status(400).json({
          success: false,
          message: 'Selected prescription was rejected. Please upload a valid prescription.',
        });
      }
      rxStatus = linkedPrescription.status; // PENDING or APPROVED
    }

    const orderNumber = generateOrderNumber();
    const isCod = method === 'COD';

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      customerDetails: {
        name: String(name).trim(),
        mobile: String(mobile).replace(/\D/g, '').slice(-10),
        email: String(email).trim().toLowerCase(),
        addressLine: String(addressLine).trim(),
        city: String(city).trim(),
        state: String(state).trim(),
        pinCode: String(pinCode).trim(),
      },
      itemsCount: cartData.summary.itemsCount,
      subtotal: cartData.summary.subtotal,
      discountAmount: cartData.summary.discount,
      taxAmount: cartData.summary.taxAmount,
      deliveryCharge: cartData.summary.deliveryCharge,
      totalAmount: cartData.summary.finalAmount,
      paymentMethod: method,
      paymentStatus: 'PENDING',
      orderStatus: isCod && rxStatus !== 'PENDING' ? 'Confirmed' : 'Pending',
      requiresPrescription: cartData.summary.requiresPrescription,
      prescription: linkedPrescription ? linkedPrescription._id : null,
      prescriptionStatus: rxStatus,
      stockDeducted: false,
      stockRestored: false,
      statusHistory: [
        {
          status: isCod && rxStatus !== 'PENDING' ? 'Confirmed' : 'Pending',
          timestamp: new Date().toISOString(),
          note: isCod
            ? 'Order placed via Cash on Delivery'
            : `Order created; awaiting ${method} payment confirmation`,
        },
      ],
      notes,
    });

    if (linkedPrescription && !linkedPrescription.order) {
      await Prescription.findByIdAndUpdate(linkedPrescription._id, { order: order._id });
    }

    let allocationMap = new Map();
    if (isCod) {
      // COD order is placed and confirmed: atomically allocate FEFO batches
      try {
        allocationMap = await allocateAndDeductStockFEFO({
          items: cartData.items.map((i) => ({
            medicine: i.medicine._id,
            medicineName: i.medicine.name,
            quantity: i.quantity,
          })),
          orderId: order._id,
          orderNumber,
          userId: req.user._id,
        });
        await Order.findByIdAndUpdate(order._id, { stockDeducted: true });
      } catch (err) {
        await Order.findByIdAndDelete(order._id);
        throw err;
      }
    }

    const createdItems = [];
    for (const item of cartData.items) {
      const oi = await OrderItem.create({
        order: order._id,
        medicine: item.medicine._id,
        medicineName: item.medicine.name,
        brandName: item.medicine.brandName,
        image: item.medicine.image,
        quantity: item.quantity,
        mrp: item.medicine.mrp,
        unitPrice: item.medicine.sellingPrice,
        gstPercent: item.medicine.gstPercent ?? 12,
        taxAmount: item.lineTax,
        lineTotal: item.lineTotal,
        prescriptionRequired: Boolean(item.medicine.prescriptionRequired),
        batchAllocations: allocationMap.get(String(item.medicine._id)) || [],
      });
      createdItems.push(oi);
    }

    let paymentGatewayPayload = null;
    if (isCod) {
      await Payment.create({
        order: order._id,
        user: req.user._id,
        method: 'COD',
        amount: order.totalAmount,
        status: 'PENDING',
      });
      await Cart.findOneAndUpdate({ user: String(req.user._id) }, { items: [] });
    } else {
      const gw = await createGatewayOrder({
        amountInRupees: order.totalAmount,
        receipt: orderNumber,
        notes: { orderId: String(order._id), method },
      });
      await Payment.create({
        order: order._id,
        user: req.user._id,
        method,
        amount: order.totalAmount,
        status: 'CREATED',
        gatewayOrderId: gw.gatewayOrderId,
        metadata: { isSimulated: gw.isSimulated },
      });
      paymentGatewayPayload = gw;
    }

    await Notification.create({
      targetRole: 'ADMIN',
      type: 'ORDER',
      title: `New Order ${orderNumber}`,
      message: `${order.customerDetails.name} placed a ${method} order for INR ${order.totalAmount}.`,
      link: '/admin/orders',
    });

    await sendEmail({
      to: order.customerDetails.email,
      subject: `MedCare Order Placed: ${orderNumber}`,
      html: `<p>Thank you for ordering from MedCare Pharmacy!</p><p>Order ID: <b>${orderNumber}</b><br/>Total: INR ${order.totalAmount}</p>`,
    });

    const refreshedOrder = await Order.findById(order._id);
    res.status(201).json({
      success: true,
      message: isCod ? 'Order placed successfully!' : 'Order initiated. Complete payment to confirm.',
      order: refreshedOrder,
      items: createdItems,
      paymentGateway: paymentGatewayPayload,
    });
  } catch (err) {
    next(err);
  }
};

exports.listOrders = async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN' ? {} : { user: String(req.user._id) };
    if (req.query.status) filter.orderStatus = req.query.status;
    if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;

    const orders = await Order.find(filter)
      .populate('user', 'name email phone')
      .populate('prescription', 'status fileUrl patientName')
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('prescription');
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    const ownerId = order.user?._id ? String(order.user._id) : String(order.user);
    if (req.user.role !== 'ADMIN' && ownerId !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const items = await OrderItem.find({ order: String(order._id) });
    const payment = await Payment.findOne({ order: String(order._id) });
    res.json({ success: true, order, items, payment });
  } catch (err) {
    next(err);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, note = '', paymentStatus } = req.body;
    const validStatuses = [
      'Pending',
      'Confirmed',
      'Processing',
      'Shipped',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
      'Refunded',
    ];
    if (!validStatuses.includes(orderStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid order status.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    // Rule 5: Prescription-required medicines must NOT be confirmed/dispatched until pharmacist verifies Rx
    const dispatchStatuses = ['Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
    if (dispatchStatuses.includes(orderStatus) && order.requiresPrescription) {
      let rxApproved = order.prescriptionStatus === 'APPROVED';
      if (order.prescription) {
        const rx = await Prescription.findById(order.prescription);
        if (rx) rxApproved = rx.status === 'APPROVED';
      }
      if (!rxApproved) {
        return res.status(400).json({
          success: false,
          message:
            'Cannot confirm or dispatch prescription-required medicines until a pharmacist approves the prescription.',
        });
      }
    }

    const items = await OrderItem.find({ order: String(order._id) });
    const updates = {
      orderStatus,
      statusHistory: [
        ...(order.statusHistory || []),
        { status: orderStatus, timestamp: new Date().toISOString(), note: note || `Updated by ${req.user.name}` },
      ],
    };

    // If confirming an order whose stock wasn't deducted yet (e.g., manual payment confirmation)
    if (dispatchStatuses.includes(orderStatus) && !order.stockDeducted && !['Cancelled', 'Refunded'].includes(order.orderStatus)) {
      const allocationMap = await allocateAndDeductStockFEFO({
        items: items.map((i) => ({ medicine: i.medicine, medicineName: i.medicineName, quantity: i.quantity })),
        orderId: order._id,
        orderNumber: order.orderNumber,
        userId: req.user._id,
      });
      for (const oi of items) {
        await OrderItem.findByIdAndUpdate(oi._id, {
          batchAllocations: allocationMap.get(String(oi.medicine)) || [],
        });
      }
      updates.stockDeducted = true;
    }

    // Handle COD delivery payment completion
    if (orderStatus === 'Delivered' && order.paymentMethod === 'COD' && order.paymentStatus === 'PENDING') {
      updates.paymentStatus = 'PAID';
      await Payment.findOneAndUpdate(
        { order: String(order._id) },
        { status: 'PAID', paidAt: new Date().toISOString() }
      );
    }

    if (paymentStatus && ['PENDING', 'PAID', 'FAILED', 'REFUNDED'].includes(paymentStatus)) {
      updates.paymentStatus = paymentStatus;
    }

    // Restore stock on cancellation / refund
    if (['Cancelled', 'Refunded'].includes(orderStatus) && order.stockDeducted && !order.stockRestored) {
      await restoreStockFromOrder({
        orderItems: items,
        orderId: order._id,
        orderNumber: order.orderNumber,
        userId: req.user._id,
        reason: note || `Order ${orderStatus} by admin`,
      });
      updates.stockRestored = true;
      if (orderStatus === 'Refunded' || order.paymentStatus === 'PAID') {
        updates.paymentStatus = 'REFUNDED';
        await Payment.findOneAndUpdate(
          { order: String(order._id) },
          { status: 'REFUNDED', refundedAt: new Date().toISOString() }
        );
      }
    }

    const updated = await Order.findByIdAndUpdate(order._id, updates, { new: true });

    await Notification.create({
      user: order.user,
      targetRole: 'CUSTOMER',
      type: 'ORDER',
      title: `Order ${order.orderNumber} is ${orderStatus}`,
      message: note || `Your order status has been updated to ${orderStatus}.`,
      link: `/orders/${order._id}`,
    });

    await logAudit({
      req,
      action: 'UPDATE_ORDER_STATUS',
      entity: 'Order',
      entityId: order._id,
      details: { orderNumber: order.orderNumber, orderStatus, note },
    });

    res.json({ success: true, message: `Order updated to ${orderStatus}.`, order: updated });
  } catch (err) {
    next(err);
  }
};

exports.cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    if (req.user.role !== 'ADMIN' && String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const nonCancellable = ['Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Refunded'];
    if (req.user.role !== 'ADMIN' && nonCancellable.includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Orders in "${order.orderStatus}" stage cannot be cancelled online.`,
      });
    }
    if (['Cancelled', 'Refunded'].includes(order.orderStatus)) {
      return res.status(400).json({ success: false, message: 'Order is already cancelled or refunded.' });
    }

    const reason = req.body.reason || 'Cancelled by customer';
    const items = await OrderItem.find({ order: String(order._id) });

    if (order.stockDeducted && !order.stockRestored) {
      await restoreStockFromOrder({
        orderItems: items,
        orderId: order._id,
        orderNumber: order.orderNumber,
        userId: req.user._id,
        reason,
      });
    }

    const wasPaid = order.paymentStatus === 'PAID';
    const nextStatus = wasPaid ? 'Refunded' : 'Cancelled';
    const updates = {
      orderStatus: nextStatus,
      paymentStatus: wasPaid ? 'REFUNDED' : order.paymentStatus,
      stockRestored: order.stockDeducted ? true : order.stockRestored,
      cancellationReason: reason,
      statusHistory: [
        ...(order.statusHistory || []),
        { status: nextStatus, timestamp: new Date().toISOString(), note: reason },
      ],
    };

    if (wasPaid) {
      await Payment.findOneAndUpdate(
        { order: String(order._id) },
        { status: 'REFUNDED', refundedAt: new Date().toISOString() }
      );
    }

    const updated = await Order.findByIdAndUpdate(order._id, updates, { new: true });
    res.json({ success: true, message: `Order ${nextStatus.toLowerCase()}.`, order: updated });
  } catch (err) {
    next(err);
  }
};

exports.downloadInvoice = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    if (req.user.role !== 'ADMIN' && String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const items = await OrderItem.find({ order: String(order._id) });
    const settings = await StoreSetting.findOne({ key: 'default' });
    const pdfBuffer = await generateInvoicePdfBuffer({ order, items, settings });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Invoice-${order.orderNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};
