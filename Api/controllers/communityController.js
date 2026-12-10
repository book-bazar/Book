const crypto = require('crypto');
const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const { removeStorageFile, uploadCommunityImage } = require('../services/supabaseStorage');
const { filterVisibleCommunityPosts } = require('../services/communityPostVisibility');
const communityChatNotifications = require('../services/communityChatNotifications');
const { countUnreadMessages } = require('../services/chatUnreadCounts');
const { generateNextCommunityId } = require('../services/communityId');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = id => typeof id === 'string' && UUID_REGEX.test(id.trim());

const getAcceptedFollowIds = async userId => {
  if (!isValidUuid(userId)) return new Set();
  const supabase = getSupabaseAdmin();
  const { data: follows, error } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', userId)
    .eq('status', 'accepted');
  if (error) throw new Error(error.message);
  return new Set((follows || []).map(follow => String(follow.following_id)));
};

const fetchUsersMap = async userIds => {
  const uniqueIds = [...new Set((userIds || []).map(String).filter(isValidUuid))];
  if (uniqueIds.length === 0) return new Map();

  const supabase = getSupabaseAdmin();
  const { data: users, error } = await supabase
    .from('users')
    .select('id, name, username, is_private_account')
    .in('id', uniqueIds);
  if (error) throw new Error(error.message);

  return new Map((users || []).map(user => [
    String(user.id),
    {
      _id: user.id,
      id: user.id,
      name: user.name,
      username: user.username || '',
      isPrivateAccount: Boolean(user.is_private_account),
    },
  ]));
};

const collectCommunityUserIds = communities => {
  const ids = [];
  for (const c of communities || []) {
    if (c.creator_id) ids.push(c.creator_id);
    for (const m of c.members || []) ids.push(m);
    for (const post of c.posts || []) {
      if (post.author) ids.push(typeof post.author === 'object' ? post.author.id || post.author._id : post.author);
      for (const comment of post.comments || []) {
        if (comment.author) ids.push(typeof comment.author === 'object' ? comment.author.id || comment.author._id : comment.author);
      }
    }
    for (const inv of c.invitations || []) {
      if (inv.invitedBy) ids.push(inv.invitedBy);
    }
    for (const reqItem of c.join_requests || []) {
      if (reqItem.user) ids.push(reqItem.user);
    }
    for (const msg of c.chat?.messages || []) {
      const msgAuthor = msg.author || msg.senderId;
      if (msgAuthor) ids.push(typeof msgAuthor === 'object' ? msgAuthor.id || msgAuthor._id : msgAuthor);
    }
  }
  return ids;
};

const isCommunityMember = (community, userId) => (
  Boolean(userId) && (
    String(community.creator_id) === String(userId) ||
    (community.members || []).some(member => String(member?._id || member?.id || member) === String(userId))
  )
);

const isCommunityCreator = (community, userId) => (
  Boolean(userId) && String(community.creator_id) === String(userId)
);

const isApprovedCommunity = community => (
  Boolean(community) && (community.status === 'approved' || !community.status)
);

const serializePost = (post, userId, usersById = new Map()) => {
  const rawAuthorId = String(post.author?._id || post.author?.id || post.author || '');
  const authorObj = typeof post.author === 'object' && post.author !== null
    ? post.author
    : usersById.get(rawAuthorId) || null;

  return {
    id: String(post.id || post._id || ''),
    authorId: rawAuthorId,
    author: authorObj
      ? {
        id: String(authorObj.id || authorObj._id),
        name: authorObj.name,
        username: authorObj.username || '',
      }
      : null,
    text: post.text || '',
    image: post.image || '',
    likes: (post.likes || []).map(like => String(like?._id || like?.id || like)),
    isLiked: Boolean(userId) && (post.likes || []).some(like => (
      String(like?._id || like?.id || like) === String(userId)
    )),
    comments: (post.comments || []).map(comment => {
      const commentAuthorId = String(comment.author?._id || comment.author?.id || comment.author || '');
      const commentAuthor = typeof comment.author === 'object' && comment.author !== null
        ? comment.author
        : usersById.get(commentAuthorId) || null;
      return {
        id: String(comment.id || comment._id || ''),
        author: commentAuthor
          ? {
            id: String(commentAuthor.id || commentAuthor._id),
            name: commentAuthor.name,
            username: commentAuthor.username || '',
          }
          : null,
        text: comment.text,
        createdAt: comment.createdAt || null,
      };
    }),
    createdAt: post.createdAt || null,
  };
};

