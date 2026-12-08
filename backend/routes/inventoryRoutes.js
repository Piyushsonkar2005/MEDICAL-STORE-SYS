const router = require('express').Router();
const inventoryController = require('../controllers/inventoryController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('ADMIN'));
router.get('/', inventoryController.getInventoryOverview);
router.post('/stock-in', inventoryController.stockIn);
router.put('/batches/:batchId/write-off', inventoryController.writeOffExpiredBatch);

module.exports = router;
