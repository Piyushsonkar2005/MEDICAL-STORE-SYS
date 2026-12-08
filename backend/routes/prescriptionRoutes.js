const router = require('express').Router();
const prescriptionController = require('../controllers/prescriptionController');
const { authenticate, requireRole } = require('../middleware/auth');
const { uploadPrescriptionFile } = require('../middleware/upload');

router.post(
  '/',
  authenticate,
  uploadPrescriptionFile.single('file'),
  prescriptionController.uploadPrescription
);
router.get('/', authenticate, prescriptionController.listPrescriptions);
router.put(
  '/:id/status',
  authenticate,
  requireRole('ADMIN'),
  prescriptionController.verifyPrescriptionStatus
);

module.exports = router;
