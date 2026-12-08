const { createModel } = require('./modelFactory');

const Complaint = createModel('Complaint', {
  user: { type: 'ObjectId', ref: 'User', required: true },
  order: { type: 'ObjectId', ref: 'Order', default: null },
  subject: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    default: 'OPEN',
  },
  adminResponse: { type: String, default: '' },
  respondedBy: { type: 'ObjectId', ref: 'User', default: null },
  respondedAt: { type: String, default: null },
});

module.exports = Complaint;
