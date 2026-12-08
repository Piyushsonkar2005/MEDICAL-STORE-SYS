const Order = require('../models/Order');
const User = require('../models/User');
const Medicine = require('../models/Medicine');
const MedicineBatch = require('../models/MedicineBatch');
const Prescription = require('../models/Prescription');
const StoreSetting = require('../models/StoreSetting');
const AuditLog = require('../models/AuditLog');
const { isBatchExpired } = require('../services/inventoryService');
const { storeUploadedFile } = require('../services/cloudinaryService');
const { logAudit } = require('../services/auditService');

exports.getDashboardStats = async (_req, res, next) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 });
    const customers = await User.find({ role: 'CUSTOMER' });
    const medicines = await Medicine.find({});
    const batches = await MedicineBatch.find({});
    const pendingRxCount = await Prescription.countDocuments({ status: 'PENDING' });

    const validOrders = orders.filter((o) => !['Cancelled', 'Refunded'].includes(o.orderStatus));
    const totalRevenue = validOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const pendingOrders = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery'].includes(o.orderStatus)
    ).length;
    const completedOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;

    const lowStockMedicines = medicines.filter(
      (m) => m.availableStock > 0 && m.availableStock <= (m.minStockLevel || 10)
    );
    const outOfStockMedicines = medicines.filter((m) => m.availableStock === 0);
    const expiredBatches = batches.filter((b) => isBatchExpired(b.expiryDate) && b.quantityAvailable > 0);

    // Monthly Sales Analytics (last 6 months)
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      const monthOrders = validOrders.filter((o) => String(o.createdAt).startsWith(key));
      const rev = monthOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
      months.push({ month: label, key, revenue: Number(rev.toFixed(2)), orders: monthOrders.length });
    }

    const bestSellingMedicines = [...medicines]
      .sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
      .slice(0, 6);

    res.json({
      success: true,
      kpis: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalOrders: orders.length,
        totalCustomers: customers.length,
        totalMedicines: medicines.length,
        lowStockCount: lowStockMedicines.length,
        outOfStockCount: outOfStockMedicines.length,
        expiredCount: expiredBatches.length,
        pendingOrders,
        completedOrders,
        pendingPrescriptions: pendingRxCount,
      },
      recentOrders: orders.slice(0, 8),
      monthlySales: months,
      bestSellingMedicines,
      alerts: {
        lowStock: lowStockMedicines.slice(0, 5),
        outOfStock: outOfStockMedicines.slice(0, 5),
        expiredBatches: expiredBatches.slice(0, 5),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getPublicStoreSettings = async (_req, res, next) => {
  try {
    let settings = await StoreSetting.findOne({ key: 'default' });
    if (!settings) settings = await StoreSetting.create({ key: 'default' });
    res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
};

exports.updateStoreSettings = async (req, res, next) => {
  try {
    let settings = await StoreSetting.findOne({ key: 'default' });
    if (!settings) settings = await StoreSetting.create({ key: 'default' });

    const updates = { ...req.body };
    delete updates.key;
    delete updates._id;
    if (req.file) {
      updates.storeLogo = await storeUploadedFile(req.file, 'store');
    }
    for (const numField of ['defaultGstPercent', 'deliveryCharge', 'freeDeliveryThreshold']) {
      if (updates[numField] !== undefined) updates[numField] = Number(updates[numField]);
    }
    for (const boolField of ['codEnabled', 'upiEnabled', 'cardEnabled', 'razorpayEnabled']) {
      if (updates[boolField] !== undefined) {
        updates[boolField] = updates[boolField] === true || updates[boolField] === 'true';
      }
    }

    const updated = await StoreSetting.findByIdAndUpdate(settings._id, updates, { new: true });
    await logAudit({
      req,
      action: 'UPDATE_STORE_SETTINGS',
      entity: 'StoreSetting',
      entityId: updated._id,
    });
    res.json({ success: true, message: 'Store settings updated.', settings: updated });
  } catch (err) {
    next(err);
  }
};

exports.getAuditLogs = async (_req, res, next) => {
  try {
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
};
