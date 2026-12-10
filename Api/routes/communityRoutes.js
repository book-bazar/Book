const express = require('express');
const {
  getCommunities,
  getCommunityById,
  getCommunityChatDetails,
  createCommunity,
  joinCommunity,
  requestToJoinCommunity,
  getCommunityJoinRequests,
  reviewCommunityJoinRequest,
  inviteCommunityMember,
  getMyCommunityInvitations,
  respondToCommunityInvitation,
  createPost,
  getPosts,
  setPostLike,
  addPostComment,
  getCommunityMessages,
  sendCommunityMessage,
} = require('../controllers/communityController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const { uploadCommunityPhoto } = require('../middleware/communityUpload');

const router = express.Router();

router.get('/invitations/me', protect, getMyCommunityInvitations);
router.get('/', optionalAuth, getCommunities);
router.get('/:id', optionalAuth, getCommunityById);
router.get('/:id/chat/details', protect, getCommunityChatDetails);
router.post('/', protect, authorize('customer', 'admin', 'author'), uploadCommunityPhoto, createCommunity);
router.post('/:id/join', protect, joinCommunity);
router.post('/:id/join-requests', protect, requestToJoinCommunity);
router.get('/:id/join-requests', protect, getCommunityJoinRequests);
router.patch('/:id/join-requests/:requestId', protect, reviewCommunityJoinRequest);
router.post('/:id/invitations', protect, inviteCommunityMember);
router.patch('/:id/invitations/:response', protect, respondToCommunityInvitation);
router.get('/:id/posts', optionalAuth, getPosts);
router.post('/:id/posts', protect, authorize('customer', 'admin', 'author'), createPost);
router.put('/:id/posts/:postId/like', protect, authorize('customer', 'admin', 'author'), setPostLike);
router.post('/:id/posts/:postId/comments', protect, authorize('customer', 'admin', 'author'), addPostComment);
router.get('/:id/chat/messages', protect, getCommunityMessages);
router.post('/:id/chat/messages', protect, authorize('customer', 'admin', 'author'), sendCommunityMessage);

module.exports = router;
