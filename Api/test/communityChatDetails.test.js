const assert = require('node:assert/strict');
const test = require('node:test');
const Community = require('../models/Community');
const User = require('../models/User');
const { getCommunityChatDetails } = require('../controllers/communityController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const buildUserQuery = users => ({
  select() { return this; },
  lean: async () => users,
});

test('community chat details return unique member names and a matching member count', async () => {
  const originalCommunityFindById = Community.findById;
  const originalUserFind = User.find;
  const communityId = '6aae493aa63a06f2f7dad59c';
  const creatorId = '6aae493aa63a06f2f7dad59a';
  const memberId = '6aae493aa63a06f2f7dad59b';
  let userQuery;

  Community.findById = () => ({
    select: async () => ({
      _id: communityId,
      communityId: 'BB-BC01',
      name: 'Book lovers',
      description: 'Readers together',
      image: 'https://example.test/community.png',
      type: 'public',
      status: 'approved',
      creator: creatorId,
      members: [creatorId, memberId, memberId],
      chat: { status: 'approved' },
    }),
  });
  User.find = query => {
    userQuery = query;
    return buildUserQuery([
      { _id: creatorId, name: 'Creator Reader', username: 'creator_reader', email: 'private@example.test' },
      { _id: memberId, name: 'Book Member', username: 'book_member', phone: 'private' },
    ]);
  };

  try {
    const response = createResponse();
    await getCommunityChatDetails({
      params: { id: communityId },
      user: { id: memberId },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(userQuery._id.$in, [creatorId, memberId]);
    assert.deepEqual(response.body.data, {
      id: communityId,
      communityId: 'BB-BC01',
      name: 'Book lovers',
      description: 'Readers together',
      image: 'https://example.test/community.png',
      memberCount: 2,
      members: [
        { id: creatorId, name: 'Creator Reader', isCreator: true },
        { id: memberId, name: 'Book Member', isCreator: false },
      ],
    });
  } finally {
    Community.findById = originalCommunityFindById;
    User.find = originalUserFind;
  }
});

test('community chat details deny nonmembers of private communities', async () => {
  const originalCommunityFindById = Community.findById;
  const originalUserFind = User.find;
  const communityId = '6aae493aa63a06f2f7dad59c';
  let memberLookupCount = 0;

  Community.findById = () => ({
    select: async () => ({
      _id: communityId,
      name: 'Private readers',
      description: '',
      image: '',
      type: 'private',
      status: 'approved',
      creator: '6aae493aa63a06f2f7dad59a',
      members: ['6aae493aa63a06f2f7dad59b'],
      chat: { status: 'approved' },
    }),
  });
  User.find = () => {
    memberLookupCount += 1;
    return buildUserQuery([]);
  };

  try {
    const response = createResponse();
    await getCommunityChatDetails({
      params: { id: communityId },
      user: { id: '6aae493aa63a06f2f7dad59d' },
    }, response);

    assert.equal(response.statusCode, 403);
    assert.equal(memberLookupCount, 0);
  } finally {
    Community.findById = originalCommunityFindById;
    User.find = originalUserFind;
  }
});