const serializeCommunity = (community, userId, acceptedFollowIds = new Set(), usersById = new Map(), includePrivateDetails = false) => {
  const status = community.status || 'approved';
  const approved = status === 'approved';
  const chatStatus = approved ? 'approved' : (community.chat?.status || status);
  const creatorId = String(community.creator_id || '');
  const creatorUser = usersById.get(creatorId);
  const isCreator = Boolean(userId) && creatorId === String(userId);
  const isMember = isCommunityMember(community, userId);
  const joinRequests = Array.isArray(community.join_requests) ? community.join_requests : [];
  const hasJoinRequest = Boolean(userId) && joinRequests.some(request => (
    String(request.user) === String(userId) && request.status === 'pending'
  ));

  const hydratedPosts = (community.posts || []).map(post => {
    const rawAuthorId = String(post.author?._id || post.author?.id || post.author || '');
    return {
      ...post,
      author: usersById.get(rawAuthorId) || post.author,
    };
  });

  return {
    id: String(community.id),
    communityId: community.community_id || '',
    name: community.name,
    description: community.description || '',
    type: community.type,
    chatAccess: community.chat_access || 'all_members',
    image: community.image || '',
    status,
    creatorName: creatorUser?.name || '',
    creatorId,
    isMember,
    isCreator,
    hasJoinRequest,
    pendingJoinRequestCount: isCreator
      ? joinRequests.filter(request => request.status === 'pending').length
      : 0,
    unreadCount: userId && (community.type !== 'private' || isMember)
      ? countUnreadMessages(community.chat?.messages, userId, 'author')
      : 0,
    chat: community.type === 'private' && !isMember
      ? null
      : approved
        ? {
          id: String(community.id),
          createdAt: community.chat?.createdAt || community.approved_at || community.created_at,
          status: chatStatus,
          available: chatStatus === 'approved',
        }
        : community.chat
          ? {
            id: String(community.id),
            createdAt: community.chat.createdAt,
            status: chatStatus,
            available: false,
          }
          : null,
    members: community.type === 'private' && !isMember && !includePrivateDetails
      ? []
      : (community.members || []).map(memberId => {
        const memberUser = usersById.get(String(memberId));
        return memberUser
          ? {
            id: String(memberUser.id),
            name: memberUser.name,
            username: memberUser.username,
            isCreator: String(memberUser.id) === creatorId,
          }
          : String(memberId);
      }),
    memberCount: (community.members || []).length,
    posts: community.type === 'private' && !isMember && !includePrivateDetails
      ? []
      : filterVisibleCommunityPosts(hydratedPosts, userId, acceptedFollowIds)
        .map(post => serializePost(post, userId, usersById)),
    createdAt: community.created_at,
  };
};

const getCommunityForMember = async (id, userId) => {
  const supabase = getSupabaseAdmin();
  const { data: community, error } = await supabase
    .from('communities')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);

  if (!isApprovedCommunity(community)) {
    return { error: 'not-found' };
  }
  if (community.type === 'private' && !isCommunityMember(community, userId)) {
    return { error: 'not-member' };
  }
  return { community };
};

const resolveCommunityMessageSenders = async messages => {
  const messageAuthorIds = new Map((messages || []).map(message => [
    String(message.id || message._id),
    String(message.senderId || message.author?._id || message.author?.id || message.author || ''),
  ]));
  const authorIds = [...new Set(messageAuthorIds.values())].filter(isValidUuid);

  let adminsById = new Map();
  if (authorIds.length > 0) {
    const supabase = getSupabaseAdmin();
    const { data: admins, error } = await supabase
      .from('admins')
      .select('id, name')
      .in('id', authorIds);
    if (error) throw new Error(error.message);
    adminsById = new Map((admins || []).map(admin => [String(admin.id), admin]));
  }

  return new Map((messages || []).map(message => {
    const msgId = String(message.id || message._id);
    const senderId = messageAuthorIds.get(msgId);
    const admin = adminsById.get(senderId);
    const senderRole = message.senderRole === 'admin' || (!message.senderRole && admin)
      ? 'admin'
      : 'member';
    return [msgId, {
      senderId,
      senderName: message.senderName || (senderRole === 'admin' ? admin?.name : '') || '',
      senderRole,
    }];
  }));
};

