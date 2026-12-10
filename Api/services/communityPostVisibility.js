const getPostAuthorId = post => {
  const author = post.author;
  return author && typeof author === 'object'
    ? author._id?.toString()
    : author?.toString();
};

const isCommunityPostVisible = (post, userId, acceptedFollowIds = new Set()) => {
  const authorId = getPostAuthorId(post);
  if (!authorId) return false;
  if (userId && authorId === String(userId)) return true;

  const isPrivateAccount = Boolean(
    post.author && typeof post.author === 'object' && post.author.isPrivateAccount
  );
  return !isPrivateAccount || acceptedFollowIds.has(authorId);
};

const filterVisibleCommunityPosts = (posts, userId, acceptedFollowIds = new Set()) => (
  posts.filter(post => isCommunityPostVisible(post, userId, acceptedFollowIds))
);

module.exports = {
  filterVisibleCommunityPosts,
};
