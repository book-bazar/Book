const crypto = require('crypto');
const { getSupabaseAdmin } = require('../config/supabase');
const { sendError, sendSuccess } = require('../utils/response');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = id => typeof id === 'string' && UUID_REGEX.test(id.trim());

const nextSupportTicketId = async () => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('next_formatted_id', {
    p_counter_name: 'support_ticket',
    p_prefix: 'BB-H',
    p_pad_length: 2,
  });
  if (error || !data) {
    throw new Error(error?.message || 'Unable to allocate a support ticket number.');
  }
  return data;
};

const migrateLegacyTicketIds = async () => {
  const supabase = getSupabaseAdmin();
  const { data: tickets, error } = await supabase
    .from('support_tickets')
    .select('id, ticket_id')
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);

  for (const ticket of tickets || []) {
    if (/^BB-H\d+$/i.test(String(ticket.ticket_id || ''))) continue;
    const ticketId = await nextSupportTicketId();
    await supabase
      .from('support_tickets')
      .update({ ticket_id: ticketId })
      .eq('id', ticket.id)
      .eq('ticket_id', ticket.ticket_id);
  }
};

const normalizeStatus = status => {
  const normalized = String(status || '').trim().toLowerCase().replace(/_/g, ' ');
  if (normalized === 'open' || normalized === 'request') return 'Open';
  if (normalized === 'in progress') return 'In Progress';
  if (normalized === 'resolved') return 'Resolved';
  if (normalized === 'rejected') return 'Rejected';
  return null;
};

const formatTicket = (ticket, user) => ({
  id: String(ticket.id),
  ticketId: ticket.ticket_id,
  userId: String(ticket.user_id),
  name: user?.name || 'Unknown Customer',
  email: user?.email || '',
  subject: ticket.subject,
  category: ticket.category || '',
  message: ticket.message || '',
  priority: ticket.priority || 'Medium',
  status: normalizeStatus(ticket.status) || 'Open',
  note: ticket.note || '',
  createdAt: ticket.created_at || ticket.updated_at || null,
});

const formatMessage = message => ({
  id: String(message.id || message._id || `${message.senderRole}-${message.createdAt}`),
  senderId: String(message.senderId || ''),
  senderRole: message.senderRole,
  text: message.text,
  createdAt: message.createdAt || null,
});

const getTicketMessages = ticket => {
  if (Array.isArray(ticket.messages) && ticket.messages.length) {
    return ticket.messages.map(formatMessage);
  }
  if (!ticket.message) return [];
  return [{
    id: `${ticket.id}-initial`,
    senderId: String(ticket.user_id),
    senderRole: 'customer',
    text: ticket.message,
    createdAt: ticket.created_at || null,
  }];
};

const findTicketForViewer = async (req, res, isAdmin) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    sendError(res, 404, 'Support ticket not found');
    return null;
  }

  const supabase = getSupabaseAdmin();
  const { data: ticket, error } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);

  if (!ticket) {
    sendError(res, 404, 'Support ticket not found');
    return null;
  }
  if (!isAdmin && String(ticket.user_id) !== String(req.user?.id)) {
    sendError(res, 404, 'Support ticket not found');
    return null;
  }
  return ticket;
};

const getAdminSupportTicketMessages = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const ticket = await findTicketForViewer(req, res, true);
    if (!ticket) return;

    let user = null;
    if (isValidUuid(String(ticket.user_id))) {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from('users')
        .select('id, name, email')
        .eq('id', ticket.user_id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      user = data;
    }

    return sendSuccess(res, 200, 'Support conversation fetched successfully', {
      ticket: formatTicket(ticket, user),
      messages: getTicketMessages(ticket),
    });
  } catch (error) {
    console.error('[SupportTicketController] Failed to fetch admin conversation.', error);
    return sendError(res, 500, 'Unable to fetch support conversation');
  }
};

const getCustomerSupportTickets = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const userId = String(req.user?.id || '');
    if (!isValidUuid(userId)) {
      return sendError(res, 401, 'A valid customer account is required');
    }

    const supabase = getSupabaseAdmin();
    const [{ data: tickets, error: ticketsError }, { data: user, error: userError }] = await Promise.all([
      supabase
        .from('support_tickets')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase
        .from('users')
        .select('id, name, email')
        .eq('id', userId)
        .maybeSingle(),
    ]);

    if (ticketsError) throw new Error(ticketsError.message);
    if (userError) throw new Error(userError.message);

    return sendSuccess(
      res,
      200,
      'Your support tickets fetched successfully',
      (tickets || []).map(ticket => formatTicket(ticket, user))
    );
  } catch (error) {
    console.error('[SupportTicketController] Failed to fetch customer tickets.', error);
    return sendError(res, 500, 'Unable to fetch your support tickets');
  }
};

