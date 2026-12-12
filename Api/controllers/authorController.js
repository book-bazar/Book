const { getSupabaseAdmin, getSupabaseAnon, findOrCreatePortalAuthUser } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const emailService = require('../services/emailService');
const supabaseStorage = require('../services/supabaseStorage');
const { generateNextAccountId } = require('../services/accountId');

const hasDistinctLetters = (value) =>
  new Set(String(value || '').toLocaleLowerCase().match(/\p{L}/gu) || []).size >= 2;

const escapeIlike = (value) => String(value || '').replace(/[\\%_]/g, '\\$&');

const formatAuthor = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    authorId: row.author_id,
    name: row.name,
    penName: row.pen_name,
    email: row.email,
    phone: row.phone,
    bio: row.bio,
    genre: row.genre,
    experience: row.experience,
    website: row.website,
    profilePhoto: row.profile_photo,
    profilePhotoPath: row.profile_photo_path,
    publishedBooks: row.published_books,
    publisherType: row.publisher_type,
    publisherVendorId: row.publisher_vendor_id,
    publisherName: row.publisher_name,
    status: row.status,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

/* ── POST /api/authors/register ── */
const registerAuthor = async (req, res) => {
  let createdAuthUserId = null;
  try {
    const { name, penName, email, phone, password, bio, genre, experience, publishedBooks, website } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPenName = String(penName || '').trim();

    if (!name || !email || !password) {
      return sendError(res, 400, 'Name, email and password are required');
    }

    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(String(name).trim()) || !hasDistinctLetters(name)) {
      return sendError(res, 400, 'Enter a valid full name using letters only');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return sendError(res, 400, 'Enter a valid email address');
    }
    if (phone && !/^\d{10}$/.test(String(phone))) {
      return sendError(res, 400, 'Phone number must contain exactly 10 digits');
    }
    const parsedPublishedBooks = publishedBooks === undefined || publishedBooks === ''
      ? 0
      : Number(publishedBooks);
    if (!Number.isInteger(parsedPublishedBooks) || parsedPublishedBooks < 0) {
      return sendError(res, 400, 'Published book count must be a non-negative whole number');
    }

    const supabase = getSupabaseAdmin();

    const { data: existing, error: existingErr } = await supabase
      .from('authors')
      .select('id')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (existingErr) return sendError(res, 500, existingErr.message);
    if (existing) {
      return sendError(res, 409, 'An author account with this email already exists');
    }

    if (!normalizedPenName) {
      return sendError(res, 400, 'Pen name is required');
    }
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .'-]*$/u.test(normalizedPenName) || !hasDistinctLetters(normalizedPenName)) {
      return sendError(res, 400, 'Enter a valid pen name using letters or numbers');
    }

    const { data: existingPenName, error: penErr } = await supabase
      .from('authors')
      .select('id')
      .ilike('pen_name', escapeIlike(normalizedPenName))
      .limit(1)
      .maybeSingle();

    if (penErr) return sendError(res, 500, penErr.message);
    if (existingPenName) {
      return sendError(res, 409, 'This pen name is already in use. Please choose another one.');
    }

    let authResult;
    try {
      authResult = await findOrCreatePortalAuthUser(supabase, {
        email: normalizedEmail,
        password,
        metadata: {
          name: String(name).trim(),
          role: 'author',
        },
      });
    } catch (authErr) {
      return sendError(res, 500, authErr.message || 'Unable to create author auth account');
    }
    createdAuthUserId = authResult.createdNew ? authResult.authUserId : null;
    const authUserId = authResult.authUserId;

    const authorId = await generateNextAccountId('author');

    const { data: author, error: insertError } = await supabase
      .from('authors')
      .insert({
        auth_user_id: authUserId,
        author_id: authorId,
        name: String(name).trim(),
        pen_name: normalizedPenName,
        email: normalizedEmail,
        phone: phone || '',
        bio: bio || '',
        genre: genre || '',
        experience: experience || '',
        published_books: parsedPublishedBooks,
        website: website || '',
        publisher_type: 'bookbazar',
        publisher_name: 'BookBazar',
        status: 'pending',
      })
      .select('*')
      .single();

    if (insertError || !author) {
      if (createdAuthUserId) {
        await supabase.auth.admin.deleteUser(createdAuthUserId).catch(() => {});
      }
      return sendError(res, 500, insertError?.message || 'Unable to register author');
    }

    return sendSuccess(res, 201, 'Application submitted. Pending admin review.', {
      _id: author.id,
      authorId: author.author_id,
      name: author.name,
      email: author.email,
      status: author.status,
    });
  } catch (err) {
    if (createdAuthUserId) {
      await getSupabaseAdmin().auth.admin.deleteUser(createdAuthUserId).catch(() => {});
    }
    return sendError(res, 500, err.message);
  }
};

