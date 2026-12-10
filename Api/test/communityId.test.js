const assert = require('node:assert/strict');
const test = require('node:test');
const BookIdCounter = require('../models/BookIdCounter');
const Community = require('../models/Community');
const {
  formatCommunityId,
  generateNextCommunityId,
  ensureCommunityIds,
} = require('../services/communityId');
const {
  getAdminCommunities,
  getCommunities,
} = require('../controllers/communityController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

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
        sequence = Math.max(sequence, currentSequence.$ifNull[1], existingSequence) + 1;
        hasCounter = true;
        return { sequence };
      } finally {
        release();
      }
    },
  };
};

test('Community IDs use the BB-BC prefix and a two-digit minimum', () => {
  assert.equal(formatCommunityId(1), 'BB-BC01');
  assert.equal(formatCommunityId(9), 'BB-BC09');
  assert.equal(formatCommunityId(100), 'BB-BC100');
});

test('concurrent Community ID allocations remain unique and follow existing IDs', async t => {
  const originalCounterMethods = {
    exists: BookIdCounter.exists,
    updateOne: BookIdCounter.updateOne,
    findOneAndUpdate: BookIdCounter.findOneAndUpdate,
  };
  const originalAggregate = Community.aggregate;
  Object.assign(BookIdCounter, createAtomicCounter());
  Community.aggregate = async () => [{ maxSequence: 6 }];

  try {
    const ids = await Promise.all(
      Array.from({ length: 5 }, () => generateNextCommunityId(Community))
    );
    assert.deepEqual(ids.sort(), [
      'BB-BC07',
      'BB-BC08',
      'BB-BC09',
      'BB-BC10',
      'BB-BC11',
    ]);
  } finally {
    Object.assign(BookIdCounter, originalCounterMethods);
    Community.aggregate = originalAggregate;
  }
});

test('Community schema has an immutable communityId and a sparse unique index', () => {
  const index = Community.schema.indexes().find(([fields, options]) => (
    fields.communityId === 1 && options.unique && options.sparse
  ));
  assert.equal(Community.schema.path('communityId').options.immutable, true);
  assert.ok(index);
});

test('community list APIs expose readable IDs while preserving Mongo IDs in id', async t => {
  const originalFind = Community.find;
  const community = {
    _id: { toString: () => 'mongo-community-id' },
    communityId: 'BB-BC01',
    name: 'Readers',
    description: '',
    type: 'public',
    image: '',
    status: 'approved',
    members: [],
    posts: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };
  Community.find = () => {
    const query = {
      populate() { return this; },
      sort: async () => [community],
    };
    return query;
  };
  t.after(() => { Community.find = originalFind; });

  const customerResponse = createResponse();
  await getCommunities({}, customerResponse);
  assert.equal(customerResponse.body.data[0].id, 'mongo-community-id');
  assert.equal(customerResponse.body.data[0].communityId, 'BB-BC01');

  const adminResponse = createResponse();
  await getAdminCommunities({}, adminResponse);
  assert.equal(adminResponse.body.data[0].id, 'mongo-community-id');
  assert.equal(adminResponse.body.data[0].communityId, 'BB-BC01');
});

test('existing communities are backfilled once without changing their Mongo IDs', async t => {
  const originalCounterMethods = {
    exists: BookIdCounter.exists,
    updateOne: BookIdCounter.updateOne,
    findOneAndUpdate: BookIdCounter.findOneAndUpdate,
  };
  const originalAggregate = Community.aggregate;
  const counter = createAtomicCounter();
  Object.assign(BookIdCounter, counter);
  Community.aggregate = async () => [];

  const documents = [
    { _id: 'community-1', createdAt: 1, name: 'First' },
    { _id: 'community-2', createdAt: 2, name: 'Second' },
  ];
  const collection = {
    createIndex: async () => 'communityId_unique',
    countDocuments: async () => documents.filter(item => !item.communityId).length,
    find: () => ({
      sort: () => ({
        async *[Symbol.asyncIterator]() {
          yield* documents;
        },
      }),
    }),
    updateOne: async (filter, update) => {
      const item = documents.find(entry => entry._id === filter._id);
      if (!item || item.communityId) return { matchedCount: 0 };
      item.communityId = update.$set.communityId;
      return { matchedCount: 1 };
    },
  };
  const mockCommunity = { aggregate: Community.aggregate, collection };

  try {
    assert.equal(await ensureCommunityIds(mockCommunity), 2);
    assert.deepEqual(documents.map(({ _id, communityId }) => [_id, communityId]), [
      ['community-1', 'BB-BC01'],
      ['community-2', 'BB-BC02'],
    ]);
    assert.equal(await ensureCommunityIds(mockCommunity), 0);
    assert.deepEqual(documents.map(item => item._id), ['community-1', 'community-2']);
  } finally {
    Object.assign(BookIdCounter, originalCounterMethods);
    Community.aggregate = originalAggregate;
  }
});