const getCommunities = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const [acceptedFollowIds, { data: communities, error }] = await Promise.all([
      getAcceptedFollowIds(req.user?.id),
      supabase
        .from('communities')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
    ]);
    if (error) throw new Error(error.message);

    const usersById = await fetchUsersMap(collectCommunityUserIds(communities));
    return sendSuccess(
      res,
      200,
      'Communities fetched successfully',
      (communities || []).map(community => serializeCommunity(community, req.user?.id, acceptedFollowIds, usersById))
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getAdminCommunities = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const [acceptedFollowIds, { data: communities, error }] = await Promise.all([
      getAcceptedFollowIds(req.user?.id),
      supabase
        .from('communities')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);
    if (error) throw new Error(error.message);

    const usersById = await fetchUsersMap(collectCommunityUserIds(communities));
    return sendSuccess(
      res,
      200,
      'Communities fetched successfully',
      (communities || []).map(community => serializeCommunity(community, req.user?.id, acceptedFollowIds, usersById, true))
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getAdminCommunityMessages = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: community, error } = await supabase
      .from('communities')
      .select('id, name, chat')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!community) return sendError(res, 404, 'Community not found');

    const rawMessages = community.chat?.messages || [];
    const [senderDetails, usersById] = await Promise.all([
      resolveCommunityMessageSenders(rawMessages),
      fetchUsersMap(rawMessages.map(m => m.author || m.senderId)),
    ]);

    const messages = rawMessages.slice(-100).map(message => {
      const msgId = String(message.id || message._id);
      const details = senderDetails.get(msgId) || {};
      const authorUser = usersById.get(String(message.author || message.senderId || ''));
      return {
        id: msgId,
        ...details,
        senderName: details.senderName || authorUser?.name || 'Unknown user',
        text: message.text,
        createdAt: message.createdAt,
      };
    });

    return sendSuccess(res, 200, 'Community chat fetched successfully', {
      communityId: String(community.id),
      communityName: community.name,
      messages,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getCommunityById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: community, error } = await supabase
      .from('communities')
      .select('*')
      .eq('id', id)
      .eq('status', 'approved')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!community) {
      return sendError(res, 404, 'Community not found');
    }

    const [acceptedFollowIds, usersById] = await Promise.all([
      getAcceptedFollowIds(req.user?.id),
      fetchUsersMap(collectCommunityUserIds([community])),
    ]);
    return sendSuccess(
      res,
      200,
      'Community fetched successfully',
      serializeCommunity(community, req.user?.id, acceptedFollowIds, usersById)
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getCommunityChatDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: community, error } = await supabase
      .from('communities')
      .select('id, community_id, name, description, image, type, status, creator_id, members, chat')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);

    if (!isApprovedCommunity(community) || community.chat?.status === 'rejected') {
      return sendError(res, 404, 'Community not found');
    }
    if (community.type === 'private' && !isCommunityMember(community, req.user?.id)) {
      return sendError(res, 403, 'You are not authorized to view this community');
    }

    const creatorId = String(community.creator_id || '');
    const uniqueMemberIds = [...new Set([
      creatorId,
      ...(community.members || []).map(String),
    ].filter(isValidUuid))];

    const usersById = await fetchUsersMap(uniqueMemberIds);
    const members = uniqueMemberIds
      .map(memberId => usersById.get(memberId))
      .filter(Boolean)
      .map(user => ({
        id: String(user.id),
        name: user.name || '',
        isCreator: String(user.id) === creatorId,
      }));

    return sendSuccess(res, 200, 'Community chat details fetched successfully', {
      id: String(community.id),
      communityId: community.community_id || '',
      name: community.name,
      description: community.description || '',
      image: community.image || '',
      memberCount: members.length,
      members,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const createCommunity = async (req, res) => {
  let uploadedImage;
  try {
    const {
      name,
      description = '',
      type = 'public',
      chatAccess = 'all_members',
      image = '',
    } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      return sendError(res, 400, 'Community name is required');
    }
    if (typeof description !== 'string' || typeof image !== 'string' || (image && req.file)) {
      return sendError(res, 400, 'Community description and image must be strings');
    }
    if (!['public', 'private'].includes(type)) {
      return sendError(res, 400, 'Community type must be public or private');
    }
    if (!['all_members', 'admin_only'].includes(chatAccess)) {
      return sendError(res, 400, 'Chat access must be all_members or admin_only');
    }

    if (req.file) {
      uploadedImage = await uploadCommunityImage(req.file);
    }

    const communityId = await generateNextCommunityId();
    const supabase = getSupabaseAdmin();
    const { data: community, error } = await supabase
      .from('communities')
      .insert({
        community_id: communityId,
        name: name.trim(),
        description,
        type,
        chat_access: chatAccess,
        image: uploadedImage?.url || image,
        creator_id: req.user.id,
        status: 'pending',
        chat: { status: 'pending', createdAt: new Date().toISOString(), messages: [] },
        members: [req.user.id],
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);

    const [acceptedFollowIds, usersById] = await Promise.all([
      getAcceptedFollowIds(req.user.id),
      fetchUsersMap(collectCommunityUserIds([community])),
    ]);
    return sendSuccess(
      res,
      201,
      'Community submitted for admin approval',
      serializeCommunity(community, req.user.id, acceptedFollowIds, usersById)
    );
  } catch (error) {
    if (uploadedImage) {
      try {
        await removeStorageFile(uploadedImage.bucket, uploadedImage.storagePath);
      } catch (cleanupError) {
        console.error('Unable to clean up failed community photo upload:', cleanupError.message);
      }
    }
    return sendError(res, 500, error.message);
  }
};

const updateCommunityStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const status = req.body?.status;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }
    if (!['approved', 'rejected'].includes(status)) {
      return sendError(res, 400, 'Community status must be approved or rejected');
    }

    const supabase = getSupabaseAdmin();
    const { data: existingCommunity, error: fetchError } = await supabase
      .from('communities')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!existingCommunity) {
      return sendError(res, 404, 'Community not found');
    }
    if (existingCommunity.status !== 'pending') {
      return sendError(res, 409, 'Only pending communities can be reviewed');
    }

    const nowIso = new Date().toISOString();
    const update = {
      status,
      approved_at: status === 'approved' ? nowIso : null,
    };
    if (existingCommunity.chat) {
      update.chat = {
        status,
        createdAt: existingCommunity.chat?.createdAt || nowIso,
        messages: existingCommunity.chat?.messages || [],
      };
    } else if (status === 'approved') {
      update.chat = {
        status: 'approved',
        createdAt: nowIso,
        messages: [],
      };
    }

    const { data: community, error: updateError } = await supabase
      .from('communities')
      .update(update)
      .eq('id', id)
      .eq('status', 'pending')
      .select('*')
      .maybeSingle();
    if (updateError) throw new Error(updateError.message);
    if (!community) {
      return sendError(res, 409, 'This community has already been reviewed');
    }

    const [acceptedFollowIds, usersById] = await Promise.all([
      getAcceptedFollowIds(req.user?.id),
      fetchUsersMap(collectCommunityUserIds([community])),
    ]);
    return sendSuccess(
      res,
      200,
      status === 'approved' ? 'Community approved successfully' : 'Community rejected',
      serializeCommunity(community, req.user?.id, acceptedFollowIds, usersById)
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const updateCommunityDetails = async (req, res) => {
  let uploadedImage = null;
  let communitySaved = false;
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description = typeof req.body?.description === 'string'
      ? req.body.description.trim()
      : '';
    const type = req.body?.type;
    if (!name) return sendError(res, 400, 'Community name is required');
    if (name.length > 80) return sendError(res, 400, 'Community name must be 80 characters or fewer');
    if (description.length > 500) {
      return sendError(res, 400, 'Community description must be 500 characters or fewer');
    }
    if (!['public', 'private'].includes(type)) {
      return sendError(res, 400, 'Community type must be public or private');
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchError } = await supabase
      .from('communities')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!existing) return sendError(res, 404, 'Community not found');

    const updates = { name, description, type };
    if (req.file) {
      uploadedImage = await uploadCommunityImage(req.file);
      updates.image = uploadedImage.url;
    }

    const { data: community, error: updateError } = await supabase
      .from('communities')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (updateError) throw new Error(updateError.message);
    communitySaved = true;

    const [acceptedFollowIds, usersById] = await Promise.all([
      getAcceptedFollowIds(req.user?.id),
      fetchUsersMap(collectCommunityUserIds([community])),
    ]);
    return sendSuccess(
      res,
      200,
      'Community updated successfully',
      serializeCommunity(community, req.user?.id, acceptedFollowIds, usersById)
    );
  } catch (error) {
    if (uploadedImage && !communitySaved) {
      try {
        await removeStorageFile(uploadedImage.bucket, uploadedImage.storagePath);
      } catch (cleanupError) {
        console.error('Unable to clean up failed community photo update:', cleanupError.message);
      }
    }
    return sendError(res, 500, error.message);
  }
};

