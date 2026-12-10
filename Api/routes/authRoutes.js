const express = require('express');
const {
	sendEmailOtpCode,
	sendAuthorEmailOtpCode,
	sendVendorEmailOtpCode,
	verifyEmailOtpCode,
	sendProfileEmailOtpCode,
	verifyProfileEmailOtpCode,
	sendResetEmailOtpCode,
	verifyResetEmailOtpCode,
	sendResetPhoneOtpCode,
	verifyResetPhoneOtpCode,
	resetPassword,
	sendPhoneOtpCode,
	verifyPhoneOtpCode,
	checkUsernameAvailability,
	registerUser,
	loginUser,
	getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const rateLimit = require('express-rate-limit');

const router = express.Router();
const loginRateLimit = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 20,
	standardHeaders: true,
	legacyHeaders: false,
	message: { success: false, message: 'Too many login attempts from this network. Please try again later.' },
});

router.post('/send-email-otp', sendEmailOtpCode);
router.post('/send-author-email-otp', sendAuthorEmailOtpCode);
router.post('/send-vendor-email-otp', sendVendorEmailOtpCode);
router.post('/verify-email-otp', verifyEmailOtpCode);
router.post('/profile/email-otp', protect, sendProfileEmailOtpCode);
router.post('/profile/email-otp/verify', protect, verifyProfileEmailOtpCode);
router.post('/send-reset-email-otp', sendResetEmailOtpCode);
router.post('/verify-reset-email-otp', verifyResetEmailOtpCode);
router.post('/send-reset-phone-otp', sendResetPhoneOtpCode);
router.post('/verify-reset-phone-otp', verifyResetPhoneOtpCode);
router.post('/reset-password', resetPassword);
router.post('/send-phone-otp', sendPhoneOtpCode);
router.post('/verify-phone-otp', verifyPhoneOtpCode);
router.post('/check-username', checkUsernameAvailability);
router.post('/register', registerUser);
router.post('/login', loginRateLimit, loginUser);
router.get('/me', protect, getMe);

module.exports = router;
