const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const subscriptionPlans = [
  {
    id: 'month',
    name: '1 Month',
    price: 149,
    durationMonths: 1,
    bookLimit: 3,
    description: 'Read up to 3 books during your subscription.',
  },
  {
    id: 'six',
    name: '6 Months',
    price: 599,
    durationMonths: 6,
    bookLimit: 8,
    description: 'Read up to 8 books during your subscription.',
  },
  {
    id: 'year',
    name: '1 Year',
    price: 1199,
    durationMonths: 12,
    bookLimit: 16,
    description: 'Read up to 16 books during your subscription.',
  },
];

const userSubscriptions = [];

const calculateExpiry = (startsAt, durationMonths) => {
  const expiresAt = new Date(startsAt);
  expiresAt.setMonth(expiresAt.getMonth() + durationMonths);
  return expiresAt;
};

const formatSubscription = (row) => {
  if (!row) return null;
  return {
    id: String(row.id),
    userId: String(row.user_id ?? row.userId),
    planId: row.plan_id ?? row.planId,
    status: row.status,
    bookIds: row.book_ids ?? row.bookIds ?? [],
    startsAt: row.starts_at ?? row.startsAt,
    expiresAt: row.expires_at ?? row.expiresAt,
    paymentOrderId: row.payment_order_id ?? row.paymentOrderId,
    paymentId: row.payment_id ?? row.paymentId,
    createdAt: row.created_at ?? row.createdAt,
    updatedAt: row.updated_at ?? row.updatedAt,
  };
};

const verifyBooksExist = async (supabase, selectedBookIds) => {
  if (selectedBookIds.length === 0) return true;
  const uuidIds = selectedBookIds.filter((id) => UUID_REGEX.test(id));
  if (uuidIds.length !== selectedBookIds.length) {
    return false;
  }
  const { count, error } = await supabase
    .from('books')
    .select('id', { count: 'exact', head: true })
    .in('id', uuidIds);

  if (error) throw error;
  return count === selectedBookIds.length;
};

const activateSubscription = async ({
  userId,
  planId,
  bookIds = [],
  razorpayOrderId,
  razorpayPaymentId,
}) => {
  const plan = subscriptionPlans.find((item) => item.id === planId);
  if (!Array.isArray(bookIds)) {
    throw new Error('Selected book IDs must be a list');
  }
  const selectedBookIds = [...new Set(bookIds.map((id) => String(id).trim()).filter(Boolean))];

  if (!plan) {
    throw new Error('A valid subscription plan is required');
  }
  if (selectedBookIds.length !== 0 && selectedBookIds.length !== plan.bookLimit) {
    throw new Error(`Select zero or exactly ${plan.bookLimit} books for this plan`);
  }
  if (!userId || !razorpayOrderId || !razorpayPaymentId) {
    throw new Error('Verified payment details are required to activate a subscription');
  }

  const supabase = getSupabaseAdmin();
  if (selectedBookIds.length > 0) {
    const allExist = await verifyBooksExist(supabase, selectedBookIds);
    if (!allExist) {
      throw new Error('One or more selected books are no longer available');
    }
  }

  const startsAt = new Date();
  const expiresAt = calculateExpiry(startsAt, plan.durationMonths);

  const payload = {
    user_id: String(userId),
    plan_id: plan.id,
    status: 'active',
    book_ids: selectedBookIds,
    starts_at: startsAt.toISOString(),
    expires_at: expiresAt.toISOString(),
    payment_order_id: razorpayOrderId,
    payment_id: razorpayPaymentId,
  };

  const { data, error } = await supabase
    .from('subscriptions')
    .upsert(payload, { onConflict: 'user_id' })
    .select('*')
    .single();

  if (error) throw error;
  return formatSubscription(data);
};

