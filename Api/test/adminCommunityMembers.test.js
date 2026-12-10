const assert = require('node:assert/strict');
const test = require('node:test');
const Community = require('../models/Community');
const {
  getAdminCommunities,
  getCommunities,
} = require('../controllers/communityController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const privateCommunity = {
  _id: '6aae493aa63a06f2f7dad59c',
  name: 'Private readers',
  description: 'A private community',
  type: 'private',
  status: 'approved',
  creator: {
    _id: '6aae493aa63a06f2f7dad59a',
    name: 'Community Creator',
    username: 'creator_reader',
  },
  members: [
    {
      _id: '6aae493aa63a06f2f7dad59a',
      name: 'Community Creator',
      username: 'creator_reader',
    },
    {
      _id: '6aae493aa63a06f2f7dad59b',
      name: 'Book Member',
      username: 'book_member',
    },
  ],
  posts: [],
  createdAt: new Date('2026-10-08T00:00:00.000Z'),
};

const mockCommunityFind = communities => {
  const originalFind = Community.find;
  Community.find = () => {
    const query = {
      populate() { return this; },
      sort: async () => communities,
    };
    return query;
  };
  return () => { Community.find = originalFind; };
};

test('admin community list includes the member list for private communities', async () => {
  const restoreFind = mockCommunityFind([privateCommunity]);
  try {
    const response = createResponse();
    await getAdminCommunities({}, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body.data[0].members, [
      {
        id: '6aae493aa63a06f2f7dad59a',
        name: 'Community Creator',
        username: 'creator_reader',
        isCreator: true,
      },
      {
        id: '6aae493aa63a06f2f7dad59b',
        name: 'Book Member',
        username: 'book_member',
        isCreator: false,
      },
    ]);
  } finally {
    restoreFind();
  }
});

test('regular community list still hides private-community members', async () => {
  const restoreFind = mockCommunityFind([privateCommunity]);
  try {
    const response = createResponse();
    await getCommunities({}, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body.data[0].members, []);
  } finally {
    restoreFind();
  }
});
