const crypto = require('crypto');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Payment = require('../models/Payment');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');
const { allocateAndDeductStockFEFO } = require('../services/inventoryService');
const {
  verifyPaymentSignature,
  generateSimulatedSignature,
  verifyWebhookSignature,
  isRazorpayConfigured,
} = require('../services/paymentService');

async function finalizePaidOrder({ order, payment, gatewayPaymentId, gatewaySignature, webhookVerified = false }) {
  if (order.paymentStatus === 'PAID' && order.stockDeducted) {
    return order;
  }

  const items = await OrderItem.find({ order: String(order._id) });
  let allocationMap = new Map();
  if (!order.stockDeducted) {
    allocationMap = await allocateAndDeductStockFEFO({
      items: items.map((i) => ({ medicine: i.medicine, medicineName: i.medicineName, quantity: i.quantity })),
      orderId: order._id,
      orderNumber: order.orderNumber,
      userId: order.user,
    });
    for (const oi of items) {
      await OrderItem.findByIdAndUpdate(oi._id, {
        batchAllocations: allocationMap.get(String(oi.medicine)) || [],
      });
    }
  }

  const canAutoConfirm = !order.requiresPrescription || order.prescriptionStatus === 'APPROVED';
  const nextStatus = canAutoConfirm ? 'Confirmed' : 'Pending';

  await Payment.findByIdAndUpdate(payment._id, {
    status: 'PAID',
    gatewayPaymentId,
    gatewaySignature,
    webhookVerified,
    paidAt: new Date().toISOString(),
  });

  const updatedOrder = await Order.findByIdAndUpdate(
    order._id,
    {
      paymentStatus: 'PAID',
      orderStatus: nextStatus,
      stockDeducted: true,
      statusHistory: [
        ...(order.statusHistory || []),
        {
          status: nextStatus,
          timestamp: new Date().toISOString(),
          note: canAutoConfirm
            ? 'Payment verified; FEFO stock allocated and order confirmed.'
            : 'Payment verified; FEFO stock reserved, awaiting pharmacist prescription approval.',
        },
      ],
    },
    { new: true }
  );

  await Cart.findOneAndUpdate({ user: String(order.user) }, { items: [] });

  await Notification.create({
    user: order.user,
    targetRole: 'CUSTOMER',
    type: 'ORDER',
    title: `Payment Confirmed for ${order.orderNumber}`,
    message: canAutoConfirm
      ? 'Your payment succeeded and your order is confirmed.'
      : 'Payment succeeded. Our pharmacist will review your prescription shortly.',
    link: `/orders/${order._id}`,
  });

  return updatedOrder;
}

exports.verifyPayment = async (req, res, next) => {
  try {
    const { orderId, gatewayOrderId, gatewayPaymentId, gatewaySignature } = req.body;
    if (!orderId || !gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
      return res.status(400).json({ success: false, message: 'Incomplete payment verification payload.' });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (req.user.role !== 'ADMIN' && String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const payment = await Payment.findOne({ order: String(order._id) });
    if (!payment || payment.gatewayOrderId !== gatewayOrderId) {
      return res.status(400).json({ success: false, message: 'Gateway order mismatch.' });
    }

    const isSim = Boolean(payment.metadata?.isSimulated);
    const valid = verifyPaymentSignature({
      gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature,
      isSimulated: isSim,
    });

    if (!valid) {
      await Payment.findByIdAndUpdate(payment._id, { status: 'FAILED' });
      await Order.findByIdAndUpdate(order._id, { paymentStatus: 'FAILED' });
      return res.status(400).json({ success: false, message: 'Payment signature verification failed.' });
    }

    const updatedOrder = await finalizePaidOrder({
      order,
      payment,
      gatewayPaymentId,
      gatewaySignature,
    });

    res.json({ success: true, message: 'Payment verified and order updated.', order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

exports.completeSandboxPayment = async (req, res, next) => {
  try {
    if (isRazorpayConfigured) {
      return res.status(400).json({
        success: false,
        message: 'Live Razorpay credentials are active; use standard payment verification.',
      });
    }
    const { orderId } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    if (String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const payment = await Payment.findOne({ order: String(order._id) });
    if (!payment || !payment.gatewayOrderId) {
      return res.status(400).json({ success: false, message: 'Payment session not found.' });
    }

    const gatewayPaymentId = `pay_sim_${crypto.randomBytes(6).toString('hex')}`;
    const gatewaySignature = generateSimulatedSignature(payment.gatewayOrderId, gatewayPaymentId);

    const updatedOrder = await finalizePaidOrder({
      order,
      payment,
      gatewayPaymentId,
      gatewaySignature,
    });

    res.json({
      success: true,
      message: 'Sandbox payment verified via HMAC signature.',
      order: updatedOrder,
    });
  } catch (err) {
    next(err);
  }
};

exports.razorpayWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);
    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(401).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const event = req.body;
    if (event?.event === 'payment.captured') {
      const entity = event.payload?.payment?.entity;
      if (entity) {
        const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
        if (payment) {
          const order = await Order.findById(payment.order);
          if (order) {
            await finalizePaidOrder({
              order,
              payment,
              gatewayPaymentId: entity.id,
              gatewaySignature: signature,
              webhookVerified: true,
            });
          }
        }
      }
    }

    res.json({ success: true, received: true });
  } catch (err) {
    next(err);
  }
};
