const Medicine = require('../models/Medicine');
const MedicineBatch = require('../models/MedicineBatch');
const Category = require('../models/Category');
const Review = require('../models/Review');
const {
  syncMedicineFromBatches,
  addBatchStock,
  isBatchExpired,
} = require('../services/inventoryService');
const { storeUploadedFile } = require('../services/cloudinaryService');
const { logAudit } = require('../services/auditService');
const { makeMedSvgDataUri } = require('../services/seedService');

exports.listMedicines = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      minPrice,
      maxPrice,
      prescriptionRequired,
      inStock,
      featured,
      sort = 'popular',
      includeInactive = 'false',
      page = 1,
      limit = 24,
    } = req.query;

    const filter = {};
    if (includeInactive !== 'true' || req.user?.role !== 'ADMIN') {
      filter.isActive = true;
    }

    if (category) {
      const catDoc = await Category.findOne({
        $or: [{ _id: category }, { slug: String(category).toLowerCase() }],
      });
      if (catDoc) {
        filter.category = String(catDoc._id);
      } else {
        return res.json({ success: true, medicines: [], total: 0, page: 1, totalPages: 1 });
      }
    }

    if (prescriptionRequired === 'true') filter.prescriptionRequired = true;
    if (prescriptionRequired === 'false') filter.prescriptionRequired = false;
    if (featured === 'true') filter.isFeatured = true;
    if (inStock === 'true') filter.availableStock = { $gt: 0 };

    let list = await Medicine.find(filter).populate('category', 'name slug');

    // Search by medicine name, generic name, brand name, or manufacturer
    const q = String(search || '').trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.genericName.toLowerCase().includes(q) ||
          m.brandName.toLowerCase().includes(q) ||
          m.manufacturer.toLowerCase().includes(q)
      );
    }

    if (minPrice !== undefined && minPrice !== '') {
      list = list.filter((m) => Number(m.sellingPrice) >= Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      list = list.filter((m) => Number(m.sellingPrice) <= Number(maxPrice));
    }

    // Sort
    if (sort === 'price_asc') list.sort((a, b) => a.sellingPrice - b.sellingPrice);
    else if (sort === 'price_desc') list.sort((a, b) => b.sellingPrice - a.sellingPrice);
    else if (sort === 'newest') list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else if (sort === 'discount') list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    else list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));

    // Decorate expiry status (expired medicines cannot be sold)
    list = list.map((m) => ({
      ...m,
      isExpired: m.availableStock <= 0 && isBatchExpired(m.expiryDate),
    }));

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const paged = list.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.json({
      success: true,
      medicines: paged,
      total,
      page: pageNum,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
};

exports.getMedicine = async (req, res, next) => {
  try {
    const med = await Medicine.findById(req.params.id).populate('category', 'name slug');
    if (!med) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }
    const batches = await MedicineBatch.find({ medicine: String(med._id) }).sort({ expiryDate: 1 });
    const reviews = await Review.find({ medicine: String(med._id) }).sort({ createdAt: -1 });

    res.json({
      success: true,
      medicine: {
        ...med,
        isExpired: med.availableStock <= 0 && isBatchExpired(med.expiryDate),
      },
      batches:
        req.user?.role === 'ADMIN'
          ? batches
          : batches.filter((b) => !isBatchExpired(b.expiryDate) && b.quantityAvailable > 0),
      reviews,
    });
  } catch (err) {
    next(err);
  }
};

exports.createMedicine = async (req, res, next) => {
  try {
    const body = req.body;
    const required = [
      'name',
      'genericName',
      'brandName',
      'category',
      'manufacturer',
      'batchNumber',
      'manufacturingDate',
      'expiryDate',
      'mrp',
      'sellingPrice',
    ];
    for (const f of required) {
      if (body[f] === undefined || body[f] === '') {
        return res.status(400).json({ success: false, message: `Field "${f}" is required.` });
      }
    }

    const mrp = Number(body.mrp);
    const sellingPrice = Number(body.sellingPrice);
    if (sellingPrice > mrp) {
      return res.status(400).json({ success: false, message: 'Selling price cannot exceed MRP.' });
    }
    if (new Date(body.expiryDate) <= new Date(body.manufacturingDate)) {
      return res.status(400).json({ success: false, message: 'Expiry date must be after manufacturing date.' });
    }

    let imageUrl = body.image || '';
    if (req.file) {
      imageUrl = await storeUploadedFile(req.file, 'medicines');
    }
    if (!imageUrl) {
      imageUrl = makeMedSvgDataUri(
        body.brandName,
        body.prescriptionRequired === true || body.prescriptionRequired === 'true' ? '#0877C9' : '#16A36A',
        body.prescriptionRequired === true || body.prescriptionRequired === 'true' ? 'Rx' : 'OTC'
      );
    }

    const discountPercent = mrp > 0 ? Math.max(0, Math.round(((mrp - sellingPrice) / mrp) * 100)) : 0;

    const med = await Medicine.create({
      name: body.name,
      genericName: body.genericName,
      brandName: body.brandName,
      category: body.category,
      image: imageUrl,
      manufacturer: body.manufacturer,
      batchNumber: body.batchNumber,
      manufacturingDate: body.manufacturingDate,
      expiryDate: body.expiryDate,
      mrp,
      sellingPrice,
      discountPercent,
      gstPercent: Number(body.gstPercent ?? 12),
      availableStock: 0,
      minStockLevel: Number(body.minStockLevel ?? 10),
      prescriptionRequired: body.prescriptionRequired === true || body.prescriptionRequired === 'true',
      description: body.description || '',
      dosageForm: body.dosageForm || 'Tablet',
      packSize: body.packSize || '10 Units',
      isFeatured: body.isFeatured === true || body.isFeatured === 'true',
      isActive: true,
    });

    const initialQty = Number(body.availableStock || 0);
    if (initialQty > 0) {
      await addBatchStock({
        medicineId: med._id,
        batchNumber: body.batchNumber,
        manufacturingDate: body.manufacturingDate,
        expiryDate: body.expiryDate,
        quantity: initialQty,
        mrp,
        sellingPrice,
        referenceType: 'MANUAL',
        reason: 'Initial medicine creation stock',
        userId: req.user._id,
      });
    }

    const finalMed = await Medicine.findById(med._id).populate('category', 'name slug');
    await logAudit({
      req,
      action: 'CREATE_MEDICINE',
      entity: 'Medicine',
      entityId: med._id,
      details: { name: med.name, batchNumber: med.batchNumber, stock: initialQty },
    });

    res.status(201).json({ success: true, message: 'Medicine added successfully.', medicine: finalMed });
  } catch (err) {
    next(err);
  }
};

