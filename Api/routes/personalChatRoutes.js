const express = require('express');
const {
  searchUsers,
  getPersonalChats,
  getPersonalMessages,
  sendPersonalMessage,
  getPersonalChatRequests,
  respondToPersonalChatRequest,
} = require('../controllers/personalChatController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/users', searchUsers);
router.get('/requests', getPersonalChatRequests);
router.patch('/requests/:requestId', respondToPersonalChatRequest);
router.get('/', getPersonalChats);
router.get('/:userId/messages', getPersonalMessages);
router.post('/:userId/messages', sendPersonalMessage);

module.exports = router;
