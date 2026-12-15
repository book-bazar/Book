const crypto = require('crypto');
const { getSupabaseAdmin, getSupabaseAnon } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const { sendEmailOtp } = require('../services/emailService');
const { sendPhoneOtp, SmsConfigurationError } = require('../services/smsService');
const { normalizeEmail, isValidEmail } = require('../utils/emailValidation');
const { generateNextAccountId } = require('../services/accountId');

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const VERIFIED_EMAIL_OTP_EXPIRY_MS = 30 * 60 * 1000;
const PASSWORD_RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const EMAIL_OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const EMAIL_OTP_MAX_ATTEMPTS = 2;
const EMAIL_OTP_LOCKOUT_MS = 120 * 1000;
const STATIC_EMAIL_OTP = process.env.DUMMY_OTP || process.env.SMS_DUMMY_OTP || '123456';
const STATIC_SMS_OTP = process.env.SMS_DUMMY_OTP || process.env.DUMMY_OTP || '123456';

const LOCKOUT_STAGE_ONE_MS = 60 * 1000;
const LOCKOUT_STAGE_TWO_MS = 12 * 60 * 60 * 1000;
const LOCKOUT_STAGE_THREE_MS = 24 * 60 * 60 * 1000;
const LOCKOUT_STAGES = [
  { maxFailures: 2, nextStage: 1, durationMs: LOCKOUT_STAGE_ONE_MS },
  { maxFailures: 2, nextStage: 2, durationMs: LOCKOUT_STAGE_TWO_MS },
  { maxFailures: 1, nextStage: 3, durationMs: LOCKOUT_STAGE_THREE_MS },
];

const emailDummyMode = () =>
  process.env.SMTP_DUMMY_MODE === 'true' ||
  !process.env.SMTP_HOST ||
  !process.env.SMTP_PORT ||
  !process.env.SMTP_USER ||
  !process.env.SMTP_PASS ||
  !process.env.SMTP_FROM;

const smsDummyMode = () => process.env.SMS_DUMMY_MODE !== 'false';

const hashOtp = (otp) =>
  crypto
    .createHash('sha256')
    .update(`${otp}:${process.env.OTP_HASH_SECRET || process.env.JWT_SECRET || 'bookbazar-otp-secret'}`)
    .digest('hex');

const hashPasswordResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const generateOtp = () => crypto.randomInt(100000, 1000000).toString();
const normalizePhone = (phone) => String(phone || '').trim().replace(/[^\d+]/g, '').replace(/^00/, '+');
const canonicalPhone = (phone) => normalizePhone(phone).replace(/\D/g, '');
const phoneLookupValues = (phone) => {
  const digits = canonicalPhone(phone);
  return digits ? [...new Set([normalizePhone(phone), digits, `+${digits}`])] : [];
};
const isPhoneIdentifier = (identifier) => /^(?:\+|00)?[\d\s().-]+$/.test(String(identifier || '').trim());
const normalizeUsername = (username) => String(username || '').trim().toLowerCase();
const isValidUsername = (username) => /^[a-z0-9._]{3,20}$/.test(username);
const phoneIsValid = (phone) => /^\+\d{7,15}$/.test(phone);

const duplicateIdentityMessage = (conflicts) => {
  const labels = { username: 'Username', email: 'Email', phone: 'Phone number' };
  return `${conflicts.map((field) => labels[field]).join(', ')} already registered`;
};

const getLockoutSettings = (stage) => LOCKOUT_STAGES[Number(stage)] || LOCKOUT_STAGES[0];

const getRemainingLockoutMs = (row, now = new Date()) => {
  const lockedUntil = row?.login_locked_until;
  return lockedUntil ? Math.max(0, new Date(lockedUntil).getTime() - now.getTime()) : 0;
};

