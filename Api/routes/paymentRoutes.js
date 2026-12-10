const express = require('express');
const {
  createRazorpayOrder,
  verifyRazorpayPayment,
  getRazorpayKey,
  createPaymentIntent,
  confirmPayment,
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Current Razorpay flow.
router.get('/key', protect, getRazorpayKey);
router.post('/order', protect, createRazorpayOrder);
router.post('/verify', protect, verifyRazorpayPayment);

// Backward-compatible payment-intent flow.
router.post('/intent', protect, authorize('customer'), createPaymentIntent);
router.post('/verify/:paymentId', protect, authorize('customer'), confirmPayment);

module.exports = router;
