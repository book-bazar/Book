const test = require('node:test');
const assert = require('node:assert/strict');
const { filterVisibleCommunityPosts } = require('../services/communityPostVisibility');

const post = (authorId, isPrivateAccount) => ({
  author: {
    _id: authorId,
    isPrivateAccount,
  },
});

test('public-account posts are visible to any community viewer', () => {
  assert.equal(
    filterVisibleCommunityPosts([post('public-user', false)], 'viewer').length,
    1
  );
});

test('private-account posts are visible to their owner', () => {
  assert.equal(
    filterVisibleCommunityPosts([post('private-user', true)], 'private-user').length,
    1
  );
});

test('private-account posts stay hidden unless the follow is accepted', () => {
  const privatePost = post('private-user', true);

  assert.equal(filterVisibleCommunityPosts([privatePost], 'viewer').length, 0);
  assert.equal(filterVisibleCommunityPosts([privatePost], 'viewer', new Set()).length, 0);
  assert.equal(
    filterVisibleCommunityPosts([privatePost], 'viewer', new Set(['private-user'])).length,
    1
  );
});

test('removing an accepted follow hides private-account posts again', () => {
  const privatePost = post('private-user', true);

  assert.equal(
    filterVisibleCommunityPosts([privatePost], 'viewer', new Set(['private-user'])).length,
    1
  );
  assert.equal(filterVisibleCommunityPosts([privatePost], 'viewer', new Set()).length, 0);
});
