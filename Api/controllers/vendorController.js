const { getSupabaseAdmin, getSupabaseAnon, findOrCreatePortalAuthUser } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const emailService = require('../services/emailService');
const supabaseStorage = require('../services/supabaseStorage');
const { generateNextAccountId } = require('../services/accountId');

const hasDistinctLetters = (value) =>
  new Set(String(value || '').toLocaleLowerCase().match(/\p{L}/gu) || []).size >= 2;

const formatVendor = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    vendorId: row.vendor_id,
    ownerName: row.owner_name,
    storeName: row.store_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    taxId: row.tax_id,
    category: row.category,
    profilePhoto: row.profile_photo,
    profilePhotoPath: row.profile_photo_path,
    status: row.status,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

/* ── POST /api/vendors/register ── */
const registerVendor = async (req, res) => {
  let createdAuthUserId = null;
  try {
    const { ownerName, storeName, email, phone, password, address, city, state, pincode, taxId, category } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedTaxId = String(taxId || '').trim().toUpperCase();

    if (!ownerName || !storeName || !email || !phone || !password || !address || !city || !state || !pincode) {
      return sendError(res, 400, 'Complete all required vendor account and store information fields');
    }
    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(String(ownerName).trim()) || !hasDistinctLetters(ownerName)) {
      return sendError(res, 400, 'Enter a valid owner name using letters only');
    }
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} &.'’()-]*$/u.test(String(storeName).trim()) || !hasDistinctLetters(storeName)) {
      return sendError(res, 400, 'Enter a valid store name using letters or numbers');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return sendError(res, 400, 'Enter a valid email address');
    }
    if (!/^\d{10}$/.test(String(phone))) {
      return sendError(res, 400, 'Phone number must contain exactly 10 digits');
    }
    if (!/^\d{6}$/.test(String(pincode))) {
      return sendError(res, 400, 'PIN code must contain exactly 6 digits');
    }
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\s,.'/#-]{4,}$/u.test(String(address).trim()) || !hasDistinctLetters(address)) {
      return sendError(res, 400, 'Enter a valid address with at least 5 characters');
    }
    const personNamePattern = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
    if ([city, state].some((value) => !personNamePattern.test(String(value).trim()) || !hasDistinctLetters(value))) {
      return sendError(res, 400, 'Enter a valid city and state using letters only');
    }
    if (category && (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} &.'’()-]*$/u.test(String(category).trim()) || !hasDistinctLetters(category))) {
      return sendError(res, 400, 'Enter a valid category using letters or numbers');
    }
    if (normalizedTaxId && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(normalizedTaxId)) {
      return sendError(res, 400, 'Enter a valid 15-character GSTIN or leave this field empty');
    }

    const supabase = getSupabaseAdmin();

    const { data: existing, error: existingErr } = await supabase
      .from('vendors')
      .select('id')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (existingErr) return sendError(res, 500, existingErr.message);
    if (existing) {
      return sendError(res, 409, 'A vendor account with this email already exists');
    }

    const nowIso = new Date().toISOString();
    const { data: verifiedOtp, error: otpErr } = await supabase
      .from('email_otps')
      .select('id')
      .eq('email', normalizedEmail)
      .eq('verified', true)
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpErr) return sendError(res, 500, otpErr.message);
    if (!verifiedOtp) {
      return sendError(res, 403, 'Verify your email before creating a vendor account');
    }

    let authResult;
    try {
      authResult = await findOrCreatePortalAuthUser(supabase, {
        email: normalizedEmail,
        password,
        metadata: {
          name: String(ownerName).trim(),
          storeName: String(storeName).trim(),
          role: 'vendor',
        },
      });
    } catch (authErr) {
      return sendError(res, 500, authErr.message || 'Unable to create vendor auth account');
    }
    createdAuthUserId = authResult.createdNew ? authResult.authUserId : null;
    const authUserId = authResult.authUserId;

    const vendorId = await generateNextAccountId('vendor');

    const { data: vendor, error: insertError } = await supabase
      .from('vendors')
      .insert({
        auth_user_id: authUserId,
        vendor_id: vendorId,
        owner_name: String(ownerName).trim(),
        store_name: String(storeName).trim(),
        email: normalizedEmail,
        phone: phone || '',
        address: address || '',
        city: city || '',
        state: state || '',
        pincode: pincode || '',
        tax_id: normalizedTaxId,
        category: category || '',
        status: 'pending',
      })
      .select('*')
      .single();

    if (insertError || !vendor) {
      if (createdAuthUserId) {
        await supabase.auth.admin.deleteUser(createdAuthUserId).catch(() => {});
      }
      return sendError(res, 500, insertError?.message || 'Unable to register vendor');
    }

    await supabase.from('email_otps').delete().eq('id', verifiedOtp.id);

    return sendSuccess(res, 201, 'Application submitted. Pending admin review.', {
      _id: vendor.id,
      vendorId: vendor.vendor_id,
      storeName: vendor.store_name,
      email: vendor.email,
      status: vendor.status,
    });
  } catch (err) {
    if (createdAuthUserId) {
      await getSupabaseAdmin().auth.admin.deleteUser(createdAuthUserId).catch(() => {});
    }
    return sendError(res, 500, err.message);
  }
};

