const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const test = require('node:test');
const Admin = require('../models/Admin');
const EmailOTP = require('../models/EmailOTP');
const User = require('../models/User');
const { loginUser, resetPassword, verifyResetEmailOtpCode } = require('../controllers/authController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('reset password replaces the login password and consumes its one-time grant', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalEmailOtpFindOneAndUpdate = EmailOTP.findOneAndUpdate;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalUserFindOne = User.findOne;
  const originalAdminFindOne = Admin.findOne;
  const originalDummyMode = process.env.SMTP_DUMMY_MODE;
  const otp = process.env.DUMMY_OTP || process.env.SMS_DUMMY_OTP || '123456';
  let resetToken = '';
  let grantAvailable = true;
  const user = {
    id: 'reset-test-customer',
    name: 'Reset Test Customer',
    username: 'reset-test-customer',
    email: 'reset-test@example.test',
    phone: '+919999999991',
    role: 'customer',
    password: await bcrypt.hash('OldPassword1', 10),
    failedLoginAttempts: 0,
    loginLockoutStage: 3,
    loginLockedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
    save: async function save() {},
  };
  const otpRecord = {
    email: user.email,
    verified: false,
    attempts: 0,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    save: async function save() {},
  };

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  process.env.SMTP_DUMMY_MODE = 'true';
  EmailOTP.findOne = () => ({ sort: async () => otpRecord });
  EmailOTP.findOneAndUpdate = async (query, update) => {
    assert.equal(query.email, user.email);
    assert.equal(query.verified, true);
    assert.ok(query.resetTokenHash);
    assert.ok(query.resetTokenExpiresAt.$gt instanceof Date);
    assert.deepEqual(update, { $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 } });
    if (!grantAvailable) return null;
    grantAvailable = false;
    return { email: user.email };
  };
  User.findOne = async query => (
    query.role === 'customer' || query.$or ? user : null
  );
  Admin.findOne = async () => null;

  try {
    const verificationResponse = createResponse();
    await verifyResetEmailOtpCode({ body: { email: user.email, otp } }, verificationResponse);
    assert.equal(verificationResponse.statusCode, 200);
    resetToken = verificationResponse.body.data.resetToken;
    assert.match(resetToken, /^[a-f0-9]{64}$/i);
    assert.equal(otpRecord.verified, true);
    assert.equal(
      otpRecord.resetTokenHash,
      crypto.createHash('sha256').update(resetToken).digest('hex')
    );
    assert.ok(otpRecord.resetTokenExpiresAt > new Date());

    const resetResponse = createResponse();
    await resetPassword({
      body: {
        method: 'email',
        identifier: user.email,
        resetToken,
        password: 'NewPassword2',
      },
    }, resetResponse);
    assert.equal(resetResponse.statusCode, 200);
    assert.equal(resetResponse.body.success, true);
    assert.equal(user.failedLoginAttempts, 0);
    assert.equal(user.loginLockoutStage, 0);
    assert.equal(user.loginLockedUntil, null);
    assert.equal(await bcrypt.compare('OldPassword1', user.password), false);
    assert.equal(await bcrypt.compare('NewPassword2', user.password), true);

    const oldPasswordLogin = createResponse();
    await loginUser({ body: { identifier: user.email, password: 'OldPassword1' } }, oldPasswordLogin);
    assert.equal(oldPasswordLogin.statusCode, 401);

    const newPasswordLogin = createResponse();
    await loginUser({ body: { identifier: user.email, password: 'NewPassword2' } }, newPasswordLogin);
    assert.equal(newPasswordLogin.statusCode, 200);

    const reusedGrantResponse = createResponse();
    await resetPassword({
      body: {
        method: 'email',
        identifier: user.email,
        resetToken,
        password: 'OtherPassword3',
      },
    }, reusedGrantResponse);
    assert.equal(reusedGrantResponse.statusCode, 400);
  } finally {
    EmailOTP.findOneAndUpdate = originalEmailOtpFindOneAndUpdate;
    EmailOTP.findOne = originalEmailOtpFindOne;
    User.findOne = originalUserFindOne;
    Admin.findOne = originalAdminFindOne;
    if (originalDummyMode === undefined) delete process.env.SMTP_DUMMY_MODE;
    else process.env.SMTP_DUMMY_MODE = originalDummyMode;
    if (readyStateDescriptor) {
      Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    } else {
      delete connection.readyState;
    }
  }
});