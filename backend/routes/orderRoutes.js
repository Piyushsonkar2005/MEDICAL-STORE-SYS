const router = require('express').Router();
const orderController = require('../controllers/orderController');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/', authenticate, orderController.listOrders);
router.post('/', authenticate, orderController.placeOrder);
router.get('/:id', authenticate, orderController.getOrder);
router.get('/:id/invoice', authenticate, orderController.downloadInvoice);
router.put('/:id/status', authenticate, requireRole('ADMIN'), orderController.updateOrderStatus);
router.put('/:id/cancel', authenticate, orderController.cancelOrder);

module.exports = router;
