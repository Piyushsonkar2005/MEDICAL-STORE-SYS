const router = require('express').Router();
const customerController = require('../controllers/customerController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);
router.get('/', customerController.listComplaints);
router.post('/', customerController.createComplaint);
router.put('/:id', requireRole('ADMIN'), customerController.respondComplaint);

module.exports = router;
