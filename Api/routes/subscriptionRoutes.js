const express = require('express');
const { getPlans, createSubscription, getCustomerSubscription, updateCustomerSubscriptionBooks } = require('../controllers/subscriptionController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/plans', getPlans);
router.post('/subscribe', protect, authorize('customer'), createSubscription);
router.put('/my-subscription/books', protect, authorize('customer'), updateCustomerSubscriptionBooks);
router.get('/my-subscription', protect, authorize('customer'), getCustomerSubscription);

module.exports = router;
