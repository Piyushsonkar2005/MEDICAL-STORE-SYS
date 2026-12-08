const Medicine = require('../models/Medicine');
const MedicineBatch = require('../models/MedicineBatch');
const InventoryTransaction = require('../models/InventoryTransaction');
const Notification = require('../models/Notification');
const { withLock } = require('./localStore');

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function isBatchExpired(expiryDateStr) {
  if (!expiryDateStr) return true;
  const exp = new Date(expiryDateStr);
  if (Number.isNaN(exp.getTime())) return true;
  return exp <= startOfToday();
}

async function createAdminAlertIfNew({ type, title, message, link = '/admin/inventory' }) {
  const recent = await Notification.findOne({ targetRole: 'ADMIN', type, title, isRead: false });
  if (!recent) {
    await Notification.create({
      targetRole: 'ADMIN',
      type,
      title,
      message,
      link,
      isRead: false,
    });
  }
}

async function syncMedicineFromBatches(medicineId) {
  const med = await Medicine.findById(medicineId);
  if (!med) return null;

  const batches = await MedicineBatch.find({ medicine: String(medicineId) });
  const now = startOfToday();

  let nonExpiredTotal = 0;
  let earliestActiveBatch = null;

  for (const batch of batches) {
    const expired = isBatchExpired(batch.expiryDate);
    if (expired && batch.status !== 'EXPIRED') {
      await MedicineBatch.findByIdAndUpdate(batch._id, { status: 'EXPIRED' });
      if (batch.quantityAvailable > 0) {
        await createAdminAlertIfNew({
          type: 'EXPIRED',
          title: `Expired Batch: ${med.name}`,
          message: `Batch ${batch.batchNumber} of ${med.name} (${batch.quantityAvailable} units) expired on ${batch.expiryDate.slice(0, 10)}.`,
        });
      }
      continue;
    }

    if (!expired && batch.quantityAvailable > 0) {
      if (batch.status !== 'ACTIVE') {
        await MedicineBatch.findByIdAndUpdate(batch._id, { status: 'ACTIVE' });
      }
      nonExpiredTotal += Number(batch.quantityAvailable);
      if (
        !earliestActiveBatch ||
        new Date(batch.expiryDate) < new Date(earliestActiveBatch.expiryDate)
      ) {
        earliestActiveBatch = batch;
      }
    } else if (!expired && batch.quantityAvailable <= 0 && batch.status !== 'DEPLETED') {
      await MedicineBatch.findByIdAndUpdate(batch._id, { status: 'DEPLETED' });
    }
  }

  const updatePayload = { availableStock: nonExpiredTotal };
  if (earliestActiveBatch) {
    updatePayload.batchNumber = earliestActiveBatch.batchNumber;
    updatePayload.manufacturingDate = earliestActiveBatch.manufacturingDate;
    updatePayload.expiryDate = earliestActiveBatch.expiryDate;
    updatePayload.mrp = earliestActiveBatch.mrp;
    updatePayload.sellingPrice = earliestActiveBatch.sellingPrice;
    if (earliestActiveBatch.mrp > 0) {
      updatePayload.discountPercent = Math.max(
        0,
        Math.round(((earliestActiveBatch.mrp - earliestActiveBatch.sellingPrice) / earliestActiveBatch.mrp) * 100)
      );
    }
  }

  const updated = await Medicine.findByIdAndUpdate(medicineId, updatePayload, { new: true });

  if (nonExpiredTotal === 0) {
    await createAdminAlertIfNew({
      type: 'OUT_OF_STOCK',
      title: `Out of Stock: ${med.name}`,
      message: `${med.name} (${med.brandName}) has 0 non-expired units available.`,
    });
  } else if (nonExpiredTotal <= Number(med.minStockLevel || 10)) {
    await createAdminAlertIfNew({
      type: 'LOW_STOCK',
      title: `Low Stock Alert: ${med.name}`,
      message: `${med.name} has only ${nonExpiredTotal} units left (min level: ${med.minStockLevel || 10}).`,
    });
  }

  return updated;
}

