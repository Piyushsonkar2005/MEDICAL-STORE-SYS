const { createModel } = require('./modelFactory');

const MedicineBatch = createModel(
  'MedicineBatch',
  {
    medicine: { type: 'ObjectId', ref: 'Medicine', required: true },
    batchNumber: { type: String, required: true, trim: true },
    manufacturingDate: { type: String, required: true },
    expiryDate: { type: String, required: true },
    quantityReceived: { type: Number, required: true, min: 0 },
    quantityAvailable: { type: Number, required: true, min: 0 },
    purchasePrice: { type: Number, default: 0, min: 0 },
    mrp: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    supplier: { type: 'ObjectId', ref: 'Supplier', default: null },
    status: { type: String, enum: ['ACTIVE', 'EXPIRED', 'DEPLETED'], default: 'ACTIVE' },
  },
  {
    indexes: [[{ medicine: 1, expiryDate: 1 }]],
  }
);

module.exports = MedicineBatch;