/* ── POST /api/vendors/login ── */
const loginVendor = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return sendError(res, 400, 'Email and password are required');

    const normalizedEmail = String(email).trim().toLowerCase();
    const supabase = getSupabaseAdmin();

    const { data: vendor, error } = await supabase
      .from('vendors')
      .select('*')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!vendor) return sendError(res, 401, 'Invalid email or password');

    const { data: authData, error: authError } = await getSupabaseAnon().auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authError || !authData?.session?.access_token) {
      return sendError(res, 401, 'Invalid email or password');
    }

    if (vendor.status === 'pending') {
      return sendError(res, 403, 'Your account is pending admin approval. Please wait for confirmation.');
    }
    if (vendor.status === 'rejected') {
      return sendError(res, 403, `Your application was rejected. ${vendor.rejection_reason || 'Contact support for details.'}`);
    }

    return sendSuccess(res, 200, 'Login successful', {
      token: authData.session.access_token,
      vendor: {
        _id: vendor.id,
        vendorId: vendor.vendor_id,
        ownerName: vendor.owner_name,
        storeName: vendor.store_name,
        email: vendor.email,
        phone: vendor.phone,
        address: vendor.address,
        city: vendor.city,
        state: vendor.state,
        pincode: vendor.pincode,
        taxId: vendor.tax_id,
        category: vendor.category,
        profilePhoto: vendor.profile_photo,
        status: vendor.status,
      },
    });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

const propagateVendorStoreName = async (supabase, vendor, previousStoreName, newStoreName) => {
  const nextName = String(newStoreName || '').trim();
  if (!nextName) return;
  const oldName = String(previousStoreName || '').trim();
  const vendorIds = [vendor?.id, vendor?.vendor_id].filter(Boolean).map(String);

  try {
    if (vendorIds.length > 0) {
      const { error: authorByIdErr } = await supabase
        .from('authors')
        .update({ publisher_name: nextName })
        .in('publisher_vendor_id', vendorIds);
      if (authorByIdErr) {
        console.warn('[vendorController] Failed to propagate store_name to authors by id:', authorByIdErr.message);
      }
    }
    if (oldName && oldName !== nextName) {
      const { error: authorByNameErr } = await supabase
        .from('authors')
        .update({ publisher_name: nextName })
        .eq('publisher_type', 'vendor')
        .eq('publisher_name', oldName);
      if (authorByNameErr) {
        console.warn('[vendorController] Failed to propagate store_name to authors by name:', authorByNameErr.message);
      }
    }
  } catch (err) {
    console.warn('[vendorController] Unexpected error propagating store_name to authors:', err.message);
  }

  try {
    if (oldName && oldName !== nextName) {
      const { error: booksByPublisherErr } = await supabase
        .from('books')
        .update({ publisher_name: nextName, vendor: nextName })
        .eq('publisher_name', oldName);
      if (booksByPublisherErr) {
        console.warn('[vendorController] Failed to propagate store_name to books by publisher_name:', booksByPublisherErr.message);
      }
      const { error: booksByVendorErr } = await supabase
        .from('books')
        .update({ publisher_name: nextName, vendor: nextName })
        .eq('vendor', oldName);
      if (booksByVendorErr) {
        console.warn('[vendorController] Failed to propagate store_name to books by vendor:', booksByVendorErr.message);
      }
    }

    if (vendorIds.length > 0) {
      const { data: vendorAuthors } = await supabase
        .from('authors')
        .select('id, author_id')
        .in('publisher_vendor_id', vendorIds);
      const authorIds = Array.from(
        new Set(
          (vendorAuthors || [])
            .flatMap((a) => [a.id, a.author_id])
            .filter(Boolean)
            .map(String)
        )
      );
      if (authorIds.length > 0) {
        const { error: booksByAuthorErr } = await supabase
          .from('books')
          .update({ publisher_name: nextName, vendor: nextName })
          .in('author_id', authorIds);
        if (booksByAuthorErr) {
          console.warn('[vendorController] Failed to propagate store_name to books by author_id:', booksByAuthorErr.message);
        }
      }
    }
  } catch (err) {
    console.warn('[vendorController] Unexpected error propagating store_name to books:', err.message);
  }
};