async function allocateAndDeductStockFEFO({ items, orderId, orderNumber, userId }) {
  return withLock('inventory_stock', async () => {
    const plan = [];

    // Phase 1: Validate all requested items and plan FEFO batch allocations
    for (const item of items) {
      const med = await Medicine.findById(item.medicine);
      if (!med || !med.isActive) {
        const err = new Error(`Medicine "${item.medicineName || item.medicine}" is unavailable.`);
        err.statusCode = 400;
        throw err;
      }

      const batches = await MedicineBatch.find({ medicine: String(med._id) });
      const eligibleBatches = batches
        .filter((b) => !isBatchExpired(b.expiryDate) && Number(b.quantityAvailable) > 0 && b.status !== 'EXPIRED')
        .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate)); // FEFO: earliest expiry first

      const totalSellable = eligibleBatches.reduce((sum, b) => sum + Number(b.quantityAvailable), 0);
      if (totalSellable < Number(item.quantity)) {
        const err = new Error(
          totalSellable === 0
            ? `"${med.name}" is out of stock or expired and cannot be sold.`
            : `Insufficient non-expired stock for "${med.name}". Requested ${item.quantity}, available ${totalSellable}.`
        );
        err.statusCode = 400;
        throw err;
      }

      let remaining = Number(item.quantity);
      const allocations = [];
      for (const batch of eligibleBatches) {
        if (remaining <= 0) break;
        const take = Math.min(remaining, Number(batch.quantityAvailable));
        allocations.push({
          batchId: String(batch._id),
          batchNumber: batch.batchNumber,
          expiryDate: batch.expiryDate,
          quantity: take,
          currentAvailable: Number(batch.quantityAvailable),
        });
        remaining -= take;
      }

      plan.push({ med, requestedQty: Number(item.quantity), allocations });
    }

    // Phase 2: Commit deductions atomically
    const allocationMap = new Map();
    for (const entry of plan) {
      const previousMedStock = Number(entry.med.availableStock || 0);
      let runningStock = previousMedStock;

      for (const alloc of entry.allocations) {
        const nextBatchQty = alloc.currentAvailable - alloc.quantity;
        await MedicineBatch.findByIdAndUpdate(alloc.batchId, {
          quantityAvailable: nextBatchQty,
          status: nextBatchQty <= 0 ? 'DEPLETED' : 'ACTIVE',
        });

        const nextMedStock = Math.max(0, runningStock - alloc.quantity);
        await InventoryTransaction.create({
          medicine: entry.med._id,
          batch: alloc.batchId,
          batchNumber: alloc.batchNumber,
          type: 'STOCK_OUT',
          quantity: -alloc.quantity,
          previousStock: runningStock,
          newStock: nextMedStock,
          referenceType: 'ORDER',
          referenceId: String(orderId),
          reason: `FEFO allocation for Order ${orderNumber}`,
          performedBy: userId || null,
        });
        runningStock = nextMedStock;
      }

      await Medicine.findByIdAndUpdate(entry.med._id, {
        $inc: { soldCount: entry.requestedQty },
      });
      await syncMedicineFromBatches(entry.med._id);

      allocationMap.set(
        String(entry.med._id),
        entry.allocations.map(({ batchId, batchNumber, expiryDate, quantity }) => ({
          batchId,
          batchNumber,
          expiryDate,
          quantity,
        }))
      );
    }

    return allocationMap;
  });
}

