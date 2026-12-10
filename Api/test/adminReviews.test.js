const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');
const Book = require('../models/Book');
const Order = require('../models/Order');
const Review = require('../models/Review');
const User = require('../models/User');
const {
  deleteAdminReview,
  getAdminReviews,
  getReviewsByBook,
  updateAdminReviewStatus,
} = require('../controllers/reviewController');

const response = () => ({
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('admin reviews response uses catalog genres and real review records', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originals = {
    bookFind: Book.find,
    reviewFind: Review.find,
    userFind: User.find,
    orderFind: Order.find,
  };
  const book = {
    _id: 'book-1',
    title: 'Real Book',
    author: 'Real Author',
    category: 'Mystery',
    image: 'https://example.test/cover.jpg',
  };
  const books = [
    book,
    {
      _id: 'book-no-reviews',
      title: 'Catalog Book',
      author: 'Catalog Author',
      category: 'Fiction',
    },
  ];
  const reviewRecords = [
    {
      _id: 'review-approved',
      bookId: 'book-1',
      userId: '64b000000000000000000001',
      userName: 'Stored Reader',
      rating: 5,
      comment: 'Approved review text.',
      status: 'Approved',
      createdAt: new Date('2026-10-25T10:00:00.000Z'),
    },
    {
      _id: 'review-pending',
      bookId: 'book-1',
      userId: '64b000000000000000000002',
      userName: 'Pending Reader',
      rating: 1,
      comment: 'Pending review text.',
      status: 'Pending',
      createdAt: new Date('2026-10-26T10:00:00.000Z'),
    },
  ];
  Book.find = () => ({
    select: () => ({ lean: async () => books }),
  });
  Review.find = () => ({
    sort: () => ({ lean: async () => reviewRecords }),
  });
  User.find = () => ({
    select: () => ({
      lean: async () => [
        { _id: '64b000000000000000000001', name: 'Actual Customer' },
        { _id: '64b000000000000000000002', name: 'Pending Customer' },
      ],
    }),
  });
  Order.find = () => ({
    select: () => ({
      lean: async () => [{
        orderId: 'ORDER-100',
        userId: '64b000000000000000000001',
        total: 99,
        items: [{ bookId: 'book-1', title: 'Real Book', price: 99, quantity: 1 }],
      }],
    }),
  });
  mongoose.connection.readyState = 1;

  try {
    const res = response();
    await getAdminReviews({}, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data.genres, ['Fiction', 'Mystery']);
    assert.equal(res.body.data.books.length, 1);
    assert.equal(res.body.data.books[0].reviewCount, 2);
    assert.equal(res.body.data.books[0].averageRating, 5);
    assert.equal(res.body.data.reviews[0].customerName, 'Actual Customer');
    assert.equal(res.body.data.reviews[0].orderId, 'ORDER-100');
    assert.equal(res.body.data.reviews[0].purchaseAmount, 99);
    assert.equal(res.body.data.reviews[1].status, 'Pending');
  } finally {
    Book.find = originals.bookFind;
    Review.find = originals.reviewFind;
    User.find = originals.userFind;
    Order.find = originals.orderFind;
    mongoose.connection.readyState = originalReadyState;
  }
});

test('admin can persist review moderation status and delete a review', async () => {
  const originalFindByIdAndUpdate = Review.findByIdAndUpdate;
  const originalFindByIdAndDelete = Review.findByIdAndDelete;
  Review.findByIdAndUpdate = () => ({
    lean: async () => ({ _id: 'review-1', status: 'Flagged' }),
  });
  Review.findByIdAndDelete = () => ({
    lean: async () => ({ _id: 'review-1' }),
  });

  try {
    const updateResponse = response();
    await updateAdminReviewStatus({ params: { id: 'review-1' }, body: { status: 'Flagged' } }, updateResponse);
    assert.equal(updateResponse.statusCode, 200);
    assert.equal(updateResponse.body.data.status, 'Flagged');

    const deleteResponse = response();
    await deleteAdminReview({ params: { id: 'review-1' } }, deleteResponse);
    assert.equal(deleteResponse.statusCode, 200);
    assert.equal(deleteResponse.body.data.id, 'review-1');
  } finally {
    Review.findByIdAndUpdate = originalFindByIdAndUpdate;
    Review.findByIdAndDelete = originalFindByIdAndDelete;
  }
});

test('customer review endpoint exposes approved and legacy reviews but not pending reviews', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originalFind = Review.find;
  mongoose.connection.readyState = 1;
  Review.find = () => ({
    sort: () => ({
      lean: async () => [
        { _id: 'approved', bookId: 'book-1', rating: 5, comment: 'Visible', status: 'Approved' },
        { _id: 'legacy', bookId: 'book-1', rating: 4, comment: 'Legacy visible' },
      ],
    }),
  });

  try {
    const res = response();
    await getReviewsByBook({ params: { bookId: 'book-1' } }, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data.map(review => review.id), ['approved', 'legacy']);
  } finally {
    Review.find = originalFind;
    mongoose.connection.readyState = originalReadyState;
  }
});
