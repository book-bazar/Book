const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL =
  process.env.SUPABASE_URL || 'https://fmojdwtqcdltgyxaogvn.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_E8rsddi_-jiOrVGm-_o6Rg_Ye_aQcxz';
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  '';

let adminClient = null;
let anonClient = null;

const getSupabaseAdmin = () => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      'Supabase Admin is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY).'
    );
  }
  if (!adminClient) {
    adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
};

const getSupabaseAnon = () => {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      'Supabase client is not configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.'
    );
  }
  if (!anonClient) {
    anonClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return anonClient;
};

const resolveUserFromSupabaseToken = async (token) => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return null;
  }

  const authUser = data.user;
  const email = (authUser.email || '').trim().toLowerCase();
  const metaRole = authUser.user_metadata?.role || '';

  // Check admins
  const { data: adminRow } = await supabase
    .from('admins')
    .select('id, name, email, role, modules')
    .or(`auth_user_id.eq.${authUser.id},email.eq.${email}`)
    .maybeSingle();

  if (adminRow) {
    return {
      id: adminRow.id,
      authUserId: authUser.id,
      email: adminRow.email,
      name: adminRow.name,
      role: 'admin',
      modules: adminRow.modules || [],
    };
  }

  // Check authors if role is author or email matches
  if (metaRole === 'author') {
    const { data: authorRow } = await supabase
      .from('authors')
      .select('id, author_id, name, email, status')
      .or(`auth_user_id.eq.${authUser.id},email.eq.${email}`)
      .maybeSingle();

    if (authorRow) {
      return {
        id: authorRow.id,
        authUserId: authUser.id,
        authorId: authorRow.author_id,
        email: authorRow.email,
        name: authorRow.name,
        role: 'author',
        status: authorRow.status,
      };
    }
  }

  // Check vendors if role is vendor
  if (metaRole === 'vendor') {
    const { data: vendorRow } = await supabase
      .from('vendors')
      .select('id, vendor_id, owner_name, store_name, email, status')
      .or(`auth_user_id.eq.${authUser.id},email.eq.${email}`)
      .maybeSingle();

    if (vendorRow) {
      return {
        id: vendorRow.id,
        authUserId: authUser.id,
        vendorId: vendorRow.vendor_id,
        email: vendorRow.email,
        name: vendorRow.owner_name,
        storeName: vendorRow.store_name,
        role: 'vendor',
        status: vendorRow.status,
      };
    }
  }

  // Default to users table (customer / author)
  const { data: userRow } = await supabase
    .from('users')
    .select('id, customer_id, author_id, name, username, email, role')
    .or(`auth_user_id.eq.${authUser.id},email.eq.${email}`)
    .maybeSingle();

  if (userRow) {
    return {
      id: userRow.id,
      authUserId: authUser.id,
      customerId: userRow.customer_id,
      authorId: userRow.author_id,
      email: userRow.email,
      name: userRow.name,
      username: userRow.username,
      role: userRow.role || metaRole || 'customer',
    };
  }

  return {
    id: authUser.id,
    authUserId: authUser.id,
    email,
    name: authUser.user_metadata?.name || email.split('@')[0] || 'User',
    role: metaRole || 'customer',
  };
};

const findOrCreatePortalAuthUser = async (supabase, { email, password, metadata = {} }) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: normalizedEmail,
    password,
    email_confirm: true,
    user_metadata: metadata,
  });

  if (!authError && authData?.user) {
    return { authUserId: authData.user.id, createdNew: true };
  }

  const msg = authError?.message || '';
  if (!/already|exists|registered/i.test(msg)) {
    throw new Error(msg || 'Unable to create auth account');
  }

  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) throw listErr;

  const existing = (listData?.users || []).find(
    (u) => String(u.email || '').trim().toLowerCase() === normalizedEmail
  );
  if (!existing) {
    throw new Error(msg || 'Auth account exists but could not be resolved');
  }

  const existingRoles = Array.isArray(existing.user_metadata?.roles)
    ? existing.user_metadata.roles
    : existing.user_metadata?.role
      ? [existing.user_metadata.role]
      : [];
  const nextRoles = Array.from(
    new Set([...existingRoles, ...(metadata.role ? [metadata.role] : [])])
  );

  await supabase.auth.admin
    .updateUserById(existing.id, {
      email_confirm: true,
      user_metadata: {
        ...(existing.user_metadata || {}),
        ...metadata,
        roles: nextRoles,
      },
    })
    .catch(() => {});

  return { authUserId: existing.id, createdNew: false };
};

module.exports = {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SERVICE_ROLE_KEY,
  getSupabaseAdmin,
  getSupabaseAnon,
  resolveUserFromSupabaseToken,
  findOrCreatePortalAuthUser,
};