exports.updateMedicine = async (req, res, next) => {
  try {
    const existing = await Medicine.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }

    const body = req.body;
    const updates = {};
    const editableFields = [
      'name',
      'genericName',
      'brandName',
      'category',
      'manufacturer',
      'batchNumber',
      'manufacturingDate',
      'expiryDate',
      'description',
      'dosageForm',
      'packSize',
    ];
    for (const f of editableFields) {
      if (body[f] !== undefined) updates[f] = body[f];
    }

    if (body.mrp !== undefined) updates.mrp = Number(body.mrp);
    if (body.sellingPrice !== undefined) updates.sellingPrice = Number(body.sellingPrice);
    if (body.gstPercent !== undefined) updates.gstPercent = Number(body.gstPercent);
    if (body.minStockLevel !== undefined) updates.minStockLevel = Number(body.minStockLevel);
    if (body.prescriptionRequired !== undefined) {
      updates.prescriptionRequired = body.prescriptionRequired === true || body.prescriptionRequired === 'true';
    }
    if (body.isFeatured !== undefined) {
      updates.isFeatured = body.isFeatured === true || body.isFeatured === 'true';
    }
    if (body.isActive !== undefined) {
      updates.isActive = body.isActive === true || body.isActive === 'true';
    }

    const nextMrp = updates.mrp ?? existing.mrp;
    const nextSelling = updates.sellingPrice ?? existing.sellingPrice;
    if (nextSelling > nextMrp) {
      return res.status(400).json({ success: false, message: 'Selling price cannot exceed MRP.' });
    }
    updates.discountPercent = nextMrp > 0 ? Math.max(0, Math.round(((nextMrp - nextSelling) / nextMrp) * 100)) : 0;

    if (req.file) {
      updates.image = await storeUploadedFile(req.file, 'medicines');
    } else if (body.image !== undefined) {
      updates.image = body.image;
    }

    await Medicine.findByIdAndUpdate(existing._id, updates, { new: true });

    // If admin explicitly adjusted stock on primary batch
    if (body.availableStock !== undefined) {
      const targetQty = Number(body.availableStock);
      const batchNo = updates.batchNumber || existing.batchNumber;
      const batch = await MedicineBatch.findOne({ medicine: String(existing._id), batchNumber: batchNo });
      if (batch) {
        await MedicineBatch.findByIdAndUpdate(batch._id, {
          quantityAvailable: Math.max(0, targetQty),
          mrp: nextMrp,
          sellingPrice: nextSelling,
          expiryDate: updates.expiryDate || batch.expiryDate,
          manufacturingDate: updates.manufacturingDate || batch.manufacturingDate,
        });
      } else if (targetQty > 0) {
        await addBatchStock({
          medicineId: existing._id,
          batchNumber: batchNo,
          manufacturingDate: updates.manufacturingDate || existing.manufacturingDate,
          expiryDate: updates.expiryDate || existing.expiryDate,
          quantity: targetQty,
          mrp: nextMrp,
          sellingPrice: nextSelling,
          reason: 'Updated via Medicine Edit',
          userId: req.user._id,
        });
      }
      await syncMedicineFromBatches(existing._id);
    }

    const refreshed = await Medicine.findById(existing._id).populate('category', 'name slug');
    await logAudit({
      req,
      action: 'UPDATE_MEDICINE',
      entity: 'Medicine',
      entityId: existing._id,
      details: { name: refreshed.name },
    });

    res.json({ success: true, message: 'Medicine updated.', medicine: refreshed });
  } catch (err) {
    next(err);
  }
};

exports.deleteMedicine = async (req, res, next) => {
  try {
    const med = await Medicine.findById(req.params.id);
    if (!med) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }
    await MedicineBatch.deleteMany({ medicine: String(med._id) });
    await Medicine.findByIdAndDelete(med._id);
    await logAudit({
      req,
      action: 'DELETE_MEDICINE',
      entity: 'Medicine',
      entityId: med._id,
      details: { name: med.name },
    });
    res.json({ success: true, message: 'Medicine deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
