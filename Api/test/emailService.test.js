const assert = require('node:assert/strict');
const test = require('node:test');
const nodemailer = require('nodemailer');
const { sendEmailOtp, sendApplicationApprovedEmail } = require('../services/emailService');

test('application approval email confirms approval and escapes the recipient name', async () => {
  const originalCreateTransport = nodemailer.createTransport;
  const originalEnv = Object.fromEntries(
    ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_DUMMY_MODE']
      .map(key => [key, process.env[key]])
  );
  let message;

  Object.assign(process.env, {
    SMTP_HOST: 'smtp.example.test',
    SMTP_PORT: '587',
    SMTP_USER: 'test-user',
    SMTP_PASS: 'test-password',
    SMTP_FROM: 'BookBazar <test@example.test>',
    SMTP_DUMMY_MODE: 'false',
  });
  nodemailer.createTransport = () => ({
    sendMail: async mail => {
      message = mail;
      return { accepted: ['author@example.test'] };
    },
  });

  try {
    const result = await sendApplicationApprovedEmail({
      email: 'author@example.test',
      name: '<Author>',
      accountType: 'author',
    });

    assert.deepEqual(result, { dummy: false });
    assert.equal(message.to, 'author@example.test');
    assert.match(message.subject, /Application Approved/);
    assert.match(message.text, /processed successfully and approved/i);
    assert.match(message.html, /&lt;Author&gt;/);
    assert.doesNotMatch(message.html, /<Author>/);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
});

test('SMTP delivery has bounded timeouts and reports failures', async () => {
  const originalCreateTransport = nodemailer.createTransport;
  const originalConsoleError = console.error;
  const originalEnv = Object.fromEntries(
    ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_DUMMY_MODE']
      .map(key => [key, process.env[key]])
  );
  let transportOptions;
  const deliveryError = Object.assign(new Error('test delivery failure'), {
    code: 'ETIMEDOUT',
    command: 'DATA',
  });

  Object.assign(process.env, {
    SMTP_HOST: 'smtp.example.test',
    SMTP_PORT: '587',
    SMTP_USER: 'test-user',
    SMTP_PASS: 'test-password',
    SMTP_FROM: 'BookBazar <test@example.test>',
    SMTP_DUMMY_MODE: 'false',
  });
  nodemailer.createTransport = options => {
    transportOptions = options;
    return { sendMail: async () => { throw deliveryError; } };
  };
  console.error = () => {};

  try {
    await assert.rejects(
      sendEmailOtp('reader@example.test', '123456'),
      error => error === deliveryError
    );
    assert.equal(transportOptions.connectionTimeout, 10000);
    assert.equal(transportOptions.greetingTimeout, 10000);
    assert.equal(transportOptions.socketTimeout, 20000);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    console.error = originalConsoleError;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
});

test('SMTP handoff logs a sanitized response and checks recipient acceptance', async () => {
  const originalCreateTransport = nodemailer.createTransport;
  const originalConsoleInfo = console.info;
  const originalEnv = Object.fromEntries(
    ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_DUMMY_MODE']
      .map(key => [key, process.env[key]])
  );
  let loggedResult;

  Object.assign(process.env, {
    SMTP_HOST: 'smtp.example.test',
    SMTP_PORT: '587',
    SMTP_USER: 'test-user',
    SMTP_PASS: 'test-password',
    SMTP_FROM: 'BookBazar <test@example.test>',
    SMTP_DUMMY_MODE: 'false',
  });
  nodemailer.createTransport = () => ({
    sendMail: async () => ({
      accepted: ['reader@example.test'],
      rejected: [],
      messageId: '<otp@example.test>',
      response: '250 queued for reader@example.test; code 123456',
    }),
  });
  console.info = (message, details) => {
    if (message === '[Email Service] SMTP handoff result') loggedResult = details;
  };

  try {
    await sendEmailOtp('reader@example.test', '123456');
    assert.equal(loggedResult.recipientAccepted, true);
    assert.equal(loggedResult.acceptedCount, 1);
    assert.equal(loggedResult.rejectedCount, 0);
    assert.equal(loggedResult.messageId.includes('reader@example.test'), false);
    assert.equal(loggedResult.response.includes('reader@example.test'), false);
    assert.equal(loggedResult.response.includes('123456'), false);
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    console.info = originalConsoleInfo;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
});

test('SMTP handoff fails when the recipient is rejected', async () => {
  const originalCreateTransport = nodemailer.createTransport;
  const originalEnv = Object.fromEntries(
    ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_DUMMY_MODE']
      .map(key => [key, process.env[key]])
  );

  Object.assign(process.env, {
    SMTP_HOST: 'smtp.example.test',
    SMTP_PORT: '587',
    SMTP_USER: 'test-user',
    SMTP_PASS: 'test-password',
    SMTP_FROM: 'BookBazar <test@example.test>',
    SMTP_DUMMY_MODE: 'false',
  });
  nodemailer.createTransport = () => ({
    sendMail: async () => ({ accepted: [], rejected: ['reader@example.test'], messageId: 'test-id', response: '550 rejected' }),
  });

  try {
    await assert.rejects(
      sendEmailOtp('reader@example.test', '123456'),
      error => error.code === 'EENVELOPE'
    );
  } finally {
    nodemailer.createTransport = originalCreateTransport;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
});
