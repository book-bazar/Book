const express = require('express');
const {
  getNotifications,
  markNotificationRead,
  registerFcmToken,
  unregisterFcmToken,
  sendPushNotification,
  getNotificationHistory,
  deleteNotification,
} = require('../controllers/notificationController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, getNotifications);
router.post('/register-token', protect, registerFcmToken);
router.delete('/register-token', protect, unregisterFcmToken);
router.put('/:id/read', protect, markNotificationRead);

// Admin notification routes
router.post('/send', protect, authorize('admin'), sendPushNotification);
router.get('/history', protect, getNotificationHistory);
router.delete('/:id', protect, deleteNotification);

module.exports = router;