const joinCommunity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchError } = await supabase
      .from('communities')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);

    if (!isApprovedCommunity(existing)) {
      return sendError(res, 404, 'Community not found');
    }
    if (existing.type === 'private') {
      return sendError(res, 403, 'Private communities require an invitation');
    }

    const members = [...new Set([...(existing.members || []).map(String), String(req.user.id)])];
    const { data: community, error: updateError } = await supabase
      .from('communities')
      .update({ members })
      .eq('id', id)
      .select('*')
      .single();
    if (updateError) throw new Error(updateError.message);

    const [acceptedFollowIds, usersById] = await Promise.all([
      getAcceptedFollowIds(req.user.id),
      fetchUsersMap(collectCommunityUserIds([community])),
    ]);
    return sendSuccess(
      res,
      200,
      'Joined community successfully',
      serializeCommunity(community, req.user.id, acceptedFollowIds, usersById)
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const requestToJoinCommunity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchError } = await supabase
      .from('communities')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);

    if (!isApprovedCommunity(existing)) {
      return sendError(res, 404, 'Community not found');
    }
    if (existing.type !== 'private') {
      return sendError(res, 400, 'Public communities can be joined directly');
    }
    if (isCommunityMember(existing, req.user.id)) {
      return sendError(res, 409, 'You are already a member of this community');
    }

    const joinRequests = Array.isArray(existing.join_requests) ? existing.join_requests : [];
    if (joinRequests.some(request => String(request.user) === String(req.user.id) && request.status === 'pending')) {
      return sendError(res, 409, 'Your join request is already pending');
    }

    const updatedRequests = [
      ...joinRequests,
      {
        id: crypto.randomUUID(),
        user: String(req.user.id),
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    ];
    const { error: updateError } = await supabase
      .from('communities')
      .update({ join_requests: updatedRequests })
      .eq('id', id);
    if (updateError) throw new Error(updateError.message);

    return sendSuccess(res, 201, 'Join request sent to the community creator', {
      communityId: String(existing.id),
      hasJoinRequest: true,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getCommunityJoinRequests = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: community, error } = await supabase
      .from('communities')
      .select('id, creator_id, join_requests')
      .eq('id', id)
      .eq('creator_id', req.user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!community) {
      return sendError(res, 403, 'Only the community creator can review join requests');
    }

    const pending = (community.join_requests || []).filter(request => request.status === 'pending');
    const usersById = await fetchUsersMap(pending.map(r => r.user));

    const requests = pending.map(request => {
      const user = usersById.get(String(request.user));
      return {
        id: String(request.id || request._id || ''),
        userId: String(request.user || ''),
        name: user?.name || '',
        username: user?.username || '',
        createdAt: request.createdAt || null,
      };
    });
    return sendSuccess(res, 200, 'Community join requests fetched successfully', requests);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const reviewCommunityJoinRequest = async (req, res) => {
  try {
    const { id, requestId } = req.params;
    const decision = req.body?.decision;
    if (!isValidUuid(id) || !isValidUuid(requestId)) {
      return sendError(res, 404, 'Community join request not found');
    }
    if (!['approve', 'reject'].includes(decision)) {
      return sendError(res, 400, 'Decision must be approve or reject');
    }

    const supabase = getSupabaseAdmin();
    const { data: community, error: fetchError } = await supabase
      .from('communities')
      .select('*')
      .eq('id', id)
      .eq('creator_id', req.user.id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!community) {
      return sendError(res, 404, 'Pending join request not found');
    }

    const joinRequests = Array.isArray(community.join_requests) ? community.join_requests : [];
    const targetIndex = joinRequests.findIndex(
      r => String(r.id || r._id) === String(requestId) && r.status === 'pending'
    );
    if (targetIndex === -1) {
      return sendError(res, 404, 'Pending join request not found');
    }

    const targetRequest = joinRequests[targetIndex];
    const updatedRequests = joinRequests.map((r, idx) => (
      idx === targetIndex
        ? {
          ...r,
          status: decision === 'approve' ? 'approved' : 'rejected',
          respondedAt: new Date().toISOString(),
        }
        : r
    ));

    const updates = { join_requests: updatedRequests };
    if (decision === 'approve') {
      updates.members = [...new Set([...(community.members || []).map(String), String(targetRequest.user)])];
    }

    const { data: updatedCommunity, error: updateError } = await supabase
      .from('communities')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (updateError) throw new Error(updateError.message);

    if (decision === 'reject') {
      return sendSuccess(res, 200, 'Community join request rejected');
    }

    const [acceptedFollowIds, usersById] = await Promise.all([
      getAcceptedFollowIds(targetRequest.user),
      fetchUsersMap(collectCommunityUserIds([updatedCommunity])),
    ]);
    return sendSuccess(
      res,
      200,
      'Community join request approved',
      serializeCommunity(updatedCommunity, targetRequest.user, acceptedFollowIds, usersById)
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const inviteCommunityMember = async (req, res) => {
  try {
    const { id } = req.params;
    const username = typeof req.body?.username === 'string'
      ? req.body.username.trim().replace(/^@/, '').toLowerCase()
      : '';
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }
    if (!username) {
      return sendError(res, 400, 'A username is required');
    }

    const supabase = getSupabaseAdmin();
    const { data: community, error: commError } = await supabase
      .from('communities')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (commError) throw new Error(commError.message);

    if (!isApprovedCommunity(community)) {
      return sendError(res, 404, 'Community not found');
    }
    if (!isCommunityMember(community, req.user.id)) {
      return sendError(res, 403, 'Only community members can invite others');
    }

    const escapedUsername = username.replace(/[%_\\]/g, '\\$&');
    const { data: invitee, error: inviteeError } = await supabase
      .from('users')
      .select('id')
      .ilike('username', escapedUsername)
      .maybeSingle();
    if (inviteeError) throw new Error(inviteeError.message);
    if (!invitee) {
      return sendError(res, 404, 'No user was found with that username');
    }
    if (String(invitee.id) === String(req.user.id)) {
      return sendError(res, 400, 'You cannot invite yourself');
    }
    if (isCommunityMember(community, invitee.id)) {
      return sendError(res, 409, 'This user is already a community member');
    }

    const invitations = Array.isArray(community.invitations) ? community.invitations : [];
    const hasPendingInvite = invitations.some(
      inv => String(inv.user) === String(invitee.id) && inv.status === 'pending'
    );
    if (hasPendingInvite) {
      return sendError(res, 409, 'This user is already a member or has a pending invitation');
    }

    const updatedInvitations = [
      ...invitations,
      {
        id: crypto.randomUUID(),
        user: String(invitee.id),
        invitedBy: String(req.user.id),
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    ];
    const { error: updateError } = await supabase
      .from('communities')
      .update({ invitations: updatedInvitations })
      .eq('id', community.id);
    if (updateError) throw new Error(updateError.message);

    return sendSuccess(res, 201, 'Community invitation sent', {
      communityId: String(community.id),
      username,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getMyCommunityInvitations = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: communities, error } = await supabase
      .from('communities')
      .select('id, name, image, type, invitations, created_at')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    const matchingCommunities = (communities || []).filter(c =>
      (c.invitations || []).some(inv => String(inv.user) === String(req.user.id) && inv.status === 'pending')
    );
    const inviterIds = matchingCommunities.flatMap(c =>
      (c.invitations || []).filter(inv => inv.status === 'pending').map(inv => inv.invitedBy)
    );
    const usersById = await fetchUsersMap(inviterIds);

    const invitations = matchingCommunities.flatMap(community => (
      (community.invitations || [])
        .filter(invitation => (
          String(invitation.user) === String(req.user.id) && invitation.status === 'pending'
        ))
        .map(invitation => {
          const inviter = usersById.get(String(invitation.invitedBy));
          return {
            id: String(invitation.id || invitation._id || ''),
            communityId: String(community.id),
            communityName: community.name,
            communityImage: community.image || '',
            communityType: community.type,
            invitedBy: inviter?.name || 'A community member',
            createdAt: invitation.createdAt || null,
          };
        })
    ));

    return sendSuccess(res, 200, 'Community invitations fetched successfully', invitations);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const respondToCommunityInvitation = async (req, res) => {
  try {
    const { id } = req.params;
    const response = req.params.response;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }
    if (!['accept', 'decline'].includes(response)) {
      return sendError(res, 400, 'Invitation response must be accept or decline');
    }

    const supabase = getSupabaseAdmin();
    const { data: community, error: fetchError } = await supabase
      .from('communities')
      .select('*')
      .eq('id', id)
      .eq('status', 'approved')
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!community) {
      return sendError(res, 404, 'Pending community invitation not found');
    }

    const invitations = Array.isArray(community.invitations) ? community.invitations : [];
    const targetIndex = invitations.findIndex(
      inv => String(inv.user) === String(req.user.id) && inv.status === 'pending'
    );
    if (targetIndex === -1) {
      return sendError(res, 404, 'Pending community invitation not found');
    }

    const nowIso = new Date().toISOString();
    const updatedInvitations = invitations.map((inv, idx) => (
      idx === targetIndex
        ? {
          ...inv,
          status: response === 'accept' ? 'accepted' : 'declined',
          respondedAt: nowIso,
        }
        : inv
    ));

    const updates = { invitations: updatedInvitations };
    if (response === 'accept') {
      updates.members = [...new Set([...(community.members || []).map(String), String(req.user.id)])];
      const joinRequests = Array.isArray(community.join_requests) ? community.join_requests : [];
      if (joinRequests.some(r => String(r.user) === String(req.user.id) && r.status === 'pending')) {
        updates.join_requests = joinRequests.map(r => (
          String(r.user) === String(req.user.id) && r.status === 'pending'
            ? { ...r, status: 'approved', respondedAt: nowIso }
            : r
        ));
      }
    }

    const { data: updatedCommunity, error: updateError } = await supabase
      .from('communities')
      .update(updates)
      .eq('id', community.id)
      .select('*')
      .single();
    if (updateError) throw new Error(updateError.message);

    if (response === 'decline') {
      return sendSuccess(res, 200, 'Community invitation declined');
    }

    const [acceptedFollowIds, usersById] = await Promise.all([
      getAcceptedFollowIds(req.user.id),
      fetchUsersMap(collectCommunityUserIds([updatedCommunity])),
    ]);
    return sendSuccess(
      res,
      200,
      'Community invitation accepted',
      serializeCommunity(updatedCommunity, req.user.id, acceptedFollowIds, usersById)
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const createPost = async (req, res) => {
  try {
    const { id } = req.params;
    const { text = '', image = '' } = req.body;
    if (typeof text !== 'string' || typeof image !== 'string') {
      return sendError(res, 400, 'Post text and image must be strings');
    }
    if (!text.trim() && !image.trim()) {
      return sendError(res, 400, 'Post text or image is required');
    }
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const { community, error: accessError } = await getCommunityForMember(id, req.user?.id);
    if (!community) {
      if (accessError === 'not-member') {
        return sendError(res, 403, 'Join this community before posting');
      }
      return sendError(res, 404, 'Community not found');
    }
    if (!isCommunityMember(community, req.user.id)) {
      return sendError(res, 403, 'Join this community before posting');
    }

    const newPost = {
      id: crypto.randomUUID(),
      author: String(req.user.id),
      text: text.trim(),
      image: image.trim(),
      likes: [],
      comments: [],
      createdAt: new Date().toISOString(),
    };
    const updatedPosts = [newPost, ...(Array.isArray(community.posts) ? community.posts : [])];

    const supabase = getSupabaseAdmin();
    const { error: updateError } = await supabase
      .from('communities')
      .update({ posts: updatedPosts })
      .eq('id', community.id);
    if (updateError) throw new Error(updateError.message);

    const usersById = await fetchUsersMap([req.user.id]);
    return sendSuccess(res, 201, 'Post created successfully', serializePost(newPost, req.user.id, usersById));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getPosts = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }
    const { community, error: accessError } = await getCommunityForMember(id, req.user?.id);
    if (!community && accessError === 'not-member') {
      return sendError(res, 403, 'Join this community to view its posts');
    }
    if (!community) {
      return sendError(res, 404, 'Community not found');
    }

    const [acceptedFollowIds, usersById] = await Promise.all([
      getAcceptedFollowIds(req.user?.id),
      fetchUsersMap(collectCommunityUserIds([community])),
    ]);

    const hydratedPosts = (community.posts || []).map(post => {
      const rawAuthorId = String(post.author?._id || post.author?.id || post.author || '');
      return {
        ...post,
        author: usersById.get(rawAuthorId) || post.author,
      };
    });

    return sendSuccess(
      res,
      200,
      'Community posts fetched successfully',
      filterVisibleCommunityPosts(hydratedPosts, req.user?.id, acceptedFollowIds)
        .map(post => serializePost(post, req.user?.id, usersById))
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const setPostLike = async (req, res) => {
  try {
    const { id, postId } = req.params;
    const { liked } = req.body || {};
    if (typeof liked !== 'boolean') {
      return sendError(res, 400, 'liked must be a boolean');
    }
    if (!isValidUuid(id) || !isValidUuid(postId)) {
      return sendError(res, 404, 'Community post not found');
    }

    const { community, error: accessError } = await getCommunityForMember(id, req.user.id);
    if (!community) {
      return sendError(res, accessError === 'not-member' ? 403 : 404, 'Community not found');
    }
    if (!isCommunityMember(community, req.user.id)) {
      return sendError(res, 403, 'Join this community before liking posts');
    }

    const posts = Array.isArray(community.posts) ? community.posts : [];
    const postIndex = posts.findIndex(p => String(p.id || p._id) === String(postId));
    if (postIndex === -1) {
      return sendError(res, 404, 'Community post not found');
    }

    const targetPost = posts[postIndex];
    const currentLikes = (targetPost.likes || []).map(String);
    const nextLikes = liked
      ? [...new Set([...currentLikes, String(req.user.id)])]
      : currentLikes.filter(uid => uid !== String(req.user.id));

    const updatedPost = { ...targetPost, likes: nextLikes };
    const updatedPosts = posts.map((p, idx) => (idx === postIndex ? updatedPost : p));

    const supabase = getSupabaseAdmin();
    const { error: updateError } = await supabase
      .from('communities')
      .update({ posts: updatedPosts })
      .eq('id', community.id);
    if (updateError) throw new Error(updateError.message);

    const usersById = await fetchUsersMap(collectCommunityUserIds([{ posts: [updatedPost] }]));
    return sendSuccess(
      res,
      200,
      'Post like updated successfully',
      serializePost(updatedPost, req.user.id, usersById)
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const addPostComment = async (req, res) => {
  try {
    const { id, postId } = req.params;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      return sendError(res, 400, 'Comment text is required');
    }
    if (text.length > 500) {
      return sendError(res, 400, 'Comment must be 500 characters or fewer');
    }
    if (!isValidUuid(id) || !isValidUuid(postId)) {
      return sendError(res, 404, 'Community post not found');
    }

    const { community, error: accessError } = await getCommunityForMember(id, req.user.id);
    if (!community) {
      return sendError(res, accessError === 'not-member' ? 403 : 404, 'Community not found');
    }
    if (!isCommunityMember(community, req.user.id)) {
      return sendError(res, 403, 'Join this community before commenting');
    }

    const posts = Array.isArray(community.posts) ? community.posts : [];
    const postIndex = posts.findIndex(p => String(p.id || p._id) === String(postId));
    if (postIndex === -1) {
      return sendError(res, 404, 'Community post not found');
    }

    const targetPost = posts[postIndex];
    const newComment = {
      id: crypto.randomUUID(),
      author: String(req.user.id),
      text,
      createdAt: new Date().toISOString(),
    };
    const updatedPost = {
      ...targetPost,
      comments: [...(targetPost.comments || []), newComment],
    };
    const updatedPosts = posts.map((p, idx) => (idx === postIndex ? updatedPost : p));

    const supabase = getSupabaseAdmin();
    const { error: updateError } = await supabase
      .from('communities')
      .update({ posts: updatedPosts })
      .eq('id', community.id);
    if (updateError) throw new Error(updateError.message);

    const usersById = await fetchUsersMap(collectCommunityUserIds([{ posts: [updatedPost] }]));
    return sendSuccess(
      res,
      201,
      'Comment added successfully',
      serializePost(updatedPost, req.user.id, usersById)
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getCommunityMessages = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }

    const { community, error: accessError } = await getCommunityForMember(id, req.user?.id);
    if (!community && accessError === 'not-member') {
      return sendError(res, 403, 'Join this community to view its chat');
    }
    if (!community) return sendError(res, 404, 'Community not found');
    if (community.type === 'private' && !isCommunityMember(community, req.user.id)) {
      return sendError(res, 403, 'Join this community to view its chat');
    }
    if (community.chat?.status === 'rejected') {
      return sendError(res, 403, 'This community chat is unavailable');
    }

    let messages = Array.isArray(community.chat?.messages) ? community.chat.messages : [];
    let changed = false;
    const updatedMessages = messages.map(msg => {
      const msgAuthorId = String(msg.author?._id || msg.author?.id || msg.author || msg.senderId || '');
      const readBy = Array.isArray(msg.readBy) ? msg.readBy.map(String) : [];
      if (msgAuthorId !== String(req.user.id) && !readBy.includes(String(req.user.id))) {
        changed = true;
        return { ...msg, readBy: [...readBy, String(req.user.id)] };
      }
      return msg;
    });

    if (changed) {
      messages = updatedMessages;
      const supabase = getSupabaseAdmin();
      await supabase
        .from('communities')
        .update({
          chat: {
            ...(community.chat || { status: 'approved', createdAt: community.created_at }),
            messages: updatedMessages,
          },
        })
        .eq('id', community.id);
    }

    const [senderDetails, usersById] = await Promise.all([
      resolveCommunityMessageSenders(messages),
      fetchUsersMap(messages.map(m => m.author || m.senderId)),
    ]);

    return sendSuccess(res, 200, 'Community messages fetched successfully', messages.map(message => {
      const msgId = String(message.id || message._id);
      const details = senderDetails.get(msgId) || {};
      const authorId = String(message.author?._id || message.author?.id || message.author || message.senderId || '');
      const authorUser = usersById.get(authorId);
      return {
        id: msgId,
        ...details,
        senderName: details.senderName || authorUser?.name || '',
        text: message.text,
        createdAt: message.createdAt,
        mine: authorId === String(req.user.id),
      };
    }));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const sendCommunityMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }
    if (!text) return sendError(res, 400, 'A message is required');
    if (text.length > 2000) return sendError(res, 400, 'Messages must be 2000 characters or fewer');

    const { community, error: accessError } = await getCommunityForMember(id, req.user?.id);
    if (!community && accessError === 'not-member') {
      return sendError(res, 403, 'Join this community before sending messages');
    }
    if (!community) return sendError(res, 404, 'Community not found');
    if (!isCommunityMember(community, req.user.id)) {
      return sendError(res, 403, 'Join this community before sending messages');
    }
    if (
      community.chat_access === 'admin_only' &&
      !isCommunityCreator(community, req.user.id)
    ) {
      return sendError(res, 403, 'Only the community admin can send messages');
    }
    if (community.chat?.status === 'rejected') {
      return sendError(res, 403, 'This community chat is unavailable');
    }

    const clientMessageId = req.body?.clientMessageId;
    if (
      clientMessageId !== undefined &&
      (typeof clientMessageId !== 'string' || !/^[\w-]{1,100}$/.test(clientMessageId))
    ) {
      return sendError(res, 400, 'The message request ID is malformed');
    }

    const chat = community.chat || { status: 'approved', createdAt: new Date().toISOString(), messages: [] };
    const existingMessages = Array.isArray(chat.messages) ? chat.messages : [];
    let message = null;
    let duplicateRequest = false;

    if (clientMessageId) {
      const alreadySaved = existingMessages.find(item => item.clientMessageId === clientMessageId);
      if (alreadySaved) {
        if (String(alreadySaved.author?._id || alreadySaved.author || alreadySaved.senderId) !== String(req.user.id)) {
          return sendError(res, 409, 'The message request ID has already been used');
        }
        message = alreadySaved;
        duplicateRequest = true;
      }
    }

    const supabase = getSupabaseAdmin();
    if (!message) {
      message = {
        id: crypto.randomUUID(),
        author: String(req.user.id),
        senderId: String(req.user.id),
        senderRole: 'member',
        text,
        clientMessageId: clientMessageId || '',
        readBy: [String(req.user.id)],
        createdAt: new Date().toISOString(),
      };
      const { error: updateError } = await supabase
        .from('communities')
        .update({
          chat: {
            ...chat,
            messages: [...existingMessages, message],
          },
        })
        .eq('id', community.id);
      if (updateError) throw new Error(updateError.message);
    }

    const { data: senderUser } = await supabase
      .from('users')
      .select('id, name')
      .eq('id', req.user.id)
      .maybeSingle();

    const senderName = message.senderName || senderUser?.name || '';
    let pushNotification = {
      status: duplicateRequest ? 'duplicate_request_not_resent' : 'realtime',
      successCount: 0,
      failureCount: 0,
    };

    if (duplicateRequest) {
      return sendSuccess(res, 201, 'Message already sent', {
        id: String(message.id),
        senderId: String(req.user.id),
        senderName,
        senderRole: message.senderRole || 'member',
        text: message.text,
        createdAt: message.createdAt,
        mine: true,
        pushNotification,
      });
    }

    try {
      pushNotification = await communityChatNotifications.sendCommunityChatNotification({
        community,
        senderId: req.user.id,
        senderName,
        text: message.text,
        messageId: message.id,
        senderRole: message.senderRole || 'member',
      });
    } catch (notificationError) {
      console.error('[Community chat] Notification helper error.', {
        communityId: String(community.id),
        messageId: String(message.id),
        errorCode: notificationError?.code || notificationError?.name || 'unknown',
      });
    }

    return sendSuccess(res, 201, 'Message sent', {
      id: String(message.id),
      senderId: String(req.user.id),
      senderName,
      senderRole: message.senderRole || 'member',
      text: message.text,
      createdAt: message.createdAt,
      mine: true,
      pushNotification,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const sendAdminCommunityMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!isValidUuid(id)) {
      return sendError(res, 404, 'Community not found');
    }
    if (!text) return sendError(res, 400, 'A message is required');
    if (text.length > 2000) return sendError(res, 400, 'Messages must be 2000 characters or fewer');
    if (!isValidUuid(req.user?.id)) {
      return sendError(res, 401, 'Admin session is invalid. Please sign in again');
    }

    const supabase = getSupabaseAdmin();
    const [{ data: community, error: commError }, { data: admin, error: adminError }] = await Promise.all([
      supabase.from('communities').select('*').eq('id', id).maybeSingle(),
      supabase.from('admins').select('id, name').eq('id', req.user.id).maybeSingle(),
    ]);
    if (commError) throw new Error(commError.message);
    if (adminError) throw new Error(adminError.message);
    if (!community) return sendError(res, 404, 'Community not found');
    if (!admin) return sendError(res, 401, 'Admin account not found. Please sign in again');
    if (community.status && community.status !== 'approved') {
      return sendError(res, 403, 'Approve the community before sending chat messages');
    }
    if (community.chat?.status === 'rejected') {
      return sendError(res, 403, 'This community chat is unavailable');
    }

    const chat = community.chat || { status: 'approved', createdAt: new Date().toISOString(), messages: [] };
    const senderName = admin.name || 'BookBazar Admin';
    const message = {
      id: crypto.randomUUID(),
      author: String(admin.id),
      senderId: String(admin.id),
      senderName,
      senderRole: 'admin',
      text,
      readBy: [String(admin.id)],
      createdAt: new Date().toISOString(),
    };

    const { error: updateError } = await supabase
      .from('communities')
      .update({
        chat: {
          ...chat,
          messages: [...(Array.isArray(chat.messages) ? chat.messages : []), message],
        },
      })
      .eq('id', community.id);
    if (updateError) throw new Error(updateError.message);

    let pushNotification = { status: 'realtime', successCount: 0, failureCount: 0 };
    try {
      pushNotification = await communityChatNotifications.sendCommunityChatNotification({
        community,
        senderId: admin.id,
        senderName,
        text,
        messageId: message.id,
        senderRole: 'admin',
      });
    } catch (notificationError) {
      console.error('[Community chat] Admin notification helper error.', {
        communityId: String(community.id),
        messageId: String(message.id),
        errorCode: notificationError?.code || notificationError?.name || 'unknown',
      });
    }

    return sendSuccess(res, 201, 'Admin message sent', {
      id: String(message.id),
      senderId: String(admin.id),
      senderName,
      senderRole: 'admin',
      text: message.text,
      createdAt: message.createdAt,
      mine: true,
      pushNotification,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getCommunities,
  getAdminCommunities,
  getAdminCommunityMessages,
  getCommunityById,
  getCommunityChatDetails,
  createCommunity,
  joinCommunity,
  requestToJoinCommunity,
  getCommunityJoinRequests,
  reviewCommunityJoinRequest,
  inviteCommunityMember,
  getMyCommunityInvitations,
  respondToCommunityInvitation,
  updateCommunityDetails,
  updateCommunityStatus,
  createPost,
  getPosts,
  setPostLike,
  addPostComment,
  getCommunityMessages,
  sendCommunityMessage,
  sendAdminCommunityMessage,
};
