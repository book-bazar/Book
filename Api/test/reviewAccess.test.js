const assert = require('node:assert/strict');
const test = require('node:test');
const { canReviewBook } = require('../controllers/reviewController');

const userId = 'review-user';
const bookId = 'review-book';

test('a confirmed purchase allows its owner to review the purchased book', () => {
  const orders = [{
    userId,
    status: 'Confirmed',
    items: [{ bookId }],
  }];

  assert.equal(canReviewBook(orders, [], userId, bookId), true);
});

test('an active subscription allows reviews only for selected books', () => {
  const subscriptions = [{
    userId,
    status: 'active',
    bookIds: [bookId],
    expiresAt: new Date(Date.now() + 60_000),
  }];

  assert.equal(canReviewBook([], subscriptions, userId, bookId), true);
  assert.equal(canReviewBook([], subscriptions, userId, 'another-book'), false);
});

test('unconfirmed orders and expired subscriptions do not allow a review', () => {
  const orders = [{
    userId,
    status: 'pending',
    items: [{ bookId }],
  }];
  const subscriptions = [{
    userId,
    status: 'active',
    bookIds: [bookId],
    expiresAt: new Date(Date.now() - 60_000),
  }];

  assert.equal(canReviewBook(orders, subscriptions, userId, bookId), false);
});

test('another customer cannot use a purchase to review the book', () => {
  const orders = [{
    userId,
    status: 'Confirmed',
    items: [{ bookId }],
  }];

  assert.equal(canReviewBook(orders, [], 'another-user', bookId), false);
});
