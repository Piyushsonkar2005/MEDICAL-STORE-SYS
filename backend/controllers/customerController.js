const User = require('../models/User');
const Order = require('../models/Order');
const Complaint = require('../models/Complaint');
const { logAudit } = require('../services/auditService');

exports.listCustomers = async (_req, res, next) => {
  try {
    const customers = await User.find({ role: 'CUSTOMER' })
      .select('-passwordHash -resetPasswordToken -emailVerificationToken')
      .sort({ createdAt: -1 });
    const orders = await Order.find({});

    const enriched = customers.map((c) => {
      const custOrders = orders.filter((o) => String(o.user) === String(c._id));
      const totalSpent = custOrders
        .filter((o) => !['Cancelled', 'Refunded'].includes(o.orderStatus))
        .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
      return {
        ...c,
        ordersCount: custOrders.length,
        totalSpent: Number(totalSpent.toFixed(2)),
      };
    });

    res.json({ success: true, customers: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getCustomer = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id).select(
      '-passwordHash -resetPasswordToken -emailVerificationToken'
    );
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });
    const orders = await Order.find({ user: String(customer._id) }).sort({ createdAt: -1 });
    const complaints = await Complaint.find({ user: String(customer._id) }).sort({ createdAt: -1 });
    res.json({ success: true, customer, orders, complaints });
  } catch (err) {
    next(err);
  }
};

exports.updateCustomer = async (req, res, next) => {
  try {
    const existing = await User.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Customer not found.' });
    if (existing.role === 'ADMIN') {
      return res.status(400).json({ success: false, message: 'Cannot modify admin account from customer manager.' });
    }

    const updates = {};
    if (req.body.isBlocked !== undefined) updates.isBlocked = Boolean(req.body.isBlocked);
    if (req.body.name) updates.name = String(req.body.name).trim();

    const updated = await User.findByIdAndUpdate(existing._id, updates, { new: true }).select(
      '-passwordHash -resetPasswordToken -emailVerificationToken'
    );

    await logAudit({
      req,
      action: updates.isBlocked ? 'BLOCK_CUSTOMER' : 'UPDATE_CUSTOMER',
      entity: 'User',
      entityId: existing._id,
      details: updates,
    });

    res.json({
      success: true,
      message: updates.isBlocked ? 'Customer account blocked.' : 'Customer updated.',
      customer: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.createComplaint = async (req, res, next) => {
  try {
    const { subject, message, orderId = null } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ success: false, message: 'Subject and message are required.' });
    }
    const complaint = await Complaint.create({
      user: req.user._id,
      order: orderId || null,
      subject: String(subject).trim(),
      message: String(message).trim(),
      status: 'OPEN',
    });
    res.status(201).json({ success: true, message: 'Support complaint submitted.', complaint });
  } catch (err) {
    next(err);
  }
};

exports.listComplaints = async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN' ? {} : { user: String(req.user._id) };
    const complaints = await Complaint.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });
    res.json({ success: true, complaints });
  } catch (err) {
    next(err);
  }
};

exports.respondComplaint = async (req, res, next) => {
  try {
    const { status, adminResponse = '' } = req.body;
    const valid = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
    if (status && !valid.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid complaint status.' });
    }
    const updated = await Complaint.findByIdAndUpdate(
      req.params.id,
      {
        ...(status ? { status } : {}),
        adminResponse,
        respondedBy: req.user._id,
        respondedAt: new Date().toISOString(),
      },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Complaint not found.' });
    res.json({ success: true, message: 'Complaint updated.', complaint: updated });
  } catch (err) {
    next(err);
  }
};
