const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = id => typeof id === 'string' && UUID_REGEX.test(id.trim());

const ALLOWED_TYPES = ['Store Alert', 'Promo', 'Order Update', 'Out of Stock'];

const formatNotification = row => {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    recipient: row.recipient,
    image: row.image || '',
    imageUrl: row.image_url || row.image || '',
    sentBy: row.sent_by || 'Admin',
    deliveryStatus: row.delivery_status || row.status || 'sent',
    pushStatus: row.delivery_status || row.status || 'sent',
    status: row.status,
    isScheduled: Boolean(row.is_scheduled),
    scheduledAt: row.scheduled_at || null,
    sentAt: row.sent_at || null,
    scheduledDate: row.scheduled_date || '',
    scheduledTime: row.scheduled_time || '',
    readBy: Array.isArray(row.read_by) ? row.read_by : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const parseScheduledAt = body => {
  if (body.scheduledAt) {
    const parsed = new Date(body.scheduledAt);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(body.scheduledDate || ''))) return null;
  const time = String(body.scheduledTime || '12:00 AM').trim();
  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (minutes > 59 || (meridiem && (hours < 1 || hours > 12)) || (!meridiem && hours > 23)) return null;
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  const [year, month, day] = body.scheduledDate.split('-').map(Number);
  const scheduledAt = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (
    scheduledAt.getFullYear() !== year ||
    scheduledAt.getMonth() !== month - 1 ||
    scheduledAt.getDate() !== day
  ) return null;
  return scheduledAt;
};

const registerFcmToken = async (req, res) => {
  return sendSuccess(
    res,
    200,
    'Notifications are delivered via Supabase Realtime; device token registration is no longer required'
  );
};

const unregisterFcmToken = async (req, res) => {
  return sendSuccess(
    res,
    200,
    'Notifications are delivered via Supabase Realtime; device token unregistration is no longer required'
  );
};