const registerAuthorByVendor = async (req, res) => {
  let createdAuthUserId = null;
  try {
    const name = String(req.body.name || '').trim();
    const penName = String(req.body.penName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');
    const genre = String(req.body.genre || '').trim();
    const experience = String(req.body.experience || '').trim();
    const bio = String(req.body.bio || '').trim();
    const publishedBooks = req.body.publishedBooks;

    if (!name || !penName || !email || !password || !confirmPassword || !genre || !experience || !bio) {
      return sendError(res, 400, 'Complete all required author registration fields');
    }
    if (password !== confirmPassword) {
      return sendError(res, 400, 'Passwords do not match');
    }
    if (req.body.termsAccepted !== true) {
      return sendError(res, 400, 'Accept the Terms of Service and Privacy Policy');
    }
    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(name) || !hasDistinctLetters(name)) {
      return sendError(res, 400, 'Enter a valid full name using letters only');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendError(res, 400, 'Enter a valid email address');
    }
    if (phone && !/^\d{10}$/.test(phone)) {
      return sendError(res, 400, 'Phone number must contain exactly 10 digits');
    }
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .'-]*$/u.test(penName) || !hasDistinctLetters(penName)) {
      return sendError(res, 400, 'Enter a valid pen name using letters or numbers');
    }
    const parsedPublishedBooks = publishedBooks === undefined || publishedBooks === ''
      ? 0
      : Number(publishedBooks);
    if (!Number.isInteger(parsedPublishedBooks) || parsedPublishedBooks < 0) {
      return sendError(res, 400, 'Published book count must be a non-negative whole number');
    }

    const supabase = getSupabaseAdmin();

    const { data: vendor, error: vendorErr } = await supabase
      .from('vendors')
      .select('id, store_name')
      .eq('id', req.user.id)
      .maybeSingle();

    if (vendorErr) return sendError(res, 500, vendorErr.message);
    if (!vendor) return sendError(res, 404, 'Vendor not found');

    const { data: existingAuthor, error: existingErr } = await supabase
      .from('authors')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (existingErr) return sendError(res, 500, existingErr.message);
    if (existingAuthor) {
      return sendError(res, 409, 'An author account with this email already exists');
    }

    if (penName) {
      const { data: existingPenName, error: penErr } = await supabase
        .from('authors')
        .select('id')
        .ilike('pen_name', escapeIlike(penName))
        .limit(1)
        .maybeSingle();

      if (penErr) return sendError(res, 500, penErr.message);
      if (existingPenName) {
        return sendError(res, 409, 'This pen name is already in use. Please choose another one.');
      }
    }

    const nowIso = new Date().toISOString();
    const { data: verifiedOtp, error: otpErr } = await supabase
      .from('email_otps')
      .select('id')
      .eq('email', email)
      .eq('verified', true)
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpErr) return sendError(res, 500, otpErr.message);
    if (!verifiedOtp) {
      return sendError(res, 403, 'Verify the author email before creating an account');
    }

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        role: 'author',
      },
    });

    if (authError || !authData?.user) {
      const msg = authError?.message || 'Unable to create author auth account';
      const isDuplicate = /already|exists|registered/i.test(msg);
      return sendError(res, isDuplicate ? 409 : 500, isDuplicate ? 'An author account with this email already exists' : msg);
    }
    createdAuthUserId = authData.user.id;

    const authorId = await generateNextAccountId('author');

    const { data: author, error: insertError } = await supabase
      .from('authors')
      .insert({
        auth_user_id: createdAuthUserId,
        author_id: authorId,
        name,
        pen_name: penName,
        email,
        phone,
        genre,
        experience,
        published_books: parsedPublishedBooks,
        bio,
        publisher_type: 'vendor',
        publisher_name: vendor.store_name,
        publisher_vendor_id: String(vendor.id),
        status: 'pending',
      })
      .select('*')
      .single();

    if (insertError || !author) {
      if (createdAuthUserId) {
        await supabase.auth.admin.deleteUser(createdAuthUserId).catch(() => {});
      }
      return sendError(res, 500, insertError?.message || 'Unable to register author');
    }

    await supabase.from('email_otps').delete().eq('id', verifiedOtp.id);

    return sendSuccess(res, 201, 'Author added successfully. Pending admin review.', {
      _id: author.id,
      authorId: author.author_id,
      name: author.name,
      penName: author.pen_name,
      email: author.email,
      phone: author.phone,
      genre: author.genre,
      experience: author.experience,
      publishedBooks: author.published_books,
      bio: author.bio,
      publisherType: author.publisher_type,
      publisherName: author.publisher_name,
      publisherVendorId: author.publisher_vendor_id,
      status: author.status,
    });
  } catch (err) {
    if (createdAuthUserId) {
      await getSupabaseAdmin().auth.admin.deleteUser(createdAuthUserId).catch(() => {});
    }
    return sendError(res, 500, err.message);
  }
};

