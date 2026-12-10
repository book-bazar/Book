const assert = require('node:assert/strict');
const test = require('node:test');
const Book = require('../models/Book');
const {
  formatBookId,
  generateNextBookId,
  ensureBookIds,
} = require('../services/bookId');

const createAtomicCounter = () => {
  let sequence = 0;
  let hasCounter = false;
  let operationQueue = Promise.resolve();

  return {
    exists: async () => hasCounter,
    updateOne: async (_filter, update) => {
      sequence = Math.max(sequence, update.$max.sequence);
      hasCounter = true;
      return { acknowledged: true };
    },
    findOneAndUpdate: async (_filter, pipeline) => {
      let release;
      const previousOperation = operationQueue;
      operationQueue = new Promise(resolve => { release = resolve; });
      await previousOperation;

      try {
        const [currentSequence, existingSequence] = pipeline[0].$set.sequence.$add[0].$max;
        const currentValue = currentSequence.$ifNull[1];
        sequence = Math.max(sequence, currentValue, existingSequence) + 1;
        hasCounter = true;
        return { sequence };
      } finally {
        release();
      }
    },
  };
};

test('Book ID formatting uses a two-digit minimum without truncating larger values', () => {
  assert.equal(formatBookId(1), 'BB-B01');
  assert.equal(formatBookId(9), 'BB-B09');
  assert.equal(formatBookId(100), 'BB-B100');
});

test('concurrent Book ID allocations remain unique and continue after existing IDs', async () => {
  const existingBookIds = ['BB-B02', 'BB-B09', 'invalid-id'];
  const BookModel = {
    aggregate: async () => [{
      maxSequence: Math.max(...existingBookIds
        .map(id => /^BB-B(\d+)$/.exec(id))
        .filter(Boolean)
        .map(match => Number(match[1]))),
    }],
  };
  const CounterModel = createAtomicCounter();

  const generated = await Promise.all(
    Array.from({ length: 5 }, () => generateNextBookId(BookModel, CounterModel))
  );

  assert.deepEqual(generated.sort(), [
    'BB-B10',
    'BB-B11',
    'BB-B12',
    'BB-B13',
    'BB-B14',
  ]);
});

test('Book schema stores a separate immutable ID with a sparse unique index', () => {
  const index = Book.schema.indexes().find(([fields, options]) => (
    fields.bookId === 1 && options.unique && options.sparse
  ));

  assert.ok(Book.schema.path('bookId'));
  assert.equal(Book.schema.path('bookId').options.immutable, true);
  assert.ok(index);
});

test('existing books are assigned stable IDs in the Admin list order', async () => {
  const counter = createAtomicCounter();
  const documents = [
    { _id: 'newest-active', approved: true, createdAt: 3 },
    { _id: 'older-active', approved: true, createdAt: 2 },
    { _id: 'pending', approved: false, createdAt: 1 },
  ];
  const booksById = new Map(documents.map(book => [book._id, book]));
  const assignments = [];
  const BookModel = {
    aggregate: async () => [],
    collection: {
      createIndex: async () => 'bookId_unique',
      countDocuments: async filter => [...booksById.values()].filter(book => !book.bookId).length,
      find: (_filter, _options) => ({
        sort: () => ({
          async *[Symbol.asyncIterator]() {
            yield* documents;
          },
        }),
      }),
      updateOne: async (filter, update) => {
        const book = booksById.get(filter._id);
        if (!book || book.bookId) return { matchedCount: 0 };
        book.bookId = update.$set.bookId;
        assignments.push([book._id, book.bookId]);
        return { matchedCount: 1 };
      },
    },
  };

  const assignedCount = await ensureBookIds(BookModel, counter);
  assert.equal(assignedCount, 3);
  assert.deepEqual(assignments, [
    ['newest-active', 'BB-B01'],
    ['older-active', 'BB-B02'],
    ['pending', 'BB-B03'],
  ]);
  assert.equal(await ensureBookIds(BookModel, counter), 0);
  assert.equal(booksById.get('newest-active').bookId, 'BB-B01');
});
