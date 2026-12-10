const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const test = require('node:test');
const { loginUser, users } = require('../controllers/authController');
const {
  findActiveLockout,
  getRemainingLockoutMs,
  recordFailedLogin,
  resetLoginFailures,
} = require('../services/loginLockout');

const createModel = initialState => {
  const state = { ...initialState };
  const matches = (filter, document) => Object.entries(filter).every(([key, condition]) => {
    if (key === '$or') return condition.some(clause => matches(clause, document));
    const value = document[key];
    if (condition && typeof condition === 'object' && !Array.isArray(condition) && !(condition instanceof Date)) {
      return Object.entries(condition).every(([operator, expected]) => {
        if (operator === '$in') return expected.some(item => item === value || (item === null && value == null));
        if (operator === '$exists') return expected === (value !== undefined);
        if (operator === '$lte') return value != null && new Date(value).getTime() <= expected.getTime();
        if (operator === '$gt') return value != null && new Date(value).getTime() > expected.getTime();
        return false;
      });
    }
    return value === condition || (condition === null && value === undefined);
  });
  const query = operation => ({
    select() { return this; },
    then(resolve, reject) {
      return Promise.resolve().then(operation).then(resolve, reject);
    },
  });

  return {
    state,
    findById: id => query(() => (id === state._id ? { ...state } : null)),
    findOne: filter => query(() => (matches(filter, state) ? { ...state } : null)),
    findOneAndUpdate: (filter, update) => query(() => {
      if (!matches(filter, state)) return null;
      Object.assign(state, update.$set);
      return { ...state };
    }),
    updateOne: async (filter, update) => {
      if (!matches(filter, state)) return { modifiedCount: 0 };
      if (Array.isArray(update)) {
        const stage = state.loginLockoutStage || 0;
        state.failedLoginAttempts = 0;
        state.loginLockoutStage = stage >= 3 ? 0 : stage;
        state.loginLockedUntil = null;
      } else {
        Object.assign(state, update.$set);
      }
      return { modifiedCount: 1 };
    },
  };
};

test('lockout escalates after two failures, then two more, then one more and resets after 24 hours', async () => {
  const now = new Date('2026-04-05T12:00:00Z');
  const Model = createModel({
    _id: 'customer',
    failedLoginAttempts: 0,
    loginLockoutStage: 0,
    loginLockedUntil: null,
  });

  assert.equal((await recordFailedLogin(Model, 'customer', now)).locked, false);
  const firstLock = await recordFailedLogin(Model, 'customer', now);
  assert.equal(firstLock.locked, true);
  assert.equal(firstLock.remainingMs, 60_000);
  assert.equal(Model.state.loginLockoutStage, 1);

  const afterFirstExpiry = new Date(now.getTime() + 60_001);
  assert.equal((await findActiveLockout(Model, 'customer', afterFirstExpiry)), null);
  assert.equal((await recordFailedLogin(Model, 'customer', afterFirstExpiry)).locked, false);
  const secondLock = await recordFailedLogin(Model, 'customer', afterFirstExpiry);
  assert.equal(secondLock.locked, true);
  assert.equal(secondLock.remainingMs, 12 * 60 * 60 * 1000);
  assert.equal(Model.state.loginLockoutStage, 2);

  const afterSecondExpiry = new Date(afterFirstExpiry.getTime() + 12 * 60 * 60 * 1000 + 1);
  assert.equal((await recordFailedLogin(Model, 'customer', afterSecondExpiry)).locked, true);
  assert.equal(getRemainingLockoutMs(Model.state, afterSecondExpiry), 24 * 60 * 60 * 1000);
  assert.equal(Model.state.loginLockoutStage, 3);

  const afterThirdExpiry = new Date(afterSecondExpiry.getTime() + 24 * 60 * 60 * 1000 + 1);
  assert.equal((await recordFailedLogin(Model, 'customer', afterThirdExpiry)).locked, false);
  assert.equal(Model.state.loginLockoutStage, 0);
  assert.equal(Model.state.failedLoginAttempts, 1);
});

