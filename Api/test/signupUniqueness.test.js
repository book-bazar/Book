const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');
const Admin = require('../models/Admin');
const EmailOTP = require('../models/EmailOTP');
const PhoneOTP = require('../models/PhoneOTP');
const User = require('../models/User');
const { registerUser } = require('../controllers/authController');

test('signup requires a phone number with a country code', async () => {
  const response = createResponse();
  await registerUser({
    body: {
      name: 'New Reader',
      username: 'new.reader',
      email: 'new-reader@example.test',
      password: 'ExamplePassword1',
    },
  }, response);

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /valid phone number/i);
});

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const queryWithResults = results => ({
  select() { return this; },
  limit() { return this; },
  then(resolve, reject) { return Promise.resolve(results).then(resolve, reject); },
});

test('signup reports independent normalized username, email, and phone conflicts without creating an account', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalUserFind = User.find;
  const originalAdminFind = Admin.find;
  const originalUserCreate = User.create;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalPhoneOtpFindOne = PhoneOTP.findOne;
  const originalEmailOtpDeleteOne = EmailOTP.deleteOne;
  const originalPhoneOtpDeleteOne = PhoneOTP.deleteOne;
  let createdCount = 0;
  let createdFields = null;
  const emailOtp = { _id: 'verified-email-otp' };
  const phoneOtp = { _id: 'verified-phone-otp' };
  const duplicateScenarios = [
    { identity: 'username', expectedMessage: 'Username already registered' },
    { identity: 'email', expectedMessage: 'Email already registered' },
    { identity: 'phone', expectedMessage: 'Phone number already registered' },
    { identity: 'all', expectedMessage: 'Username, Email, Phone number already registered' },
  ];

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  User.find = query => queryWithResults(
    (query.username && ['username', 'all'].includes(activeIdentity) ||
      query.email && ['email', 'all'].includes(activeIdentity) ||
      query.phone && ['phone', 'all'].includes(activeIdentity))
      ? [{ _id: 'existing-user' }]
      : []
  );
  Admin.find = query => queryWithResults(
    ((query.email && ['email', 'all'].includes(activeIdentity)) ||
      (query.phone && ['phone', 'all'].includes(activeIdentity)))
      ? [{ _id: 'existing-admin' }]
      : []
  );
  User.create = async () => {
    createdCount += 1;
    throw new Error('Account should not be created for duplicate details');
  };

  let activeIdentity = '';
  try {
    for (const scenario of duplicateScenarios) {
      activeIdentity = scenario.identity;
      const response = createResponse();
      await registerUser({
        body: {
          name: 'New Reader',
          username: '  NEW.Reader  ',
          email: ' Duplicate@Example.Test ',
          phone: '+1 (415) 555-2671',
          password: 'ExamplePassword1',
        },
      }, response);
      assert.equal(response.statusCode, 409);
      assert.equal(response.body.message, scenario.expectedMessage);
    }
    assert.equal(createdCount, 0);

    activeIdentity = '';
    User.create = async fields => {
      createdCount += 1;
      createdFields = fields;
      return {
        ...fields,
        id: 'created-user-id',
        _id: { toString: () => 'created-user-id' },
        toObject() { return { ...this }; },
      };
    };
    EmailOTP.findOne = query => {
      assert.deepEqual(query, { email: 'duplicate@example.test', verified: true });
      return { sort: async () => emailOtp };
    };
    PhoneOTP.findOne = query => {
      assert.deepEqual(query, { phone: '+14155552671', verified: true });
      return { sort: async () => phoneOtp };
    };
    EmailOTP.deleteOne = async query => assert.deepEqual(query, { _id: emailOtp._id });
    PhoneOTP.deleteOne = async query => assert.deepEqual(query, { _id: phoneOtp._id });
    const successfulResponse = createResponse();
    await registerUser({
      body: {
        name: 'New Reader',
        username: '  NEW.Reader  ',
        email: ' Duplicate@Example.Test ',
        phone: '+1 (415) 555-2671',
        password: 'ExamplePassword1',
      },
    }, successfulResponse);
    assert.equal(successfulResponse.statusCode, 201);
    assert.equal(createdFields.username, 'new.reader');
    assert.equal(createdFields.email, 'duplicate@example.test');
    assert.equal(createdFields.phone, '+14155552671');
    assert.equal(createdCount, 1);
  } finally {
    User.find = originalUserFind;
    Admin.find = originalAdminFind;
    User.create = originalUserCreate;
    EmailOTP.findOne = originalEmailOtpFindOne;
    PhoneOTP.findOne = originalPhoneOtpFindOne;
    EmailOTP.deleteOne = originalEmailOtpDeleteOne;
    PhoneOTP.deleteOne = originalPhoneOtpDeleteOne;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});
