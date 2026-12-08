const Review = require('../models/Review');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Medicine = require('../models/Medicine');

exports.listMedicineReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ medicine: String(req.params.medicineId) }).sort({
      createdAt: -1,
    });
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
};

exports.createReview = async (req, res, next) => {
  try {
    const { medicineId, rating, title = '', comment } = req.body;
    const numericRating = Number(rating);
    if (!medicineId || !comment || !Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Medicine ID, rating (1-5), and review comment are required.',
      });
    }

    // Only verified purchasers can submit product reviews
    const userOrders = await Order.find({
      user: String(req.user._id),
      orderStatus: { $in: ['Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'] },
    });
    const orderIds = userOrders.map((o) => String(o._id));

    let verifiedOrderId = null;
    for (const oid of orderIds) {
      const matchItem = await OrderItem.findOne({ order: oid, medicine: String(medicineId) });
      if (matchItem) {
        verifiedOrderId = oid;
        break;
      }
    }

    if (!verifiedOrderId) {
      return res.status(403).json({
        success: false,
        message: 'Only verified purchasers of this medicine can submit a review.',
      });
    }

    const existingReview = await Review.findOne({
      user: String(req.user._id),
      medicine: String(medicineId),
    });
    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this medicine.',
      });
    }

    const review = await Review.create({
      medicine: medicineId,
      user: req.user._id,
      userName: req.user.name,
      order: verifiedOrderId,
      rating: numericRating,
      title: String(title).trim(),
      comment: String(comment).trim(),
      isVerifiedPurchase: true,
    });

    const allReviews = await Review.find({ medicine: String(medicineId) });
    const avg =
      allReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / Math.max(1, allReviews.length);
    await Medicine.findByIdAndUpdate(medicineId, {
      averageRating: Number(avg.toFixed(1)),
      reviewCount: allReviews.length,
    });

    res.status(201).json({ success: true, message: 'Thank you for your verified review!', review });
  } catch (err) {
    next(err);
  }
};

exports.listRecentReviews = async (_req, res, next) => {
  try {
    const reviews = await Review.find({})
      .populate('medicine', 'name brandName')
      .sort({ createdAt: -1 })
      .limit(8);
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
};
