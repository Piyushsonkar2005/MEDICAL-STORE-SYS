const { createModel } = require('./modelFactory');

const Payment = createModel('Payment', {
  order: { type: 'ObjectId', ref: 'Order', required: true },
  user: { type: 'ObjectId', ref: 'User', required: true },
  method: { type: String, enum: ['COD', 'UPI', 'CARD', 'RAZORPAY'], required: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  status: {
    type: String,
    enum: ['PENDING', 'CREATED', 'PAID', 'FAILED', 'REFUNDED'],
    default: 'PENDING',
  },
  gatewayOrderId: { type: String, default: '' },
  gatewayPaymentId: { type: String, default: '' },
  gatewaySignature: { type: String, default: '' },
  webhookVerified: { type: Boolean, default: false },
  paidAt: { type: String, default: null },
  refundId: { type: String, default: '' },
  refundedAt: { type: String, default: null },
  metadata: { type: Object, default: {} },
});

module.exports = Payment;
