const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const Book = require('../models/Book');
const BookView = require('../models/BookView');
const {
  getReadingProgress,
  saveReadingProgress,
} = require('../controllers/readingProgressController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const createQuery = value => ({
  select() { return this; },
  sort() { return this; },
  lean: async () => value,
});

const originals = {
  readyState: mongoose.connection.readyState,
  bookFindOne: Book.findOne,
  bookViewFind: BookView.find,
  bookViewFindOne: BookView.findOne,
  bookViewFindOneAndUpdate: BookView.findOneAndUpdate,
  bookViewUpdateOne: BookView.updateOne,
};

test('reading progress upserts one user-scoped BookView and computes PDF position', async () => {
  mongoose.connection.readyState = 1;
  Book.findOne = () => createQuery({ _id: 'book-database-id', id: 'book-client-id' });
  BookView.updateOne = async () => ({ modifiedCount: 1 });
  const savedByUser = new Map();
  let capturedFilter;
  BookView.findOneAndUpdate = (filter, update) => {
    capturedFilter = filter;
    const key = `${filter.bookId}:${filter.userId}`;
    const record = {
      ...savedByUser.get(key),
      ...update.$setOnInsert,
      ...update.$set,
    };
    savedByUser.set(key, record);
    return { lean: async () => record };
  };

  try {
    const response = createResponse();
    await saveReadingProgress({
      params: { id: 'book-client-id' },
      user: { id: 'customer-one' },
      body: {
        progress: 99,
        page: 2,
        totalPages: 5,
        completed: false,
        positionUpdatedAt: '2026-10-23T08:00:00.000Z',
      },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.bookId, 'book-database-id');
    assert.equal(response.body.data.progress, 25);
    assert.equal(response.body.data.completed, false);
    assert.equal(capturedFilter.userId, 'customer-one');
    assert.equal(savedByUser.size, 1);

    const anotherUserResponse = createResponse();
    await saveReadingProgress({
      params: { id: 'book-client-id' },
      user: { id: 'customer-two' },
      body: { progress: 0, page: 1, totalPages: 5, completed: false },
    }, anotherUserResponse);
    assert.equal(anotherUserResponse.statusCode, 200);
    assert.equal(savedByUser.size, 2);
    assert.equal(savedByUser.get('book-database-id:customer-two').progress, 0);
  } finally {
    mongoose.connection.readyState = originals.readyState;
    Book.findOne = originals.bookFindOne;
    BookView.findOneAndUpdate = originals.bookViewFindOneAndUpdate;
    BookView.updateOne = originals.bookViewUpdateOne;
  }
});

test('reading history query is scoped to the authenticated user and sorted by recency', async () => {
  mongoose.connection.readyState = 1;
  let capturedFilter;
  let sortArguments;
  const record = {
    bookId: 'book-1',
    userId: 'customer-one',
    startedAt: new Date('2026-10-23T07:00:00.000Z'),
    progress: 0,
    completed: false,
  };
  BookView.find = filter => {
    capturedFilter = filter;
    return {
      sort(order) {
        sortArguments = order;
        return this;
      },
      lean: async () => [record],
    };
  };

  try {
    const response = createResponse();
    await getReadingProgress({ user: { id: 'customer-one' } }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(capturedFilter.userId, 'customer-one');
    assert.equal(response.body.data[0].bookId, 'book-1');
    assert.equal(response.body.data[0].progress, 0);
    assert.deepEqual(sortArguments, { lastReadAt: -1, positionUpdatedAt: -1, startedAt: -1 });
  } finally {
    mongoose.connection.readyState = originals.readyState;
    BookView.find = originals.bookViewFind;
  }
});

test('invalid PDF page positions are rejected without writing a record', async () => {
  mongoose.connection.readyState = 1;
  Book.findOne = () => createQuery({ _id: 'book-database-id' });
  let writeCalled = false;
  BookView.updateOne = async () => {
    writeCalled = true;
  };

  try {
    const response = createResponse();
    await saveReadingProgress({
      params: { id: 'book-client-id' },
      user: { id: 'customer-one' },
      body: { progress: 100, page: 6, totalPages: 5, completed: true },
    }, response);
    assert.equal(response.statusCode, 400);
    assert.equal(writeCalled, false);
  } finally {
    mongoose.connection.readyState = originals.readyState;
    Book.findOne = originals.bookFindOne;
    BookView.updateOne = originals.bookViewUpdateOne;
  }
});

test('BookView retains its unique user/book index for progress upserts', () => {
  const uniqueUserBookIndex = BookView.schema.indexes().find(([fields, options]) => (
    fields.bookId === 1 &&
    fields.userId === 1 &&
    options.unique === true
  ));
  assert.ok(uniqueUserBookIndex);
  assert.ok(BookView.schema.path('cfi'));
  assert.ok(BookView.schema.path('startedAt'));
});
