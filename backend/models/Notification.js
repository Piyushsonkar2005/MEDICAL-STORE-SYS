const { createModel } = require('./modelFactory');

const Notification = createModel('Notification', {
  user: { type: 'ObjectId', ref: 'User', default: null },
  targetRole: { type: String, enum: ['ADMIN', 'CUSTOMER', 'ALL'], default: 'CUSTOMER' },
  type: { type: String, default: 'INFO' }, // LOW_STOCK, OUT_OF_STOCK, EXPIRED, ORDER, PRESCRIPTION, SYSTEM
  title: { type: String, required: true },
  message: { type: String, required: true },
  link: { type: String, default: '' },
  isRead: { type: Boolean, default: false },
});

module.exports = Notification;
