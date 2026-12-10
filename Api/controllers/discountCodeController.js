const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const { getDiscountStatus } = require('../utils/discountStatus');

let discountSchedulerTimer = null;
let processingScheduledDiscounts = false;

const typeLabels = {
  percentage: 'Percentage',
  fixed: 'Flat',
  flat: 'Flat',
  buy1get1: 'Buy 1 Get 1',
};

const statusLabels = {
  active: 'Active',
  inactive: 'Inactive',
  expired: 'Expired',
  scheduled: 'Scheduled',
};

const parseScheduledDateTime = (dateStr, timeStr, scheduledAtValue) => {
  if (scheduledAtValue) {
    const scheduledAt = new Date(scheduledAtValue);
    return Number.isNaN(scheduledAt.getTime()) ? null : scheduledAt;
  }

  if (!dateStr) return null;
  const cleanDate = String(dateStr).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;

  let hours = 0;
  let minutes = 0;

  if (timeStr) {
    const raw = String(timeStr).trim();
    const match = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return null;

    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const ampm = match[3] ? match[3].toUpperCase() : null;
    if (m > 59 || (ampm && (h < 1 || h > 12)) || (!ampm && h > 23)) return null;

    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    hours = h;
    minutes = m;
  }

  const [y, mon, d] = cleanDate.split('-').map(Number);
  const scheduledDate = new Date(y, mon - 1, d, hours, minutes, 0, 0);
  if (
    Number.isNaN(scheduledDate.getTime()) ||
    scheduledDate.getFullYear() !== y ||
    scheduledDate.getMonth() !== mon - 1 ||
    scheduledDate.getDate() !== d
  ) return null;
  return scheduledDate;
};

const normalizeType = (value) => {
  const text = String(value || '').trim().toLowerCase();
  if (['percentage', 'percent', '%'].includes(text)) return 'percentage';
  if (['fixed', 'fixed amount', 'flat', 'amount'].includes(text)) return 'flat';
  if (['buy1get1', 'buy1 get1', 'buy 1 get 1', 'bogo'].includes(text)) return 'buy1get1';
  return '';
};

const normalizeStatus = (value) => {
  const text = String(value || '').trim().toLowerCase();
  if (['active', 'inactive', 'expired', 'scheduled'].includes(text)) return text;
  return '';
};

const normalizeCode = (value) => String(value || '').trim().toUpperCase();

