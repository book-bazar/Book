const express = require('express');
const { getBooks, createBook, updateBookStatus, batchUpdateBookStatus } = require('../controllers/bookController');
const { getAllCustomers } = require('../controllers/customerController');
const {
  getDiscountCodes,
  createDiscountCode,
  updateDiscountCode,
  deleteDiscountCode,
} = require('../controllers/discountCodeController');
const { getAdminUsers, createAdminUser } = require('../controllers/adminUserController');
const { getAllSubscriptions } = require('../controllers/subscriptionController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadBookFiles, uploadFields } = require('../middleware/bookUpload');
const {
  getAdminCommunities,
  getAdminCommunityMessages,
  sendAdminCommunityMessage,
  updateCommunityDetails,
  updateCommunityStatus,
} = require('../controllers/communityController');
const { uploadCommunityPhoto } = require('../middleware/communityUpload');
const {
  getAdminReviews,
  updateAdminReviewStatus,
  deleteAdminReview,
} = require('../controllers/reviewController');
const {
  getAdminSupportTickets,
  getAdminSupportTicketMessages,
  getSupportMailInbox,
  replySupportTicketByMail,
  sendAdminSupportTicketMessage,
  sendSupportMailReplyDirect,
  syncSupportMailInbox,
  updateAdminSupportTicket,
  deleteAdminSupportTicket,
} = require('../controllers/supportTicketController');

const router = express.Router();

router.get('/books', protect, authorize('admin'), getBooks);
router.post('/books', protect, authorize('admin'), uploadBookFiles.fields(uploadFields), createBook);
router.patch('/books/batch/status', protect, authorize('admin'), batchUpdateBookStatus);
router.patch('/books/:id', protect, authorize('admin'), updateBookStatus);

router.get('/customers', protect, authorize('admin'), getAllCustomers);
router.get('/subscriptions', protect, authorize('admin'), getAllSubscriptions);
router.get('/reviews', protect, authorize('admin'), getAdminReviews);
router.patch('/reviews/:id/status', protect, authorize('admin'), updateAdminReviewStatus);
router.delete('/reviews/:id', protect, authorize('admin'), deleteAdminReview);
router.get('/support-mail', protect, authorize('admin'), getSupportMailInbox);
router.post('/support-mail/reply', protect, authorize('admin'), sendSupportMailReplyDirect);
router.get('/support-tickets', protect, authorize('admin'), getAdminSupportTickets);
router.post('/support-tickets/sync-mail', protect, authorize('admin'), syncSupportMailInbox);
router.get('/support-tickets/:id/messages', protect, authorize('admin'), getAdminSupportTicketMessages);
router.post('/support-tickets/:id/messages', protect, authorize('admin'), sendAdminSupportTicketMessage);
router.post('/support-tickets/:id/reply-mail', protect, authorize('admin'), replySupportTicketByMail);
router.patch('/support-tickets/:id', protect, authorize('admin'), updateAdminSupportTicket);
router.delete('/support-tickets/:id', protect, authorize('admin'), deleteAdminSupportTicket);
router.get('/communities', protect, authorize('admin'), getAdminCommunities);
router.get('/communities/:id/chat/messages', protect, authorize('admin'), getAdminCommunityMessages);
router.post('/communities/:id/chat/messages', protect, authorize('admin'), sendAdminCommunityMessage);
router.patch('/communities/:id', protect, authorize('admin'), uploadCommunityPhoto, updateCommunityDetails);
router.patch('/communities/:id/status', protect, authorize('admin'), updateCommunityStatus);
router.get('/discount-codes', protect, authorize('admin'), getDiscountCodes);
router.post('/discount-codes', protect, authorize('admin'), createDiscountCode);
router.put('/discount-codes/:id', protect, authorize('admin'), updateDiscountCode);
router.delete('/discount-codes/:id', protect, authorize('admin'), deleteDiscountCode);
router.get('/users', protect, authorize('admin'), getAdminUsers);
router.post('/users', protect, authorize('admin'), createAdminUser);

module.exports = router;
