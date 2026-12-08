const { createModel } = require('./modelFactory');

const OrderItem = createModel('OrderItem', {
  order: { type: 'ObjectId', ref: 'Order', required: true },
  medicine: { type: 'ObjectId', ref: 'Medicine', required: true },
  medicineName: { type: String, required: true },
  brandName: { type: String, default: '' },
  image: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1 },
  mrp: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  gstPercent: { type: Number, default: 12, min: 0 },
  taxAmount: { type: Number, default: 0, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 },
  prescriptionRequired: { type: Boolean, default: false },
  batchAllocations: { type: Array, default: [] }, // [{ batchId, batchNumber, expiryDate, quantity }]
});

module.exports = OrderItem;