const getCustomerSupportTicketMessages = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const ticket = await findTicketForViewer(req, res, false);
    if (!ticket) return;

    return sendSuccess(res, 200, 'Support conversation fetched successfully', {
      ticket: formatTicket(ticket),
      messages: getTicketMessages(ticket),
    });
  } catch (error) {
    console.error('[SupportTicketController] Failed to fetch customer conversation.', error);
    return sendError(res, 500, 'Unable to fetch support conversation');
  }
};

const sendTicketMessage = async (req, res, senderRole) => {
  const { id } = req.params;
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!isValidUuid(id)) return sendError(res, 404, 'Support ticket not found');
  if (!text) return sendError(res, 400, 'A message is required');
  if (text.length > 4000) return sendError(res, 400, 'Messages must be 4000 characters or fewer');
  if (!isValidUuid(String(req.user?.id || ''))) {
    return sendError(res, 401, `A valid ${senderRole} account is required`);
  }

  const supabase = getSupabaseAdmin();
  if (senderRole === 'admin') {
    const { data: admin, error: adminError } = await supabase
      .from('admins')
      .select('id')
      .eq('id', req.user.id)
      .maybeSingle();
    if (adminError) throw new Error(adminError.message);
    if (!admin) return sendError(res, 401, 'Admin account not found. Please sign in again');
  }

  let query = supabase.from('support_tickets').select('*').eq('id', id);
  if (senderRole === 'customer') {
    query = query.eq('user_id', String(req.user.id));
  }
  const { data: existingTicket, error: fetchError } = await query.maybeSingle();
  if (fetchError) throw new Error(fetchError.message);
  if (!existingTicket) return sendError(res, 404, 'Support ticket not found');
  if (existingTicket.status !== 'In Progress') {
    return sendError(res, 409, 'Messages can only be sent while the ticket is in progress');
  }

  const newMessage = {
    id: crypto.randomUUID(),
    senderId: String(req.user.id),
    senderRole,
    text,
    createdAt: new Date().toISOString(),
  };
  const updatedMessages = [...(Array.isArray(existingTicket.messages) ? existingTicket.messages : []), newMessage];

  let updateQuery = supabase
    .from('support_tickets')
    .update({ messages: updatedMessages })
    .eq('id', id)
    .eq('status', 'In Progress');
  if (senderRole === 'customer') {
    updateQuery = updateQuery.eq('user_id', String(req.user.id));
  }
  const { data: updatedTicket, error: updateError } = await updateQuery.select('*').maybeSingle();
  if (updateError) throw new Error(updateError.message);
  if (!updatedTicket) {
    return sendError(res, 409, 'Messages can only be sent while the ticket is in progress');
  }

  const savedMessage = updatedTicket.messages[updatedTicket.messages.length - 1] || newMessage;
  return sendSuccess(res, 201, 'Message sent', formatMessage(savedMessage));
};

const sendAdminSupportTicketMessage = async (req, res) => {
  try {
    return await sendTicketMessage(req, res, 'admin');
  } catch (error) {
    console.error('[SupportTicketController] Failed to send admin message.', error);
    return sendError(res, 500, 'Unable to send message');
  }
};

const sendCustomerSupportTicketMessage = async (req, res) => {
  try {
    return await sendTicketMessage(req, res, 'customer');
  } catch (error) {
    console.error('[SupportTicketController] Failed to send customer message.', error);
    return sendError(res, 500, 'Unable to send message');
  }
};

const getAdminSupportTickets = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    await migrateLegacyTicketIds();

    const supabase = getSupabaseAdmin();
    const { data: tickets, error: ticketsError } = await supabase
      .from('support_tickets')
      .select('*')
      .order('created_at', { ascending: false });
    if (ticketsError) throw new Error(ticketsError.message);

    const userIds = [...new Set((tickets || []).map(ticket => String(ticket.user_id || '')))]
      .filter(id => isValidUuid(id));
    let usersById = new Map();
    if (userIds.length > 0) {
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, name, email')
        .in('id', userIds);
      if (usersError) throw new Error(usersError.message);
      usersById = new Map((users || []).map(user => [String(user.id), user]));
    }

    return sendSuccess(
      res,
      200,
      'Support tickets fetched successfully',
      (tickets || []).map(ticket => formatTicket(ticket, usersById.get(String(ticket.user_id))))
    );
  } catch (error) {
    console.error('[SupportTicketController] Failed to fetch support tickets.', error);
    return sendError(res, 500, 'Unable to fetch support tickets');
  }
};

