import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../config/supabase';

const RENDER_BACKEND_BASE_URL = 'https://book-7cbb.onrender.com/api';
const ENV_API_BASE_URLS = {
  testing: [
    RENDER_BACKEND_BASE_URL,
  ],
  production: [
    RENDER_BACKEND_BASE_URL,
  ],
};

const API_BASE_URL_CANDIDATES = ENV_API_BASE_URLS.production;
const REQUEST_TIMEOUT_MS = 4000;
let activeBaseUrl = null;

// Kept ONLY for server-side secret endpoints (/payments/* and signed /books/:id/read)
const request = async (path, options = {}) => {
  let lastError = new Error('Unable to reach the BookBazar server');

  const candidates = activeBaseUrl && API_BASE_URL_CANDIDATES.includes(activeBaseUrl)
    ? [activeBaseUrl, ...API_BASE_URL_CANDIDATES.filter(u => u !== activeBaseUrl)]
    : API_BASE_URL_CANDIDATES;

  for (const baseUrl of candidates) {
    const controller = new AbortController();
    const timeoutMs = baseUrl === RENDER_BACKEND_BASE_URL ? 60000 : REQUEST_TIMEOUT_MS;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const url = `${baseUrl}${path}`;

    try {
      const { headers: extraHeaders, ...restOptions } = options;
      const response = await fetch(url, {
        ...restOptions,
        headers: {
          ...(typeof restOptions.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
          ...(extraHeaders || {}),
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      activeBaseUrl = baseUrl;

      const rawText = await response.text();
      let body = {};
      try {
        body = rawText ? JSON.parse(rawText) : {};
      } catch {
        body = { message: rawText || 'Request failed' };
      }

      if (!response.ok) {
        const message = body?.message || 'Request failed';
        const requestError = new Error(`[${response.status}] ${message}`);
        requestError.status = response.status;
        requestError.retryAfter = Number(response.headers.get('Retry-After')) || 0;
        requestError.response = {
          status: response.status,
          data: body,
          headers: { 'Retry-After': response.headers.get('Retry-After') },
        };
        throw requestError;
      }

      return body;
    } catch (error) {
      clearTimeout(timeoutId);
      const msg = error instanceof Error ? error.message : 'Request failed';
      if (msg.startsWith('[')) {
        throw error;
      }
      if (baseUrl === activeBaseUrl) {
        activeBaseUrl = null;
      }
      if (
        msg &&
        !msg.toLowerCase().includes('network request failed') &&
        !msg.toLowerCase().includes('failed to fetch') &&
        !msg.toLowerCase().includes('aborted')
      ) {
        lastError = new Error(msg);
      }
    }
  }

  throw lastError;
};

// ---------------------------------------------------------------------------
// Internal Helpers & Mappers
// ---------------------------------------------------------------------------

const isUuid = val => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || ''));

const resolveAppUser = async () => {
  const { data: sessionData } = await supabase.auth.getSession();
  const authUser = sessionData?.session?.user || null;

  if (authUser) {
    const { data: userRow } = await supabase
      .from('users')
      .select('*')
      .eq('auth_user_id', authUser.id)
      .maybeSingle();

    if (userRow) {
      return { authUser, userRow, userId: String(userRow.id), accessToken: sessionData?.session?.access_token || '' };
    }

    if (authUser.email) {
      const { data: byEmail } = await supabase
        .from('users')
        .select('*')
        .ilike('email', authUser.email)
        .maybeSingle();

      if (byEmail) {
        return { authUser, userRow: byEmail, userId: String(byEmail.id), accessToken: sessionData?.session?.access_token || '' };
      }
    }

    return { authUser, userRow: null, userId: String(authUser.id), accessToken: sessionData?.session?.access_token || '' };
  }

  const rawStored = await AsyncStorage.getItem('@bookbazar/user').catch(() => null);
  const storedUser = rawStored ? JSON.parse(rawStored) : null;
  const fallbackId = storedUser?.id || storedUser?._id || null;
  return { authUser: null, userRow: storedUser, userId: fallbackId ? String(fallbackId) : null, accessToken: '' };
};

const requireAppUser = async () => {
  const resolved = await resolveAppUser();
  if (!resolved.userId) {
    throw new Error('Authentication required. Please log in again.');
  }
  return resolved;
};

const mapUser = (row, authUser = null) => {
  if (!row && !authUser) return null;
  const id = row?.id || authUser?.id || '';
  return {
    id,
    _id: id,
    authUserId: row?.auth_user_id || authUser?.id || '',
    customerId: row?.customer_id || '',
    authorId: row?.author_id || '',
    name: row?.name || authUser?.user_metadata?.name || 'Reader',
    username: row?.username || authUser?.user_metadata?.username || '',
    email: row?.email || authUser?.email || '',
    emailVerified: Boolean(row?.email_verified ?? true),
    phone: row?.phone || authUser?.user_metadata?.phone || '',
    mobile: row?.phone || authUser?.user_metadata?.phone || '',
    phoneVerified: Boolean(row?.phone_verified ?? true),
    role: row?.role || 'customer',
    isPrivateAccount: Boolean(row?.is_private_account),
    createdAt: row?.created_at || authUser?.created_at || null,
  };
};

const mapBook = row => {
  if (!row) return null;
  const priceNum = Number(row.price || 0);
  const appPriceNum = Number(row.app_price || 0);
  return {
    ...row,
    id: row.id,
    _id: row.id,
    bookId: row.book_id || row.id,
    authorId: row.author_id || '',
    shortDescription: row.short_description || '',
    detailedDescription: row.detailed_description || '',
    publisherName: row.publisher_name || '',
    publishedDate: row.published_date || '',
    appPrice: appPriceNum,
    price: priceNum,
    rupeesPrice: row.rupees_price || (priceNum > 0 ? `₹${priceNum}` : ''),
    viewCount: Number(row.view_count || 0),
    bookStock: row.book_stock || '',
    scheduledAt: row.scheduled_at || null,
    scheduledDate: row.scheduled_date || '',
    scheduledTime: row.scheduled_time || '',
    isScheduled: Boolean(row.is_scheduled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const mapOrder = row => ({
  id: row.id,
  _id: row.id,
  orderId: row.order_id,
  userId: row.user_id,
  items: Array.isArray(row.items) ? row.items : [],
  total: Number(row.total || 0),
  payment: row.payment || 'UPI',
  status: row.status || 'Confirmed',
  date: row.date || 'Today',
  time: row.time || 'Digital delivery',
  purchaseType: row.purchase_type || 'ebook',
  deliveryType: row.delivery_type || 'digital',
  createdAt: row.created_at,
});

const mapCommunity = row => {
  if (!row) return null;
  return {
    ...row,
    id: row.id,
    _id: row.id,
    communityId: row.community_id || row.id,
    chatAccess: row.chat_access || 'all_members',
    creatorId: row.creator_id,
    approvedAt: row.approved_at || null,
    members: Array.isArray(row.members) ? row.members : [],
    invitations: Array.isArray(row.invitations) ? row.invitations : [],
    joinRequests: Array.isArray(row.join_requests) ? row.join_requests : [],
    posts: Array.isArray(row.posts) ? row.posts : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const mapTicket = row => ({
  id: row.id,
  _id: row.id,
  ticketId: row.ticket_id,
  userId: row.user_id,
  subject: row.subject,
  category: row.category || '',
  message: row.message,
  priority: row.priority || 'Medium',
  status: row.status || 'open',
  note: row.note || '',
  messages: Array.isArray(row.messages) ? row.messages : [],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const nextIdWithFallback = async (counterName, prefix, padLength = 2) => {
  try {
    const { data, error } = await supabase.rpc('next_formatted_id', {
      p_counter_name: counterName,
      p_prefix: prefix,
      p_pad_length: padLength,
    });
    if (!error && data) return data;
  } catch (_) {}
  return `${prefix}${Date.now().toString().slice(-6)}`;
};

// ---------------------------------------------------------------------------
// Auth & Profile (Supabase Auth + public.users)
// ---------------------------------------------------------------------------

export const sendEmailOtp = async email =>
  request('/auth/send-email-otp', {
    method: 'POST',
    body: JSON.stringify({ email: String(email || '').trim().toLowerCase() }),
  });

export const verifyEmailOtp = async (email, otp) =>
  request('/auth/verify-email-otp', {
    method: 'POST',
    body: JSON.stringify({
      email: String(email || '').trim().toLowerCase(),
      otp: String(otp || '').trim(),
    }),
  });

export const sendProfileEmailOtp = async () => {
  const { authUser } = await requireAppUser();
  if (!authUser?.email) throw new Error('No email address on account.');
  return sendEmailOtp(authUser.email);
};

export const verifyProfileEmailOtp = async (_token, otp) => {
  const { authUser } = await requireAppUser();
  if (!authUser?.email) throw new Error('No email address on account.');
  return verifyEmailOtp(authUser.email, otp);
};

export const sendResetEmailOtp = async email =>
  request('/auth/send-reset-email-otp', {
    method: 'POST',
    body: JSON.stringify({ email: String(email || '').trim().toLowerCase() }),
  });

export const verifyResetEmailOtp = async (email, otp) =>
  request('/auth/verify-reset-email-otp', {
    method: 'POST',
    body: JSON.stringify({
      email: String(email || '').trim().toLowerCase(),
      otp: String(otp || '').trim(),
    }),
  });

export const sendResetPhoneOtp = async phone => {
  const { error } = await supabase.auth.signInWithOtp({ phone: String(phone || '').trim() });
  if (error) throw new Error(error.message);
  return { success: true };
};

export const verifyResetPhoneOtp = async (phone, otp) => {
  const { data, error } = await supabase.auth.verifyOtp({
    phone: String(phone || '').trim(),
    token: String(otp || '').trim(),
    type: 'sms',
  });
  if (error) throw new Error(error.message);
  return { success: true, resetToken: data?.session?.access_token || '', data };
};

export const resetPassword = async (method, identifier, resetToken, password) => {
  if (method === 'email' || /^[a-f0-9]{64}$/i.test(String(resetToken || ''))) {
    return request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        method,
        identifier: String(identifier || '').trim(),
        resetToken: String(resetToken || '').trim(),
        password,
      }),
    });
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
  return { success: true, message: 'Password updated successfully.' };
};

export const sendPhoneOtp = sendResetPhoneOtp;
export const verifyPhoneOtp = verifyResetPhoneOtp;
export const resendPhoneOtp = sendPhoneOtp;

export const checkUsernameAvailability = async username => {
  const clean = String(username || '').trim();
  if (!clean) return { success: true, available: false, data: { available: false } };
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .ilike('username', clean)
    .limit(1);
  if (error) throw new Error(error.message);
  const available = !data || data.length === 0;
  return { success: true, available, data: { available } };
};

export const registerUser = async registration => {
  const email = String(registration?.email || '').trim().toLowerCase();
  const password = String(registration?.password || '');
  const name = String(registration?.name || '').trim();
  const username = String(registration?.username || '').trim().toLowerCase();
  const phone = String(registration?.phone || registration?.mobile || '').trim();

  if (!email || !password) {
    throw new Error('Email and password are required.');
  }

  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name,
      username,
      email,
      password,
      phone,
      role: 'customer',
    }),
  });
};

export const loginUser = async (identifier, password) => {
  const cleanIdentifier = String(identifier || '').trim();
  if (!cleanIdentifier || !password) {
    throw new Error('Identifier and password are required.');
  }

  let loginEmail = cleanIdentifier.includes('@') ? cleanIdentifier.toLowerCase() : '';

  if (!loginEmail) {
    const { data: userMatch, error: lookupError } = await supabase
      .from('users')
      .select('email')
      .or(`username.ilike.${cleanIdentifier},phone.eq.${cleanIdentifier}`)
      .limit(1)
      .maybeSingle();

    if (lookupError) throw new Error(lookupError.message);
    if (!userMatch?.email) {
      throw new Error('Invalid credentials');
    }
    loginEmail = userMatch.email;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: loginEmail,
    password,
  });

  if (error) {
    throw new Error(error.message || 'Invalid credentials');
  }

  const authUser = data?.user;
  const token = data?.session?.access_token;
  if (!authUser || !token) {
    throw new Error('Login succeeded but no session was returned.');
  }

  let { data: userRow } = await supabase
    .from('users')
    .select('*')
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (!userRow) {
    const { data: byEmail } = await supabase
      .from('users')
      .select('*')
      .ilike('email', authUser.email)
      .maybeSingle();

    if (byEmail) {
      const { data: updated } = await supabase
        .from('users')
        .update({ auth_user_id: authUser.id })
        .eq('id', byEmail.id)
        .select()
        .single();
      userRow = updated || byEmail;
    } else {
      const customerId = await nextIdWithFallback('customer', 'CUST', 2);
      const { data: created } = await supabase
        .from('users')
        .insert({
          auth_user_id: authUser.id,
          customer_id: customerId,
          name: authUser.user_metadata?.name || authUser.email.split('@')[0],
          username: authUser.user_metadata?.username || null,
          email: authUser.email,
          email_verified: true,
          phone: authUser.user_metadata?.phone || '',
          role: 'customer',
        })
        .select()
        .single();
      userRow = created;
    }
  }

  return {
    success: true,
    data: {
      token,
      user: mapUser(userRow, authUser),
    },
  };
};

export const getCurrentUser = async () => {
  const { authUser, userRow } = await requireAppUser();
  return {
    success: true,
    data: mapUser(userRow, authUser),
  };
};

export const logout = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
  return { success: true };
};

