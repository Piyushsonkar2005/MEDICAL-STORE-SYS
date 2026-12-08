const crypto = require('crypto');
const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const { addBatchStock } = require('../services/inventoryService');
const { logAudit } = require('../services/auditService');

exports.listSuppliers = async (_req, res, next) => {
  try {
    const suppliers = await Supplier.find({}).sort({ createdAt: -1 });
    res.json({ success: true, suppliers });
  } catch (err) {
    next(err);
  }
};

exports.createSupplier = async (req, res, next) => {
  try {
    const { name, contactPerson, phone, email, address, gstNumber = '', drugLicenseNumber = '' } = req.body;
    if (!name || !contactPerson || !phone || !email || !address) {
      return res.status(400).json({ success: false, message: 'All primary supplier fields are required.' });
    }
    const supplier = await Supplier.create({
      name,
      contactPerson,
      phone,
      email,
      address,
      gstNumber,
      drugLicenseNumber,
    });
    await logAudit({ req, action: 'CREATE_SUPPLIER', entity: 'Supplier', entityId: supplier._id, details: { name } });
    res.status(201).json({ success: true, message: 'Supplier added.', supplier });
  } catch (err) {
    next(err);
  }
};

exports.updateSupplier = async (req, res, next) => {
  try {
    const updated = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    await logAudit({ req, action: 'UPDATE_SUPPLIER', entity: 'Supplier', entityId: updated._id });
    res.json({ success: true, message: 'Supplier updated.', supplier: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteSupplier = async (req, res, next) => {
  try {
    const deleted = await Supplier.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    res.json({ success: true, message: 'Supplier deleted.' });
  } catch (err) {
    next(err);
  }
};

exports.listPurchases = async (_req, res, next) => {
  try {
    const purchases = await Purchase.find({}).populate('supplier', 'name phone').sort({ createdAt: -1 });
    res.json({ success: true, purchases });
  } catch (err) {
    next(err);
  }
};

exports.createPurchase = async (req, res, next) => {
  try {
    const { supplierId, items = [], amountPaid = 0, invoiceRef = '', purchaseDate, notes = '' } = req.body;
    if (!supplierId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Supplier and at least one medicine item are required.' });
    }
    const supplier = await Supplier.findById(supplierId);
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found.' });

    let totalAmount = 0;
    const processedItems = [];
    const purchaseNumber = `PUR-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    for (const item of items) {
      const qty = Number(item.quantity);
      const unitCost = Number(item.unitCost);
      const totalCost = Number((qty * unitCost).toFixed(2));
      totalAmount += totalCost;

      const { medicine } = await addBatchStock({
        medicineId: item.medicineId,
        batchNumber: item.batchNumber,
        manufacturingDate: item.manufacturingDate,
        expiryDate: item.expiryDate,
        quantity: qty,
        purchasePrice: unitCost,
        mrp: item.mrp,
        sellingPrice: item.sellingPrice,
        supplierId: supplier._id,
        referenceType: 'PURCHASE',
        referenceId: purchaseNumber,
        reason: `Supplier purchase ${purchaseNumber} (${supplier.name})`,
        userId: req.user._id,
      });

      processedItems.push({
        medicine: medicine._id,
        medicineName: medicine.name,
        batchNumber: item.batchNumber,
        manufacturingDate: item.manufacturingDate,
        expiryDate: item.expiryDate,
        quantity: qty,
        unitCost,
        mrp: Number(item.mrp ?? medicine.mrp),
        sellingPrice: Number(item.sellingPrice ?? medicine.sellingPrice),
        totalCost,
      });
    }

    totalAmount = Number(totalAmount.toFixed(2));
    const paid = Math.min(totalAmount, Math.max(0, Number(amountPaid || 0)));
    const paymentStatus = paid >= totalAmount ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING';

    const purchase = await Purchase.create({
      purchaseNumber,
      supplier: supplier._id,
      items: processedItems,
      totalAmount,
      amountPaid: paid,
      paymentStatus,
      invoiceRef,
      purchaseDate: purchaseDate || new Date().toISOString().slice(0, 10),
      notes,
      createdBy: req.user._id,
    });

    await Supplier.findByIdAndUpdate(supplier._id, {
      totalPurchased: Number(supplier.totalPurchased || 0) + totalAmount,
      totalPaid: Number(supplier.totalPaid || 0) + paid,
      balanceDue: Number(supplier.balanceDue || 0) + (totalAmount - paid),
    });

    await logAudit({
      req,
      action: 'CREATE_PURCHASE',
      entity: 'Purchase',
      entityId: purchase._id,
      details: { purchaseNumber, totalAmount, supplier: supplier.name },
    });

    res.status(201).json({ success: true, message: 'Purchase recorded and stock updated.', purchase });
  } catch (err) {
    next(err);
  }
};

exports.recordSupplierPayment = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount || 0);
    if (amount <= 0) return res.status(400).json({ success: false, message: 'Amount must be positive.' });
    const purchase = await Purchase.findById(req.params.id);
    if (!purchase) return res.status(404).json({ success: false, message: 'Purchase not found.' });

    const nextPaid = Math.min(purchase.totalAmount, Number(purchase.amountPaid || 0) + amount);
    const delta = nextPaid - Number(purchase.amountPaid || 0);
    const paymentStatus = nextPaid >= purchase.totalAmount ? 'PAID' : 'PARTIAL';

    const updated = await Purchase.findByIdAndUpdate(
      purchase._id,
      { amountPaid: nextPaid, paymentStatus },
      { new: true }
    );

    const supplier = await Supplier.findById(purchase.supplier);
    if (supplier && delta > 0) {
      await Supplier.findByIdAndUpdate(supplier._id, {
        totalPaid: Number(supplier.totalPaid || 0) + delta,
        balanceDue: Math.max(0, Number(supplier.balanceDue || 0) - delta),
      });
    }

    res.json({ success: true, message: 'Supplier payment recorded.', purchase: updated });
  } catch (err) {
    next(err);
  }
};
