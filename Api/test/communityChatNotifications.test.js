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

let sendEachForMulticast;
firebaseMessaging.getMessaging = () => ({ sendEachForMulticast });
firebaseConfig.admin = {};
firebaseConfig.isInitialized = () => true;
firebaseConfig.getProjectId = () => 'book-bazar-5193b';

const { sendCommunityChatNotification } = require('../services/communityChatNotifications');

const buildQuery = rows => ({
  select() { return this; },
  lean: async () => rows,
});

test('community chat push notifies other members with a visible, navigable Android notification', async () => {
  const originalUserFind = User.find;
  const originalDeviceTokenFind = DeviceToken.find;
  const originalUserUpdateMany = User.updateMany;
  const originalDeviceTokenDeleteMany = DeviceToken.deleteMany;
  const recipientId = '6aae493aa63a06f2f7dad59b';
  const senderId = '6aae493aa63a06f2f7dad59a';
  const recipientToken = `fcm-registration-token-for-${recipientId}`;
  let messagePayload;
  let userQuery;

  User.find = query => {
    userQuery = query;
    return buildQuery([{ _id: recipientId, fcmTokens: [recipientToken] }]);
  };
  DeviceToken.find = () => buildQuery([{ token: recipientToken, userId: recipientId }]);
  User.updateMany = async () => ({ modifiedCount: 0 });
  DeviceToken.deleteMany = async () => ({ deletedCount: 0 });
  sendEachForMulticast = async payload => {
    messagePayload = payload;
    return {
      successCount: 1,
      failureCount: 0,
      responses: [{ success: true, messageId: 'projects/book-bazar-5193b/messages/accepted-id' }],
    };
  };

  try {
    const result = await sendCommunityChatNotification({
      community: {
        _id: '6aae493aa63a06f2f7dad59c',
        name: 'Book lovers',
        creator: senderId,
        members: [senderId, recipientId],
      },
      senderId,
      senderName: 'A Reader',
      text: 'A new community message',
      messageId: '6aae493aa63a06f2f7dad59d',
    });

    assert.deepEqual(userQuery._id.$in, [recipientId]);
    assert.equal(messagePayload.tokens.length, 1);
    assert.equal(messagePayload.notification.title, 'Book lovers');
    assert.equal(messagePayload.notification.body, 'A Reader: A new community message');
    assert.equal(messagePayload.android.notification.channelId, 'default');
    assert.equal(messagePayload.android.notification.icon, 'ic_notification');
    assert.equal(messagePayload.data.screen, 'CommunityChat');
    assert.equal(messagePayload.data.communityId, '6aae493aa63a06f2f7dad59c');
    assert.equal(messagePayload.data.senderId, senderId);
    assert.equal(messagePayload.data.messageId, '6aae493aa63a06f2f7dad59d');
    assert.deepEqual(result, {
      status: 'sent',
      recipientCount: 1,
      tokenCount: 1,
      successCount: 1,
      failureCount: 0,
      messageIds: ['projects/book-bazar-5193b/messages/accepted-id'],
    });
  } finally {
    User.find = originalUserFind;
    DeviceToken.find = originalDeviceTokenFind;
    User.updateMany = originalUserUpdateMany;
    DeviceToken.deleteMany = originalDeviceTokenDeleteMany;
  }
});

test('community chat push removes only tokens Firebase confirms are invalid', async () => {
  const originalUserFind = User.find;
  const originalDeviceTokenFind = DeviceToken.find;
  const originalUserUpdateMany = User.updateMany;
  const originalDeviceTokenDeleteMany = DeviceToken.deleteMany;
  const recipientId = '6aae493aa63a06f2f7dad59b';
  const invalidToken = `invalid-fcm-registration-token-for-${recipientId}`;
  let userTokenRemoval;
  let deviceTokenRemoval;

  User.find = () => buildQuery([{ _id: recipientId, fcmTokens: [invalidToken] }]);
  DeviceToken.find = () => buildQuery([{ token: invalidToken, userId: recipientId }]);
  User.updateMany = async (...args) => {
    userTokenRemoval = args;
    return { modifiedCount: 1 };
  };
  DeviceToken.deleteMany = async query => {
    deviceTokenRemoval = query;
    return { deletedCount: 1 };
  };
  sendEachForMulticast = async ({ tokens }) => ({
    successCount: 0,
    failureCount: 1,
    responses: [{
      success: false,
      error: {
        code: 'messaging/registration-token-not-registered',
        message: 'Token is not registered',
      },
    }],
  });

  try {
    const result = await sendCommunityChatNotification({
      community: {
        _id: '6aae493aa63a06f2f7dad59c',
        name: 'Book lovers',
        creator: '6aae493aa63a06f2f7dad59a',
        members: [recipientId],
      },
      senderId: '6aae493aa63a06f2f7dad59a',
      senderName: 'A Reader',
      text: 'A new community message',
    });

    assert.equal(result.status, 'failed');
    assert.deepEqual(userTokenRemoval[0], { fcmTokens: { $in: [invalidToken] } });
    assert.deepEqual(deviceTokenRemoval, { token: { $in: [invalidToken] } });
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
});
