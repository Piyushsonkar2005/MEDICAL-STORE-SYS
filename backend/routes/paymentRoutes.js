const router = require('express').Router();
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');

router.post('/webhook', paymentController.razorpayWebhook);
router.post('/verify', authenticate, paymentController.verifyPayment);
router.post('/sandbox-complete', authenticate, paymentController.completeSandboxPayment);

module.exports = router;