test('successful authentication reset clears failures and returns future failures to stage one', async () => {
  const Model = createModel({
    _id: 'customer',
    failedLoginAttempts: 1,
    loginLockoutStage: 2,
    loginLockedUntil: null,
  });

  await resetLoginFailures(Model, 'customer', new Date());
  assert.equal(Model.state.failedLoginAttempts, 0);
  assert.equal(Model.state.loginLockoutStage, 0);
  assert.equal(Model.state.loginLockedUntil, null);
  assert.equal((await recordFailedLogin(Model, 'customer')).locked, false);
  assert.equal(Model.state.failedLoginAttempts, 1);
});

test('parallel failures cannot exceed the first-stage threshold without setting a lock', async () => {
  const now = new Date();
  const Model = createModel({
    _id: 'customer',
    failedLoginAttempts: 0,
    loginLockoutStage: 0,
    loginLockedUntil: null,
  });

  const results = await Promise.all(
    Array.from({ length: 8 }, () => recordFailedLogin(Model, 'customer', now))
  );

  assert.ok(results.some(result => result.locked));
  assert.equal(Model.state.loginLockoutStage, 1);
  assert.ok(getRemainingLockoutMs(Model.state, now) > 0);
});

test('login follows all lockout stages and successful login resets the sequence', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 0 });
  const account = {
    id: 'lockout-controller-test',
    name: 'Lockout Test',
    username: 'lockout-test',
    email: 'lockout-test@example.test',
    phone: '+14155550001',
    role: 'customer',
    password: await bcrypt.hash('CorrectPassword1', 4),
  };
  users.push(account);
  const makeResponse = () => ({
    statusCode: 200,
    headers: {},
    status(code) { this.statusCode = code; return this; },
    set(name, value) { this.headers[name] = value; return this; },
    json(body) { this.body = body; return this; },
  });
  const login = async password => {
    const response = makeResponse();
    await loginUser({ body: { identifier: account.username, password } }, response);
    return response;
  };

  try {
    assert.equal((await login('Incorrect1')).statusCode, 401);
    const stageOneLock = await login('Incorrect1');
    assert.equal(stageOneLock.statusCode, 429);
    assert.ok(Number(stageOneLock.headers['Retry-After']) > 0);
    assert.equal((await login('CorrectPassword1')).statusCode, 429);

    account.loginLockedUntil = new Date(Date.now() - 1);
    assert.equal((await login('Incorrect1')).statusCode, 401);
    const stageTwoLock = await login('Incorrect1');
    assert.equal(stageTwoLock.statusCode, 429);
    assert.equal(Number(stageTwoLock.headers['Retry-After']), 12 * 60 * 60);
    assert.equal((await login('CorrectPassword1')).statusCode, 429);

    account.loginLockedUntil = new Date(Date.now() - 1);
    const stageThreeLock = await login('Incorrect1');
    assert.equal(stageThreeLock.statusCode, 429);
    assert.equal(Number(stageThreeLock.headers['Retry-After']), 24 * 60 * 60);
    assert.equal((await login('CorrectPassword1')).statusCode, 429);

    account.loginLockedUntil = new Date(Date.now() - 1);
    assert.equal((await login('Incorrect1')).statusCode, 401);
    assert.equal(account.loginLockoutStage, 0);
    assert.equal((await login('Incorrect1')).statusCode, 429);
    assert.equal(Number((await login('CorrectPassword1')).headers['Retry-After']), 60);
    assert.equal((await login('CorrectPassword1')).statusCode, 429);
  } finally {
    users.splice(users.indexOf(account), 1);
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }

  const resetAccount = {
    ...account,
    id: 'lockout-reset-test',
    username: 'lockout-reset-test',
    email: 'lockout-reset@example.test',
    failedLoginAttempts: 0,
    loginLockoutStage: 0,
    loginLockedUntil: null,
  };
  users.push(resetAccount);
  try {
    assert.equal((await loginUserFor(resetAccount, 'Incorrect1')).statusCode, 401);
    const successfulLogin = await loginUserFor(resetAccount, 'CorrectPassword1');
    assert.equal(successfulLogin.statusCode, 200);
    assert.equal(resetAccount.failedLoginAttempts, 0);
    assert.equal(resetAccount.loginLockoutStage, 0);
  } finally {
    users.splice(users.indexOf(resetAccount), 1);
  }
});

const loginUserFor = async (account, password) => {
  const response = {
    statusCode: 200,
    set() { return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await loginUser({ body: { identifier: account.username, password } }, response);
  return response;
};