const updateVendorProfile = async (req, res) => {
  try {
    const {
      ownerName, storeName, phone, address, city, state, pincode, taxId, category,
    } = req.body;
    const normalizedOwnerName = String(ownerName || '').trim();
    const normalizedStoreName = String(storeName || '').trim();
    const normalizedPhone = String(phone || '').trim();
    const normalizedAddress = String(address || '').trim();
    const normalizedCity = String(city || '').trim();
    const normalizedState = String(state || '').trim();
    const normalizedPincode = String(pincode || '').trim();
    const normalizedTaxId = String(taxId || '').trim().toUpperCase();
    const normalizedCategory = String(category || '').trim();

    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(normalizedOwnerName) || !hasDistinctLetters(normalizedOwnerName)) {
      return sendError(res, 400, 'Enter a valid owner name using letters only');
    }
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} &.'’()-]*$/u.test(normalizedStoreName) || !hasDistinctLetters(normalizedStoreName)) {
      return sendError(res, 400, 'Enter a valid store name using letters or numbers');
    }
    if (!/^\d{10}$/.test(normalizedPhone)) {
      return sendError(res, 400, 'Phone number must contain exactly 10 digits');
    }
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\s,.'/#-]{4,}$/u.test(normalizedAddress) || !hasDistinctLetters(normalizedAddress)) {
      return sendError(res, 400, 'Enter a valid address with at least 5 characters');
    }
    const personNamePattern = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
    if ([normalizedCity, normalizedState].some((value) => !personNamePattern.test(value) || !hasDistinctLetters(value))) {
      return sendError(res, 400, 'Enter a valid city and state using letters only');
    }
    if (!/^\d{6}$/.test(normalizedPincode)) {
      return sendError(res, 400, 'PIN code must contain exactly 6 digits');
    }
    if (normalizedCategory && (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} &.'’()-]*$/u.test(normalizedCategory) || !hasDistinctLetters(normalizedCategory))) {
      return sendError(res, 400, 'Enter a valid category using letters or numbers');
    }
    if (normalizedTaxId && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(normalizedTaxId)) {
      return sendError(res, 400, 'Enter a valid 15-character GSTIN or leave this field empty');
    }

    const supabase = getSupabaseAdmin();
    const { data: existingVendor } = await supabase
      .from('vendors')
      .select('id, vendor_id, store_name')
      .eq('id', req.user.id)
      .maybeSingle();

    const { data: updatedVendor, error: updateErr } = await supabase
      .from('vendors')
      .update({
        owner_name: normalizedOwnerName,
        store_name: normalizedStoreName,
        phone: normalizedPhone,
        address: normalizedAddress,
        city: normalizedCity,
        state: normalizedState,
        pincode: normalizedPincode,
        tax_id: normalizedTaxId,
        category: normalizedCategory,
      })
      .eq('id', req.user.id)
      .select('*')
      .maybeSingle();

    if (updateErr) return sendError(res, 500, updateErr.message);
    if (!updatedVendor) return sendError(res, 404, 'Vendor not found');

    await propagateVendorStoreName(
      supabase,
      updatedVendor,
      existingVendor?.store_name,
      normalizedStoreName
    );

    return sendSuccess(res, 200, 'Profile updated successfully', formatVendor(updatedVendor));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