const getPlans = async (req, res) => {
  try {
    return sendSuccess(res, 200, 'Subscription plans fetched successfully', subscriptionPlans);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getCustomerSubscription = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: sub, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', String(req.user.id))
      .maybeSingle();

    if (error) throw error;

    return sendSuccess(res, 200, 'Subscription fetched successfully', formatSubscription(sub));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getAllSubscriptions = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: subscriptions, error } = await supabase
      .from('subscriptions')
      .select('*')
      .order('starts_at', { ascending: false });

    if (error) throw error;

    const allSubs = subscriptions || [];
    const userIds = allSubs.map((s) => String(s.user_id)).filter((id) => UUID_REGEX.test(id));
    const { data: users } = userIds.length
      ? await supabase
          .from('users')
          .select('id, name, email, phone')
          .in('id', userIds)
          .eq('role', 'customer')
      : { data: [] };

    const usersById = new Map((users || []).map((user) => [String(user.id), user]));
    const data = allSubs.map((subscription) => {
      const user = usersById.get(String(subscription.user_id));
      const plan = subscriptionPlans.find((item) => item.id === subscription.plan_id);

      return {
        id: String(subscription.id),
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        plan: plan?.name || subscription.plan_id,
        subscribed: subscription.starts_at,
        renewal: subscription.expires_at,
        status: subscription.status,
        amount: plan?.price || 0,
      };
    });

    return sendSuccess(res, 200, 'Subscriptions fetched successfully', data);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const updateCustomerSubscriptionBooks = async (req, res) => {
  const selectedBookIds = Array.isArray(req.body?.bookIds)
    ? [...new Set(req.body.bookIds.map((id) => String(id).trim()).filter(Boolean))]
    : null;
  if (!selectedBookIds) {
    return sendError(res, 400, 'Book IDs must be provided as a list');
  }

  try {
    const supabase = getSupabaseAdmin();
    const userId = String(req.user.id);
    const nowIso = new Date().toISOString();

    const { data: subscription, error: fetchErr } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .gt('expires_at', nowIso)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!subscription) {
      return sendError(res, 404, 'No active subscription was found');
    }

    const plan = subscriptionPlans.find((item) => item.id === subscription.plan_id);
    if (!plan || selectedBookIds.length < 1 || selectedBookIds.length > plan.bookLimit) {
      return sendError(res, 400, `Choose between 1 and ${plan?.bookLimit || 0} books for this plan`);
    }

    const allExist = await verifyBooksExist(supabase, selectedBookIds);
    if (!allExist) {
      return sendError(res, 400, 'One or more selected books are no longer available');
    }

    const { data: updated, error: updateErr } = await supabase
      .from('subscriptions')
      .update({ book_ids: selectedBookIds })
      .eq('user_id', userId)
      .eq('status', 'active')
      .gt('expires_at', nowIso)
      .select('*')
      .maybeSingle();

    if (updateErr) throw updateErr;
    if (!updated) {
      return sendError(res, 404, 'No active subscription was found');
    }

    return sendSuccess(res, 200, 'Subscription books updated successfully', formatSubscription(updated));
  } catch (error) {
    return sendError(res, 500, error.message || 'Unable to update subscription books');
  }
};

const createSubscription = async (req, res) => {
  try {
    const { planId } = req.body || {};
    const plan = subscriptionPlans.find((item) => item.id === planId);

    if (!plan) {
      return sendError(res, 400, 'A valid planId is required');
    }

    const supabase = getSupabaseAdmin();
    const userId = String(req.user.id);

    const { data: existing, error: fetchErr } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    if (existing) {
      const { data: updated, error: updateErr } = await supabase
        .from('subscriptions')
        .update({
          plan_id: plan.id,
          status: 'active',
          book_ids: [],
        })
        .eq('user_id', userId)
        .select('*')
        .single();

      if (updateErr) throw updateErr;
      return sendSuccess(res, 200, 'Subscription updated successfully', formatSubscription(updated));
    }

    const startsAt = new Date();
    const newSub = {
      user_id: userId,
      plan_id: plan.id,
      status: 'active',
      book_ids: [],
      starts_at: startsAt.toISOString(),
      expires_at: calculateExpiry(startsAt, plan.durationMonths).toISOString(),
      payment_order_id: `manual-${Date.now()}`,
      payment_id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };

    const { data: created, error: createErr } = await supabase
      .from('subscriptions')
      .insert(newSub)
      .select('*')
      .single();

    if (createErr) throw createErr;

    return sendSuccess(res, 201, 'Subscription created successfully', formatSubscription(created));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  subscriptionPlans,
  userSubscriptions,
  activateSubscription,
  getPlans,
  getAllSubscriptions,
  getCustomerSubscription,
  updateCustomerSubscriptionBooks,
  createSubscription,
};
