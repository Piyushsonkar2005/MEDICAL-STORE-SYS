const router = require('express').Router();
const adminController = require('../controllers/adminController');
const { authenticate, requireRole } = require('../middleware/auth');
const { uploadStoreLogo } = require('../middleware/upload');

router.get('/store-settings/public', adminController.getPublicStoreSettings);

router.use(authenticate, requireRole('ADMIN'));
router.get('/dashboard', adminController.getDashboardStats);
router.get('/settings', adminController.getPublicStoreSettings);
router.put('/settings', uploadStoreLogo.single('storeLogo'), adminController.updateStoreSettings);
router.get('/audit-logs', adminController.getAuditLogs);

module.exports = router;
