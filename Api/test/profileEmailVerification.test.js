const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');
const EmailOTP = require('../models/EmailOTP');
const User = require('../models/User');
const { verifyProfileEmailOtpCode } = require('../controllers/authController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('profile email verification marks the authenticated account as verified', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalUserFindById = User.findById;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalDummyMode = process.env.SMTP_DUMMY_MODE;
  const otp = process.env.DUMMY_OTP || process.env.SMS_DUMMY_OTP || '123456';
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Profile Verification Customer',
    username: 'profile-verification-customer',
    email: 'profile-verification@example.test',
    phone: '+919999999990',
    role: 'customer',
    emailVerified: false,
    phoneVerified: true,
    save: async function save() {},
  };
  const otpRecord = {
    verified: false,
    attempts: 0,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    save: async function save() {},
  };

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  process.env.SMTP_DUMMY_MODE = 'true';
  User.findById = async id => {
    assert.equal(id, user._id.toString());
    return user;
  };
  EmailOTP.findOne = query => {
    assert.equal(query.email, user.email);
    return { sort: async () => otpRecord };
  };

  try {
    const response = createResponse();
    await verifyProfileEmailOtpCode({
      user: { id: user._id.toString(), email: user.email },
      body: { otp },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.equal(user.emailVerified, true);
    assert.equal(response.body.data.user.emailVerified, true);
  } finally {
    User.findById = originalUserFindById;
    EmailOTP.findOne = originalEmailOtpFindOne;
    if (originalDummyMode === undefined) delete process.env.SMTP_DUMMY_MODE;
    else process.env.SMTP_DUMMY_MODE = originalDummyMode;
    if (readyStateDescriptor) {
      Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    } else {
      delete connection.readyState;
    }
  }
});
