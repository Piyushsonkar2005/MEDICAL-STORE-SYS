const { createModel } = require('./modelFactory');

const Address = createModel('Address', {
  user: { type: 'ObjectId', ref: 'User', required: true },
  label: { type: String, default: 'Home' },
  fullName: { type: String, required: true, trim: true },
  mobile: { type: String, required: true, trim: true },
  addressLine: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  pinCode: { type: String, required: true, trim: true },
  isDefault: { type: Boolean, default: false },
});

module.exports = Address;
