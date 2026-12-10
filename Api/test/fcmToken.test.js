const assert = require('node:assert/strict');
const test = require('node:test');
const { isConfirmedInvalidFcmToken, isPlausibleFcmToken } = require('../services/fcmToken');

test('FCM token validation rejects empty, placeholder, Expo, and malformed token values', () => {
  assert.equal(isPlausibleFcmToken(''), false);
  assert.equal(isPlausibleFcmToken('device-id-1234567890123456'), false);
  assert.equal(isPlausibleFcmToken(`c${'a'.repeat(21)}`), false);
  assert.equal(isPlausibleFcmToken('ExpoPushToken[abcdef]'), false);
  assert.equal(isPlausibleFcmToken('ExponentPushToken[abcdef]'), false);
  assert.equal(isPlausibleFcmToken('dummy-fcm-token'), false);
  assert.equal(isPlausibleFcmToken('abcdefghijklmnopqrst uvwxyz'), false);
  assert.equal(isPlausibleFcmToken('x'.repeat(4097)), false);
});

test('only confirmed invalid-token Firebase responses authorize token deletion', () => {
  assert.equal(isConfirmedInvalidFcmToken({ code: 'messaging/registration-token-not-registered' }), true);
  assert.equal(isConfirmedInvalidFcmToken({ code: 'messaging/invalid-registration-token' }), true);
  assert.equal(isConfirmedInvalidFcmToken({
    code: 'messaging/invalid-argument',
    message: 'The registration token is not a valid FCM registration token',
  }), true);
  assert.equal(isConfirmedInvalidFcmToken({
    code: 'messaging/invalid-argument',
    message: 'Request contains an invalid argument.',
  }), false);
  assert.equal(isConfirmedInvalidFcmToken({ code: 'messaging/internal-error' }), false);
});
