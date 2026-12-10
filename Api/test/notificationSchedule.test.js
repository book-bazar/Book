const assert = require('node:assert/strict');
const test = require('node:test');
const DeviceToken = require('../models/DeviceToken');
const Notification = require('../models/Notification');
const User = require('../models/User');
const {
  processScheduledNotifications,
  sendPushNotification,
} = require('../controllers/notificationController');

const createResponse = () => ({
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('scheduled notifications are saved without being sent immediately', async () => {
  const originalCreate = Notification.create;
  const originalUserFind = User.find;
  const originalDeviceTokenFind = DeviceToken.find;
  const scheduledAt = new Date(Date.now() + 60_000);
  let savedNotification = null;
  let tokenLookupCount = 0;
  Notification.create = async value => {
    savedNotification = value;
    return value;
  };
  User.find = async () => {
    tokenLookupCount += 1;
    return [];
  };
  DeviceToken.find = async () => {
    tokenLookupCount += 1;
    return [];
  };

  const response = createResponse();
  try {
    await sendPushNotification({
      body: {
        title: 'Scheduled title',
        message: 'Scheduled message',
        isScheduled: true,
        scheduledAt: scheduledAt.toISOString(),
        scheduledDate: '2026-10-30',
        scheduledTime: '03:00 PM',
      },
      user: { email: 'admin@example.test' },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.success, true);
    assert.equal(response.body.message, 'Notification scheduled successfully');
    assert.equal(savedNotification.status, 'scheduled');
    assert.equal(savedNotification.pushStatus, 'scheduled');
    assert.equal(savedNotification.isScheduled, true);
    assert.equal(savedNotification.scheduledAt.getTime(), scheduledAt.getTime());
    assert.equal(savedNotification.sentAt, null);
    assert.equal(tokenLookupCount, 0);
  } finally {
    Notification.create = originalCreate;
    User.find = originalUserFind;
    DeviceToken.find = originalDeviceTokenFind;
  }
});

test('scheduled notifications reject missing, invalid, and past execution times', async () => {
  const originalCreate = Notification.create;
  Notification.create = async () => {
    throw new Error('Invalid schedules must not be persisted');
  };

  try {
    for (const body of [
      { title: 'Title', message: 'Message', isScheduled: true },
      { title: 'Title', message: 'Message', isScheduled: true, scheduledAt: 'not-a-date' },
      {
        title: 'Title',
        message: 'Message',
        isScheduled: true,
        scheduledAt: new Date(Date.now() - 60_000).toISOString(),
      },
    ]) {
      const response = createResponse();
      await sendPushNotification({ body }, response);
      assert.equal(response.statusCode, 400);
      assert.equal(response.body.success, false);
    }
  } finally {
    Notification.create = originalCreate;
  }
});

test('scheduled delivery cannot be triggered through the public send request', async () => {
  const response = createResponse();
  await sendPushNotification({
    body: {
      title: 'Title',
      message: 'Message',
      scheduledNotificationId: 'private-scheduled-id',
    },
  }, response);

  assert.equal(response.statusCode, 403);
  assert.equal(response.body.success, false);
});

test('scheduler dispatches due notifications and records the delivery result', async () => {
  const originals = {
    find: Notification.find,
    findOneAndUpdate: Notification.findOneAndUpdate,
    findByIdAndUpdate: Notification.findByIdAndUpdate,
    userFind: User.find,
    deviceTokenFind: DeviceToken.find,
  };
  const dueNotification = {
    _id: 'scheduled-notification-id',
    title: 'Due title',
    message: 'Due message',
    type: 'Promo',
    recipient: 'All Customers',
    sentBy: 'admin@example.test',
  };
  const updates = [];

  Notification.find = () => ({
    sort() {
      return this;
    },
    limit: async () => [dueNotification],
  });
  Notification.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter.status, 'scheduled');
    assert.equal(update.$set.status, 'processing');
    return dueNotification;
  };
  Notification.findByIdAndUpdate = async (id, update) => {
    updates.push({ id, update });
    return { ...dueNotification, ...update.$set };
  };
  User.find = async () => [];
  DeviceToken.find = async () => [];

  try {
    await processScheduledNotifications();

    assert.equal(updates.length, 1);
    assert.equal(updates[0].id, dueNotification._id);
    assert.equal(updates[0].update.$set.isScheduled, false);
    assert.equal(updates[0].update.$set.status, 'failed');
    assert.equal(updates[0].update.$set.pushStatus, 'not_configured');
    assert.match(updates[0].update.$set.deliveryError, /Firebase Admin SDK is not initialized/);
  } finally {
    Notification.find = originals.find;
    Notification.findOneAndUpdate = originals.findOneAndUpdate;
    Notification.findByIdAndUpdate = originals.findByIdAndUpdate;
    User.find = originals.userFind;
    DeviceToken.find = originals.deviceTokenFind;
  }
});