export const updateUserProfile = async (_token, profileData) => {
  const { userId, authUser } = await requireAppUser();
  const patch = {};
  if (profileData?.name !== undefined) patch.name = String(profileData.name).trim();
  if (profileData?.username !== undefined) patch.username = String(profileData.username).trim() || null;
  if (profileData?.phone !== undefined || profileData?.mobile !== undefined) {
    patch.phone = String(profileData.phone ?? profileData.mobile ?? '').trim();
  }
  if (profileData?.isPrivateAccount !== undefined) {
    patch.is_private_account = Boolean(profileData.isPrivateAccount);
  }

  const { data, error } = await supabase
    .from('users')
    .update(patch)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (authUser) {
    await supabase.auth.updateUser({ data: patch }).catch(() => {});
  }

  return {
    success: true,
    data: mapUser(data, authUser),
  };
};

// ---------------------------------------------------------------------------
// Books, Authors & Reading Progress
// ---------------------------------------------------------------------------

export const getBooks = async () => {
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('approved', true)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return {
    success: true,
    data: (data || []).map(mapBook),
  };
};

export const searchBooks = async query => {
  const q = String(query || '').trim();
  let req = supabase.from('books').select('*').eq('approved', true);
  if (q) {
    req = req.or(`title.ilike.%${q}%,author.ilike.%${q}%,category.ilike.%${q}%,keywords.ilike.%${q}%`);
  }
  const { data, error } = await req.order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return {
    success: true,
    data: (data || []).map(mapBook),
  };
};

