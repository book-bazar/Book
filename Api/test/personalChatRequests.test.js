const assert = require('node:assert/strict');
const test = require('node:test');
const PersonalConversation = require('../models/PersonalConversation');
const PersonalChatRequest = require('../models/PersonalChatRequest');
const User = require('../models/User');
const personalChatNotifications = require('../services/personalChatNotifications');

const originalSendRequestNotification = personalChatNotifications.sendPersonalChatRequestNotification;
const originalSendChatNotification = personalChatNotifications.sendPersonalChatNotification;
personalChatNotifications.sendPersonalChatRequestNotification = async () => ({
  status: 'sent',
  successCount: 1,
  failureCount: 0,
});
personalChatNotifications.sendPersonalChatNotification = async () => ({
  status: 'sent',
  successCount: 1,
  failureCount: 0,
});
delete require.cache[require.resolve('../controllers/personalChatController')];
const {
  getPersonalMessages,
  getPersonalChatRequests,
  respondToPersonalChatRequest,
  sendPersonalMessage,
} = require('../controllers/personalChatController');

const senderId = '6aae493aa63a06f2f7dad59a';
const recipientId = '6aae493aa63a06f2f7dad59b';
const requestId = '6aae493aa63a06f2f7dad59c';

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('first personal message is stored as a chat request, not an active conversation', async () => {
  const originals = {
    userExists: User.exists,
    userFindById: User.findById,
    conversationFindOne: PersonalConversation.findOne,
    conversationFindOneAndUpdate: PersonalConversation.findOneAndUpdate,
    requestFindOne: PersonalChatRequest.findOne,
    requestCreate: PersonalChatRequest.create,
  };
  let savedRequest;
  let createdRequestCount = 0;
  User.exists = async () => true;
  User.findById = () => ({ select: async () => ({ name: 'Reader One' }) });
  PersonalConversation.findOne = async () => null;
  PersonalConversation.findOneAndUpdate = async () => {
    throw new Error('A new contact must not create an active conversation');
  };
  PersonalChatRequest.findOne = async () => savedRequest;
  PersonalChatRequest.create = async request => {
    createdRequestCount += 1;
    savedRequest = { ...request, _id: requestId };
    return savedRequest;
  };

  try {
    const response = createResponse();
    await sendPersonalMessage({
      params: { userId: recipientId },
      body: { text: 'Hello', clientMessageId: 'first-message-id' },
      user: { id: senderId },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.data.requestPending, true);
    assert.equal(savedRequest.text, 'Hello');
    assert.equal(savedRequest.sender, senderId);
    assert.equal(savedRequest.recipient, recipientId);

    const followUpResponse = createResponse();
    await sendPersonalMessage({
      params: { userId: recipientId },
      body: { text: 'Another message', clientMessageId: 'follow-up-message-id' },
      user: { id: senderId },
    }, followUpResponse);

    assert.equal(followUpResponse.statusCode, 200);
    assert.equal(followUpResponse.body.data.requestPending, true);
    assert.equal(createdRequestCount, 1);
    assert.equal(savedRequest.text, 'Hello');
  } finally {
    User.exists = originals.userExists;
    User.findById = originals.userFindById;
    PersonalConversation.findOne = originals.conversationFindOne;
    PersonalConversation.findOneAndUpdate = originals.conversationFindOneAndUpdate;
    PersonalChatRequest.findOne = originals.requestFindOne;
    PersonalChatRequest.create = originals.requestCreate;
  }
});

test('pending chat request first message remains visible in the chat thread', async () => {
  const originals = {
    userFindOne: User.findOne,
    conversationUpdateOne: PersonalConversation.updateOne,
    conversationFindOne: PersonalConversation.findOne,
    requestFindOne: PersonalChatRequest.findOne,
  };
  const createdAt = new Date('2026-10-21T00:00:00.000Z');
  User.findOne = () => ({
    select: async () => ({ _id: recipientId, name: 'Reader Two', username: 'reader2' }),
  });
  PersonalConversation.updateOne = async () => ({ modifiedCount: 0 });
  PersonalConversation.findOne = () => ({
    populate: async () => null,
  });
  PersonalChatRequest.findOne = async () => ({
    _id: requestId,
    sender: senderId,
    text: 'Hello',
    createdAt,
  });

  try {
    const response = createResponse();
    await getPersonalMessages({
      params: { userId: recipientId },
      user: { id: senderId },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.chatStatus, 'request_pending');
    assert.deepEqual(response.body.data.pendingRequestMessage, {
      id: `chat-request-${requestId}`,
      senderId,
      text: 'Hello',
      createdAt,
      mine: true,
    });
  } finally {
    User.findOne = originals.userFindOne;
    PersonalConversation.updateOne = originals.conversationUpdateOne;
    PersonalConversation.findOne = originals.conversationFindOne;
    PersonalChatRequest.findOne = originals.requestFindOne;
  }
});

test('accepting a personal chat request seeds the conversation with its first message', async () => {
  const originalFindOne = PersonalChatRequest.findOne;
  const originalFindOneAndUpdate = PersonalConversation.findOneAndUpdate;
  const originalUserFindById = User.findById;
  const request = {
    _id: requestId,
    sender: senderId,
    recipient: recipientId,
    text: 'Hello',
    status: 'pending',
    save: async function save() {},
  };
  const message = {
    _id: { toString: () => '6aae493aa63a06f2f7dad59d' },
    sender: { _id: senderId, name: 'Reader One' },
    text: 'Hello',
    clientMessageId: `chat-request-${requestId}`,
    createdAt: new Date('2026-10-21T00:00:00.000Z'),
  };
  const conversation = {
    _id: '6aae493aa63a06f2f7dad59e',
    messages: [],
    populate: async function populate() { return this; },
  };
  PersonalChatRequest.findOne = async query => {
    assert.equal(query._id, requestId);
    assert.equal(query.recipient, recipientId);
    return request;
  };
  PersonalConversation.findOneAndUpdate = async (query, update) => {
    if (update.$setOnInsert) return conversation;
    conversation.messages.push(message);
    return conversation;
  };
  User.findById = () => ({ select: async () => ({ name: 'Reader Two' }) });

  try {
    const response = createResponse();
    await respondToPersonalChatRequest({
      params: { requestId },
      body: { decision: 'accept' },
      user: { id: recipientId },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(request.status, 'accepted');
    assert.equal(response.body.data.message.text, 'Hello');
    assert.equal(response.body.data.userId, senderId);
  } finally {
    PersonalChatRequest.findOne = originalFindOne;
    PersonalConversation.findOneAndUpdate = originalFindOneAndUpdate;
    User.findById = originalUserFindById;
  }
});

test('incoming chat requests are scoped to the authenticated recipient', async () => {
  const originalFind = PersonalChatRequest.find;
  let receivedQuery;
  PersonalChatRequest.find = query => {
    receivedQuery = query;
    return {
      populate() {
        return this;
      },
      sort() {
        return this;
      },
      lean: async () => [{
        _id: requestId,
        sender: { _id: senderId, name: 'Reader One', username: 'reader1' },
        text: 'Hello',
        createdAt: new Date('2026-10-21T00:00:00.000Z'),
      }],
    };
  };

  try {
    const response = createResponse();
    await getPersonalChatRequests({ user: { id: recipientId } }, response);

    assert.deepEqual(receivedQuery, { recipient: recipientId, status: 'pending' });
    assert.equal(response.body.data[0].sender.name, 'Reader One');
    assert.equal(response.body.data[0].text, 'Hello');
  } finally {
    PersonalChatRequest.find = originalFind;
  }
});

test.after(() => {
  personalChatNotifications.sendPersonalChatRequestNotification = originalSendRequestNotification;
  personalChatNotifications.sendPersonalChatNotification = originalSendChatNotification;
});
