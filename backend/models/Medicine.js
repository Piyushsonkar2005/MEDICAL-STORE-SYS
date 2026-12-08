const { createModel } = require('./modelFactory');

const Medicine = createModel(
  'Medicine',
  {
    name: { type: String, required: true, trim: true },
    genericName: { type: String, required: true, trim: true },
    brandName: { type: String, required: true, trim: true },
    category: { type: 'ObjectId', ref: 'Category', required: true },
    image: { type: String, default: '' },
    manufacturer: { type: String, required: true, trim: true },
    batchNumber: { type: String, required: true, trim: true },
    manufacturingDate: { type: String, required: true },
    expiryDate: { type: String, required: true },
    mrp: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0 },
    gstPercent: { type: Number, default: 12, min: 0 },
    availableStock: { type: Number, default: 0, min: 0 },
    minStockLevel: { type: Number, default: 10, min: 0 },
    prescriptionRequired: { type: Boolean, default: false },
    description: { type: String, default: '' },
    dosageForm: { type: String, default: 'Pack' },
    packSize: { type: String, default: '10 Units' },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    soldCount: { type: Number, default: 0, min: 0 },
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
  },
  {
    indexes: [
      [{ name: 'text', genericName: 'text', brandName: 'text', manufacturer: 'text' }],
      [{ category: 1, isActive: 1 }],
    ],
  }
);

module.exports = Medicine;
