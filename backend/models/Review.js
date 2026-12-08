const { createModel } = require('./modelFactory');

const Review = createModel('Review', {
  medicine: { type: 'ObjectId', ref: 'Medicine', required: true },
  user: { type: 'ObjectId', ref: 'User', required: true },
  userName: { type: String, required: true },
  order: { type: 'ObjectId', ref: 'Order', required: true },
  rating: { type: Number, required: true, min: 1 },
  title: { type: String, default: '' },
  comment: { type: String, required: true, trim: true },
  isVerifiedPurchase: { type: Boolean, default: true },
});

module.exports = Review;
