const { createModel } = require('./modelFactory');

const Cart = createModel(
  'Cart',
  {
    user: { type: 'ObjectId', ref: 'User', required: true, unique: true },
    items: { type: Array, default: [] }, // [{ _id, medicine, quantity, addedAt }]
  },
  {
    timestamps: true,
  }
);

module.exports = Cart;