const rowToCamel = (row) => ({
  id: row.id,
  code: row.code,
  name: row.name || '',
  description: row.description || '',
  type: row.type,
  value: Number(row.value || 0),
  minOrder: Number(row.min_order || 0),
  forTarget: row.for_target || 'stores',
  targetBook: row.target_book || 'all',
  targetBookTitle: row.target_book_title || 'All Books',
  storeType: row.store_type || '',
  storeName: row.store_name || '',
  userLimit: Number(row.user_limit || 0),
  firstOrder: Boolean(row.first_order),
  bannerImage: row.banner_image || '',
  uses: Number(row.uses || 0),
  startDate: row.start_date || row.created_at,
  expiryDate: row.expiry_date,
  scheduledDate: row.scheduled_date || '',
  scheduledTime: row.scheduled_time || '',
  scheduledAt: row.scheduled_at || null,
  isScheduled: Boolean(row.is_scheduled),
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const formatDiscountCode = (discountCode, now = new Date()) => {
  const item = discountCode.expiry_date !== undefined ? rowToCamel(discountCode) : discountCode;
  const expiryDate = item.expiryDate instanceof Date ? item.expiryDate.toISOString() : item.expiryDate;
  const startDate = item.startDate instanceof Date ? item.startDate.toISOString() : (item.startDate || item.createdAt);
  const scheduledAt = item.scheduledAt instanceof Date ? item.scheduledAt.toISOString() : (item.scheduledAt || null);
  const status = getDiscountStatus(item, now);

  return {
    id: String(item.id || item._id),
    code: item.code,
    name: item.name || '',
    description: item.description || '',
    type: item.type,
    typeLabel: typeLabels[item.type] || item.type,
    value: item.value,
    minOrder: item.minOrder || 0,
    forTarget: item.forTarget || 'stores',
    targetBook: item.targetBook || 'all',
    targetBookTitle: item.targetBookTitle || 'All Books',
    storeType: item.storeType || '',
    storeName: item.storeName || '',
    userLimit: item.userLimit || 0,
    firstOrder: Boolean(item.firstOrder),
    bannerImage: item.bannerImage || '',
    uses: item.uses || 0,
    startDate,
    expiryDate,
    scheduledDate: item.scheduledDate || '',
    scheduledTime: item.scheduledTime || '',
    scheduledAt,
    isScheduled: Boolean(item.isScheduled),
    status,
    statusLabel: statusLabels[status] || status,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
};

const readDiscountPayload = (body, partial = false) => {
  const payload = {};
  const errors = [];

  if (!partial || body.code !== undefined) {
    payload.code = normalizeCode(body.code);
    if (!payload.code) {
      errors.push('Code is required');
    } else if (!/^[A-Z0-9_-]{3,32}$/.test(payload.code)) {
      errors.push('Code must be 3-32 characters and use only letters, numbers, hyphen or underscore');
    }
  }

  if (body.name !== undefined) payload.name = String(body.name || '').trim();
  if (body.description !== undefined) payload.description = String(body.description || '').trim();
  if (body.targetBook !== undefined) payload.target_book = String(body.targetBook || 'all').trim();
  if (body.targetBookTitle !== undefined) payload.target_book_title = String(body.targetBookTitle || 'All Books').trim();
  if (body.forTarget !== undefined) payload.for_target = String(body.forTarget || '').trim();
  if (body.storeType !== undefined) payload.store_type = String(body.storeType || '').trim();
  if (body.storeName !== undefined) payload.store_name = String(body.storeName || '').trim();
  if (body.userLimit !== undefined) payload.user_limit = Number(body.userLimit || 0);
  if (body.firstOrder !== undefined) payload.first_order = Boolean(body.firstOrder);
  if (body.bannerImage !== undefined) payload.banner_image = String(body.bannerImage || '');

  if (!partial || body.type !== undefined) {
    payload.type = normalizeType(body.type);
    if (!payload.type) errors.push('Type must be percentage, flat or buy1get1');
  }

  if (!partial || body.value !== undefined) {
    const numVal = Number(body.value);
    if (payload.type === 'buy1get1') {
      payload.value = Number.isFinite(numVal) && numVal >= 0 ? numVal : 0;
    } else {
      payload.value = numVal;
      if (!Number.isFinite(payload.value) || payload.value <= 0) {
        errors.push('Value must be greater than 0');
      }
    }
  }

  if (!partial || body.minOrder !== undefined) {
    const minOrder = body.minOrder === undefined || body.minOrder === '' ? 0 : Number(body.minOrder);
    if (!Number.isFinite(minOrder) || minOrder < 0) {
      errors.push('Minimum order must be 0 or more');
    } else {
      payload.min_order = minOrder;
    }
  }

  if (body.uses !== undefined) {
    payload.uses = Number(body.uses);
    if (!Number.isInteger(payload.uses) || payload.uses < 0) {
      errors.push('Uses must be a whole number 0 or more');
    }
  }

  if (!partial || body.startDate !== undefined) {
    if (body.startDate) {
      const startDate = new Date(body.startDate);
      if (!Number.isNaN(startDate.getTime())) {
        payload.start_date = startDate.toISOString();
      }
    }
  }

  if (!partial || body.expiryDate !== undefined) {
    const expiryDate = new Date(body.expiryDate);
    if (!body.expiryDate || Number.isNaN(expiryDate.getTime())) {
      errors.push('A valid expiry date is required');
    } else {
      payload.expiry_date = expiryDate.toISOString();
    }
  }

  if (body.scheduledDate !== undefined || body.scheduledTime !== undefined || body.scheduledAt !== undefined) {
    const schedDate = body.scheduledDate ? String(body.scheduledDate).trim() : '';
    const schedTime = body.scheduledTime ? String(body.scheduledTime).trim() : '';
    payload.scheduled_date = schedDate;
    payload.scheduled_time = schedTime;

    if (schedDate || body.scheduledAt) {
      const parsedAt = parseScheduledDateTime(schedDate, schedTime, body.scheduledAt);
      if (!parsedAt) errors.push('A valid scheduled date and time are required');
      payload.scheduled_at = parsedAt ? parsedAt.toISOString() : null;
      payload.is_scheduled = Boolean(parsedAt);
      if (parsedAt) {
        payload.start_date = parsedAt.toISOString();
        if (parsedAt > new Date() && (!body.status || body.status === 'active')) {
          payload.status = 'scheduled';
        }
      }
    } else {
      payload.scheduled_at = null;
      payload.is_scheduled = false;
    }
  }

  if (!partial || body.status !== undefined) {
    payload.status = body.status === undefined ? (payload.is_scheduled ? 'scheduled' : 'active') : normalizeStatus(body.status);
    if (!payload.status) errors.push('Status must be active, inactive, expired, or scheduled');
  }

  if (payload.type === 'percentage' && Number.isFinite(payload.value) && payload.value > 100) {
    errors.push('Percentage discounts cannot be more than 100');
  }

  return { payload, errors };
};

const getDiscountCodes = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('discount_codes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return sendSuccess(res, 200, 'Discount codes fetched successfully', (data || []).map((row) => formatDiscountCode(row)));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const createDiscountCode = async (req, res) => {
  try {
    const { payload, errors } = readDiscountPayload(req.body);
    if (errors.length) return sendError(res, 400, errors.join('. '));

    const supabase = getSupabaseAdmin();
    const { data: created, error } = await supabase
      .from('discount_codes')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') return sendError(res, 409, 'Discount code already exists');
      throw error;
    }

    return sendSuccess(res, 201, 'Discount code created successfully', formatDiscountCode(created));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const updateDiscountCode = async (req, res) => {
  try {
    const { payload, errors } = readDiscountPayload(req.body, true);
    if (errors.length) return sendError(res, 400, errors.join('. '));

    const supabase = getSupabaseAdmin();
    const { data: updated, error } = await supabase
      .from('discount_codes')
      .update(payload)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) {
      if (error.code === '22P02') return sendError(res, 404, 'Discount code not found');
      if (error.code === '23505') return sendError(res, 409, 'Discount code already exists');
      throw error;
    }
    if (!updated) return sendError(res, 404, 'Discount code not found');
    return sendSuccess(res, 200, 'Discount code updated successfully', formatDiscountCode(updated));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const deleteDiscountCode = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: deleted, error } = await supabase
      .from('discount_codes')
      .delete()
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) {
      if (error.code === '22P02') return sendError(res, 404, 'Discount code not found');
      throw error;
    }
    if (!deleted) return sendError(res, 404, 'Discount code not found');
    return sendSuccess(res, 200, 'Discount code deleted successfully', formatDiscountCode(deleted));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const processScheduledDiscounts = async (now = new Date()) => {
  if (processingScheduledDiscounts) return;
  processingScheduledDiscounts = true;

  try {
    const supabase = getSupabaseAdmin();
    const { data: scheduledDiscounts, error } = await supabase
      .from('discount_codes')
      .select('*')
      .eq('status', 'scheduled');

    if (error) throw error;

    for (const discount of scheduledDiscounts || []) {
      const status = getDiscountStatus(rowToCamel(discount), now);
      if (status === 'scheduled') continue;

      await supabase
        .from('discount_codes')
        .update({ status, is_scheduled: false })
        .eq('id', discount.id)
        .eq('status', 'scheduled');
    }
  } catch (error) {
    console.error('[Discounts] Scheduled activation check failed:', error.message);
  } finally {
    processingScheduledDiscounts = false;
  }
};

const startDiscountScheduler = () => {
  if (discountSchedulerTimer) return;
  discountSchedulerTimer = setInterval(processScheduledDiscounts, 10_000);
  discountSchedulerTimer.unref?.();
  void processScheduledDiscounts();
};

module.exports = {
  getDiscountCodes,
  createDiscountCode,
  updateDiscountCode,
  deleteDiscountCode,
  formatDiscountCode,
  processScheduledDiscounts,
  startDiscountScheduler,
};
