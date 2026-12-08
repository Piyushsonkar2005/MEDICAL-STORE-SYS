const Medicine = require('../models/Medicine');
const MedicineBatch = require('../models/MedicineBatch');
const InventoryTransaction = require('../models/InventoryTransaction');
const {
  addBatchStock,
  syncMedicineFromBatches,
  isBatchExpired,
} = require('../services/inventoryService');
const { logAudit } = require('../services/auditService');

exports.getInventoryOverview = async (_req, res, next) => {
  try {
    const medicines = await Medicine.find({}).populate('category', 'name');
    const batches = await MedicineBatch.find({})
      .populate('medicine', 'name brandName')
      .populate('supplier', 'name')
      .sort({ expiryDate: 1 });
    const transactions = await InventoryTransaction.find({})
      .populate('medicine', 'name brandName')
      .sort({ createdAt: -1 })
      .limit(100);

    const now = new Date();
    const soonDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const lowStock = medicines.filter((m) => m.availableStock > 0 && m.availableStock <= (m.minStockLevel || 10));
    const outOfStock = medicines.filter((m) => m.availableStock === 0);
    const expiredBatches = batches.filter((b) => isBatchExpired(b.expiryDate) && b.quantityAvailable > 0);
    const expiringSoonBatches = batches.filter(
      (b) => !isBatchExpired(b.expiryDate) && new Date(b.expiryDate) <= soonDate && b.quantityAvailable > 0
    );

    res.json({
      success: true,
      summary: {
        totalMedicines: medicines.length,
        lowStockCount: lowStock.length,
        outOfStockCount: outOfStock.length,
        expiredBatchCount: expiredBatches.length,
        expiringSoonCount: expiringSoonBatches.length,
      },
      lowStock,
      outOfStock,
      expiredBatches,
      expiringSoonBatches,
      batches,
      transactions,
    });
  } catch (err) {
    next(err);
  }
};

exports.stockIn = async (req, res, next) => {
  try {
    const {
      medicineId,
      batchNumber,
      manufacturingDate,
      expiryDate,
      quantity,
      purchasePrice,
      mrp,
      sellingPrice,
      supplierId,
      reason,
    } = req.body;

    if (!medicineId || !batchNumber || !manufacturingDate || !expiryDate || !quantity) {
      return res.status(400).json({
        success: false,
        message: 'medicineId, batchNumber, manufacturingDate, expiryDate, and quantity are required.',
      });
    }

    const result = await addBatchStock({
      medicineId,
      batchNumber,
      manufacturingDate,
      expiryDate,
      quantity,
      purchasePrice,
      mrp,
      sellingPrice,
      supplierId: supplierId || null,
      referenceType: 'MANUAL',
      reason: reason || 'Manual stock-in entry',
      userId: req.user._id,
    });

    await logAudit({
      req,
      action: 'STOCK_IN',
      entity: 'MedicineBatch',
      entityId: result.batch._id,
      details: { medicineId, batchNumber, quantity },
    });

    res.status(201).json({ success: true, message: 'Batch stock added.', ...result });
  } catch (err) {
    next(err);
  }
};

exports.writeOffExpiredBatch = async (req, res, next) => {
  try {
    const batch = await MedicineBatch.findById(req.params.batchId);
    if (!batch) return res.status(404).json({ success: false, message: 'Batch not found.' });

    const med = await Medicine.findById(batch.medicine);
    const qty = Number(batch.quantityAvailable || 0);

    await MedicineBatch.findByIdAndUpdate(batch._id, {
      quantityAvailable: 0,
      status: 'EXPIRED',
    });

    if (qty > 0 && med) {
      await InventoryTransaction.create({
        medicine: med._id,
        batch: batch._id,
        batchNumber: batch.batchNumber,
        type: 'EXPIRED_WRITE_OFF',
        quantity: -qty,
        previousStock: Number(med.availableStock || 0),
        newStock: Number(med.availableStock || 0),
        referenceType: 'EXPIRY',
        referenceId: String(batch._id),
        reason: 'Expired batch written off and quarantined',
        performedBy: req.user._id,
      });
    }

    await syncMedicineFromBatches(batch.medicine);
    await logAudit({
      req,
      action: 'WRITE_OFF_EXPIRED_BATCH',
      entity: 'MedicineBatch',
      entityId: batch._id,
      details: { batchNumber: batch.batchNumber, quantityRemoved: qty },
    });

    res.json({ success: true, message: 'Expired batch written off.' });
  } catch (err) {
    next(err);
  }
};
