import { createClient } from '@supabase/supabase-js'
import { API_BASE_URL } from '../config/api'
import { supabase, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config/supabase'

export function mapVendorRow(row) {
  if (!row) return null
  return {
    id: row.id,
    _id: row.id,
    authUserId: row.auth_user_id || '',
    vendorId: row.vendor_id || '',
    ownerName: row.owner_name || '',
    storeName: row.store_name || '',
    email: row.email || '',
    phone: row.phone || '',
    address: row.address || '',
    city: row.city || '',
    state: row.state || '',
    pincode: row.pincode || '',
    taxId: row.tax_id || '',
    category: row.category || '',
    profilePhoto: row.profile_photo || '',
    profilePhotoPath: row.profile_photo_path || '',
    status: row.status || 'pending',
    rejectionReason: row.rejection_reason || '',
    createdAt: row.created_at || '',
    updatedAt: row.updated_at || '',
  }
}

export function mapAuthorRow(row) {
  if (!row) return null
  return {
    id: row.id,
    _id: row.id,
    authUserId: row.auth_user_id || '',
    authorId: row.author_id || '',
    name: row.name || '',
    penName: row.pen_name || '',
    email: row.email || '',
    phone: row.phone || '',
    bio: row.bio || '',
    genre: row.genre || '',
    experience: row.experience || '',
    website: row.website || '',
    profilePhoto: row.profile_photo || '',
    profilePhotoPath: row.profile_photo_path || '',
    publishedBooks: Number(row.published_books || 0),
    publisherType: row.publisher_type || 'bookbazar',
    publisherVendorId: row.publisher_vendor_id || '',
    publisherName: row.publisher_name || '',
    status: row.status || 'pending',
    rejectionReason: row.rejection_reason || '',
    createdAt: row.created_at || '',
    updatedAt: row.updated_at || '',
  }
}

async function generateFormattedId(counterName, prefix, padLength = 2) {
  try {
    const { data, error } = await supabase.rpc('next_formatted_id', {
      p_counter_name: counterName,
      p_prefix: prefix,
      p_pad_length: padLength,
    })
    if (!error && data) return data
  } catch {
    // Fallback below if RPC is unavailable
  }
  return `${prefix}${String(Date.now()).slice(-6)}`
}

export async function fetchVendorProfileForUser(user) {
  if (!user) return null
  let { data, error } = await supabase
    .from('vendors')
    .select('*')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  if (!data && !error && user.email) {
    const byEmail = await supabase
      .from('vendors')
      .select('*')
      .ilike('email', user.email)
      .maybeSingle()
    data = byEmail.data
    error = byEmail.error
    if (data && !data.auth_user_id) {
      await supabase
        .from('vendors')
        .update({ auth_user_id: user.id })
        .eq('id', data.id)
    }
  }

  if (error) throw new Error(error.message || 'Unable to load vendor profile.')
  return mapVendorRow(data)
}

export async function loginVendor(form) {
  const email = String(form.email || '').trim().toLowerCase()
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password: form.password,
  })

  if (authError || !authData?.user) {
    return {
      ok: false,
      message: authError?.message || 'Invalid credentials.',
    }
  }

  try {
    const vendor = await fetchVendorProfileForUser(authData.user)
    if (!vendor) {
      await supabase.auth.signOut()
      return { ok: false, message: 'No vendor account found for this email.' }
    }
    if (vendor.status === 'pending') {
      await supabase.auth.signOut()
      return { ok: false, pending: true, vendor, message: 'Your vendor application is still pending admin approval.' }
    }
    if (vendor.status === 'rejected') {
      await supabase.auth.signOut()
      return {
        ok: false,
        message: vendor.rejectionReason
          ? `Your vendor application was rejected: ${vendor.rejectionReason}`
          : 'Your vendor application was rejected.',
      }
    }
    return {
      ok: true,
      data: {
        vendor,
        session: authData.session,
      },
    }
  } catch (err) {
    await supabase.auth.signOut()
    return { ok: false, message: err.message || 'Unable to sign in.' }
  }
}

export async function registerVendor(form) {
  const email = String(form.email || '').trim().toLowerCase()
  const response = await fetch(`${API_BASE_URL}/vendors/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ownerName: String(form.ownerName || '').trim(),
      storeName: String(form.storeName || '').trim(),
      email,
      phone: String(form.phone || '').trim(),
      password: form.password,
      address: String(form.address || '').trim(),
      city: String(form.city || '').trim(),
      state: String(form.state || '').trim(),
      pincode: String(form.pincode || '').trim(),
      taxId: String(form.taxId || '').trim(),
      category: String(form.category || '').trim(),
    }),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload?.success === false) {
    return {
      ok: false,
      status: response.status,
      message: payload?.message || 'Unable to submit your application.',
    }
  }
  return { ok: true, data: payload?.data || payload }
}

export async function addAuthorForVendor(form, vendor) {
  const email = String(form.email || '').trim().toLowerCase()

  const { data: existing } = await supabase
    .from('authors')
    .select('id')
    .ilike('email', email)
    .maybeSingle()

  if (existing) {
    return {
      ok: false,
      message: 'An author with this email already exists.',
    }
  }

  // Use a non-persisting auth client so creating an author does not replace the vendor's active session.
  const isolatedAuthClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })

  const { data: authData, error: signUpError } = await isolatedAuthClient.auth.signUp({
    email,
    password: form.password,
    options: {
      data: {
        role: 'author',
        name: String(form.name || '').trim(),
        pen_name: String(form.penName || '').trim(),
      },
    },
  })

  if (signUpError) {
    return {
      ok: false,
      message: signUpError.message || 'Unable to create author account.',
    }
  }

  const authorId = await generateFormattedId('author', 'AUT', 2)
  const dbClient = authData?.session ? isolatedAuthClient : supabase
  const { data: inserted, error: insertError } = await dbClient
    .from('authors')
    .insert({
      auth_user_id: authData.user?.id || null,
      author_id: authorId,
      name: String(form.name || '').trim(),
      pen_name: String(form.penName || '').trim(),
      email,
      phone: String(form.phone || '').trim(),
      genre: String(form.genre || '').trim(),
      experience: String(form.experience || '').trim(),
      published_books: Number(form.publishedBooks || 0),
      bio: String(form.bio || '').trim(),
      publisher_type: 'vendor',
      publisher_vendor_id: String(vendor?.id || vendor?._id || ''),
      publisher_name: String(vendor?.storeName || ''),
      status: 'pending',
    })
    .select('*')
    .single()

  if (insertError) {
    return {
      ok: false,
      message: insertError.message || 'Unable to add author.',
    }
  }

  return { ok: true, data: mapAuthorRow(inserted) }
}

// Brevo SMTP email OTP verification endpoints (server-side secret)
export function sendVendorSignupEmailOtp(email) {
  return fetch(`${API_BASE_URL}/auth/send-vendor-email-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
}

export function verifySignupEmailOtp(email, otp) {
  return fetch(`${API_BASE_URL}/auth/verify-email-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp }),
  })
}

export function sendAuthorSignupEmailOtp(email) {
  return fetch(`${API_BASE_URL}/auth/send-author-email-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
}

export async function sendResetPasswordEmail(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(String(email || '').trim(), {
    redirectTo: window.location.origin,
  })
  if (error) {
    return { ok: false, message: error.message || 'Failed to send password reset email.' }
  }
  return { ok: true }
}

export async function updateRecoveredPassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) {
    return { ok: false, message: error.message || 'Failed to update password.' }
  }
  return { ok: true }
}
