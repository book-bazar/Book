const assert = require('node:assert/strict');
const test = require('node:test');
const {
  activateSubscription,
  subscriptionPlans,
  updateCustomerSubscriptionBooks,
  userSubscriptions,
} = require('../controllers/subscriptionController');

test('subscription plans define the requested prices, book limits, and durations', () => {
  assert.deepEqual(
    subscriptionPlans.map(({ id, price, durationMonths, bookLimit }) => ({ id, price, durationMonths, bookLimit })),
    [
      { id: 'month', price: 149, durationMonths: 1, bookLimit: 3 },
      { id: 'six', price: 599, durationMonths: 6, bookLimit: 8 },
      { id: 'year', price: 1199, durationMonths: 12, bookLimit: 16 },
    ]
  );
});

test('subscription activation requires exactly the selected plan book limit', async () => {
  await assert.rejects(
    activateSubscription({
      userId: 'subscription-test',
      planId: 'month',
      bookIds: ['book-1'],
      razorpayOrderId: 'order-test',
      razorpayPaymentId: 'payment-test',
    }),
    /Select zero or exactly 3 books/
  );
});

test('subscription activation can defer book selection until after payment', async () => {
  const userId = 'subscription-test-deferred';
  try {
    const result = await activateSubscription({
      userId,
      planId: 'month',
      bookIds: [],
      razorpayOrderId: 'order-test-deferred',
      razorpayPaymentId: 'payment-test-deferred',
    });

    assert.deepEqual(result.bookIds, []);
    assert.equal(result.status, 'active');
  } finally {
    const index = userSubscriptions.findIndex(item => item.userId === userId);
    if (index >= 0) userSubscriptions.splice(index, 1);
  }
});

test('customers can choose subscription books after activation within their plan limit', async () => {
  const userId = 'subscription-test-post-selection';
  const response = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  try {
    await activateSubscription({
      userId,
      planId: 'month',
      bookIds: [],
      razorpayOrderId: 'order-test-post-selection',
      razorpayPaymentId: 'payment-test-post-selection',
    });
    await updateCustomerSubscriptionBooks(
      { user: { id: userId }, body: { bookIds: ['book-1'] } },
      response
    );

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body.data.bookIds, ['book-1']);
  } finally {
    const index = userSubscriptions.findIndex(item => item.userId === userId);
    if (index >= 0) userSubscriptions.splice(index, 1);
  }
});

test('subscription activation stores only the selected book IDs', async () => {
  const userId = 'subscription-test-valid';
  try {
    const result = await activateSubscription({
      userId,
      planId: 'month',
      bookIds: ['book-1', 'book-2', 'book-3', 'book-1'],
      razorpayOrderId: 'order-test-valid',
      razorpayPaymentId: 'payment-test-valid',
    });

    assert.deepEqual(result.bookIds, ['book-1', 'book-2', 'book-3']);
    assert.equal(result.status, 'active');
    assert.ok(result.expiresAt > result.startsAt);
  } finally {
    const index = userSubscriptions.findIndex(item => item.userId === userId);
    if (index >= 0) {
      userSubscriptions.splice(index, 1);
    }
  }
});
