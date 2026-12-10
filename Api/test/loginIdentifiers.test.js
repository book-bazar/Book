const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const test = require('node:test');
const { loginUser, users } = require('../controllers/authController');

test('customers can sign in with email, phone number, or username', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 0 });

  const account = {
    id: 'login-identifiers-test',
    name: 'Login Identifier Test',
    username: 'login.reader',
    email: 'login-reader@example.test',
    phone: '+14155550123',
    role: 'customer',
    password: await bcrypt.hash('CorrectPassword1', 4),
  };
  users.push(account);

  const login = async identifier => {
    const response = {
      statusCode: 200,
      set() { return this; },
      status(code) { this.statusCode = code; return this; },
      json(body) { this.body = body; return this; },
    };
    await loginUser({ body: { identifier, password: 'CorrectPassword1' } }, response);
    return response;
  };

  try {
    for (const identifier of [account.email, account.phone, account.username]) {
      const response = await login(identifier);
      assert.equal(response.statusCode, 200, `login failed for ${identifier}`);
      assert.ok(response.body.data.token);
      assert.equal(response.body.data.user.id, account.id);
    }
  } finally {
    users.splice(users.indexOf(account), 1);
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});
