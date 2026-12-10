const assert = require('node:assert/strict');
const test = require('node:test');
const Community = require('../models/Community');
const communityChatNotifications = require('../services/communityChatNotifications');
const { sendCommunityMessage } = require('../controllers/communityController');

const communityId = '6aae493aa63a06f2f7dad59c';
const creatorId = '6aae493aa63a06f2f7dad59a';
const memberId = '6aae493aa63a06f2f7dad59b';

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const createCommunity = chatAccess => {
  const messages = [];
  messages.push = function push(message) {
    message._id = { toString: () => '6aae493aa63a06f2f7dad59d' };
    message.createdAt = new Date('2026-10-21T00:00:00.000Z');
    return Array.prototype.push.call(this, message);
  };
  return {
    _id: communityId,
    name: 'Book lovers',
    type: 'public',
    status: 'approved',
    chatAccess,
    creator: creatorId,
    members: [creatorId, memberId],
    chat: { status: 'approved', messages },
    save: async () => {},
    populate: async function populate() {
      return this;
    },
  };
};

test('community members can send messages when chat access is all members', async t => {
  const originalFindById = Community.findById;
  const community = createCommunity('all_members');
  Community.findById = async () => community;
  t.mock.method(communityChatNotifications, 'sendCommunityChatNotification', async () => ({
    status: 'sent',
    successCount: 0,
    failureCount: 0,
  }));

  try {
    const response = createResponse();
    await sendCommunityMessage({
      params: { id: communityId },
      body: { text: 'Hello everyone' },
      user: { id: memberId, role: 'customer' },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(community.chat.messages[0].text, 'Hello everyone');
  } finally {
    Community.findById = originalFindById;
  }
});

test('only the community creator can send when chat access is admin only', async () => {
  const originalFindById = Community.findById;
  const community = createCommunity('admin_only');
  Community.findById = async () => community;

  try {
    const response = createResponse();
    await sendCommunityMessage({
      params: { id: communityId },
      body: { text: 'Member message' },
      user: { id: memberId, role: 'customer' },
    }, response);

    assert.equal(response.statusCode, 403);
    assert.equal(response.body.message, 'Only the community admin can send messages');
    assert.equal(community.chat.messages.length, 0);
  } finally {
    Community.findById = originalFindById;
  }
});