const createSupportTicket = async (req, res) => {
  try {
    const userId = String(req.user?.id || '').trim();
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const priority = req.body?.priority || 'Medium';

    if (!userId || !isValidUuid(userId)) {
      return sendError(res, 401, 'A valid customer account is required');
    }
    if (!subject || subject.length > 160 || !message || message.length > 4000) {
      return sendError(res, 400, 'A subject and message are required (subject up to 160 characters, message up to 4000)');
    }
    if (category.length > 100) return sendError(res, 400, 'Category must be 100 characters or fewer');
    if (!['High', 'Medium', 'Low'].includes(priority)) {
      return sendError(res, 400, 'Priority must be High, Medium, or Low');
    }

    const supabase = getSupabaseAdmin();
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('id', userId)
      .maybeSingle();
    if (userError) throw new Error(userError.message);
    if (!user) return sendError(res, 404, 'Customer account not found');

    await migrateLegacyTicketIds();
    const ticketId = await nextSupportTicketId();
    const { data: ticket, error: insertError } = await supabase
      .from('support_tickets')
      .insert({
        ticket_id: ticketId,
        user_id: userId,
        subject,
        category,
        message,
        messages: [{
          id: crypto.randomUUID(),
          senderId: userId,
          senderRole: 'customer',
          text: message,
          createdAt: new Date().toISOString(),
        }],
        priority,
        status: 'open',
      })
      .select('id, ticket_id')
      .single();

    if (insertError) throw new Error(insertError.message);

    return sendSuccess(res, 201, 'Support ticket created successfully', {
      id: String(ticket.id),
      ticketId: ticket.ticket_id,
      status: 'Request',
    });
  } catch (error) {
    console.error('[SupportTicketController] Failed to create support ticket.', error);
    return sendError(res, 500, 'Unable to create support ticket');
  }
};

const updateAdminSupportTicket = async (req, res) => {
  try {
    const { status, note } = req.body || {};
    const normalizedStatus = normalizeStatus(status);
    if (!normalizedStatus) {
      return sendError(res, 400, 'Status must be Request, In Progress, Resolved, or Rejected');
    }
    if (note !== undefined && (typeof note !== 'string' || note.length > 4000)) {
      return sendError(res, 400, 'Admin notes must be a string of 4000 characters or fewer');
    }
    if (!isValidUuid(req.params.id)) {
      return sendError(res, 404, 'Support ticket not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: currentTicket, error: fetchError } = await supabase
      .from('support_tickets')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!currentTicket) return sendError(res, 404, 'Support ticket not found');

    const fetchTicketUser = async userId => {
      if (!isValidUuid(String(userId))) return null;
      const { data } = await supabase
        .from('users')
        .select('id, name, email')
        .eq('id', userId)
        .maybeSingle();
      return data || null;
    };

    const currentStatus = normalizeStatus(currentTicket.status);
    if (normalizedStatus === currentStatus) {
      const user = await fetchTicketUser(currentTicket.user_id);
      return sendSuccess(res, 200, 'Support ticket status is unchanged', formatTicket(currentTicket, user));
    }

    const allowedTransition = (
      (currentStatus === 'Open' && ['In Progress', 'Rejected'].includes(normalizedStatus)) ||
      (currentStatus === 'In Progress' && normalizedStatus === 'Resolved')
    );
    if (!allowedTransition) {
      return sendError(res, 409, 'This ticket cannot transition to the requested status');
    }

    const storedStatus = normalizedStatus === 'Open'
      ? 'open'
      : normalizedStatus === 'Rejected'
        ? 'rejected'
        : normalizedStatus;
    const updates = { status: storedStatus };
    if (note !== undefined) updates.note = note.trim();

    const { data: ticket, error: updateError } = await supabase
      .from('support_tickets')
      .update(updates)
      .eq('id', req.params.id)
      .eq('status', currentTicket.status)
      .select('*')
      .maybeSingle();
    if (updateError) throw new Error(updateError.message);
    if (!ticket) return sendError(res, 409, 'Ticket status changed. Refresh and try again');

    const user = await fetchTicketUser(ticket.user_id);
    return sendSuccess(res, 200, 'Support ticket updated successfully', formatTicket(ticket, user));
  } catch (error) {
    console.error('[SupportTicketController] Failed to update support ticket.', error);
    return sendError(res, 500, 'Unable to update support ticket');
  }
};

const deleteAdminSupportTicket = async (req, res) => {
  try {
    if (!isValidUuid(req.params.id)) {
      return sendError(res, 404, 'Support ticket not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: existingTicket, error: fetchError } = await supabase
      .from('support_tickets')
      .select('id, status')
      .eq('id', req.params.id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!existingTicket) {
      return sendError(res, 404, 'Support ticket not found');
    }
    if (normalizeStatus(existingTicket.status) === 'Rejected') {
      return sendError(res, 409, 'Rejected tickets are preserved in support history');
    }

    const { error: deleteError } = await supabase
      .from('support_tickets')
      .delete()
      .eq('id', req.params.id);
    if (deleteError) throw new Error(deleteError.message);

    return sendSuccess(res, 200, 'Support ticket deleted successfully', { id: String(existingTicket.id) });
  } catch (error) {
    console.error('[SupportTicketController] Failed to delete support ticket.', error);
    return sendError(res, 500, 'Unable to delete support ticket');
  }
};

module.exports = {
  createSupportTicket,
  deleteAdminSupportTicket,
  getAdminSupportTicketMessages,
  getAdminSupportTickets,
  getCustomerSupportTicketMessages,
  getCustomerSupportTickets,
  sendAdminSupportTicketMessage,
  sendCustomerSupportTicketMessage,
  updateAdminSupportTicket,
};
