const router = require('express').Router();
const reviewController = require('../controllers/reviewController');
const { authenticate } = require('../middleware/auth');

router.get('/recent', reviewController.listRecentReviews);
router.get('/:medicineId', reviewController.listMedicineReviews);
router.post('/', authenticate, reviewController.createReview);

module.exports = router;