const updateVendorProfilePhoto = async (req, res) => {
  let uploadedPhoto;
  try {
    if (!req.file) return sendError(res, 400, 'Choose a profile photo to upload');

    const supabase = getSupabaseAdmin();
    const { data: vendor, error: lookupErr } = await supabase
      .from('vendors')
      .select('*')
      .eq('id', req.user.id)
      .maybeSingle();

    if (lookupErr) return sendError(res, 500, lookupErr.message);
    if (!vendor) return sendError(res, 404, 'Vendor not found');

    uploadedPhoto = await supabaseStorage.uploadProfilePhoto(req.user.id, 'vendor', req.file);
    const oldPhotoPath = vendor.profile_photo_path;

    const { data: updatedVendor, error: updateErr } = await supabase
      .from('vendors')
      .update({
        profile_photo: uploadedPhoto.url,
        profile_photo_path: uploadedPhoto.storagePath,
      })
      .eq('id', req.user.id)
      .select('*')
      .single();

    if (updateErr) throw new Error(updateErr.message);

    if (oldPhotoPath) {
      try {
        await supabaseStorage.removeStorageFile(uploadedPhoto.bucket, oldPhotoPath);
      } catch (cleanupError) {
        console.error('[Vendor Profile] Previous profile photo cleanup failed', {
          code: cleanupError?.code || 'unknown',
        });
      }
    }

    return sendSuccess(res, 200, 'Profile photo updated successfully', formatVendor(updatedVendor));
  } catch (err) {
    if (uploadedPhoto?.storagePath) {
      try {
        await supabaseStorage.removeStorageFile(uploadedPhoto.bucket, uploadedPhoto.storagePath);
      } catch (cleanupError) {
        console.error('[Vendor Profile] Uploaded profile photo cleanup failed', {
          code: cleanupError?.code || 'unknown',
        });
      }
    }
    return sendError(res, 500, err.message);
  }
};

/* ── GET /api/vendors/all   (admin only) ── */
const getAllVendors = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: vendors, error } = await supabase
      .from('vendors')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return sendError(res, 500, error.message);

    return sendSuccess(res, 200, 'Vendors fetched successfully', (vendors || []).map(formatVendor));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

/* ── PATCH /api/vendors/:id/approve   (admin only) ── */
const approveVendor = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: vendor, error } = await supabase
      .from('vendors')
      .update({ status: 'approved', rejection_reason: '' })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!vendor) return sendError(res, 404, 'Vendor not found');

    let notificationSent = false;
    try {
      const result = await emailService.sendApplicationApprovedEmail({
        email: vendor.email,
        name: vendor.owner_name,
        accountType: 'vendor',
        storeName: vendor.store_name,
        accountId: vendor.vendor_id,
      });
      notificationSent = !result.dummy;
    } catch (emailError) {
      console.error('[Vendor Approval] Application was approved, but its email notification failed', {
        code: emailError?.code || 'unknown',
      });
    }

    const message = notificationSent
      ? 'Vendor approved successfully'
      : 'Vendor approved, but the confirmation email could not be sent';

    return sendSuccess(res, 200, message, { ...formatVendor(vendor), notificationSent });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

/* ── PATCH /api/vendors/:id/reject   (admin only) ── */
const rejectVendor = async (req, res) => {
  try {
    const { reason } = req.body;
    const supabase = getSupabaseAdmin();
    const { data: vendor, error } = await supabase
      .from('vendors')
      .update({ status: 'rejected', rejection_reason: reason || '' })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!vendor) return sendError(res, 404, 'Vendor not found');

    return sendSuccess(res, 200, 'Vendor rejected', formatVendor(vendor));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

/* ── GET /api/vendors/:id ── */
const getVendorById = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: vendor, error } = await supabase
      .from('vendors')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!vendor) return sendError(res, 404, 'Vendor not found');

    return sendSuccess(res, 200, 'Vendor fetched successfully', formatVendor(vendor));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

module.exports = {
  registerVendor,
  loginVendor,
  updateVendorProfile,
  updateVendorProfilePhoto,
  getAllVendors,
  approveVendor,
  rejectVendor,
  getVendorById,
};
