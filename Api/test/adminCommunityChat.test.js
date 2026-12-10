const assert = require('node:assert/strict');
const test = require('node:test');
const Admin = require('../models/Admin');
const Community = require('../models/Community');
const communityChatNotifications = require('../services/communityChatNotifications');
const {
  getCommunityMessages,
  sendAdminCommunityMessage,
} = require('../controllers/communityController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const communityId = '6aae493aa63a06f2f7dad59c';
const adminId = '6aae493aa63a06f2f7dad59a';

test('admin community chat sends a priority-marked message and notifies members', async t => {
  const originalCommunityFindById = Community.findById;
  const originalAdminFindById = Admin.findById;
  const notify = t.mock.method(communityChatNotifications, 'sendCommunityChatNotification', async () => ({
    status: 'sent',
    successCount: 1,
    failureCount: 0,
  }));
  const chatMessages = [];
  chatMessages.push = function push(message) {
    message._id = { toString: () => '6aae493aa63a06f2f7dad59d' };
    message.createdAt = new Date('2026-10-14T00:00:00.000Z');
    return Array.prototype.push.call(this, message);
  };
  const community = {
    _id: communityId,
    name: 'Book lovers',
    status: 'approved',
    creator: '6aae493aa63a06f2f7dad59b',
    members: ['6aae493aa63a06f2f7dad59b'],
    chat: { status: 'approved', messages: chatMessages },
    save: async function save() {},
  };
  Community.findById = async () => community;
  Admin.findById = () => ({
    select: async () => ({ _id: adminId, name: 'BookBazar Admin' }),
  });

  try {
    const response = createResponse();
    await sendAdminCommunityMessage({
      params: { id: communityId },
      body: { text: 'Please review this important update.' },
      user: { id: adminId, role: 'admin' },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.senderRole, 'admin');
    assert.equal(response.body.data.senderName, 'BookBazar Admin');
    assert.equal(response.body.data.text, 'Please review this important update.');
    assert.equal(community.chat.messages.length, 1);
    assert.equal(community.chat.messages[0].senderId, adminId);
    assert.equal(community.chat.messages[0].senderRole, 'admin');
    assert.equal(notify.mock.callCount(), 1);
    assert.equal(notify.mock.calls[0].arguments[0].senderRole, 'admin');
  } finally {
    Community.findById = originalCommunityFindById;
    Admin.findById = originalAdminFindById;
  }
});

test('community chat marks legacy messages from admin accounts as priority', async () => {
  const originalCommunityFindById = Community.findById;
  const originalCommunityUpdateOne = Community.updateOne;
  const originalAdminFind = Admin.find;
  const message = {
    _id: '6aae493aa63a06f2f7dad59d',
    author: adminId,
    text: 'Important update',
    createdAt: new Date('2026-10-14T00:00:00.000Z'),
  };
  const community = {
    _id: communityId,
    type: 'public',
    status: 'approved',
    chat: { status: 'approved', messages: [message] },
    populate: async () => community,
  };
  Community.findById = () => community;
  Community.updateOne = async () => ({ acknowledged: true });
  Admin.find = () => ({
    select: () => ({
      lean: async () => [{ _id: adminId, name: 'BookBazar Admin' }],
    }),
  });

  try {
    const response = createResponse();
    await getCommunityMessages({
      params: { id: communityId },
      user: { id: '6aae493aa63a06f2f7dad59b' },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data[0].senderRole, 'admin');
    assert.equal(response.body.data[0].senderName, 'BookBazar Admin');
    assert.equal(response.body.data[0].senderId, adminId);
  } finally {
    Community.findById = originalCommunityFindById;
    Community.updateOne = originalCommunityUpdateOne;
    Admin.find = originalAdminFind;
  }
});

test('admin community chat rejects empty and oversized messages', async () => {
  const response = createResponse();
  await sendAdminCommunityMessage({
    params: { id: communityId },
    body: { text: '   ' },
    user: { id: adminId, role: 'admin' },
  }, response);

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, 'A message is required');

  const oversizedResponse = createResponse();
  await sendAdminCommunityMessage({
    params: { id: communityId },
    body: { text: 'a'.repeat(2001) },
    user: { id: adminId, role: 'admin' },
  }, oversizedResponse);

  assert.equal(oversizedResponse.statusCode, 400);
  assert.equal(oversizedResponse.body.message, 'Messages must be 2000 characters or fewer');
});

test('admin cannot send chat messages to a community that is not approved', async () => {
  const originalCommunityFindById = Community.findById;
  const originalAdminFindById = Admin.findById;
  Community.findById = async () => ({
    _id: communityId,
    status: 'pending',
    chat: { status: 'pending', messages: [] },
  });
  Admin.findById = () => ({
    select: async () => ({ _id: adminId, name: 'BookBazar Admin' }),
  });

  try {
    const response = createResponse();
    await sendAdminCommunityMessage({
      params: { id: communityId },
      body: { text: 'Hello community' },
      user: { id: adminId, role: 'admin' },
    }, response);

    assert.equal(response.statusCode, 403);
    assert.equal(response.body.message, 'Approve the community before sending chat messages');
  } finally {
    Community.findById = originalCommunityFindById;
    Admin.findById = originalAdminFindById;
  }
});
