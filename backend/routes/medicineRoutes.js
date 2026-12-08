const router = require('express').Router();
const medicineController = require('../controllers/medicineController');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { uploadMedicineImage } = require('../middleware/upload');

router.get('/', optionalAuth, medicineController.listMedicines);
router.get('/:id', optionalAuth, medicineController.getMedicine);
router.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  uploadMedicineImage.single('image'),
  medicineController.createMedicine
);
router.put(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  uploadMedicineImage.single('image'),
  medicineController.updateMedicine
);
router.delete('/:id', authenticate, requireRole('ADMIN'), medicineController.deleteMedicine);

module.exports = router;
