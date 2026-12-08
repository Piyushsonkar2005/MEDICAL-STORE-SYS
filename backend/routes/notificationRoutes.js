const router = require('express').Router();
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', notificationController.listNotifications);
router.put('/:id/read', notificationController.markRead);

module.exports = router;
