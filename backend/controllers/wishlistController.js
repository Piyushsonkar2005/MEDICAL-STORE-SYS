const Wishlist = require('../models/Wishlist');
const Medicine = require('../models/Medicine');

async function getHydratedWishlist(userId) {
  let wl = await Wishlist.findOne({ user: String(userId) });
  if (!wl) wl = await Wishlist.create({ user: userId, medicines: [] });
  const meds = [];
  for (const medId of wl.medicines || []) {
    const m = await Medicine.findById(medId).populate('category', 'name slug');
    if (m) meds.push(m);
  }
  return meds;
}

exports.getWishlist = async (req, res, next) => {
  try {
    const items = await getHydratedWishlist(req.user._id);
    res.json({ success: true, items });
  } catch (err) {
    next(err);
  }
};

exports.toggleWishlist = async (req, res, next) => {
  try {
    const { medicineId } = req.body;
    if (!medicineId) return res.status(400).json({ success: false, message: 'medicineId is required.' });
    const med = await Medicine.findById(medicineId);
    if (!med) return res.status(404).json({ success: false, message: 'Medicine not found.' });

    let wl = await Wishlist.findOne({ user: String(req.user._id) });
    if (!wl) wl = await Wishlist.create({ user: req.user._id, medicines: [] });

    const list = (wl.medicines || []).map(String);
    const exists = list.includes(String(medicineId));
    const nextList = exists
      ? list.filter((id) => id !== String(medicineId))
      : [...list, String(medicineId)];

    await Wishlist.findByIdAndUpdate(wl._id, { medicines: nextList });
    const items = await getHydratedWishlist(req.user._id);
    res.json({
      success: true,
      added: !exists,
      message: exists ? 'Removed from wishlist.' : 'Saved to wishlist.',
      items,
    });
  } catch (err) {
    next(err);
  }
};

exports.removeFromWishlist = async (req, res, next) => {
  try {
    const wl = await Wishlist.findOne({ user: String(req.user._id) });
    if (wl) {
      const nextList = (wl.medicines || []).map(String).filter((id) => id !== String(req.params.medicineId));
      await Wishlist.findByIdAndUpdate(wl._id, { medicines: nextList });
    }
    const items = await getHydratedWishlist(req.user._id);
    res.json({ success: true, message: 'Removed from wishlist.', items });
  } catch (err) {
    next(err);
  }
};
