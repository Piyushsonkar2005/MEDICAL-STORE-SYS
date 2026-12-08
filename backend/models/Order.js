const { createModel } = require('./modelFactory');

const Order = createModel(
  'Order',
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: 'ObjectId', ref: 'User', required: true },
    customerDetails: {
      type: Object,
      required: true,
    }, // { name, mobile, email, addressLine, city, state, pinCode }
    itemsCount: { type: Number, default: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    deliveryCharge: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['COD', 'UPI', 'CARD', 'RAZORPAY'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
    },
    orderStatus: {
      type: String,
      enum: [
        'Pending',
        'Confirmed',
        'Processing',
        'Shipped',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
        'Refunded',
      ],
      default: 'Pending',
    },
    requiresPrescription: { type: Boolean, default: false },
    prescription: { type: 'ObjectId', ref: 'Prescription', default: null },
    prescriptionStatus: {
      type: String,
      enum: ['NOT_REQUIRED', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'NOT_REQUIRED',
    },
    stockDeducted: { type: Boolean, default: false },
    stockRestored: { type: Boolean, default: false },
    statusHistory: { type: Array, default: [] },
    cancellationReason: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  {
    indexes: [[{ user: 1, createdAt: -1 }]],
  }
);

module.exports = Order;
