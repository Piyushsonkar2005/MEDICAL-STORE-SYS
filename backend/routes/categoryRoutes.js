const router = require('express').Router();
const categoryController = require('../controllers/categoryController');
const { authenticate, requireRole } = require('../middleware/auth');
const { uploadCategoryImage } = require('../middleware/upload');

router.get('/', categoryController.listCategories);
router.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  uploadCategoryImage.single('image'),
  categoryController.createCategory
);
router.put(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  uploadCategoryImage.single('image'),
  categoryController.updateCategory
);
router.delete('/:id', authenticate, requireRole('ADMIN'), categoryController.deleteCategory);

module.exports = router;