/* ── POST /api/authors/login ── */
const loginAuthor = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return sendError(res, 400, 'Email and password are required');

    const normalizedEmail = String(email).trim().toLowerCase();
    const supabase = getSupabaseAdmin();

    const { data: author, error } = await supabase
      .from('authors')
      .select('*')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!author) return sendError(res, 401, 'Invalid email or password');

    const { data: authData, error: authError } = await getSupabaseAnon().auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authError || !authData?.session?.access_token) {
      return sendError(res, 401, 'Invalid email or password');
    }

    if (author.status === 'pending') {
      return sendError(res, 403, 'Your account is pending admin approval. Please wait for confirmation.');
    }
    if (author.status === 'rejected') {
      return sendError(res, 403, `Your application was rejected. ${author.rejection_reason || 'Contact support for details.'}`);
    }

    return sendSuccess(res, 200, 'Login successful', {
      token: authData.session.access_token,
      author: {
        _id: author.id,
        authorId: author.author_id,
        name: author.name,
        penName: author.pen_name,
        email: author.email,
        phone: author.phone,
        genre: author.genre,
        bio: author.bio,
        experience: author.experience,
        publishedBooks: author.published_books,
        profilePhoto: author.profile_photo,
        status: author.status,
      },
    });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

const updateAuthorProfile = async (req, res) => {
  try {
    const { name, penName, phone, bio, genre, experience, publishedBooks } = req.body;
    const normalizedName = String(name || '').trim();
    const normalizedPenName = String(penName || '').trim();
    const normalizedPhone = String(phone || '').trim();
    const parsedPublishedBooks = publishedBooks === undefined || publishedBooks === ''
      ? 0
      : Number(publishedBooks);

    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(normalizedName) || !hasDistinctLetters(normalizedName)) {
      return sendError(res, 400, 'Enter a valid full name using letters only');
    }
    if (!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .'-]*$/u.test(normalizedPenName) || !hasDistinctLetters(normalizedPenName)) {
      return sendError(res, 400, 'Enter a valid pen name using letters or numbers');
    }
    if (normalizedPhone && !/^\d{10}$/.test(normalizedPhone)) {
      return sendError(res, 400, 'Phone number must contain exactly 10 digits');
    }
    if (!Number.isInteger(parsedPublishedBooks) || parsedPublishedBooks < 0) {
      return sendError(res, 400, 'Published book count must be a non-negative whole number');
    }
    if (!String(genre || '').trim() || !String(experience || '').trim() || !String(bio || '').trim()) {
      return sendError(res, 400, 'Genre, writing experience and biography are required');
    }

    const supabase = getSupabaseAdmin();

    const { data: existingPenName, error: penErr } = await supabase
      .from('authors')
      .select('id')
      .ilike('pen_name', escapeIlike(normalizedPenName))
      .neq('id', req.user.id)
      .limit(1)
      .maybeSingle();

    if (penErr) return sendError(res, 500, penErr.message);
    if (existingPenName) {
      return sendError(res, 409, 'This pen name is already in use. Please choose another one.');
    }

    const { data: updatedAuthor, error: updateErr } = await supabase
      .from('authors')
      .update({
        name: normalizedName,
        pen_name: normalizedPenName,
        phone: normalizedPhone,
        bio: String(bio).trim(),
        genre: String(genre).trim(),
        experience: String(experience).trim(),
        published_books: parsedPublishedBooks,
      })
      .eq('id', req.user.id)
      .select('*')
      .maybeSingle();

    if (updateErr) return sendError(res, 500, updateErr.message);
    if (!updatedAuthor) return sendError(res, 404, 'Author not found');

    return sendSuccess(res, 200, 'Profile updated successfully', formatAuthor(updatedAuthor));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

const updateAuthorProfilePhoto = async (req, res) => {
  let uploadedPhoto;
  try {
    if (!req.file) return sendError(res, 400, 'Choose a profile photo to upload');

    const supabase = getSupabaseAdmin();
    const { data: author, error: lookupErr } = await supabase
      .from('authors')
      .select('*')
      .eq('id', req.user.id)
      .maybeSingle();

    if (lookupErr) return sendError(res, 500, lookupErr.message);
    if (!author) return sendError(res, 404, 'Author not found');

    uploadedPhoto = await supabaseStorage.uploadProfilePhoto(req.user.id, 'author', req.file);
    const oldPhotoPath = author.profile_photo_path;

    const { data: updatedAuthor, error: updateErr } = await supabase
      .from('authors')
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
        console.error('[Author Profile] Previous profile photo cleanup failed', {
          code: cleanupError?.code || 'unknown',
        });
      }
    }

    return sendSuccess(res, 200, 'Profile photo updated successfully', formatAuthor(updatedAuthor));
  } catch (err) {
    if (uploadedPhoto?.storagePath) {
      try {
        await supabaseStorage.removeStorageFile(uploadedPhoto.bucket, uploadedPhoto.storagePath);
      } catch (cleanupError) {
        console.error('[Author Profile] Uploaded profile photo cleanup failed', {
          code: cleanupError?.code || 'unknown',
        });
      }
    }
    return sendError(res, 500, err.message);
  }
};

