const assert = require('node:assert/strict');
const test = require('node:test');
const Author = require('../models/Author');
const BookIdCounter = require('../models/BookIdCounter');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const mongoose = require('mongoose');
const { getAllCustomers } = require('../controllers/customerController');
const {
  ACCOUNT_ID_CONFIG,
  formatAccountId,
  generateNextAccountId,
  ensureAccountIds,
} = require('../services/accountId');

const createAtomicCounters = () => {
  const sequences = new Map();
  let operationQueue = Promise.resolve();

  return {
    exists: async filter => sequences.has(filter._id),
    updateOne: async (filter, update) => {
      sequences.set(filter._id, Math.max(
        sequences.get(filter._id) || 0,
        update.$max.sequence
      ));
      return { acknowledged: true };
    },
    findOneAndUpdate: async (filter, update) => {
      let release;
      const previousOperation = operationQueue;
      operationQueue = new Promise(resolve => { release = resolve; });
      await previousOperation;
      try {
        const sequence = (sequences.get(filter._id) || 0) + update.$inc.sequence;
        sequences.set(filter._id, sequence);
        return { sequence };
      } finally {
        release();
      }
    },
  };
};

test('vendor, author, and customer IDs use separate prefixes and minimum widths', () => {
  assert.equal(formatAccountId('vendor', 1), 'BB-V01');
  assert.equal(formatAccountId('author', 1), 'BB-A01');
  assert.equal(formatAccountId('customer', 1), 'BB-CU01');
  assert.equal(formatAccountId('vendor', 100), 'BB-V100');
  assert.equal(formatAccountId('author', 100), 'BB-A100');
  assert.equal(formatAccountId('customer', 100), 'BB-CU100');
});

test('concurrent account IDs remain unique and counters remain independent', async t => {
  const originals = {
    exists: BookIdCounter.exists,
    updateOne: BookIdCounter.updateOne,
    findOneAndUpdate: BookIdCounter.findOneAndUpdate,
  };
  Object.assign(BookIdCounter, createAtomicCounters());
  const model = { aggregate: async () => [] };

  try {
    const [vendors, authors, customers] = await Promise.all([
      Promise.all(Array.from({ length: 10 }, () => generateNextAccountId(model, 'vendor'))),
      Promise.all(Array.from({ length: 10 }, () => generateNextAccountId(model, 'author'))),
      Promise.all(Array.from({ length: 10 }, () => generateNextAccountId(model, 'customer'))),
    ]);

    assert.equal(new Set(vendors).size, 10);
    assert.equal(new Set(authors).size, 10);
    assert.equal(new Set(customers).size, 10);
    assert.equal(vendors[0], 'BB-V01');
    assert.equal(authors[0], 'BB-A01');
    assert.equal(customers[0], 'BB-CU01');
    assert.equal(vendors[9], 'BB-V10');
    assert.equal(authors[9], 'BB-A10');
    assert.equal(customers[9], 'BB-CU10');
  } finally {
    Object.assign(BookIdCounter, originals);
  }
});

test('account schemas contain separate immutable fields and unique sparse indexes', () => {
  for (const [schema, type] of [
    [Vendor.schema, 'vendor'],
    [Author.schema, 'author'],
    [User.schema, 'customer'],
  ]) {
    const field = ACCOUNT_ID_CONFIG[type].field;
    const index = schema.indexes().find(([fields, options]) => (
      fields[field] === 1 && options.unique && options.sparse
    ));
    assert.equal(schema.path(field).options.immutable, true);
    assert.ok(index);
  }
  assert.ok(User.schema.path('authorId'));
});

test('migration fills missing account IDs once and preserves existing values and Mongo IDs', async t => {
  const originals = {
    exists: BookIdCounter.exists,
    updateOne: BookIdCounter.updateOne,
    findOneAndUpdate: BookIdCounter.findOneAndUpdate,
  };
  Object.assign(BookIdCounter, createAtomicCounters());
  const records = [
    { _id: 'existing-id', vendorId: 'BB-V04', createdAt: 1 },
    { _id: 'missing-one', createdAt: 2 },
    { _id: 'missing-two', createdAt: 3 },
  ];
  const Model = {
    aggregate: async pipeline => {
      const field = Object.keys(pipeline[0].$match).find(key => key === 'vendorId');
      const highest = records.reduce((value, record) => {
        const match = new RegExp(`^BB-V(\\d+)$`).exec(record[field] || '');
        return match ? Math.max(value, Number(match[1])) : value;
      }, 0);
      return [{ maxSequence: highest }];
    },
    collection: {
      createIndex: async () => 'vendorId_unique',
      countDocuments: async () => records.filter(record => !record.vendorId).length,
      find: () => ({
        sort: () => ({
          async *[Symbol.asyncIterator]() {
            yield* records.filter(record => !record.vendorId);
          },
        }),
      }),
      updateOne: async (filter, update) => {
        const record = records.find(item => item._id === filter._id);
        if (!record || record.vendorId) return { matchedCount: 0 };
        record.vendorId = update.$set.vendorId;
        return { matchedCount: 1 };
      },
    },
  };

  try {
    assert.equal(await ensureAccountIds(Model, 'vendor'), 2);
    assert.deepEqual(records.map(({ _id, vendorId }) => [_id, vendorId]), [
      ['existing-id', 'BB-V04'],
      ['missing-one', 'BB-V05'],
      ['missing-two', 'BB-V06'],
    ]);
    assert.equal(await ensureAccountIds(Model, 'vendor'), 0);
    assert.equal(records[0]._id, 'existing-id');
  } finally {
    Object.assign(BookIdCounter, originals);
  }
});

test('Admin customer API exposes customerId while keeping Mongo _id as operation id', async t => {
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  const originalFind = User.find;
  Object.defineProperty(mongoose.connection, 'readyState', {
    configurable: true,
    writable: true,
    value: 1,
  });
  User.find = async () => [{
    _id: 'mongo-customer-id',
    customerId: 'BB-CU03',
    role: 'customer',
    name: 'Customer',
    email: 'customer@example.test',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  }];
  t.after(() => {
    User.find = originalFind;
    if (readyStateDescriptor) {
      Object.defineProperty(mongoose.connection, 'readyState', readyStateDescriptor);
    } else {
      delete mongoose.connection.readyState;
    }
  });

  const response = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await getAllCustomers({}, response);

  assert.equal(response.body.data[0].id, 'mongo-customer-id');
  assert.equal(response.body.data[0].customerId, 'BB-CU03');
});
