const assert = require('node:assert/strict');
const test = require('node:test');
const DeviceToken = require('../models/DeviceToken');
const User = require('../models/User');
const firebaseMessaging = require('firebase-admin/messaging');
const firebaseConfig = require('../config/firebase');

const originalGetMessaging = firebaseMessaging.getMessaging;
const originalFirebaseAdmin = firebaseConfig.admin;
const originalIsInitialized = firebaseConfig.isInitialized;
const originalGetProjectId = firebaseConfig.getProjectId;
const originalUserFind = User.find;
const originalDeviceTokenFind = DeviceToken.find;
const originalUserUpdateMany = User.updateMany;
const originalDeviceTokenDeleteMany = DeviceToken.deleteMany;

let sendEachForMulticast;
firebaseMessaging.getMessaging = () => ({ sendEachForMulticast });
firebaseConfig.admin = {};
firebaseConfig.isInitialized = () => true;
firebaseConfig.getProjectId = () => 'book-bazar-5193b';

const buildQuery = rows => ({
  select() { return this; },
  lean: async () => rows,
});

const { sendPersonalChatNotification } = require('../services/personalChatNotifications');

test('personal chat push only targets the recipient and carries chat/message navigation data', async () => {
  const senderId = '6aae493aa63a06f2f7dad59a';
  const recipientId = '6aae493aa63a06f2f7dad59b';
  const unrelatedUserId = '6aae493aa63a06f2f7dad59c';
  const recipientToken = `valid-fcm-token-for-${recipientId}`;
  const unrelatedToken = `valid-fcm-token-for-${unrelatedUserId}`;
  let payload;

  User.find = query => {
    assert.deepEqual(query._id.$in, [recipientId]);
    return buildQuery([
      { _id: recipientId, fcmTokens: [recipientToken, recipientToken], name: 'CibiVarun' },
      { _id: unrelatedUserId, fcmTokens: [unrelatedToken], name: 'Unrelated user' },
    ]);
  };
  DeviceToken.find = () => buildQuery([
    { token: recipientToken, userId: recipientId, tokenSource: 'test' },
    { token: unrelatedToken, userId: unrelatedUserId, tokenSource: 'test' },
  ]);
  sendEachForMulticast = async request => {
    payload = request;
    return {
      successCount: 1,
      failureCount: 0,
      responses: [{ success: true, messageId: 'projects/book-bazar-5193b/messages/personal-test' }],
    };
  };

  try {
    const result = await sendPersonalChatNotification({
      recipientId,
      senderId,
      senderName: 'CibiVarun',
      text: 'Hey, are you available?',
      messageId: '6aae493aa63a06f2f7dad59d',
    });

    assert.deepEqual(payload.tokens, [recipientToken]);
    assert.deepEqual(payload.notification, {
      title: 'CibiVarun',
      body: 'Hey, are you available?',
    });
    assert.equal(payload.data.screen, 'CommunityChat');
    assert.equal(payload.data.chatType, 'personal');
    assert.equal(payload.data.userId, senderId);
    assert.equal(payload.data.senderId, senderId);
    assert.equal(payload.data.messageId, '6aae493aa63a06f2f7dad59d');
    assert.equal(result.status, 'sent');
    assert.equal(result.successCount, 1);
  } finally {
    User.find = originalUserFind;
    DeviceToken.find = originalDeviceTokenFind;
  }
});

test('personal chat push reports delivery failure and removes confirmed invalid tokens', async () => {
  const senderId = '6aae493aa63a06f2f7dad59a';
  const recipientId = '6aae493aa63a06f2f7dad59b';
  const invalidToken = `invalid-fcm-token-for-${recipientId}`;
  let removedFromUser = false;
  let removedFromDeviceRecord = false;

  User.find = () => buildQuery([{ _id: recipientId, fcmTokens: [invalidToken] }]);
  DeviceToken.find = () => buildQuery([
    { token: invalidToken, userId: recipientId, tokenSource: 'test' },
  ]);
  User.updateMany = async query => {
    removedFromUser = query.fcmTokens.$in.includes(invalidToken);
    return { modifiedCount: 1 };
  };
  DeviceToken.deleteMany = async query => {
    removedFromDeviceRecord = query.token.$in.includes(invalidToken);
    return { deletedCount: 1 };
  };
  sendEachForMulticast = async () => ({
    successCount: 0,
    failureCount: 1,
    responses: [{
      success: false,
      error: {
        code: 'messaging/registration-token-not-registered',
        message: 'Registration token is no longer registered',
      },
    }],
  });

  try {
    const result = await sendPersonalChatNotification({
      recipientId,
      senderId,
      senderName: 'CibiVarun',
      text: 'A message',
      messageId: '6aae493aa63a06f2f7dad59d',
    });

    assert.equal(result.status, 'failed');
    assert.equal(result.failureCount, 1);
    assert.equal(removedFromUser, true);
    assert.equal(removedFromDeviceRecord, true);
  } finally {
    User.find = originalUserFind;
    DeviceToken.find = originalDeviceTokenFind;
    User.updateMany = originalUserUpdateMany;
    DeviceToken.deleteMany = originalDeviceTokenDeleteMany;
  }
});

test.after(() => {
  firebaseMessaging.getMessaging = originalGetMessaging;
  firebaseConfig.admin = originalFirebaseAdmin;
  firebaseConfig.isInitialized = originalIsInitialized;
  firebaseConfig.getProjectId = originalGetProjectId;
  User.find = originalUserFind;
  DeviceToken.find = originalDeviceTokenFind;
  User.updateMany = originalUserUpdateMany;
  DeviceToken.deleteMany = originalDeviceTokenDeleteMany;
});
