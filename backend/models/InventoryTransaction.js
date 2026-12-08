const { createModel } = require('./modelFactory');

const InventoryTransaction = createModel('InventoryTransaction', {
  medicine: { type: 'ObjectId', ref: 'Medicine', required: true },
  batch: { type: 'ObjectId', ref: 'MedicineBatch', default: null },
  batchNumber: { type: String, default: '' },
  type: {
    type: String,
    enum: ['STOCK_IN', 'STOCK_OUT', 'RETURN_RESTORE', 'EXPIRED_WRITE_OFF', 'ADJUSTMENT'],
    required: true,
  },
  quantity: { type: Number, required: true },
  previousStock: { type: Number, required: true },
  newStock: { type: Number, required: true },
  referenceType: { type: String, default: 'MANUAL' }, // ORDER, PURCHASE, MANUAL, EXPIRY
  referenceId: { type: String, default: '' },
  reason: { type: String, default: '' },
  performedBy: { type: 'ObjectId', ref: 'User', default: null },
});

module.exports = InventoryTransaction;
