const { createModel } = require('./modelFactory');

const Supplier = createModel('Supplier', {
  name: { type: String, required: true, trim: true },
  contactPerson: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  address: { type: String, required: true },
  gstNumber: { type: String, default: '' },
  drugLicenseNumber: { type: String, default: '' },
  totalPurchased: { type: Number, default: 0, min: 0 },
  totalPaid: { type: Number, default: 0, min: 0 },
  balanceDue: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
});

module.exports = Supplier;
