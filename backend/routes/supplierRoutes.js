const router = require('express').Router();
const supplierController = require('../controllers/supplierController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('ADMIN'));
router.get('/purchases/list', supplierController.listPurchases);
router.post('/purchases', supplierController.createPurchase);
router.put('/purchases/:id/pay', supplierController.recordSupplierPayment);

router.get('/', supplierController.listSuppliers);
router.post('/', supplierController.createSupplier);
router.put('/:id', supplierController.updateSupplier);
router.delete('/:id', supplierController.deleteSupplier);

module.exports = router;
