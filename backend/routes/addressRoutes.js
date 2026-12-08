const router = require('express').Router();
const addressController = require('../controllers/addressController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', addressController.listAddresses);
router.post('/', addressController.createAddress);
router.put('/:id', addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);

module.exports = router;
