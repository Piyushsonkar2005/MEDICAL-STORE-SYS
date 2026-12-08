const crypto = require('crypto');
const Cart = require('../models/Cart');
const Medicine = require('../models/Medicine');
const StoreSetting = require('../models/StoreSetting');
const { isBatchExpired } = require('../services/inventoryService');

async function buildHydratedCart(userId) {
  let cart = await Cart.findOne({ user: String(userId) });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  const settings = (await StoreSetting.findOne({ key: 'default' })) || {};
  const deliveryFeeBase = Number(settings.deliveryCharge ?? 49);
  const freeThreshold = Number(settings.freeDeliveryThreshold ?? 499);

  const hydratedItems = [];
  let subtotal = 0;
  let mrpTotal = 0;
  let taxAmount = 0;
  let requiresPrescription = false;

  for (const item of cart.items || []) {
    const med = await Medicine.findById(item.medicine).populate('category', 'name');
    if (!med || !med.isActive) continue;

    const expired = med.availableStock <= 0 && isBatchExpired(med.expiryDate);
    const maxQty = expired ? 0 : Number(med.availableStock || 0);
    const qty = Math.min(Number(item.quantity || 1), Math.max(1, maxQty));
    const lineSelling = Number((med.sellingPrice * qty).toFixed(2));
    const lineMrp = Number((med.mrp * qty).toFixed(2));
    const gstPct = Number(med.gstPercent ?? 12);
    // Inclusive GST extraction
    const lineTax = Number((lineSelling - lineSelling / (1 + gstPct / 100)).toFixed(2));

    subtotal += lineSelling;
    mrpTotal += lineMrp;
    taxAmount += lineTax;
    if (med.prescriptionRequired) requiresPrescription = true;

    hydratedItems.push({
      _id: item._id,
      medicineId: med._id,
      medicine: med,
      quantity: qty,
      maxStock: maxQty,
      inStock: maxQty > 0 && !expired,
      lineTotal: lineSelling,
      lineMrp,
      lineTax,
    });
  }

  subtotal = Number(subtotal.toFixed(2));
  mrpTotal = Number(mrpTotal.toFixed(2));
  const discount = Number(Math.max(0, mrpTotal - subtotal).toFixed(2));
  const deliveryCharge = subtotal === 0 || subtotal >= freeThreshold ? 0 : deliveryFeeBase;
  const finalAmount = Number((subtotal + deliveryCharge).toFixed(2));

  return {
    cartId: cart._id,
    items: hydratedItems,
    summary: {
      itemsCount: hydratedItems.reduce((s, i) => s + i.quantity, 0),
      mrpTotal,
      subtotal,
      discount,
      taxAmount: Number(taxAmount.toFixed(2)),
      deliveryCharge,
      freeDeliveryThreshold: freeThreshold,
      finalAmount,
      requiresPrescription,
    },
  };
}

exports.getCart = async (req, res, next) => {
  try {
    const data = await buildHydratedCart(req.user._id);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
};

exports.addToCart = async (req, res, next) => {
  try {
    const { medicineId, quantity = 1 } = req.body;
    const qty = Math.max(1, Number(quantity) || 1);

    const med = await Medicine.findById(medicineId);
    if (!med || !med.isActive) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }
    if (med.availableStock <= 0 || isBatchExpired(med.expiryDate)) {
      return res.status(400).json({
        success: false,
        message: 'This medicine is out of stock or expired and cannot be added to cart.',
      });
    }

    let cart = await Cart.findOne({ user: String(req.user._id) });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    const items = [...(cart.items || [])];
    const idx = items.findIndex((i) => String(i.medicine) === String(medicineId));
    const existingQty = idx >= 0 ? Number(items[idx].quantity) : 0;
    const targetQty = existingQty + qty;

    if (targetQty > med.availableStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${med.availableStock} unit(s) available in stock for ${med.name}.`,
      });
    }

    if (idx >= 0) {
      items[idx] = { ...items[idx], quantity: targetQty };
    } else {
      items.push({
        _id: crypto.randomBytes(8).toString('hex'),
        medicine: String(med._id),
        quantity: qty,
        addedAt: new Date().toISOString(),
      });
    }

    await Cart.findByIdAndUpdate(cart._id, { items });
    const data = await buildHydratedCart(req.user._id);
    res.json({ success: true, message: `${med.name} added to cart.`, ...data });
  } catch (err) {
    next(err);
  }
};

exports.updateCartItem = async (req, res, next) => {
  try {
    const itemIdOrMedId = req.params.id;
    const qty = Number(req.body.quantity);
    if (!Number.isFinite(qty) || qty < 1) {
      return res.status(400).json({ success: false, message: 'Quantity must be at least 1.' });
    }

    const cart = await Cart.findOne({ user: String(req.user._id) });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found.' });

    const items = [...(cart.items || [])];
    const idx = items.findIndex(
      (i) => String(i._id) === String(itemIdOrMedId) || String(i.medicine) === String(itemIdOrMedId)
    );
    if (idx === -1) return res.status(404).json({ success: false, message: 'Cart item not found.' });

    const med = await Medicine.findById(items[idx].medicine);
    if (!med || med.availableStock <= 0) {
      return res.status(400).json({ success: false, message: 'Medicine is out of stock.' });
    }
    if (qty > med.availableStock) {
      return res.status(400).json({
        success: false,
        message: `Maximum available stock for ${med.name} is ${med.availableStock}.`,
      });
    }

    items[idx] = { ...items[idx], quantity: qty };
    await Cart.findByIdAndUpdate(cart._id, { items });
    const data = await buildHydratedCart(req.user._id);
    res.json({ success: true, message: 'Cart updated.', ...data });
  } catch (err) {
    next(err);
  }
};

exports.removeCartItem = async (req, res, next) => {
  try {
    const itemIdOrMedId = req.params.id;
    const cart = await Cart.findOne({ user: String(req.user._id) });
    if (!cart) return res.json({ success: true, items: [] });

    const nextItems = (cart.items || []).filter(
      (i) => String(i._id) !== String(itemIdOrMedId) && String(i.medicine) !== String(itemIdOrMedId)
    );
    await Cart.findByIdAndUpdate(cart._id, { items: nextItems });
    const data = await buildHydratedCart(req.user._id);
    res.json({ success: true, message: 'Item removed from cart.', ...data });
  } catch (err) {
    next(err);
  }
};

exports.clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: String(req.user._id) });
    if (cart) await Cart.findByIdAndUpdate(cart._id, { items: [] });
    const data = await buildHydratedCart(req.user._id);
    res.json({ success: true, message: 'Cart cleared.', ...data });
  } catch (err) {
    next(err);
  }
};

exports.buildHydratedCart = buildHydratedCart;
