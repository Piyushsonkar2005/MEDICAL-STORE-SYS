const { createModel } = require('./modelFactory');

const Wishlist = createModel(
  'Wishlist',
  {
    user: { type: 'ObjectId', ref: 'User', required: true, unique: true },
    medicines: [{ type: 'ObjectId', ref: 'Medicine' }],
  },
  {
    timestamps: true,
  }
);

module.exports = Wishlist;
