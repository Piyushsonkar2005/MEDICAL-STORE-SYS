const Address = require('../models/Address');
const { isValidIndianPhone, isValidPinCode } = require('../middleware/validate');

exports.listAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.find({ user: String(req.user._id) }).sort({
      isDefault: -1,
      createdAt: -1,
    });
    res.json({ success: true, addresses });
  } catch (err) {
    next(err);
  }
};

exports.createAddress = async (req, res, next) => {
  try {
    const { label = 'Home', fullName, mobile, addressLine, city, state, pinCode, isDefault = false } = req.body;
    if (!fullName || !mobile || !addressLine || !city || !state || !pinCode) {
      return res.status(400).json({ success: false, message: 'All address fields are required.' });
    }
    if (!isValidIndianPhone(mobile)) {
      return res.status(400).json({ success: false, message: 'Invalid 10-digit Indian mobile number.' });
    }
    if (!isValidPinCode(pinCode)) {
      return res.status(400).json({ success: false, message: 'PIN code must be 6 digits.' });
    }

    if (isDefault) {
      await Address.updateMany({ user: String(req.user._id) }, { isDefault: false });
    }

    const address = await Address.create({
      user: req.user._id,
      label,
      fullName,
      mobile: String(mobile).replace(/\D/g, '').slice(-10),
      addressLine,
      city,
      state,
      pinCode,
      isDefault: Boolean(isDefault),
    });

    res.status(201).json({ success: true, message: 'Address saved.', address });
  } catch (err) {
    next(err);
  }
};

exports.updateAddress = async (req, res, next) => {
  try {
    const existing = await Address.findOne({ _id: req.params.id, user: String(req.user._id) });
    if (!existing) return res.status(404).json({ success: false, message: 'Address not found.' });

    if (req.body.isDefault) {
      await Address.updateMany({ user: String(req.user._id) }, { isDefault: false });
    }
    const updated = await Address.findByIdAndUpdate(existing._id, req.body, { new: true });
    res.json({ success: true, message: 'Address updated.', address: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteAddress = async (req, res, next) => {
  try {
    const deleted = await Address.deleteOne({ _id: req.params.id, user: String(req.user._id) });
    if (!deleted.deletedCount) return res.status(404).json({ success: false, message: 'Address not found.' });
    res.json({ success: true, message: 'Address deleted.' });
  } catch (err) {
    next(err);
  }
};
