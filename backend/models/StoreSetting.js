const { createModel } = require('./modelFactory');

const StoreSetting = createModel('StoreSetting', {
  key: { type: String, required: true, unique: true, default: 'default' },
  storeName: { type: String, default: 'MedCare Pharmacy & Wellness' },
  storeTagline: { type: String, default: 'Trusted Online Pharmacy & Healthcare Store' },
  storeLogo: { type: String, default: '' },
  storeAddress: { type: String, default: '24, MG Road, Indiranagar, Bengaluru, Karnataka 560038' },
  contactNumber: { type: String, default: '+91 80 4123 7890' },
  emailAddress: { type: String, default: 'care@medcare.in' },
  drugLicenseNumber: { type: String, default: 'KA-BLR-20B-21B-2026-00419' },
  gstNumber: { type: String, default: '29AABCM1234F1Z5' },
  defaultGstPercent: { type: Number, default: 12, min: 0 },
  deliveryCharge: { type: Number, default: 49, min: 0 },
  freeDeliveryThreshold: { type: Number, default: 499, min: 0 },
  codEnabled: { type: Boolean, default: true },
  upiEnabled: { type: Boolean, default: true },
  cardEnabled: { type: Boolean, default: true },
  razorpayEnabled: { type: Boolean, default: true },
  pharmacistName: { type: String, default: 'Dr. Aarav Sharma (Reg. Pharm #KA-99412)' },
});

module.exports = StoreSetting;
