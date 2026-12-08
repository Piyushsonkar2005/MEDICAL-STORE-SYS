const { createModel } = require('./modelFactory');

const Prescription = createModel('Prescription', {
  user: { type: 'ObjectId', ref: 'User', required: true },
  order: { type: 'ObjectId', ref: 'Order', default: null },
  patientName: { type: String, required: true, trim: true },
  doctorName: { type: String, default: '' },
  fileUrl: { type: String, required: true },
  fileName: { type: String, required: true },
  mimeType: { type: String, required: true },
  notes: { type: String, default: '' },
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING',
  },
  verifiedBy: { type: 'ObjectId', ref: 'User', default: null },
  verifiedAt: { type: String, default: null },
  rejectionReason: { type: String, default: '' },
});

module.exports = Prescription;
