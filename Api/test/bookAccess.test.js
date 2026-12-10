const test = require('node:test');
const assert = require('node:assert/strict');
const {
  hasActiveSubscription,
  hasConfirmedBookPurchase,
  hasReadingAccess,
} = require('../services/bookAccess');
const { getBookReadingAsset } = require('../controllers/bookController');

const customerId = 'customer-42';
const bookId = 'book-17';

const subscription = (
  status,
  userId = customerId,
  bookIds = [bookId],
  expiresAt = new Date(Date.now() + 60_000)
) => ({ userId, planId: 'six', status, bookIds, expiresAt });
const order = (status = 'Confirmed', purchasedBookId = bookId, userId = customerId) => ({
  userId,
  status,
  items: [{ bookId: purchasedBookId }],
});

test('active subscription grants reading without an individual purchase', () => {
  const hasSubscription = hasActiveSubscription([subscription('active')], customerId, bookId);
  const hasPurchase = hasConfirmedBookPurchase([], customerId, bookId);

  assert.equal(hasSubscription, true);
  assert.equal(hasPurchase, false);
  assert.equal(hasReadingAccess(hasSubscription, hasPurchase), true);
});

test('confirmed purchase grants reading without a subscription', () => {
  const hasSubscription = hasActiveSubscription([], customerId, bookId);
  const hasPurchase = hasConfirmedBookPurchase([order()], customerId, bookId);

  assert.equal(hasSubscription, false);
  assert.equal(hasPurchase, true);
  assert.equal(hasReadingAccess(hasSubscription, hasPurchase), true);
});

test('expired subscription does not revoke a confirmed individual purchase', () => {
  const hasSubscription = hasActiveSubscription([subscription('expired')], customerId, bookId);
  const hasPurchase = hasConfirmedBookPurchase([order()], customerId, bookId);

  assert.equal(hasSubscription, false);
  assert.equal(hasPurchase, true);
  assert.equal(hasReadingAccess(hasSubscription, hasPurchase), true);
});

test('no active subscription and no matching purchase denies reading', () => {
  const hasSubscription = hasActiveSubscription([subscription('expired')], customerId, bookId);
  const hasPurchase = hasConfirmedBookPurchase([order('Confirmed', 'another-book')], customerId, bookId);

  assert.equal(hasSubscription, false);
  assert.equal(hasPurchase, false);
  assert.equal(hasReadingAccess(hasSubscription, hasPurchase), false);
});

test('active subscription grants access only to the selected books', () => {
  assert.equal(
    hasActiveSubscription([subscription('active')], customerId, 'another-book'),
    false
  );
});

test('active subscription does not grant access after its expiry date', () => {
  const expiredSubscription = subscription('active', customerId, [bookId], new Date(Date.now() - 1));
  assert.equal(hasActiveSubscription([expiredSubscription], customerId, bookId), false);
});

test('reading endpoint never serves an in-memory sample book when the database is disconnected', async () => {
  const req = {
    params: { id: '1' },
    user: { id: customerId },
  };
  const res = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  await getBookReadingAsset(req, res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.success, false);
  assert.match(res.body.message, /database is disconnected/i);
});
