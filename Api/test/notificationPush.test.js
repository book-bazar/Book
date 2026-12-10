const assert = require('node:assert/strict');
const test = require('node:test');
const DeviceToken = require('../models/DeviceToken');
const Notification = require('../models/Notification');
const User = require('../models/User');
const firebaseMessaging = require('firebase-admin/messaging');
const firebaseConfig = require('../config/firebase');
const {
  registerFcmToken,
  sendPushNotification,
} = require('../controllers/notificationController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('authenticated token registration replaces only the previous token for that user', async () => {
  const originalUserFindById = User.findById;
  const originalUserUpdateMany = User.updateMany;
  const originalDeviceTokenFindOneAndUpdate = DeviceToken.findOneAndUpdate;
  const originalDeviceTokenDeleteOne = DeviceToken.deleteOne;
  const originalGetProjectId = firebaseConfig.getProjectId;
  const userId = '6aae493aa63a06f2f7dad59a';
  const currentToken = 'new-react-native-fcm-registration-token';
  const previousToken = 'old-react-native-fcm-registration-token';
  const unrelatedUserId = '6aae493aa63a06f2f7dad59b';
  const customer = {
    _id: userId,
    fcmTokens: [previousToken, 'other-device-token-for-same-user'],
    save: async function save() {},
  };
  let savedDeviceRecord = null;
  let deletedDeviceQuery = null;

  User.findById = async id => (String(id) === userId ? customer : null);
  User.updateMany = async () => ({ modifiedCount: 1 });
  DeviceToken.findOneAndUpdate = async (query, update) => {
    savedDeviceRecord = { query, update };
    return update;
  };
  DeviceToken.deleteOne = async query => {
    deletedDeviceQuery = query;
    return { deletedCount: 1 };
  };
  firebaseConfig.getProjectId = () => 'book-bazar-5193b';

  const response = createResponse();

  try {
    await registerFcmToken({
      body: {
        fcmToken: currentToken,
        previousFcmToken: previousToken,
        platform: 'android',
        tokenSource: 'react-native-firebase.getToken',
        clientFirebaseProjectId: 'book-bazar-5193b',
      },
      user: { id: userId },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.deepEqual(customer.fcmTokens, ['other-device-token-for-same-user', currentToken]);
    assert.deepEqual(savedDeviceRecord.query, { token: currentToken });
    assert.equal(savedDeviceRecord.update.token, currentToken);
    assert.equal(savedDeviceRecord.update.tokenSource, 'react-native-firebase.getToken');
    assert.equal(savedDeviceRecord.update.firebaseProjectId, 'book-bazar-5193b');
    assert.deepEqual(deletedDeviceQuery, { token: previousToken, userId });
    assert.notEqual(deletedDeviceQuery.userId, unrelatedUserId);
  } finally {
    User.findById = originalUserFindById;
    User.updateMany = originalUserUpdateMany;
    DeviceToken.findOneAndUpdate = originalDeviceTokenFindOneAndUpdate;
    DeviceToken.deleteOne = originalDeviceTokenDeleteOne;
    firebaseConfig.getProjectId = originalGetProjectId;
  }
});

test('token registration rejects a Firebase project mismatch before saving', async () => {
  const originalGetProjectId = firebaseConfig.getProjectId;
  const originalUserFindById = User.findById;
  let userLookupCount = 0;
  User.findById = async () => {
    userLookupCount += 1;
    return null;
  };
  firebaseConfig.getProjectId = () => 'book-bazar-5193b';

  const response = createResponse();
  try {
    await registerFcmToken({
      body: {
        fcmToken: 'valid-looking-fcm-registration-token',
        platform: 'android',
        tokenSource: 'react-native-firebase.getToken',
        clientFirebaseProjectId: 'different-firebase-project',
      },
      user: { id: '6aae493aa63a06f2f7dad59a' },
    }, response);

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
    assert.equal(userLookupCount, 0);
  } finally {
    firebaseConfig.getProjectId = originalGetProjectId;
    User.findById = originalUserFindById;
  }
});

test('concurrent registration retries an existing token after a unique-index upsert race', async () => {
  const originalUserFindById = User.findById;
  const originalUserUpdateMany = User.updateMany;
  const originalDeviceTokenFindOneAndUpdate = DeviceToken.findOneAndUpdate;
  const originalGetProjectId = firebaseConfig.getProjectId;
  const userId = '6aae493aa63a06f2f7dad59a';
  const token = 'race-safe-react-native-fcm-registration-token';
  const customer = {
    _id: userId,
    fcmTokens: [],
    save: async function save() {},
  };
  const updateCalls = [];
  User.findById = async () => customer;
  User.updateMany = async () => ({ modifiedCount: 0 });
  DeviceToken.findOneAndUpdate = async (...args) => {
    updateCalls.push(args);
    if (updateCalls.length === 1) {
      const duplicateKeyError = new Error('Duplicate key');
      duplicateKeyError.code = 11000;
      throw duplicateKeyError;
    }
    return args[1];
  };
  firebaseConfig.getProjectId = () => 'book-bazar-5193b';

  const response = createResponse();
  try {
    await registerFcmToken({
      body: {
        fcmToken: token,
        platform: 'android',
        tokenSource: 'react-native-firebase.getToken',
        clientFirebaseProjectId: 'book-bazar-5193b',
      },
      user: { id: userId },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(updateCalls.length, 2);
    assert.deepEqual(updateCalls[0][2], { upsert: true, new: true });
    assert.deepEqual(updateCalls[1][1].$set.token, token);
    assert.deepEqual(updateCalls[1][2], { upsert: false, new: true });
  } finally {
    User.findById = originalUserFindById;
    User.updateMany = originalUserUpdateMany;
    DeviceToken.findOneAndUpdate = originalDeviceTokenFindOneAndUpdate;
    firebaseConfig.getProjectId = originalGetProjectId;
  }
});

test('admin notification reports mobile delivery failure when no device tokens are registered', async () => {
  const originalUserFind = User.find;
  const originalDeviceTokenFind = DeviceToken.find;
  const originalNotificationCreate = Notification.create;
  let savedNotification = null;

  User.find = async () => [];
  DeviceToken.find = async () => [];
  Notification.create = async notification => {
    savedNotification = notification;
    return notification;
  };

  const response = createResponse();

  try {
    await sendPushNotification({
      body: { title: 'Test title', message: 'Test message' },
      user: { email: 'admin@example.test' },
    }, response);

    assert.equal(response.body.success, true);
    assert.equal(response.statusCode, 201);
    assert.match(response.body.message, /No device tokens are registered/i);
    assert.equal(savedNotification.title, 'Test title');
    assert.equal(savedNotification.successCount, 0);
    assert.equal(savedNotification.pushStatus, 'no_tokens');
  } finally {
    User.find = originalUserFind;
    DeviceToken.find = originalDeviceTokenFind;
    Notification.create = originalNotificationCreate;
  }
});

test('admin notification reports Firebase acceptance and message IDs without claiming device display', async () => {
  const originalUserFind = User.find;
  const originalDeviceTokenFind = DeviceToken.find;
  const originalNotificationCreate = Notification.create;
  const originalGetMessaging = firebaseMessaging.getMessaging;
  const originalIsInitialized = firebaseConfig.isInitialized;
  const originalAdmin = firebaseConfig.admin;
  const token = 'realistic-looking-fcm-registration-token-001';
  let sentPayload = null;
  let savedNotification = null;

  User.find = async () => [{ _id: '6aae493aa63a06f2f7dad59a', fcmTokens: [token] }];
  DeviceToken.find = async () => [];
  Notification.create = async notification => {
    savedNotification = notification;
    return {
      ...notification,
      toObject() { return { ...notification, _id: 'notification-id' }; },
    };
  };
  firebaseConfig.admin = {};
  firebaseConfig.isInitialized = () => true;
  firebaseMessaging.getMessaging = () => ({
    sendEachForMulticast: async payload => {
      sentPayload = payload;
      return {
        successCount: 1,
        failureCount: 0,
        responses: [{ success: true, messageId: 'projects/book-bazar-5193b/messages/fcm-message-id' }],
      };
    },
  });

  const response = createResponse();
  try {
    await sendPushNotification({
      body: { title: 'BookBazar', message: 'Test push body' },
      user: { email: 'admin@example.test' },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(savedNotification.pushStatus, 'sent');
    assert.equal(response.body.data.persistenceStatus, 'saved');
    assert.equal(response.body.data.firebaseAcceptedCount, 1);
    assert.equal(response.body.data.firebaseRejectedCount, 0);
    assert.deepEqual(response.body.data.firebaseMessageIds, [
      'projects/book-bazar-5193b/messages/fcm-message-id',
    ]);
    assert.match(response.body.message, /Firebase accepted push/);
    assert.match(response.body.message, /does not confirm display on the phone/);
    assert.deepEqual(sentPayload.notification, {
      title: 'BookBazar',
      body: 'Test push body',
    });
    assert.deepEqual(sentPayload.android, {
      priority: 'high',
      notification: {
        channelId: 'default',
        icon: 'ic_notification',
        sound: 'default',
      },
    });
  } finally {
    User.find = originalUserFind;
    DeviceToken.find = originalDeviceTokenFind;
    Notification.create = originalNotificationCreate;
    firebaseMessaging.getMessaging = originalGetMessaging;
    firebaseConfig.isInitialized = originalIsInitialized;
    firebaseConfig.admin = originalAdmin;
  }
});

test('admin notification reports expired FCM tokens and removes them from both token stores', async () => {
  const originalUserFind = User.find;
  const originalUserUpdateMany = User.updateMany;
  const originalDeviceTokenFind = DeviceToken.find;
  const originalDeviceTokenDeleteMany = DeviceToken.deleteMany;
  const originalNotificationCreate = Notification.create;
  const originalGetMessaging = firebaseMessaging.getMessaging;
  const originalIsInitialized = firebaseConfig.isInitialized;
  const originalAdmin = firebaseConfig.admin;
  const tokens = ['expired-device-token-00000001', 'expired-device-token-00000002'];
  let deletedTokens = [];
  let pulledTokens = [];
  let savedNotification = null;
  let sentPayload = null;

  User.find = async () => [];
  User.updateMany = async (query, update) => {
    pulledTokens = update.$pull.fcmTokens.$in;
    return { modifiedCount: query.fcmTokens.$in.length };
  };
  DeviceToken.find = async () => tokens.map(token => ({ token }));
  DeviceToken.deleteMany = async query => {
    deletedTokens = query.token.$in;
    return { deletedCount: deletedTokens.length };
  };
  Notification.create = async notification => {
    savedNotification = notification;
    return notification;
  };
  firebaseConfig.admin = {};
  firebaseConfig.isInitialized = () => true;
  firebaseMessaging.getMessaging = () => ({
    sendEachForMulticast: async payload => {
      sentPayload = payload;
      return {
        successCount: 0,
        failureCount: payload.tokens.length,
        responses: payload.tokens.map(() => ({
          success: false,
          error: {
            code: 'messaging/registration-token-not-registered',
            message: 'Requested entity was not found.',
          },
        })),
      };
    },
  });

  const response = createResponse();

  try {
    await sendPushNotification({
      body: { title: 'Test title', message: 'Test message' },
      user: { email: 'admin@example.test' },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.success, true);
    assert.match(response.body.message, /messaging\/registration-token-not-registered/);
    assert.match(response.body.message, /Requested entity was not found/);
    assert.match(response.body.message, /reopen the app to register a fresh one/i);
    assert.equal(savedNotification.failureCount, tokens.length);
    assert.equal(savedNotification.pushStatus, 'failed');
    assert.equal(savedNotification.deliveryError, response.body.message.replace(/^In-app notification saved, but mobile push delivery failed: /, ''));
    assert.deepEqual(pulledTokens, tokens);
    assert.deepEqual(deletedTokens, tokens);
    assert.equal(response.body.message.includes(tokens[0]), false);
    assert.deepEqual(sentPayload.notification, { title: 'Test title', body: 'Test message' });
    assert.deepEqual(sentPayload.android, {
      priority: 'high',
      notification: {
        channelId: 'default',
        icon: 'ic_notification',
        sound: 'default',
      },
    });
    assert.equal(sentPayload.apns, undefined);
  } finally {
    User.find = originalUserFind;
    User.updateMany = originalUserUpdateMany;
    DeviceToken.find = originalDeviceTokenFind;
    DeviceToken.deleteMany = originalDeviceTokenDeleteMany;
    Notification.create = originalNotificationCreate;
    firebaseMessaging.getMessaging = originalGetMessaging;
    firebaseConfig.isInitialized = originalIsInitialized;
    firebaseConfig.admin = originalAdmin;
  }
});

test('invalid-argument only removes token explicitly identified as an invalid FCM registration token', async () => {
  const originalUserFind = User.find;
  const originalUserUpdateMany = User.updateMany;
  const originalDeviceTokenFind = DeviceToken.find;
  const originalDeviceTokenDeleteMany = DeviceToken.deleteMany;
  const originalNotificationCreate = Notification.create;
  const originalGetMessaging = firebaseMessaging.getMessaging;
  const originalIsInitialized = firebaseConfig.isInitialized;
  const originalAdmin = firebaseConfig.admin;
  const token = 'device-fcm-registration-token-000001';
  let deletedTokens = [];
  let errorMessage = 'Request contains an invalid argument.';

  User.find = async () => [];
  User.updateMany = async () => ({ modifiedCount: 0 });
  DeviceToken.find = async () => [{ token }];
  DeviceToken.deleteMany = async query => {
    deletedTokens = query.token.$in;
    return { deletedCount: deletedTokens.length };
  };
  Notification.create = async notification => notification;
  firebaseConfig.admin = {};
  firebaseConfig.isInitialized = () => true;
  firebaseMessaging.getMessaging = () => ({
    sendEachForMulticast: async ({ tokens }) => ({
      successCount: 0,
      failureCount: tokens.length,
      responses: [{
        success: false,
        error: { code: 'messaging/invalid-argument', message: errorMessage },
      }],
    }),
  });

  const send = async () => {
    const response = createResponse();
    await sendPushNotification({
      body: { title: 'Test title', message: 'Test message' },
      user: { email: 'admin@example.test' },
    }, response);
    return response;
  };

  try {
    await send();
    assert.deepEqual(deletedTokens, []);

    errorMessage = 'The registration token is not a valid FCM registration token';
    await send();
    assert.deepEqual(deletedTokens, [token]);
  } finally {
    User.find = originalUserFind;
    User.updateMany = originalUserUpdateMany;
    DeviceToken.find = originalDeviceTokenFind;
    DeviceToken.deleteMany = originalDeviceTokenDeleteMany;
    Notification.create = originalNotificationCreate;
    firebaseMessaging.getMessaging = originalGetMessaging;
    firebaseConfig.isInitialized = originalIsInitialized;
    firebaseConfig.admin = originalAdmin;
  }
});
