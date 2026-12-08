const { createModel } = require('./modelFactory');

const Purchase = createModel('Purchase', {
  purchaseNumber: { type: String, required: true, unique: true },
  supplier: { type: 'ObjectId', ref: 'Supplier', required: true },
  items: { type: Array, default: [] }, // [{ medicine, medicineName, batchNumber, manufacturingDate, expiryDate, quantity, unitCost, mrp, sellingPrice, totalCost }]
  totalAmount: { type: Number, required: true, min: 0 },
  amountPaid: { type: Number, default: 0, min: 0 },
  paymentStatus: { type: String, enum: ['PAID', 'PARTIAL', 'PENDING'], default: 'PENDING' },
  invoiceRef: { type: String, default: '' },
  purchaseDate: { type: String, required: true },
  notes: { type: String, default: '' },
  createdBy: { type: 'ObjectId', ref: 'User', required: true },
});

module.exports = Purchase;
