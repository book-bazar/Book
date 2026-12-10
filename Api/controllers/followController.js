const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = id => typeof id === 'string' && UUID_REGEX.test(id.trim());

const userSummary = user => ({
  id: String(user.id),
  name: user.name,
  username: user.username || '',
});

const setAccountPrivacy = async (req, res) => {
  try {
    if (typeof req.body?.isPrivateAccount !== 'boolean') {
      return sendError(res, 400, 'isPrivateAccount must be a boolean');
    }
    if (!isValidUuid(req.user?.id)) {
      return sendError(res, 404, 'Account not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: user, error } = await supabase
      .from('users')
      .update({ is_private_account: req.body.isPrivateAccount })
      .eq('id', req.user.id)
      .select('is_private_account')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!user) {
      return sendError(res, 404, 'Account not found');
    }

    return sendSuccess(res, 200, 'Account privacy updated', {
      isPrivateAccount: user.is_private_account,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const requestToFollow = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!isValidUuid(userId)) {
      return sendError(res, 404, 'Account not found');
    }
    if (String(userId) === String(req.user?.id)) {
      return sendError(res, 400, 'You cannot follow your own account');
    }
    if (!isValidUuid(req.user?.id)) {
      return sendError(res, 401, 'Authentication required');
    }

    const supabase = getSupabaseAdmin();
    const { data: target, error: targetError } = await supabase
      .from('users')
      .select('id, is_private_account')
      .eq('id', userId)
      .maybeSingle();
    if (targetError) throw new Error(targetError.message);
    if (!target) {
      return sendError(res, 404, 'Account not found');
    }

    const { data: existing, error: existingError } = await supabase
      .from('follows')
      .select('id, status')
      .eq('follower_id', req.user.id)
      .eq('following_id', target.id)
      .maybeSingle();
    if (existingError) throw new Error(existingError.message);

    if (existing?.status === 'pending' && target.is_private_account) {
      return sendError(res, 409, 'Your follow request is already pending');
    }
    if (existing?.status === 'accepted' && target.is_private_account) {
      return sendSuccess(res, 200, 'Already following this private account', {
        status: 'accepted',
      });
    }

    const status = target.is_private_account ? 'pending' : 'accepted';
    const { data: follow, error: upsertError } = await supabase
      .from('follows')
      .upsert(
        {
          follower_id: req.user.id,
          following_id: target.id,
          status,
          responded_at: status === 'accepted' ? new Date().toISOString() : null,
        },
        { onConflict: 'follower_id,following_id' }
      )
      .select('status')
      .single();

    if (upsertError) {
      if (upsertError.code === '23505') {
        return sendError(res, 409, 'A follow relationship already exists');
      }
      throw new Error(upsertError.message);
    }

    return sendSuccess(
      res,
      status === 'pending' ? 201 : 200,
      status === 'pending' ? 'Follow request sent' : 'Following account',
      { status: follow.status }
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getFollowRequests = async (req, res) => {
  try {
    if (!isValidUuid(req.user?.id)) {
      return sendSuccess(res, 200, 'Follow requests fetched successfully', []);
    }

    const supabase = getSupabaseAdmin();
    const { data: follows, error } = await supabase
      .from('follows')
      .select('id, follower_id, created_at')
      .eq('following_id', req.user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    const followerIds = [...new Set((follows || []).map(f => f.follower_id).filter(Boolean))];
    let followersById = new Map();
    if (followerIds.length > 0) {
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, name, username')
        .in('id', followerIds);
      if (usersError) throw new Error(usersError.message);
      followersById = new Map((users || []).map(u => [String(u.id), u]));
    }

    const requests = (follows || [])
      .map(follow => {
        const follower = followersById.get(String(follow.follower_id));
        if (!follower) return null;
        return {
          id: follow.id,
          follower: userSummary(follower),
          createdAt: follow.created_at,
        };
      })
      .filter(Boolean);

    return sendSuccess(res, 200, 'Follow requests fetched successfully', requests);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const reviewFollowRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const decision = req.body?.decision;
    if (!isValidUuid(requestId)) {
      return sendError(res, 404, 'Follow request not found');
    }
    if (!['approve', 'reject'].includes(decision)) {
      return sendError(res, 400, 'Decision must be approve or reject');
    }

    const supabase = getSupabaseAdmin();
    const { data: follow, error } = await supabase
      .from('follows')
      .update({
        status: decision === 'approve' ? 'accepted' : 'rejected',
        responded_at: new Date().toISOString(),
      })
      .eq('id', requestId)
      .eq('following_id', req.user.id)
      .eq('status', 'pending')
      .select('status')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!follow) {
      return sendError(res, 404, 'Pending follow request not found');
    }

    return sendSuccess(res, 200, 'Follow request reviewed', { status: follow.status });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const unfollow = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!isValidUuid(userId)) {
      return sendError(res, 404, 'Account not found');
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', req.user.id)
      .eq('following_id', userId);
    if (error) throw new Error(error.message);

    return sendSuccess(res, 200, 'Follow relationship removed');
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  setAccountPrivacy,
  requestToFollow,
  getFollowRequests,
  reviewFollowRequest,
  unfollow,
};