export const getBookById = async id => {
  const cleanId = String(id || '').trim();
  const query = isUuid(cleanId)
    ? supabase.from('books').select('*').eq('id', cleanId).maybeSingle()
    : supabase.from('books').select('*').eq('book_id', cleanId).maybeSingle();

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return {
    success: true,
    data: mapBook(data),
  };
};

const mapAuthor = row => {
  if (!row) return null;
  const id = row.id;
  const photo = row.profile_photo || row.avatar_url || row.photo_url || '';
  return {
    ...row,
    id,
    _id: id,
    authorId: row.author_id || '',
    name: row.name || '',
    penName: row.pen_name || '',
    bio: row.bio || '',
    genre: row.genre || '',
    experience: row.experience || '',
    website: row.website || '',
    profilePhoto: photo,
    avatarUrl: photo,
    photoUrl: photo,
    image: photo,
    publishedBooks: row.published_books ?? 0,
    publisherType: row.publisher_type || '',
    publisherVendorId: row.publisher_vendor_id || '',
    publisherName: row.publisher_name || '',
    status: row.status || '',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
};

const mapPublisher = row => {
  if (!row) return null;
  const id = row.id;
  const photo = row.profile_photo || row.logo_url || row.avatar_url || '';
  const storeName = row.store_name || row.owner_name || '';
  return {
    ...row,
    id,
    _id: id,
    vendorId: row.vendor_id || '',
    storeName,
    name: storeName,
    ownerName: row.owner_name || '',
    email: row.email || '',
    phone: row.phone || '',
    category: row.category || '',
    city: row.city || '',
    state: row.state || '',
    profilePhoto: photo,
    logoUrl: photo,
    avatarUrl: photo,
    image: photo,
    rating: row.rating !== undefined && row.rating !== null ? Number(row.rating) : 0,
    status: row.status || '',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
};

const isActiveRowStatus = status => {
  const s = String(status || '').trim().toLowerCase();
  return !s || s === 'approved' || s === 'active';
};

export const getPublishers = async () => {
  const { data, error } = await supabase
    .from('vendors')
    .select('id, vendor_id, store_name, owner_name, email, phone, category, city, state, profile_photo, status, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  const activeVendors = (data || []).filter(row => isActiveRowStatus(row.status));
  return {
    success: true,
    data: activeVendors.map(mapPublisher),
  };
};

export const getAuthors = async () => {
  const { data, error } = await supabase
    .from('authors')
    .select('id, author_id, name, pen_name, bio, genre, experience, website, profile_photo, published_books, publisher_type, publisher_vendor_id, publisher_name, status, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  const activeAuthors = (data || []).filter(row => isActiveRowStatus(row.status));
  return {
    success: true,
    data: activeAuthors.map(mapAuthor),
  };
};

export const getAuthorsByPublisher = async publisher => {
  const { data: allAuthors, error } = await supabase
    .from('authors')
    .select('id, author_id, name, pen_name, bio, genre, experience, website, profile_photo, published_books, publisher_type, publisher_vendor_id, publisher_name, status, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const vendorIds = [
    publisher?.id,
    publisher?._id,
    publisher?.vendorId,
    publisher?.vendor_id,
  ]
    .filter(Boolean)
    .map(v => String(v).trim().toLowerCase());

  const vendorNames = [
    publisher?.storeName,
    publisher?.store_name,
    publisher?.name,
  ]
    .filter(Boolean)
    .map(v => String(v).trim().toLowerCase());

  if (vendorIds.length === 0 && vendorNames.length === 0) {
    return { success: true, data: [] };
  }

  const matched = (allAuthors || []).filter(row => {
    if (!isActiveRowStatus(row.status)) return false;
    const rowVendorId = String(row.publisher_vendor_id || '').trim().toLowerCase();
    const rowPublisherName = String(row.publisher_name || '').trim().toLowerCase();
    const idMatch = Boolean(rowVendorId && vendorIds.includes(rowVendorId));
    const nameMatch = Boolean(rowPublisherName && vendorNames.includes(rowPublisherName));
    return idMatch || nameMatch;
  });

  return {
    success: true,
    data: matched.map(mapAuthor),
  };
};

export const getBooksByAuthor = async author => {
  const { data: allBooks, error } = await supabase
    .from('books')
    .select('*')
    .eq('approved', true)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const authorIds = [
    author?.id,
    author?._id,
    author?.authorId,
    author?.author_id,
  ]
    .filter(Boolean)
    .map(v => String(v).trim().toLowerCase());

  const authorNames = [
    author?.name,
    author?.penName,
    author?.pen_name,
  ]
    .filter(Boolean)
    .map(v => String(v).trim().toLowerCase());

  if (authorIds.length === 0 && authorNames.length === 0) {
    return { success: true, data: [] };
  }

  const matched = (allBooks || []).filter(row => {
    const rowStatus = String(row.status || '').trim().toLowerCase();
    if (rowStatus && rowStatus !== 'approved' && rowStatus !== 'active' && rowStatus !== 'published') {
      return false;
    }
    const rowAuthorId = String(row.author_id || '').trim().toLowerCase();
    const rowAuthorName = String(row.author || '').trim().toLowerCase();
    const idMatch = Boolean(rowAuthorId && authorIds.includes(rowAuthorId));
    const nameMatch = Boolean(rowAuthorName && authorNames.includes(rowAuthorName));
    return idMatch || nameMatch;
  });

  return {
    success: true,
    data: matched.map(mapBook),
  };
};

export const getAuthorById = async id => {
  const cleanId = String(id || '').trim();
  const query = isUuid(cleanId)
    ? supabase.from('authors').select('*').eq('id', cleanId).maybeSingle()
    : supabase.from('authors').select('*').eq('author_id', cleanId).maybeSingle();

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return { success: true, data: mapAuthor(data) };
};

export const getAuthorByName = async name => {
  const cleanName = String(name || '').trim();
  const { data, error } = await supabase
    .from('authors')
    .select('*')
    .or(`name.ilike.%${cleanName}%,pen_name.ilike.%${cleanName}%`)
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return { success: true, data: mapAuthor(data) };
};

export const recordBookView = async bookId => {
  const { userId } = await resolveAppUser();
  const cleanBookId = String(bookId || '');

  const { data: bookRow } = isUuid(cleanBookId)
    ? await supabase.from('books').select('id, view_count').eq('id', cleanBookId).maybeSingle()
    : await supabase.from('books').select('id, view_count').eq('book_id', cleanBookId).maybeSingle();

  if (!bookRow) return { viewCount: 0, alreadyViewed: false };

  let alreadyViewed = false;
  if (userId) {
    const { data: existingView } = await supabase
      .from('book_views')
      .select('id')
      .eq('book_id', cleanBookId)
      .eq('user_id', userId)
      .maybeSingle();

    alreadyViewed = Boolean(existingView);

    if (!alreadyViewed) {
      await supabase.from('book_views').upsert(
        {
          book_id: cleanBookId,
          user_id: userId,
          started_at: new Date().toISOString(),
        },
        { onConflict: 'book_id,user_id' },
      );
    }
  }

  let viewCount = Number(bookRow.view_count || 0);
  if (!alreadyViewed) {
    viewCount += 1;
    await supabase
      .from('books')
      .update({ view_count: viewCount })
      .eq('id', bookRow.id);
  }

  return { viewCount, alreadyViewed };
};

export const getReadingProgress = async () => {
  const { userId } = await requireAppUser();
  const { data, error } = await supabase
    .from('book_views')
    .select('*')
    .eq('user_id', userId)
    .order('last_read_at', { ascending: false });

  if (error) throw new Error(error.message);
  return {
    success: true,
    data: (data || []).map(row => ({
      ...row,
      bookId: row.book_id,
      userId: row.user_id,
      totalPages: row.total_pages,
      sectionCount: row.section_count,
      lastReadAt: row.last_read_at,
      positionUpdatedAt: row.position_updated_at,
    })),
  };
};

export const saveReadingProgress = async (_token, bookId, progress) => {
  const { userId } = await requireAppUser();
  const payload = {
    book_id: String(bookId),
    user_id: userId,
    progress: Number(progress?.progress ?? 0),
    page: progress?.page ?? null,
    total_pages: progress?.totalPages ?? progress?.total_pages ?? null,
    cfi: progress?.cfi || '',
    chapter: progress?.chapter ?? null,
    section_count: progress?.sectionCount ?? progress?.section_count ?? null,
    completed: Boolean(progress?.completed),
    last_read_at: new Date().toISOString(),
    position_updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('book_views')
    .upsert(payload, { onConflict: 'book_id,user_id' })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data };
};

// Kept on API_BASE_URL for signed private PDF URL generation
export const getBookReadingAsset = (bookId, token) => request(`/books/${encodeURIComponent(bookId)}/read`, {
  headers: { Authorization: `Bearer ${token}` },
});

export const getBookReadUrl = async (bookId, token) => {
  const response = await request(`/books/${encodeURIComponent(bookId)}/read`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const asset = response?.data || response;
  if (asset?.bookId && String(asset.bookId) !== String(bookId)) {
    throw new Error('The server returned a reading file for a different book.');
  }
  const url = asset?.fileUrl || asset?.url;

  if (!url) {
    throw new Error('The server did not return a temporary reading URL.');
  }

  return { url, fileType: asset?.fileType || null, bookId: asset?.bookId || null, title: asset?.title || null };
};

// ---------------------------------------------------------------------------
// Banners & Discounts
// ---------------------------------------------------------------------------

export const getDiscountBanners = async () => {
  const { data, error } = await supabase
    .from('banners')
    .select('*')
    .eq('status', 'active')
    .order('priority', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return {
    success: true,
    data: (data || []).map(row => ({
      ...row,
      _id: row.id,
      buttonText: row.button_text,
      bgColor: row.bg_color,
      decoColor: row.deco_color,
      discountPercentage: Number(row.discount_percentage || 0),
      discountCode: row.discount_code || '',
      targetBook: row.target_book || {},
    })),
  };
};

export const getDiscountDetails = async () => {
  const { data, error } = await supabase
    .from('discount_codes')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return {
    success: true,
    data: (data || []).map(row => ({
      ...row,
      _id: row.id,
      minOrder: Number(row.min_order || 0),
      userLimit: Number(row.user_limit || 0),
      forTarget: row.for_target,
      targetBook: row.target_book,
      targetBookTitle: row.target_book_title,
      storeType: row.store_type,
      storeName: row.store_name,
      bannerImage: row.banner_image,
      firstOrder: Boolean(row.first_order),
      startDate: row.start_date,
      expiryDate: row.expiry_date,
    })),
  };
};

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

const getCartItemsForUser = async userId => {
  const { data, error } = await supabase
    .from('carts')
    .select('items')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return Array.isArray(data?.items) ? data.items : [];
};

const saveCartItemsForUser = async (userId, items) => {
  const { error } = await supabase
    .from('carts')
    .upsert({ user_id: userId, items }, { onConflict: 'user_id' });

  if (error) throw new Error(error.message);
  return items;
};

export const getCart = async () => {
  const { userId } = await requireAppUser();
  const items = await getCartItemsForUser(userId);
  return { success: true, data: { items } };
};

export const addCartItem = async (_token, payload) => {
  const { userId } = await requireAppUser();
  const items = await getCartItemsForUser(userId);
  const book = payload?.book || payload;
  const bookId = String(payload?.bookId || book?.bookId || book?.id || book?._id || '');
  const qty = Number(payload?.quantity || 1);

  const idx = items.findIndex(item => String(item.bookId || item.id || item.book?.id) === bookId);
  if (idx >= 0) {
    items[idx] = { ...items[idx], quantity: Number(items[idx].quantity || 1) + qty };
  } else {
    items.push({ id: bookId, bookId, book, quantity: qty });
  }

  await saveCartItemsForUser(userId, items);
  return { success: true, data: { items } };
};

export const updateCartItemQuantity = async (_token, itemId, quantity) => {
  const { userId } = await requireAppUser();
  let items = await getCartItemsForUser(userId);
  const targetId = String(itemId);

  if (Number(quantity) <= 0) {
    items = items.filter(item => String(item.id || item.bookId || item.book?.id) !== targetId);
  } else {
    items = items.map(item =>
      String(item.id || item.bookId || item.book?.id) === targetId
        ? { ...item, quantity: Number(quantity) }
        : item,
    );
  }

  await saveCartItemsForUser(userId, items);
  return { success: true, data: { items } };
};

export const removeCartItem = async (_token, itemId) => {
  const { userId } = await requireAppUser();
  const targetId = String(itemId);
  const items = (await getCartItemsForUser(userId)).filter(
    item => String(item.id || item.bookId || item.book?.id) !== targetId,
  );
  await saveCartItemsForUser(userId, items);
  return { success: true, data: { items } };
};

export const clearCart = async () => {
  const { userId } = await requireAppUser();
  await saveCartItemsForUser(userId, []);
  return { success: true, data: { items: [] } };
};

// ---------------------------------------------------------------------------
// Wishlist
// ---------------------------------------------------------------------------

const getWishlistRow = async userId => {
  const { data, error } = await supabase
    .from('wishlists')
    .select('book_ids, books')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return {
    bookIds: Array.isArray(data?.book_ids) ? data.book_ids.map(String) : [],
    books: Array.isArray(data?.books) ? data.books : [],
  };
};

export const getWishlist = async () => {
  const { userId } = await requireAppUser();
  const wishlist = await getWishlistRow(userId);
  return { success: true, data: wishlist };
};

export const addToWishlist = async (_token, bookId, book) => {
  const { userId } = await requireAppUser();
  const cleanId = String(bookId);
  const current = await getWishlistRow(userId);

  if (!current.bookIds.includes(cleanId)) {
    current.bookIds.push(cleanId);
    if (book) current.books.push({ ...book, id: cleanId, bookId: cleanId });
  }

  const { error } = await supabase
    .from('wishlists')
    .upsert({ user_id: userId, book_ids: current.bookIds, books: current.books }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);

  return { success: true, data: current };
};

export const removeFromWishlist = async (_token, bookId) => {
  const { userId } = await requireAppUser();
  const cleanId = String(bookId);
  const current = await getWishlistRow(userId);

  const nextIds = current.bookIds.filter(id => id !== cleanId);
  const nextBooks = current.books.filter(b => String(b?.id || b?.bookId || b?._id) !== cleanId);

  const { error } = await supabase
    .from('wishlists')
    .upsert({ user_id: userId, book_ids: nextIds, books: nextBooks }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);

  return { success: true, data: { bookIds: nextIds, books: nextBooks } };
};

export const toggleWishlistApi = async (token, bookId, book) => {
  const { userId } = await requireAppUser();
  const current = await getWishlistRow(userId);
  if (current.bookIds.includes(String(bookId))) {
    return removeFromWishlist(token, bookId);
  }
  return addToWishlist(token, bookId, book);
};

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const createOrder = async (_token, payload) => {
  const { userId } = await requireAppUser();
  const orderId = await nextIdWithFallback('order', 'BK-', 4);

  const { data, error } = await supabase
    .from('orders')
    .insert({
      order_id: orderId,
      user_id: userId,
      items: Array.isArray(payload?.items) ? payload.items : [],
      total: Number(payload?.total || 0),
      payment: payload?.payment || 'UPI',
      status: payload?.status || 'Confirmed',
      date: payload?.date || 'Today',
      time: payload?.time || 'Digital delivery',
      purchase_type: payload?.purchaseType || 'ebook',
      delivery_type: payload?.deliveryType || 'digital',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: mapOrder(data) };
};

export const getOrders = async () => {
  const { userId } = await requireAppUser();
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return { success: true, data: (data || []).map(mapOrder) };
};

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export const getBookReviews = async bookId => {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('book_id', String(bookId))
    .eq('status', 'Approved')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return {
    success: true,
    data: (data || []).map(row => ({
      ...row,
      _id: row.id,
      bookId: row.book_id,
      userId: row.user_id,
      userName: row.user_name,
      createdAt: row.created_at,
    })),
  };
};

export const submitBookReview = async (_token, { bookId, rating, comment }) => {
  const { userId, userRow } = await requireAppUser();
  const userName = userRow?.name || userRow?.username || 'Reader';

  const { data, error } = await supabase
    .from('reviews')
    .upsert(
      {
        book_id: String(bookId),
        user_id: userId,
        user_name: userName,
        rating: Number(rating),
        comment: String(comment || '').trim(),
        status: 'Pending',
      },
      { onConflict: 'book_id,user_id' },
    )
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data };
};

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------

const SUBSCRIPTION_PLANS = [
  {
    id: 'monthly_reader',
    name: 'Monthly Reader',
    price: 199,
    durationDays: 30,
    bookLimit: 5,
    features: ['Access up to 5 eBooks', 'Offline reading', 'Community access'],
  },
  {
    id: 'annual_scholar',
    name: 'Annual Scholar',
    price: 1499,
    durationDays: 365,
    bookLimit: 50,
    features: ['Access up to 50 eBooks', 'Priority support', 'Exclusive author events'],
  },
];

export const getSubscriptionPlans = async () => ({
  success: true,
  data: SUBSCRIPTION_PLANS,
});

export const getCustomerSubscription = async () => {
  const { userId } = await requireAppUser();
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return {
    success: true,
    data: data
      ? {
          ...data,
          _id: data.id,
          userId: data.user_id,
          planId: data.plan_id,
          bookIds: data.book_ids || [],
          startsAt: data.starts_at,
          expiresAt: data.expires_at,
          paymentOrderId: data.payment_order_id,
          paymentId: data.payment_id,
        }
      : null,
  };
};

export const updateCustomerSubscriptionBooks = async (_token, bookIds) => {
  const { userId } = await requireAppUser();
  const { data, error } = await supabase
    .from('subscriptions')
    .update({ book_ids: Array.isArray(bookIds) ? bookIds.map(String) : [] })
    .eq('user_id', userId)
    .select()
    .maybeSingle();

  if (error) throw new Error(error.message);
  return { success: true, data };
};

// ---------------------------------------------------------------------------
// Communities & Posts & Chats
// ---------------------------------------------------------------------------

export const getCommunities = async () => {
  const { data, error } = await supabase
    .from('communities')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return { success: true, data: (data || []).map(mapCommunity) };
};

export const createCommunity = async (_token, community) => {
  const { userId } = await requireAppUser();
  const communityId = await nextIdWithFallback('community', 'COMM-', 2);

  const { data, error } = await supabase
    .from('communities')
    .insert({
      community_id: communityId,
      name: String(community?.name || '').trim(),
      description: String(community?.description || '').trim(),
      type: community?.type === 'private' ? 'private' : 'public',
      chat_access: community?.chatAccess === 'admin_only' ? 'admin_only' : 'all_members',
      image: community?.image || '',
      creator_id: userId,
      members: [userId],
      status: 'pending',
      chat: { messages: [] },
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: mapCommunity(data) };
};

export const createCommunityWithPhoto = async (token, community, photo) => {
  let imageUrl = '';
  if (photo?.uri) {
    const ext = (photo.fileName || photo.uri).split('.').pop() || 'jpg';
    const filePath = `community-${Date.now()}.${ext}`;
    const resp = await fetch(photo.uri);
    const blob = await resp.blob();
    const { error: uploadError } = await supabase.storage
      .from('community-images')
      .upload(filePath, blob, { contentType: photo.type || 'image/jpeg', upsert: true });

    if (uploadError) throw new Error(uploadError.message);
    const { data: pub } = supabase.storage.from('community-images').getPublicUrl(filePath);
    imageUrl = pub?.publicUrl || '';
  }

  return createCommunity(token, { ...community, image: imageUrl });
};

export const getCommunityById = async id => {
  const cleanId = String(id || '').trim();
  const query = isUuid(cleanId)
    ? supabase.from('communities').select('*').eq('id', cleanId).maybeSingle()
    : supabase.from('communities').select('*').eq('community_id', cleanId).maybeSingle();

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return { success: true, data: mapCommunity(data) };
};

export const getCommunityChatDetails = async (_token, communityId) => getCommunityById(communityId);

export const joinCommunity = async (_token, communityId) => {
  const { userId } = await requireAppUser();
  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('id, members')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const members = Array.isArray(comm.members) ? comm.members.map(String) : [];
  if (!members.includes(userId)) members.push(userId);

  const { data, error } = await supabase
    .from('communities')
    .update({ members })
    .eq('id', communityId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: mapCommunity(data) };
};

export const requestToJoinCommunity = async (_token, communityId) => {
  const { userId, userRow } = await requireAppUser();
  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('id, join_requests')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const requests = Array.isArray(comm.join_requests) ? comm.join_requests : [];
  if (!requests.some(r => String(r.userId) === userId && r.status === 'pending')) {
    requests.push({
      id: `${Date.now()}`,
      userId,
      name: userRow?.name || 'Reader',
      username: userRow?.username || '',
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }

  const { data, error } = await supabase
    .from('communities')
    .update({ join_requests: requests })
    .eq('id', communityId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: mapCommunity(data) };
};

export const getCommunityJoinRequests = async (_token, communityId) => {
  const { data, error } = await supabase
    .from('communities')
    .select('join_requests')
    .eq('id', communityId)
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: Array.isArray(data?.join_requests) ? data.join_requests : [] };
};

export const reviewCommunityJoinRequest = async (_token, communityId, requestId, decision) => {
  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('id, members, join_requests')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const requests = Array.isArray(comm.join_requests) ? comm.join_requests : [];
  const members = Array.isArray(comm.members) ? comm.members.map(String) : [];

  const updatedRequests = requests.map(r => {
    if (String(r.id) === String(requestId) || String(r.userId) === String(requestId)) {
      if (decision === 'accepted' || decision === 'approved') {
        if (r.userId && !members.includes(String(r.userId))) members.push(String(r.userId));
      }
      return { ...r, status: decision };
    }
    return r;
  });

  const { data, error } = await supabase
    .from('communities')
    .update({ members, join_requests: updatedRequests })
    .eq('id', communityId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: mapCommunity(data) };
};

export const inviteCommunityMember = async (_token, communityId, username) => {
  const { userId, userRow } = await requireAppUser();
  const { data: targetUser } = await supabase
    .from('users')
    .select('id, name, username')
    .ilike('username', String(username || '').trim())
    .maybeSingle();

  if (!targetUser) throw new Error('User not found.');

  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('id, invitations')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const invitations = Array.isArray(comm.invitations) ? comm.invitations : [];
  invitations.push({
    id: `${Date.now()}`,
    userId: targetUser.id,
    username: targetUser.username,
    invitedBy: userId,
    invitedByName: userRow?.name || 'Member',
    status: 'pending',
    createdAt: new Date().toISOString(),
  });

  const { data, error } = await supabase
    .from('communities')
    .update({ invitations })
    .eq('id', communityId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: mapCommunity(data) };
};

export const getMyCommunityInvitations = async () => {
  const { userId } = await requireAppUser();
  const { data, error } = await supabase
    .from('communities')
    .select('id, name, image, invitations');

  if (error) throw new Error(error.message);
  const mine = [];
  (data || []).forEach(c => {
    const invs = Array.isArray(c.invitations) ? c.invitations : [];
    invs.forEach(inv => {
      if (String(inv.userId) === userId && inv.status === 'pending') {
        mine.push({ ...inv, communityId: c.id, communityName: c.name, communityImage: c.image });
      }
    });
  });

  return { success: true, data: mine };
};

export const respondToCommunityInvitation = async (_token, communityId, response) => {
  const { userId } = await requireAppUser();
  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('id, members, invitations')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const members = Array.isArray(comm.members) ? comm.members.map(String) : [];
  const invitations = (Array.isArray(comm.invitations) ? comm.invitations : []).map(inv => {
    if (String(inv.userId) === userId && inv.status === 'pending') {
      if (response === 'accept' || response === 'accepted') {
        if (!members.includes(userId)) members.push(userId);
      }
      return { ...inv, status: response };
    }
    return inv;
  });

  const { data, error } = await supabase
    .from('communities')
    .update({ members, invitations })
    .eq('id', communityId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: mapCommunity(data) };
};

export const getCommunityMessages = async (_token, communityId) => {
  const { data, error } = await supabase
    .from('communities')
    .select('chat')
    .eq('id', communityId)
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: Array.isArray(data?.chat?.messages) ? data.chat.messages : [] };
};

export const sendCommunityMessage = async (_token, communityId, text, clientMessageId) => {
  const { userId, userRow } = await requireAppUser();
  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('chat')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const existingChat = comm?.chat || { messages: [] };
  const messages = Array.isArray(existingChat.messages) ? [...existingChat.messages] : [];
  const newMsg = {
    id: clientMessageId || `${Date.now()}`,
    clientMessageId: clientMessageId || '',
    senderId: userId,
    senderName: userRow?.name || userRow?.username || 'Reader',
    text: String(text || '').trim(),
    createdAt: new Date().toISOString(),
  };
  messages.push(newMsg);

  const { error } = await supabase
    .from('communities')
    .update({ chat: { ...existingChat, messages } })
    .eq('id', communityId);

  if (error) throw new Error(error.message);
  return { success: true, data: newMsg };
};

export const createCommunityPost = async (_token, communityId, text, image = '') => {
  const { userId, userRow } = await requireAppUser();
  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('posts')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const posts = Array.isArray(comm?.posts) ? [...comm.posts] : [];
  const post = {
    id: `${Date.now()}`,
    authorId: userId,
    authorName: userRow?.name || userRow?.username || 'Reader',
    text: String(text || '').trim(),
    image,
    likes: [],
    comments: [],
    createdAt: new Date().toISOString(),
  };
  posts.unshift(post);

  const { error } = await supabase
    .from('communities')
    .update({ posts })
    .eq('id', communityId);

  if (error) throw new Error(error.message);
  return { success: true, data: post };
};

export const setCommunityPostLike = async (_token, communityId, postId, liked) => {
  const { userId } = await requireAppUser();
  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('posts')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const posts = (Array.isArray(comm?.posts) ? comm.posts : []).map(post => {
    if (String(post.id) !== String(postId)) return post;
    const likes = Array.isArray(post.likes) ? post.likes.map(String) : [];
    const nextLikes = liked
      ? (likes.includes(userId) ? likes : [...likes, userId])
      : likes.filter(id => id !== userId);
    return { ...post, likes: nextLikes };
  });

  const { error } = await supabase
    .from('communities')
    .update({ posts })
    .eq('id', communityId);

  if (error) throw new Error(error.message);
  return { success: true };
};

export const addCommunityPostComment = async (_token, communityId, postId, text) => {
  const { userId, userRow } = await requireAppUser();
  const { data: comm, error: fetchErr } = await supabase
    .from('communities')
    .select('posts')
    .eq('id', communityId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);
  const comment = {
    id: `${Date.now()}`,
    userId,
    userName: userRow?.name || userRow?.username || 'Reader',
    text: String(text || '').trim(),
    createdAt: new Date().toISOString(),
  };

  const posts = (Array.isArray(comm?.posts) ? comm.posts : []).map(post => {
    if (String(post.id) !== String(postId)) return post;
    const comments = Array.isArray(post.comments) ? [...post.comments, comment] : [comment];
    return { ...post, comments };
  });

  const { error } = await supabase
    .from('communities')
    .update({ posts })
    .eq('id', communityId);

  if (error) throw new Error(error.message);
  return { success: true, data: comment };
};

// ---------------------------------------------------------------------------
// Personal Chats & Follows
// ---------------------------------------------------------------------------

const makeConversationKey = (idA, idB) => [String(idA), String(idB)].sort().join(':');

export const getPersonalChats = async () => {
  const { userId } = await requireAppUser();
  const { data, error } = await supabase
    .from('personal_conversations')
    .select('*')
    .contains('participants', [userId])
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);

  const otherIds = Array.from(
    new Set(
      (data || [])
        .flatMap(c => c.participants || [])
        .map(String)
        .filter(id => id !== userId),
    ),
  );

  let usersMap = new Map();
  if (otherIds.length > 0) {
    const { data: usersData } = await supabase
      .from('users')
      .select('id, name, username')
      .in('id', otherIds);
    (usersData || []).forEach(u => usersMap.set(String(u.id), u));
  }

  const chats = (data || []).map(conv => {
    const otherId = (conv.participants || []).map(String).find(id => id !== userId) || '';
    const otherUser = usersMap.get(otherId);
    const messages = Array.isArray(conv.messages) ? conv.messages : [];
    const lastMessage = messages[messages.length - 1] || null;
    return {
      id: conv.id,
      userId: otherId,
      name: otherUser?.name || otherUser?.username || 'BookBazar user',
      username: otherUser?.username || '',
      lastMessage: lastMessage?.text || '',
      updatedAt: conv.updated_at,
    };
  });

  return { success: true, data: chats };
};

export const getPersonalChatRequests = async () => {
  const { userId } = await requireAppUser();
  const { data, error } = await supabase
    .from('personal_chat_requests')
    .select('*')
    .eq('recipient_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return { success: true, data: data || [] };
};

export const respondToPersonalChatRequest = async (_token, requestId, decision) => {
  const { data: reqRow, error } = await supabase
    .from('personal_chat_requests')
    .update({ status: decision })
    .eq('id', requestId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (decision === 'accepted' && reqRow) {
    const key = makeConversationKey(reqRow.sender_id, reqRow.recipient_id);
    const { data: existing } = await supabase
      .from('personal_conversations')
      .select('id, messages')
      .eq('conversation_key', key)
      .maybeSingle();

    const initialMsg = {
      id: `${Date.now()}`,
      senderId: reqRow.sender_id,
      text: reqRow.text,
      createdAt: reqRow.created_at,
    };

    if (!existing) {
      await supabase.from('personal_conversations').insert({
        conversation_key: key,
        participants: [reqRow.sender_id, reqRow.recipient_id],
        messages: [initialMsg],
      });
    }
  }

  return { success: true, data: reqRow };
};

export const searchChatUsers = async (_token, username) => {
  const clean = String(username || '').trim();
  const { data, error } = await supabase
    .from('users')
    .select('id, name, username')
    .or(`username.ilike.%${clean}%,name.ilike.%${clean}%`)
    .limit(20);

  if (error) throw new Error(error.message);
  return { success: true, data: data || [] };
};

export const getPersonalMessages = async (_token, otherUserId) => {
  const { userId } = await requireAppUser();
  const key = makeConversationKey(userId, otherUserId);
  const { data, error } = await supabase
    .from('personal_conversations')
    .select('messages')
    .eq('conversation_key', key)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return { success: true, data: Array.isArray(data?.messages) ? data.messages : [] };
};

export const sendPersonalMessage = async (_token, otherUserId, text, clientMessageId) => {
  const { userId, userRow } = await requireAppUser();
  const key = makeConversationKey(userId, otherUserId);

  const { data: existing } = await supabase
    .from('personal_conversations')
    .select('id, messages')
    .eq('conversation_key', key)
    .maybeSingle();

  const newMsg = {
    id: clientMessageId || `${Date.now()}`,
    clientMessageId: clientMessageId || '',
    senderId: userId,
    senderName: userRow?.name || userRow?.username || 'Reader',
    text: String(text || '').trim(),
    createdAt: new Date().toISOString(),
  };

  const messages = Array.isArray(existing?.messages) ? [...existing.messages, newMsg] : [newMsg];

  const { error } = await supabase
    .from('personal_conversations')
    .upsert(
      {
        conversation_key: key,
        participants: [userId, String(otherUserId)],
        messages,
      },
      { onConflict: 'conversation_key' },
    );

  if (error) throw new Error(error.message);
  return { success: true, data: newMsg };
};

// ---------------------------------------------------------------------------
// Support Tickets
// ---------------------------------------------------------------------------

export const createSupportTicket = async (_token, ticket) => {
  const { userId } = await requireAppUser();
  const ticketId = await nextIdWithFallback('support_ticket', 'SUP-', 2);

  const { data, error } = await supabase
    .from('support_tickets')
    .insert({
      ticket_id: ticketId,
      user_id: userId,
      subject: String(ticket?.subject || '').trim(),
      category: String(ticket?.category || '').trim(),
      message: String(ticket?.message || '').trim(),
      priority: ticket?.priority || 'Medium',
      status: 'open',
      messages: [
        {
          id: `${Date.now()}`,
          sender: 'customer',
          text: String(ticket?.message || '').trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { success: true, data: mapTicket(data) };
};

export const getSupportTickets = async () => {
  const { userId } = await requireAppUser();
  const { data, error } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return { success: true, data: (data || []).map(mapTicket) };
};

export const getSupportTicketMessages = async (_token, ticketId) => {
  const cleanId = String(ticketId || '').trim();
  const query = isUuid(cleanId)
    ? supabase.from('support_tickets').select('messages').eq('id', cleanId).maybeSingle()
    : supabase.from('support_tickets').select('messages').eq('ticket_id', cleanId).maybeSingle();

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return { success: true, data: Array.isArray(data?.messages) ? data.messages : [] };
};

export const sendSupportTicketMessage = async (_token, ticketId, text) => {
  const cleanId = String(ticketId || '').trim();
  const query = isUuid(cleanId)
    ? supabase.from('support_tickets').select('id, messages').eq('id', cleanId).single()
    : supabase.from('support_tickets').select('id, messages').eq('ticket_id', cleanId).single();

  const { data: ticket, error: fetchErr } = await query;
  if (fetchErr) throw new Error(fetchErr.message);

  const newMsg = {
    id: `${Date.now()}`,
    sender: 'customer',
    text: String(text || '').trim(),
    createdAt: new Date().toISOString(),
  };
  const messages = Array.isArray(ticket?.messages) ? [...ticket.messages, newMsg] : [newMsg];

  const { error } = await supabase
    .from('support_tickets')
    .update({ messages })
    .eq('id', ticket.id);

  if (error) throw new Error(error.message);
  return { success: true, data: newMsg };
};

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export const getCustomerNotifications = async () => {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .neq('status', 'scheduled')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return {
    success: true,
    data: (data || []).map(row => ({
      ...row,
      _id: row.id,
      imageUrl: row.image_url || row.image || '',
      sentBy: row.sent_by,
      deliveryStatus: row.delivery_status,
      sentAt: row.sent_at,
      readBy: row.read_by || [],
      createdAt: row.created_at,
    })),
  };
};

// ---------------------------------------------------------------------------
// Razorpay Payments (Kept on API_BASE_URL)
// ---------------------------------------------------------------------------

export const createRazorpayOrder = (token, amount, currency = 'INR') => request('/payments/order', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
  body: JSON.stringify({ amount, currency }),
});

export const verifyRazorpayPayment = (token, payload) => request('/payments/verify', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}` },
  body: JSON.stringify(payload),
});

export const getRazorpayKey = token => request('/payments/key', {
  headers: { Authorization: `Bearer ${token}` },
});
