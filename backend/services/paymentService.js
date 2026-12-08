const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');

const isRazorpayConfigured = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

const razorpayClient = isRazorpayConfigured
  ? new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    })
  : null;

async function createGatewayOrder({ amountInRupees, receipt, notes = {} }) {
  const amountPaise = Math.round(Number(amountInRupees) * 100);
  if (razorpayClient) {
    const order = await razorpayClient.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      gateway: 'razorpay',
      keyId: env.RAZORPAY_KEY_ID,
      gatewayOrderId: order.id,
      amount: amountPaise,
      currency: order.currency,
      isSimulated: false,
    };
  }

  return {
    gateway: 'razorpay_sandbox',
    keyId: 'rzp_test_medcare_demo',
    gatewayOrderId: `order_sim_${crypto.randomBytes(6).toString('hex')}`,
    amount: amountPaise,
    currency: 'INR',
    isSimulated: true,
  };
}

function verifyPaymentSignature({ gatewayOrderId, gatewayPaymentId, gatewaySignature, isSimulated = false }) {
  if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) return false;
  const secret = isSimulated && !isRazorpayConfigured ? 'medcare_sim_secret' : env.RAZORPAY_KEY_SECRET;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest('hex');
  return expected === gatewaySignature;
}

function generateSimulatedSignature(gatewayOrderId, gatewayPaymentId) {
  const secret = isRazorpayConfigured ? env.RAZORPAY_KEY_SECRET : 'medcare_sim_secret';
  return crypto
    .createHmac('sha256', secret)
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest('hex');
}

function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!signatureHeader || !env.RAZORPAY_WEBHOOK_SECRET) return false;
  const payload = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');
  return expected === signatureHeader;
}

module.exports = {
  isRazorpayConfigured,
  createGatewayOrder,
  verifyPaymentSignature,
  generateSimulatedSignature,
  verifyWebhookSignature,
};