/* ── GET /api/authors/all   (admin only) ── */
const getAllAuthors = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: authors, error } = await supabase
      .from('authors')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return sendError(res, 500, error.message);

    return sendSuccess(res, 200, 'Authors fetched successfully', (authors || []).map(formatAuthor));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

/* ── PATCH /api/authors/:id/approve   (admin only) ── */
const approveAuthor = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: author, error } = await supabase
      .from('authors')
      .update({ status: 'approved', rejection_reason: '' })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!author) return sendError(res, 404, 'Author not found');

    let notificationSent = false;
    try {
      const result = await emailService.sendApplicationApprovedEmail({
        email: author.email,
        name: author.name,
        accountType: 'author',
        penName: author.pen_name,
        accountId: author.author_id,
      });
      notificationSent = !result.dummy;
    } catch (emailError) {
      console.error('[Author Approval] Application was approved, but its email notification failed', {
        code: emailError?.code || 'unknown',
      });
    }

    const message = notificationSent
      ? 'Author approved successfully'
      : 'Author approved, but the confirmation email could not be sent';

    return sendSuccess(res, 200, message, { ...formatAuthor(author), notificationSent });
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

/* ── PATCH /api/authors/:id/reject   (admin only) ── */
const rejectAuthor = async (req, res) => {
  try {
    const { reason } = req.body;
    const supabase = getSupabaseAdmin();
    const { data: author, error } = await supabase
      .from('authors')
      .update({ status: 'rejected', rejection_reason: reason || '' })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!author) return sendError(res, 404, 'Author not found');

    return sendSuccess(res, 200, 'Author rejected', formatAuthor(author));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

/* ── GET /api/authors/:id ── */
const getAuthorById = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: author, error } = await supabase
      .from('authors')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!author) return sendError(res, 404, 'Author not found');

    return sendSuccess(res, 200, 'Author fetched successfully', formatAuthor(author));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

const getAuthorByName = async (req, res) => {
  try {
    const name = String(req.params.name || '').trim();
    if (!name) return sendError(res, 400, 'Author name is required');

    const escaped = escapeIlike(name);
    const supabase = getSupabaseAdmin();
    const { data: author, error } = await supabase
      .from('authors')
      .select('*')
      .eq('status', 'approved')
      .or(`name.ilike.${escaped},pen_name.ilike.${escaped}`)
      .limit(1)
      .maybeSingle();

    if (error) return sendError(res, 500, error.message);
    if (!author) return sendError(res, 404, 'Author not found');

    return sendSuccess(res, 200, 'Author fetched successfully', formatAuthor(author));
  } catch (err) {
    return sendError(res, 500, err.message);
  }
};

/* ── GET /api/authors  (legacy list) ── */
const getAuthors = async (req, res) => {
  return getAllAuthors(req, res);
};

module.exports = {
  registerAuthor,
  registerAuthorByVendor,
  loginAuthor,
  updateAuthorProfile,
  updateAuthorProfilePhoto,
  getAllAuthors,
  approveAuthor,
  rejectAuthor,
  getAuthorById,
  getAuthorByName,
  getAuthors,
};
