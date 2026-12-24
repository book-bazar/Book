const express = require('express');
const { getCustomerProfile, getUserCommunityPosts } = require('../controllers/customerController');
const {
  setAccountPrivacy,
  requestToFollow,
  getFollowRequests,
  reviewFollowRequest,
  unfollow,
} = require('../controllers/followController');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  createSupportTicket,
  getCustomerSupportTickets,
  getCustomerSupportTicketMessages,
  sendCustomerSupportTicketMessage,
  submitCustomerSupportForm,
} = require('../controllers/supportTicketController');

const router = express.Router();

router.post('/support-form', submitCustomerSupportForm);

router.post('/support-tickets', protect, authorize('customer'), createSupportTicket);
router.get('/support-tickets', protect, authorize('customer'), getCustomerSupportTickets);
router.get('/support-tickets/:id/messages', protect, authorize('customer'), getCustomerSupportTicketMessages);
router.post('/support-tickets/:id/messages', protect, authorize('customer'), sendCustomerSupportTicketMessage);
router.get('/profile', protect, authorize('customer', 'admin', 'author'), getCustomerProfile);
router.get('/users/:userId/community-posts', protect, authorize('customer', 'author'), getUserCommunityPosts);
router.patch('/profile/privacy', protect, authorize('customer', 'author'), setAccountPrivacy);
router.get('/follow-requests', protect, authorize('customer', 'author'), getFollowRequests);
router.patch('/follow-requests/:requestId', protect, authorize('customer', 'author'), reviewFollowRequest);
router.post('/:userId/follow', protect, authorize('customer', 'author'), requestToFollow);
router.delete('/:userId/follow', protect, authorize('customer', 'author'), unfollow);

module.exports = router;