const sendPushNotification = async (req, res) => {
  try {
    const {
      title,
      message,
      type = 'Store Alert',
      recipient = 'All Customers',
      image = '',
      imageUrl = '',
    } = req.body || {};
    const scheduledNotificationId = req.body?.scheduledNotificationId;
    const effectiveImage = (typeof image === 'string' && image) || (typeof imageUrl === 'string' && imageUrl) || '';

    if (scheduledNotificationId && req.internalNotificationScheduler !== true) {
      return sendError(res, 403, 'Scheduled notification delivery is internal only');
    }
    if (typeof title !== 'string' || !title.trim()) {
      return sendError(res, 400, 'Title is required');
    }
    if (typeof message !== 'string' || !message.trim()) {
      return sendError(res, 400, 'Message is required');
    }

    const safeType = ALLOWED_TYPES.includes(type) ? type : 'Store Alert';
    const supabase = getSupabaseAdmin();

    const isScheduled = !scheduledNotificationId && Boolean(
      req.body?.isScheduled ||
      req.body?.status === 'scheduled' ||
      req.body?.scheduledDate ||
      req.body?.scheduledAt
    );

    if (isScheduled) {
      const scheduledAt = parseScheduledAt(req.body);
      if (!scheduledAt) {
        return sendError(res, 400, 'A valid scheduled date and time are required');
      }
      if (scheduledAt <= new Date()) {
        return sendError(res, 400, 'Scheduled date and time must be in the future');
      }

      const { data: scheduledNotification, error } = await supabase
        .from('notifications')
        .insert({
          title: title.trim(),
          message: message.trim(),
          type: safeType,
          recipient,
          image: effectiveImage,
          image_url: effectiveImage,
          sent_by: req.user?.email || 'Admin',
          delivery_status: 'scheduled',
          status: 'scheduled',
          is_scheduled: true,
          scheduled_at: scheduledAt.toISOString(),
          scheduled_date: req.body.scheduledDate || '',
          scheduled_time: req.body.scheduledTime || '',
          sent_at: null,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return sendSuccess(res, 201, 'Notification scheduled successfully', formatNotification(scheduledNotification));
    }

    const notificationPayload = {
      title: title.trim(),
      message: message.trim(),
      type: safeType,
      recipient,
      image: effectiveImage,
      image_url: effectiveImage,
      sent_by: req.user?.email || 'Admin',
      delivery_status: 'sent',
      status: 'sent',
      is_scheduled: false,
      sent_at: new Date().toISOString(),
    };

    let savedNotification;
    if (scheduledNotificationId) {
      if (!isValidUuid(String(scheduledNotificationId))) {
        return sendError(res, 404, 'Scheduled notification was not found');
      }
      const { data, error } = await supabase
        .from('notifications')
        .update(notificationPayload)
        .eq('id', scheduledNotificationId)
        .select('*')
        .maybeSingle();
      if (error) throw new Error(error.message);
      savedNotification = data;
    } else {
      const { data, error } = await supabase
        .from('notifications')
        .insert(notificationPayload)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      savedNotification = data;
    }

    if (!savedNotification) {
      return sendError(res, 404, 'Scheduled notification was not found');
    }

    const responseData = formatNotification(savedNotification);
    responseData.persistenceStatus = 'saved';
    responseData.pushStatus = 'sent';
    return sendSuccess(res, 201, 'Notification saved and delivered via Supabase Realtime', responseData);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

let notificationSchedulerTimer = null;
let processingScheduledNotifications = false;

const processScheduledNotifications = async () => {
  if (processingScheduledNotifications) return;
  processingScheduledNotifications = true;

  try {
    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();
    const { data: dueNotifications, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('status', 'scheduled')
      .lte('scheduled_at', nowIso)
      .order('scheduled_at', { ascending: true })
      .limit(20);

    if (error) throw new Error(error.message);

    for (const notification of dueNotifications || []) {
      const { data: claimed, error: claimError } = await supabase
        .from('notifications')
        .update({ status: 'processing' })
        .eq('id', notification.id)
        .eq('status', 'scheduled')
        .lte('scheduled_at', nowIso)
        .select('*')
        .maybeSingle();

      if (claimError || !claimed) continue;

      const schedulerResponse = {
        statusCode: 500,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(body) {
          this.body = body;
          return this;
        },
      };

      await sendPushNotification({
        body: {
          title: claimed.title,
          message: claimed.message,
          type: claimed.type,
          recipient: claimed.recipient,
          image: claimed.image || claimed.image_url || '',
          scheduledNotificationId: String(claimed.id),
        },
        user: { email: claimed.sent_by || 'Admin' },
        internalNotificationScheduler: true,
      }, schedulerResponse);

      if (schedulerResponse.statusCode >= 400) {
        await supabase
          .from('notifications')
          .update({
            status: 'failed',
            delivery_status: 'failed',
            is_scheduled: false,
          })
          .eq('id', claimed.id);
      }
    }
  } catch (error) {
    console.error('[Notifications] Scheduled delivery check failed:', error.message);
  } finally {
    processingScheduledNotifications = false;
  }
};

const startNotificationScheduler = () => {
  if (notificationSchedulerTimer) return;
  notificationSchedulerTimer = setInterval(processScheduledNotifications, 10_000);
  notificationSchedulerTimer.unref?.();
  void processScheduledNotifications();
};

const getNotificationHistory = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('is_scheduled', { ascending: false })
      .order('scheduled_at', { ascending: true, nullsFirst: false })
      .order('sent_at', { ascending: false, nullsFirst: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return sendSuccess(res, 200, 'Notification history fetched successfully', (data || []).map(formatNotification));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getNotifications = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('sent_at', { ascending: false, nullsFirst: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return sendSuccess(res, 200, 'Notifications fetched successfully', (data || []).map(formatNotification));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return sendSuccess(res, 200, 'Notification was already deleted', null);
    }

    const supabase = getSupabaseAdmin();
    const { data: deleted, error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);

    return sendSuccess(
      res,
      200,
      deleted ? 'Notification deleted successfully' : 'Notification was already deleted',
      deleted ? formatNotification(deleted) : null
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params || {};
    const userId = req.user?.id ? String(req.user.id) : '';
    if (isValidUuid(id) && userId) {
      const supabase = getSupabaseAdmin();
      const { data: notification } = await supabase
        .from('notifications')
        .select('id, read_by')
        .eq('id', id)
        .maybeSingle();
      if (notification) {
        const readBy = Array.isArray(notification.read_by) ? notification.read_by : [];
        if (!readBy.includes(userId)) {
          await supabase
            .from('notifications')
            .update({ read_by: [...readBy, userId] })
            .eq('id', id);
        }
      }
    }
    return sendSuccess(res, 200, 'Notification marked as read');
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getNotifications,
  markNotificationRead,
  registerFcmToken,
  unregisterFcmToken,
  sendPushNotification,
  getNotificationHistory,
  deleteNotification,
  processScheduledNotifications,
  startNotificationScheduler,
};