async function restoreStockFromOrder({ orderItems, orderId, orderNumber, userId, reason }) {
  return withLock('inventory_stock', async () => {
    for (const item of orderItems) {
      const med = await Medicine.findById(item.medicine);
      if (!med) continue;
      let runningStock = Number(med.availableStock || 0);
      const allocations = Array.isArray(item.batchAllocations) ? item.batchAllocations : [];

      for (const alloc of allocations) {
        const batch = await MedicineBatch.findById(alloc.batchId);
        if (!batch) continue;
        const nextQty = Number(batch.quantityAvailable || 0) + Number(alloc.quantity);
        const expired = isBatchExpired(batch.expiryDate);
        await MedicineBatch.findByIdAndUpdate(batch._id, {
          quantityAvailable: nextQty,
          status: expired ? 'EXPIRED' : 'ACTIVE',
        });

        const nextMedStock = expired ? runningStock : runningStock + Number(alloc.quantity);
        await InventoryTransaction.create({
          medicine: med._id,
          batch: batch._id,
          batchNumber: batch.batchNumber,
          type: 'RETURN_RESTORE',
          quantity: Number(alloc.quantity),
          previousStock: runningStock,
          newStock: nextMedStock,
          referenceType: 'ORDER',
          referenceId: String(orderId),
          reason: reason || `Stock restored from cancelled/refunded order ${orderNumber}`,
          performedBy: userId || null,
        });
        runningStock = nextMedStock;
      }

      await Medicine.findByIdAndUpdate(med._id, {
        soldCount: Math.max(0, Number(med.soldCount || 0) - Number(item.quantity || 0)),
      });
      await syncMedicineFromBatches(med._id);
    }
  });
}

async function addBatchStock({
  medicineId,
  batchNumber,
  manufacturingDate,
  expiryDate,
  quantity,
  purchasePrice = 0,
  mrp,
  sellingPrice,
  supplierId = null,
  referenceType = 'MANUAL',
  referenceId = '',
  reason = 'Stock added',
  userId = null,
}) {
  return withLock('inventory_stock', async () => {
    const med = await Medicine.findById(medicineId);
    if (!med) {
      const err = new Error('Medicine not found');
      err.statusCode = 404;
      throw err;
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      const err = new Error('Quantity must be greater than 0');
      err.statusCode = 400;
      throw err;
    }

    const expired = isBatchExpired(expiryDate);
    let batch = await MedicineBatch.findOne({ medicine: String(medicineId), batchNumber });
    const prevMedStock = Number(med.availableStock || 0);

    if (batch) {
      batch = await MedicineBatch.findByIdAndUpdate(
        batch._id,
        {
          quantityReceived: Number(batch.quantityReceived || 0) + qty,
          quantityAvailable: Number(batch.quantityAvailable || 0) + qty,
          manufacturingDate: manufacturingDate || batch.manufacturingDate,
          expiryDate: expiryDate || batch.expiryDate,
          purchasePrice: purchasePrice || batch.purchasePrice,
          mrp: mrp ?? batch.mrp,
          sellingPrice: sellingPrice ?? batch.sellingPrice,
          status: expired ? 'EXPIRED' : 'ACTIVE',
        },
        { new: true }
      );
    } else {
      batch = await MedicineBatch.create({
        medicine: medicineId,
        batchNumber,
        manufacturingDate,
        expiryDate,
        quantityReceived: qty,
        quantityAvailable: qty,
        purchasePrice: Number(purchasePrice || 0),
        mrp: Number(mrp ?? med.mrp),
        sellingPrice: Number(sellingPrice ?? med.sellingPrice),
        supplier: supplierId,
        status: expired ? 'EXPIRED' : 'ACTIVE',
      });
    }

    const updatedMed = await syncMedicineFromBatches(medicineId);
    await InventoryTransaction.create({
      medicine: medicineId,
      batch: batch._id,
      batchNumber: batch.batchNumber,
      type: 'STOCK_IN',
      quantity: qty,
      previousStock: prevMedStock,
      newStock: Number(updatedMed.availableStock || 0),
      referenceType,
      referenceId: String(referenceId || ''),
      reason,
      performedBy: userId,
    });

    return { batch, medicine: updatedMed };
  });
}

module.exports = {
  isBatchExpired,
  syncMedicineFromBatches,
  allocateAndDeductStockFEFO,
  restoreStockFromOrder,
  addBatchStock,
};
