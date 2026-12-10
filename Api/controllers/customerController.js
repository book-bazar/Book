const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const authController = require('./authController');
const { filterVisibleCommunityPosts } = require('../services/communityPostVisibility');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = id => typeof id === 'string' && UUID_REGEX.test(id.trim());

const customerProfiles = [
  {
    id: 'customer-1',
    name: 'Demo Customer',
    email: 'customer@bookbazar.com',
    phone: '+919999999997',
    role: 'customer',
  },
];

const mapUserProfile = row => ({
  id: row.id,
  customerId: row.customer_id || '',
  authorId: row.author_id || '',
  name: row.name,
  username: row.username || '',
  email: row.email,
  emailVerified: Boolean(row.email_verified),
  role: row.role,
  isPrivateAccount: Boolean(row.is_private_account),
  phone: row.phone || '',
  phoneVerified: Boolean(row.phone_verified),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const getCustomerProfile = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    let profile = null;
    const rawId = req.user?.id;

    if (isValidUuid(rawId)) {
      const { data, error } = await supabase
        .from('users')
        .select('id, customer_id, author_id, name, username, email, email_verified, role, is_private_account, phone, phone_verified, created_at, updated_at')
        .eq('id', rawId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (data) profile = mapUserProfile(data);
    }

    if (!profile && req.user?.email) {
      const { data, error } = await supabase
        .from('users')
        .select('id, customer_id, author_id, name, username, email, email_verified, role, is_private_account, phone, phone_verified, created_at, updated_at')
        .eq('email', req.user.email.toLowerCase())
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (data) profile = mapUserProfile(data);
    }

    if (!profile) {
      const fallbackUsers = Array.isArray(authController.users) ? authController.users : [];
      profile = customerProfiles.find(item => item.id === req.user?.id) || fallbackUsers.find(item => item.id === req.user?.id);
    }

    if (!profile) {
      return sendError(res, 404, 'Customer profile not found');
    }

    return sendSuccess(res, 200, 'Customer profile fetched successfully', profile);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const serializeCommunityPost = (post, author) => ({
  id: String(post.id || post._id || ''),
  authorId: author?.id || String(post.authorId || post.author || ''),
  author: author
    ? {
      id: author.id,
      name: author.name,
      username: author.username || '',
    }
    : null,
  text: post.text || '',
  image: post.image || '',
  likes: post.likes || [],
  comments: post.comments || [],
  createdAt: post.createdAt || null,
});

const getUserCommunityPosts = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!isValidUuid(userId)) {
      return sendError(res, 404, 'Account not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: author, error: authorError } = await supabase
      .from('users')
      .select('id, name, username, is_private_account')
      .eq('id', userId)
      .maybeSingle();
    if (authorError) throw new Error(authorError.message);
    if (!author) {
      return sendError(res, 404, 'Account not found');
    }

    const [{ data: communities, error: commError }, { data: follows, error: followError }] = await Promise.all([
      supabase
        .from('communities')
        .select('id, name, type, creator_id, members, posts, status')
        .eq('status', 'approved'),
      isValidUuid(req.user?.id)
        ? supabase
          .from('follows')
          .select('following_id')
          .eq('follower_id', req.user.id)
          .eq('status', 'accepted')
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (commError) throw new Error(commError.message);
    if (followError) throw new Error(followError.message);

    const acceptedFollowIds = new Set((follows || []).map(f => String(f.following_id)));
    const populatedAuthor = {
      _id: author.id,
      id: author.id,
      name: author.name,
      username: author.username || '',
      isPrivateAccount: Boolean(author.is_private_account),
    };

    const visiblePosts = (communities || []).flatMap(community => {
      const isMember = String(community.creator_id) === String(req.user?.id) ||
        (community.members || []).some(member => String(member) === String(req.user?.id));
      if (community.type === 'private' && !isMember) return [];

      const authorPosts = (community.posts || [])
        .filter(post => String(post.authorId || post.author) === String(author.id))
        .map(post => ({
          ...post,
          author: populatedAuthor,
        }));

      return filterVisibleCommunityPosts(authorPosts, req.user?.id, acceptedFollowIds)
        .map(post => ({
          ...serializeCommunityPost(post, author),
          community: {
            id: community.id,
            name: community.name,
          },
        }));
    });

    return sendSuccess(res, 200, 'Community posts fetched successfully', visiblePosts);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getAllCustomers = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: dbUsers, error } = await supabase
      .from('users')
      .select('id, customer_id, name, email, phone, created_at')
      .eq('role', 'customer')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    const customersList = (dbUsers || []).map(u => ({
      id: u.id,
      customerId: u.customer_id || '',
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      location: 'Unknown',
      since: u.created_at
        ? new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        : 'Unknown',
      orders: 0,
      spent: 0,
    }));
    return sendSuccess(res, 200, 'Customers fetched successfully', customersList);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  customerProfiles,
  getCustomerProfile,
  getUserCommunityPosts,
  getAllCustomers,
};