const formatLockoutMessage = (remainingMs) => {
  const totalSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
  if (totalSeconds >= 3600) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.ceil((totalSeconds % 3600) / 60);
    return `Login is temporarily locked. Try again in ${hours} hour${hours === 1 ? '' : 's'}${minutes ? ` and ${minutes} minute${minutes === 1 ? '' : 's'}` : ''}.`;
  }
  if (totalSeconds >= 60) {
    const minutes = Math.ceil(totalSeconds / 60);
    return `Login is temporarily locked. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
  }
  return `Login is temporarily locked. Try again in ${totalSeconds} second${totalSeconds === 1 ? '' : 's'}.`;
};

const recordFailedLoginSupabase = async (supabase, table, row) => {
  const now = new Date();
  let stage = Number(row.login_lockout_stage || 0);
  let failures = Number(row.failed_login_attempts || 0);

  if (row.login_locked_until && new Date(row.login_locked_until).getTime() <= now.getTime()) {
    failures = 0;
    if (stage >= 3) stage = 0;
  }

  const stageSettings = getLockoutSettings(stage);
  const nextFailures = failures + 1;
  const shouldLock = nextFailures >= stageSettings.maxFailures;

  const updatePayload = shouldLock
    ? {
        failed_login_attempts: 0,
        login_lockout_stage: stageSettings.nextStage,
        login_locked_until: new Date(now.getTime() + stageSettings.durationMs).toISOString(),
      }
    : {
        failed_login_attempts: nextFailures,
        login_lockout_stage: stage,
        login_locked_until: null,
      };

  const { data: updated } = await supabase
    .from(table)
    .update(updatePayload)
    .eq('id', row.id)
    .select('login_locked_until')
    .maybeSingle();

  const remainingMs = getRemainingLockoutMs(updated, now);
  return { locked: remainingMs > 0, remainingMs };
};

const resetLoginFailuresSupabase = async (supabase, table, rowId) => {
  await supabase
    .from(table)
    .update({
      failed_login_attempts: 0,
      login_lockout_stage: 0,
      login_locked_until: null,
    })
    .eq('id', rowId);
};

const publicUser = (user, fallbackRole) => {
  const role = user.role || fallbackRole || 'customer';
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    emailVerified: user.email_verified !== false,
    phone: user.phone,
    phoneVerified: user.phone_verified !== false,
    isPrivateAccount: Boolean(user.is_private_account),
    role,
    ...(role === 'customer' && user.customer_id ? { customerId: user.customer_id } : {}),
    ...(role === 'author' && user.author_id ? { authorId: user.author_id } : {}),
    modules: user.modules,
  };
};

const findAuthenticatedUser = async (req) => {
  const supabase = getSupabaseAdmin();
  const rawId = req.user?.id;
  const authUserId = req.user?.authUserId;
  const email = req.user?.email ? normalizeEmail(req.user.email) : '';

  if (req.user?.role === 'admin') {
    if (rawId) {
      const { data: adminById } = await supabase.from('admins').select('*').eq('id', rawId).maybeSingle();
      if (adminById) return { row: adminById, table: 'admins' };
    }
    if (email) {
      const { data: adminByEmail } = await supabase.from('admins').select('*').eq('email', email).maybeSingle();
      if (adminByEmail) return { row: adminByEmail, table: 'admins' };
    }
  }

  if (rawId) {
    const { data: userById } = await supabase.from('users').select('*').eq('id', rawId).maybeSingle();
    if (userById) return { row: userById, table: 'users' };
  }
  if (authUserId) {
    const { data: userByAuthId } = await supabase.from('users').select('*').eq('auth_user_id', authUserId).maybeSingle();
    if (userByAuthId) return { row: userByAuthId, table: 'users' };
  }
  if (email) {
    const { data: userByEmail } = await supabase.from('users').select('*').eq('email', email).maybeSingle();
    if (userByEmail) return { row: userByEmail, table: 'users' };
  }

  return null;
};

const completeOtpVerification = async (req, res, otpRecord, otpTable, method, identifier, message) => {
  const supabase = getSupabaseAdmin();
  const updatePayload = {
    verified: true,
    attempts: 0,
  };

  if (method === 'email' && !req.passwordResetMethod && !req.profileVerificationUser) {
    updatePayload.expires_at = new Date(Date.now() + VERIFIED_EMAIL_OTP_EXPIRY_MS).toISOString();
  }

  const data = {};
  if (req.passwordResetMethod) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    updatePayload.reset_token_hash = hashPasswordResetToken(resetToken);
    updatePayload.reset_token_expires_at = new Date(Date.now() + PASSWORD_RESET_TOKEN_EXPIRY_MS).toISOString();
    data.resetToken = resetToken;
    data.method = method;
    data.identifier = identifier;
  }

  const { error: otpUpdateErr } = await supabase
    .from(otpTable)
    .update(updatePayload)
    .eq('id', otpRecord.id);

  if (otpUpdateErr) {
    throw new Error(otpUpdateErr.message);
  }

  if (req.profileVerificationUser) {
    const { data: updatedUser, error: userUpdateErr } = await supabase
      .from('users')
      .update({ email_verified: true })
      .eq('id', req.profileVerificationUser.id)
      .select('*')
      .single();

    if (userUpdateErr) {
      await supabase
        .from(otpTable)
        .update({
          verified: false,
          reset_token_hash: null,
          reset_token_expires_at: null,
        })
        .eq('id', otpRecord.id);
      throw new Error(userUpdateErr.message);
    }
    data.user = publicUser(updatedUser);
  }

  return sendSuccess(res, 200, message, Object.keys(data).length ? data : null);
};

// Kept as empty export for backward compatibility if any module references authController.users
const users = [];

const sendEmailOtpCode = async (req, res) => {
  const email = normalizeEmail(req.body.email);

  if (!isValidEmail(email)) {
    return sendError(res, 400, 'A valid email address is required');
  }

  try {
    const supabase = getSupabaseAdmin();

    const { data: existingUser, error: userErr } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (userErr) throw userErr;
    if (existingUser && !req.allowExistingUser) {
      return sendError(res, 409, 'User already exists');
    }

    const { data: existingOtp, error: otpLookupErr } = await supabase
      .from('email_otps')
      .select('*')
      .eq('email', email)
      .eq('verified', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpLookupErr) throw otpLookupErr;

    if (existingOtp?.locked_until && new Date(existingOtp.locked_until).getTime() > Date.now()) {
      return sendError(res, 429, 'Too many incorrect attempts. Please wait for the lockout to finish before requesting a new code');
    }
    if (existingOtp?.last_sent_at && Date.now() - new Date(existingOtp.last_sent_at).getTime() < EMAIL_OTP_RESEND_COOLDOWN_MS) {
      return sendError(res, 429, 'Please wait before requesting another code');
    }

    const isTestingMode = emailDummyMode();
    const otp = isTestingMode ? STATIC_EMAIL_OTP : generateOtp();
    const now = new Date();

    const otpPayload = {
      email,
      otp_hash: hashOtp(otp),
      expires_at: new Date(now.getTime() + OTP_EXPIRY_MS).toISOString(),
      last_sent_at: now.toISOString(),
      verified: false,
      attempts: 0,
      locked_until: null,
      reset_token_hash: null,
      reset_token_expires_at: null,
    };

    let savedOtpId;
    if (existingOtp) {
      const { data: updated, error: updateErr } = await supabase
        .from('email_otps')
        .update(otpPayload)
        .eq('id', existingOtp.id)
        .select('id')
        .single();
      if (updateErr) throw updateErr;
      savedOtpId = updated.id;
    } else {
      const { data: inserted, error: insertErr } = await supabase
        .from('email_otps')
        .insert(otpPayload)
        .select('id')
        .single();
      if (insertErr) throw insertErr;
      savedOtpId = inserted.id;
    }

    let deliveryResult = { dummy: isTestingMode, otp };
    try {
      console.info('[Auth] Email OTP: starting delivery.');
      deliveryResult = await sendEmailOtp(email, otp);
      console.info('[Auth] Email OTP: delivery completed.');
    } catch (error) {
      console.error('[Auth] Email OTP: delivery failed; responding with 502.');
      await supabase.from('email_otps').delete().eq('id', savedOtpId);
      return sendError(res, 502, 'Unable to send the verification email. Please try again later');
    }

    const responseData = deliveryResult?.dummy
      ? { otp: deliveryResult.otp, mode: 'demo' }
      : { mode: 'email' };
    return sendSuccess(res, 200, 'Verification code sent', responseData);
  } catch (error) {
    console.error('[Auth] Email OTP: failed before delivery completed.', {
      name: error?.name || 'Error',
      code: error?.code || 'unknown',
    });
    return sendError(res, 500, 'Unable to start email verification');
  }
};

const sendResetEmailOtpCode = (req, res) => {
  req.allowExistingUser = true;
  return sendEmailOtpCode(req, res);
};

const sendAuthorEmailOtpCode = async (req, res) => {
  const email = normalizeEmail(req.body.email);

  if (!isValidEmail(email)) {
    return sendError(res, 400, 'A valid email address is required');
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: existingAuthor, error } = await supabase
      .from('authors')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (error) throw error;
    if (existingAuthor) {
      return sendError(res, 409, 'An author account with this email already exists');
    }

    req.allowExistingUser = true;
    return sendEmailOtpCode(req, res);
  } catch (error) {
    console.error('[Auth] Author email OTP: unable to check author account.', {
      name: error?.name || 'Error',
      code: error?.code || 'unknown',
    });
    return sendError(res, 500, 'Unable to start author email verification');
  }
};

const sendVendorEmailOtpCode = async (req, res) => {
  const email = normalizeEmail(req.body.email);

  if (!isValidEmail(email)) {
    return sendError(res, 400, 'A valid email address is required');
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: existingVendor, error } = await supabase
      .from('vendors')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (error) throw error;
    if (existingVendor) {
      return sendError(res, 409, 'A vendor account with this email already exists');
    }

    req.allowExistingUser = true;
    return sendEmailOtpCode(req, res);
  } catch (error) {
    console.error('[Auth] Vendor email OTP: unable to check vendor account.', {
      name: error?.name || 'Error',
      code: error?.code || 'unknown',
    });
    return sendError(res, 500, 'Unable to start email verification');
  }
};

const sendResetPhoneOtpCode = (req, res) => {
  req.allowExistingUser = true;
  return sendPhoneOtpCode(req, res);
};

const verifyEmailOtpCode = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const otp = String(req.body.otp || '').trim();

  if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
    return sendError(res, 400, 'A valid email and 6-digit code are required');
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: otpRecord, error } = await supabase
      .from('email_otps')
      .select('*')
      .eq('email', email)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (!otpRecord || otpRecord.verified) {
      return sendError(res, 400, 'This verification code is invalid or has already been used');
    }
    if (new Date(otpRecord.expires_at).getTime() <= Date.now()) {
      return sendError(res, 400, 'This verification code has expired');
    }
    if (otpRecord.locked_until && new Date(otpRecord.locked_until).getTime() > Date.now()) {
      const secondsRemaining = Math.ceil((new Date(otpRecord.locked_until).getTime() - Date.now()) / 1000);
      return sendError(res, 429, `Too many incorrect attempts. Please try again in ${secondsRemaining} seconds`);
    }
    if (otpRecord.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
      return sendError(res, 429, 'Too many incorrect attempts. Request a new code');
    }

    const staticDemoOtp = STATIC_EMAIL_OTP;
    const isDemoOtp = otp === staticDemoOtp && emailDummyMode();

    if (isDemoOtp) {
      return completeOtpVerification(req, res, otpRecord, 'email_otps', 'email', email, 'Email verified successfully');
    }

    const expectedHash = Buffer.from(otpRecord.otp_hash, 'hex');
    const actualHash = Buffer.from(hashOtp(otp), 'hex');
    const matches = expectedHash.length === actualHash.length && crypto.timingSafeEqual(expectedHash, actualHash);
    if (!matches) {
      const nextAttempts = (otpRecord.attempts || 0) + 1;
      const lockUpdate = nextAttempts >= EMAIL_OTP_MAX_ATTEMPTS
        ? { attempts: nextAttempts, locked_until: new Date(Date.now() + EMAIL_OTP_LOCKOUT_MS).toISOString() }
        : { attempts: nextAttempts };
      await supabase.from('email_otps').update(lockUpdate).eq('id', otpRecord.id);

      if (nextAttempts >= EMAIL_OTP_MAX_ATTEMPTS) {
        return sendError(res, 429, 'Too many incorrect attempts. Please try again in 120 seconds');
      }
      return sendError(res, 400, 'Incorrect verification code');
    }

    return completeOtpVerification(req, res, otpRecord, 'email_otps', 'email', email, 'Email verified successfully');
  } catch (error) {
    return sendError(res, 500, 'Unable to verify the email code');
  }
};

const sendProfileEmailOtpCode = async (req, res) => {
  try {
    const found = await findAuthenticatedUser(req);
    if (!found) return sendError(res, 404, 'User not found');
    const user = found.row;
    if (user.email_verified) return sendError(res, 409, 'This email address is already verified');

    req.body = { ...req.body, email: user.email };
    req.allowExistingUser = true;
    return sendEmailOtpCode(req, res);
  } catch (error) {
    console.error('[Auth] Profile email OTP: unable to load the current user.', error);
    return sendError(res, 500, 'Unable to start email verification');
  }
};

const verifyProfileEmailOtpCode = async (req, res) => {
  try {
    const found = await findAuthenticatedUser(req);
    if (!found) return sendError(res, 404, 'User not found');
    const user = found.row;
    if (user.email_verified) {
      return sendSuccess(res, 200, 'Email verified successfully', { user: publicUser(user) });
    }

    req.body = { ...req.body, email: user.email };
    req.profileVerificationUser = user;
    return verifyEmailOtpCode(req, res);
  } catch (error) {
    console.error('[Auth] Profile email OTP: unable to load the current user.', error);
    return sendError(res, 500, 'Unable to verify the email code');
  }
};

const verifyResetEmailOtpCode = (req, res) => {
  req.passwordResetMethod = 'email';
  return verifyEmailOtpCode(req, res);
};

const sendPhoneOtpCode = async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!/^\+\d{7,15}$/.test(phone)) {
    return sendError(res, 400, 'A valid phone number with country code is required');
  }

  const staticOtp = STATIC_SMS_OTP;
  const otp = smsDummyMode() ? staticOtp : generateOtp();

  try {
    if (!smsDummyMode()) {
      await sendPhoneOtp(phone, otp);
    }

    const supabase = getSupabaseAdmin();
    const { error: insertErr } = await supabase.from('phone_otps').insert({
      phone,
      otp_hash: hashOtp(otp),
      expires_at: new Date(Date.now() + OTP_EXPIRY_MS).toISOString(),
      last_sent_at: new Date().toISOString(),
      verified: false,
      attempts: 0,
    });
    if (insertErr) throw insertErr;

    return sendSuccess(
      res,
      200,
      'Verification code sent',
      smsDummyMode() ? { otp, mode: 'demo' } : { mode: 'sms' }
    );
  } catch (error) {
    if (error instanceof SmsConfigurationError) {
      return sendError(res, 503, 'SMS verification is not configured. Please try again later.');
    }
    return sendError(res, 502, 'Unable to send the SMS code. Please try again later');
  }
};

const verifyPhoneOtpCode = async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const otp = String(req.body.otp || '').trim();
  if (!/^\+\d{7,15}$/.test(phone) || !/^\d{6}$/.test(otp)) {
    return sendError(res, 400, 'A valid phone number and 6-digit code are required');
  }

  const staticOtp = STATIC_SMS_OTP;

  try {
    const supabase = getSupabaseAdmin();
    const { data: otpRecord, error } = await supabase
      .from('phone_otps')
      .select('*')
      .eq('phone', phone)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (!otpRecord) {
      if (!req.passwordResetMethod && smsDummyMode() && otp === staticOtp) {
        return sendSuccess(res, 200, 'Phone verified successfully');
      }
      return sendError(res, 400, 'This verification code is invalid or has already been used');
    }
    if (otpRecord.verified) {
      return sendError(res, 400, 'This verification code is invalid or has already been used');
    }
    if (new Date(otpRecord.expires_at).getTime() <= Date.now()) {
      return sendError(res, 400, 'This verification code has expired');
    }
    if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
      return sendError(res, 429, 'Too many incorrect attempts. Request a new code');
    }

    if (smsDummyMode() && otp === staticOtp) {
      return completeOtpVerification(req, res, otpRecord, 'phone_otps', 'phone', phone, 'Phone verified successfully');
    }

    const expectedHash = Buffer.from(otpRecord.otp_hash, 'hex');
    const actualHash = Buffer.from(hashOtp(otp), 'hex');
    const matches = expectedHash.length === actualHash.length && crypto.timingSafeEqual(expectedHash, actualHash);
    if (!matches) {
      await supabase
        .from('phone_otps')
        .update({ attempts: (otpRecord.attempts || 0) + 1 })
        .eq('id', otpRecord.id);
      return sendError(res, 400, 'Incorrect verification code');
    }

    return completeOtpVerification(req, res, otpRecord, 'phone_otps', 'phone', phone, 'Phone verified successfully');
  } catch (error) {
    return sendError(res, 500, 'Unable to verify the phone code');
  }
};

const verifyResetPhoneOtpCode = (req, res) => {
  req.passwordResetMethod = 'phone';
  return verifyPhoneOtpCode(req, res);
};

const resetPassword = async (req, res) => {
  const { method, identifier: rawIdentifier, resetToken, password } = req.body || {};
  const identifier = method === 'email'
    ? normalizeEmail(rawIdentifier)
    : method === 'phone'
      ? normalizePhone(rawIdentifier)
      : '';

  if (!['email', 'phone'].includes(method) || !resetToken || !/^[a-f0-9]{64}$/i.test(resetToken)) {
    return sendError(res, 400, 'A valid password reset authorization is required');
  }
  if (method === 'email' ? !isValidEmail(identifier) : !/^\+\d{7,15}$/.test(identifier)) {
    return sendError(res, 400, 'A valid email address or phone number is required');
  }
  if (typeof password !== 'string' || password.length < 8 || !/\d/.test(password) || !/[a-zA-Z]/.test(password)) {
    return sendError(res, 400, 'Use at least 8 characters, including a letter and a number');
  }

  try {
    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();
    const otpTable = method === 'email' ? 'email_otps' : 'phone_otps';
    const tokenHash = hashPasswordResetToken(resetToken);

    const { data: otpRecord, error: otpErr } = await supabase
      .from(otpTable)
      .select('id')
      .eq(method, identifier)
      .eq('verified', true)
      .eq('reset_token_hash', tokenHash)
      .gt('reset_token_expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpErr) throw otpErr;
    if (!otpRecord) {
      return sendError(res, 400, 'The password reset authorization is invalid or expired. Verify a new code and try again');
    }

    await supabase
      .from(otpTable)
      .update({ reset_token_hash: null, reset_token_expires_at: null })
      .eq('id', otpRecord.id);

    const { data: user, error: userErr } = await supabase
      .from('users')
      .select('id, auth_user_id')
      .eq(method, identifier)
      .eq('role', 'customer')
      .maybeSingle();

    if (userErr) throw userErr;
    if (!user) {
      return sendError(res, 404, 'Customer account was not found');
    }

    if (user.auth_user_id) {
      const { error: authUpdateErr } = await supabase.auth.admin.updateUserById(user.auth_user_id, {
        password,
      });
      if (authUpdateErr) throw authUpdateErr;
    }

    await resetLoginFailuresSupabase(supabase, 'users', user.id);

    return sendSuccess(res, 200, 'Password updated successfully');
  } catch (error) {
    return sendError(res, 500, 'Unable to update the password');
  }
};

const checkUsernameAvailability = async (req, res) => {
  const username = normalizeUsername(req.body?.username);
  if (!isValidUsername(username)) {
    return sendError(res, 400, 'Username must be 3–20 lowercase letters, numbers, periods, or underscores');
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: existingUser, error } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return sendSuccess(res, 200, 'Username availability checked', { available: !existingUser });
  } catch (error) {
    return sendError(res, 500, 'Unable to check username availability');
  }
};

const registerUser = async (req, res) => {
  let createdAuthUserId = null;
  try {
    const { name, username, email: rawEmail, password, phone, role = 'customer' } = req.body;
    const email = normalizeEmail(rawEmail);
    const normalizedUsername = normalizeUsername(username);
    const normalizedPhone = normalizePhone(phone);

    if (!name || !isValidEmail(email) || !password) {
      return sendError(res, 400, 'Name, username, email, phone number and password are required');
    }
    if (!isValidUsername(normalizedUsername)) {
      return sendError(res, 400, 'Username must be 3–20 lowercase letters, numbers, periods, or underscores');
    }
    if (!phoneIsValid(normalizedPhone)) {
      return sendError(res, 400, 'A valid phone number with country code is required');
    }

    const supabase = getSupabaseAdmin();
    const phoneVals = phoneLookupValues(normalizedPhone);

    const [
      { data: usersWithUsername },
      { data: usersWithEmail },
      { data: usersWithPhone },
      { data: adminsWithEmail },
      { data: adminsWithPhone },
    ] = await Promise.all([
      supabase.from('users').select('id').eq('username', normalizedUsername).limit(1),
      supabase.from('users').select('id').eq('email', email).limit(1),
      phoneVals.length
        ? supabase.from('users').select('id').in('phone', phoneVals).limit(1)
        : Promise.resolve({ data: [] }),
      supabase.from('admins').select('id').eq('email', email).limit(1),
      phoneVals.length
        ? supabase.from('admins').select('id').in('phone', phoneVals).limit(1)
        : Promise.resolve({ data: [] }),
    ]);

    const conflicts = [];
    if (usersWithUsername?.length) conflicts.push('username');
    if (usersWithEmail?.length || adminsWithEmail?.length) conflicts.push('email');
    if (usersWithPhone?.length || adminsWithPhone?.length) conflicts.push('phone');
    if (conflicts.length) {
      return sendError(res, 409, duplicateIdentityMessage(conflicts));
    }

    const { data: verifiedOtp, error: emailOtpErr } = await supabase
      .from('email_otps')
      .select('id')
      .eq('email', email)
      .eq('verified', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (emailOtpErr) throw emailOtpErr;
    if (!verifiedOtp) {
      return sendError(res, 403, 'Verify your email before creating an account');
    }

    const { data: verifiedPhoneOtp, error: phoneOtpErr } = await supabase
      .from('phone_otps')
      .select('id')
      .eq('phone', normalizedPhone)
      .eq('verified', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (phoneOtpErr) throw phoneOtpErr;
    if (role !== 'customer' && normalizedPhone && !verifiedPhoneOtp && !smsDummyMode()) {
      return sendError(res, 403, 'Verify your phone before creating an account');
    }

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name: name.trim(),
        username: normalizedUsername,
        role,
      },
    });

    if (authError || !authData?.user) {
      const msg = authError?.message || 'Unable to create auth account';
      if (/already|exists|registered/i.test(msg)) {
        return sendError(res, 409, 'An account with these details is already registered');
      }
      throw authError || new Error(msg);
    }
    createdAuthUserId = authData.user.id;

    let customerId = null;
    let authorId = null;
    if (role === 'customer') {
      customerId = await generateNextAccountId('customer');
    } else if (role === 'author') {
      authorId = await generateNextAccountId('author');
    }

    const { data: newUser, error: insertErr } = await supabase
      .from('users')
      .insert({
        auth_user_id: createdAuthUserId,
        customer_id: customerId,
        author_id: authorId,
        name: name.trim(),
        username: normalizedUsername,
        email,
        email_verified: true,
        phone: normalizedPhone,
        phone_verified: true,
        role,
      })
      .select('*')
      .single();

    if (insertErr || !newUser) {
      await supabase.auth.admin.deleteUser(createdAuthUserId).catch(() => {});
      if (insertErr?.code === '23505') {
        return sendError(res, 409, 'An account with these details is already registered');
      }
      throw insertErr || new Error('Unable to create user');
    }

    await supabase.from('email_otps').delete().eq('id', verifiedOtp.id);
    if (verifiedPhoneOtp) {
      await supabase.from('phone_otps').delete().eq('id', verifiedPhoneOtp.id);
    }

    const { data: sessionData } = await getSupabaseAnon().auth.signInWithPassword({
      email,
      password,
    });
    const token = sessionData?.session?.access_token || '';

    return sendSuccess(res, 201, 'User registered successfully', {
      token,
      user: publicUser(newUser),
    });
  } catch (error) {
    if (createdAuthUserId) {
      await getSupabaseAdmin().auth.admin.deleteUser(createdAuthUserId).catch(() => {});
    }
    console.error('[Auth] Registration failed.', error.name || 'Error');
    return sendError(res, 500, 'Unable to create the account');
  }
};

const loginUser = async (req, res) => {
  try {
    const { identifier, email: rawEmail, password } = req.body;
    const loginIdentifier = String(identifier || rawEmail || '').trim();
    const email = normalizeEmail(loginIdentifier);
    const username = normalizeUsername(loginIdentifier);
    const phone = normalizePhone(loginIdentifier);
    const phoneValues = isPhoneIdentifier(loginIdentifier) ? phoneLookupValues(phone) : [];

    if (!loginIdentifier || !password) {
      return sendError(res, 400, 'Email, phone number or username and password are required');
    }

    const supabase = getSupabaseAdmin();

    // Build OR filter for admins (email or phone)
    const adminOrParts = [`email.eq.${email}`];
    if (phoneValues.length) {
      adminOrParts.push(`phone.in.(${phoneValues.join(',')})`);
    }
    const { data: adminRow } = await supabase
      .from('admins')
      .select('*')
      .or(adminOrParts.join(','))
      .limit(1)
      .maybeSingle();

    let account = adminRow;
    let table = adminRow ? 'admins' : null;

    if (!account) {
      const userOrParts = [`email.eq.${email}`, `username.eq.${username}`];
      if (phoneValues.length) {
        userOrParts.push(`phone.in.(${phoneValues.join(',')})`);
      }
      const { data: userRow } = await supabase
        .from('users')
        .select('*')
        .or(userOrParts.join(','))
        .limit(1)
        .maybeSingle();

      if (userRow) {
        account = userRow;
        table = 'users';
      }
    }

    if (!account || !table) {
      return sendError(res, 401, 'Invalid credentials');
    }

    const remainingLockoutMs = getRemainingLockoutMs(account);
    if (remainingLockoutMs > 0) {
      res.set('Retry-After', String(Math.ceil(remainingLockoutMs / 1000)));
      return sendError(res, 429, formatLockoutMessage(remainingLockoutMs));
    }

    const { data: authData, error: authError } = await getSupabaseAnon().auth.signInWithPassword({
      email: account.email,
      password,
    });

    if (authError || !authData?.session?.access_token) {
      const failure = await recordFailedLoginSupabase(supabase, table, account);
      if (failure.locked) {
        res.set('Retry-After', String(Math.ceil(failure.remainingMs / 1000)));
        return sendError(res, 429, formatLockoutMessage(failure.remainingMs));
      }
      return sendError(res, 401, 'Invalid credentials');
    }

    await resetLoginFailuresSupabase(supabase, table, account.id);

    return sendSuccess(res, 200, 'Login successful', {
      token: authData.session.access_token,
      user: publicUser(account, table === 'admins' ? 'admin' : undefined),
    });
  } catch (error) {
    console.error('[Auth] Login failed.', error.name || 'Error');
    return sendError(res, 500, 'Unable to log in at this time');
  }
};

const getMe = async (req, res) => {
  try {
    const found = await findAuthenticatedUser(req);
    if (!found) {
      return sendError(res, 404, 'User not found');
    }

    return sendSuccess(
      res,
      200,
      'User fetched successfully',
      publicUser(found.row, found.table === 'admins' ? 'admin' : undefined)
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  sendEmailOtpCode,
  sendAuthorEmailOtpCode,
  sendVendorEmailOtpCode,
  verifyEmailOtpCode,
  sendProfileEmailOtpCode,
  verifyProfileEmailOtpCode,
  sendResetEmailOtpCode,
  verifyResetEmailOtpCode,
  sendResetPhoneOtpCode,
  verifyResetPhoneOtpCode,
  resetPassword,
  sendPhoneOtpCode,
  verifyPhoneOtpCode,
  checkUsernameAvailability,
  registerUser,
  loginUser,
  getMe,
  users,
};
