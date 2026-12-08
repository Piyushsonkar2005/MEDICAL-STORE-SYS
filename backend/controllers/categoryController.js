const Category = require('../models/Category');
const Medicine = require('../models/Medicine');
const { storeUploadedFile } = require('../services/cloudinaryService');
const { logAudit } = require('../services/auditService');
const { makeMedSvgDataUri } = require('../services/seedService');

function toSlug(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

exports.listCategories = async (_req, res, next) => {
  try {
    const categories = await Category.find({}).sort({ displayOrder: 1, name: 1 });
    const meds = await Medicine.find({ isActive: true });
    const counts = {};
    for (const m of meds) {
      const id = String(m.category);
      counts[id] = (counts[id] || 0) + 1;
    }
    const enriched = categories.map((c) => ({
      ...c,
      medicineCount: counts[String(c._id)] || 0,
    }));
    res.json({ success: true, categories: enriched });
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description = '', displayOrder = 0 } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Category name is required.' });

    const slug = toSlug(name);
    const image = req.file
      ? await storeUploadedFile(req.file, 'categories')
      : req.body.image || makeMedSvgDataUri(name, '#0877C9', 'CAT');

    const category = await Category.create({
      name: String(name).trim(),
      slug,
      description,
      image,
      displayOrder: Number(displayOrder) || 0,
    });

    await logAudit({
      req,
      action: 'CREATE_CATEGORY',
      entity: 'Category',
      entityId: category._id,
      details: { name: category.name },
    });

    res.status(201).json({ success: true, message: 'Category created.', category });
  } catch (err) {
    next(err);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const existing = await Category.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Category not found.' });

    const updates = {};
    if (req.body.name) {
      updates.name = String(req.body.name).trim();
      updates.slug = toSlug(req.body.name);
    }
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.displayOrder !== undefined) updates.displayOrder = Number(req.body.displayOrder);
    if (req.body.isActive !== undefined) updates.isActive = req.body.isActive === true || req.body.isActive === 'true';
    if (req.file) updates.image = await storeUploadedFile(req.file, 'categories');

    const category = await Category.findByIdAndUpdate(existing._id, updates, { new: true });
    await logAudit({
      req,
      action: 'UPDATE_CATEGORY',
      entity: 'Category',
      entityId: category._id,
      details: { name: category.name },
    });

    res.json({ success: true, message: 'Category updated.', category });
  } catch (err) {
    next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const used = await Medicine.countDocuments({ category: req.params.id });
    if (used > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category because ${used} medicine(s) are assigned to it.`,
      });
    }
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Category not found.' });
    await logAudit({
      req,
      action: 'DELETE_CATEGORY',
      entity: 'Category',
      entityId: deleted._id,
      details: { name: deleted.name },
    });
    res.json({ success: true, message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
};
