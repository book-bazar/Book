const crypto = require('crypto');
const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const {
  sendPersonalChatNotification,
  sendPersonalChatRequestNotification,
} = require('../services/personalChatNotifications');
const { countUnreadMessages } = require('../services/chatUnreadCounts');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = id => typeof id === 'string' && UUID_REGEX.test(id.trim());

const getConversationKey = (firstUserId, secondUserId) => (
  [String(firstUserId), String(secondUserId)].sort().join(':')
);

const serializeMessage = (message, currentUserId, usersById = new Map()) => {
  const senderId = String(message.sender?._id || message.sender?.id || message.sender || '');
  const senderUser = usersById.get(senderId);
  return {
    id: String(message.id || message._id || ''),
    senderId,
    senderName: senderUser?.name || message.sender?.name || '',
    text: message.text,
    createdAt: message.createdAt,
    mine: senderId === String(currentUserId),
  };
};

const findOrCreateConversation = async (supabase, firstUserId, secondUserId) => {
  const conversationKey = getConversationKey(firstUserId, secondUserId);
  const { data: existing, error: fetchError } = await supabase
    .from('personal_conversations')
    .select('*')
    .eq('conversation_key', conversationKey)
    .maybeSingle();
  if (fetchError) throw new Error(fetchError.message);
  if (existing) return existing;

  const { data: created, error: insertError } = await supabase
    .from('personal_conversations')
    .upsert(
      {
        conversation_key: conversationKey,
        participants: [String(firstUserId), String(secondUserId)],
        messages: [],
      },
      { onConflict: 'conversation_key' }
    )
    .select('*')
    .single();
  if (insertError) throw new Error(insertError.message);
  return created;
};

const searchUsers = async (req, res) => {
  try {
    const query = typeof req.query.username === 'string'
      ? req.query.username.trim().replace(/^@/, '').toLowerCase()
      : '';
    if (query.length < 2) {
      return sendSuccess(res, 200, 'Enter at least two characters to search', []);
    }

    const escapedQuery = query.replace(/[%_\\]/g, '\\$&');
    const supabase = getSupabaseAdmin();
    let dbQuery = supabase
      .from('users')
      .select('id, name, username')
      .in('role', ['customer', 'author'])
      .ilike('username', `${escapedQuery}%`)
      .order('username', { ascending: true })
      .limit(20);

    if (isValidUuid(req.user?.id)) {
      dbQuery = dbQuery.neq('id', req.user.id);
    }

    const { data: users, error } = await dbQuery;
    if (error) throw new Error(error.message);

    return sendSuccess(
      res,
      200,
      'Users fetched successfully',
      (users || []).map(user => ({
        id: String(user.id),
        name: user.name,
        username: user.username || '',
      }))
    );
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getPersonalChats = async (req, res) => {
  try {
    if (!isValidUuid(req.user?.id)) {
      return sendSuccess(res, 200, 'Personal chats fetched successfully', []);
    }

    const supabase = getSupabaseAdmin();
    const { data: conversations, error } = await supabase
      .from('personal_conversations')
      .select('*')
      .contains('participants', [req.user.id])
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);

    const activeConversations = (conversations || []).filter(
      conv => Array.isArray(conv.messages) && conv.messages.length > 0
    );

    const otherParticipantIds = [...new Set(
      activeConversations.flatMap(conv =>
        (conv.participants || []).map(String).filter(id => id !== String(req.user.id))
      )
    )];

    let usersById = new Map();
    if (otherParticipantIds.length > 0) {
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, name, username')
        .in('id', otherParticipantIds);
      if (usersError) throw new Error(usersError.message);
      usersById = new Map((users || []).map(u => [String(u.id), u]));
    }

    const chats = activeConversations
      .map(conversation => {
        const otherId = (conversation.participants || []).map(String).find(id => id !== String(req.user.id));
        const participant = otherId ? usersById.get(otherId) : null;
        if (!participant) return null;

        const messages = conversation.messages || [];
        const latestMessage = messages[messages.length - 1];
        return {
          id: String(participant.id),
          name: participant.name || 'BookBazar user',
          username: participant.username || '',
          lastMessage: latestMessage?.text || '',
          updatedAt: latestMessage?.createdAt || conversation.updated_at,
          unreadCount: countUnreadMessages(messages, req.user.id, 'sender'),
        };
      })
      .filter(Boolean);

    return sendSuccess(res, 200, 'Personal chats fetched successfully', chats);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getPersonalMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!isValidUuid(userId) || String(userId) === String(req.user?.id)) {
      return sendError(res, 400, 'A valid user is required');
    }

    const supabase = getSupabaseAdmin();
    const { data: recipient, error: recipientError } = await supabase
      .from('users')
      .select('id, name, username')
      .eq('id', userId)
      .in('role', ['customer', 'author'])
      .maybeSingle();
    if (recipientError) throw new Error(recipientError.message);
    if (!recipient) return sendError(res, 404, 'User not found');

    const conversationKey = getConversationKey(req.user.id, recipient.id);
    const { data: conversation, error: convError } = await supabase
      .from('personal_conversations')
      .select('*')
      .eq('conversation_key', conversationKey)
      .maybeSingle();
    if (convError) throw new Error(convError.message);

    let messages = Array.isArray(conversation?.messages) ? conversation.messages : [];
    if (conversation && (conversation.participants || []).map(String).includes(String(req.user.id))) {
      let changed = false;
      const updatedMessages = messages.map(msg => {
        const senderId = String(msg.sender?._id || msg.sender?.id || msg.sender || '');
        const readBy = Array.isArray(msg.readBy) ? msg.readBy.map(String) : [];
        if (senderId !== String(req.user.id) && !readBy.includes(String(req.user.id))) {
          changed = true;
          return { ...msg, readBy: [...readBy, String(req.user.id)] };
        }
        return msg;
      });
      if (changed) {
        messages = updatedMessages;
        await supabase
          .from('personal_conversations')
          .update({ messages: updatedMessages })
          .eq('id', conversation.id);
      }
    }

    let pendingRequest = null;
    if (!messages.length) {
      const { data: reqRow, error: reqError } = await supabase
        .from('personal_chat_requests')
        .select('*')
        .eq('status', 'pending')
        .or(`and(sender_id.eq.${req.user.id},recipient_id.eq.${recipient.id}),and(sender_id.eq.${recipient.id},recipient_id.eq.${req.user.id})`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (reqError) throw new Error(reqError.message);
      pendingRequest = reqRow;
    }

    const chatStatus = messages.length
      ? 'active'
      : pendingRequest
        ? String(pendingRequest.sender_id) === String(req.user.id)
          ? 'request_pending'
          : 'request_received'
        : 'new';

    const pendingRequestMessage = pendingRequest ? {
      id: `chat-request-${pendingRequest.id}`,
      senderId: String(pendingRequest.sender_id),
      text: pendingRequest.text,
      createdAt: pendingRequest.created_at,
      mine: String(pendingRequest.sender_id) === String(req.user.id),
    } : null;

    const { data: currentUser } = await supabase
      .from('users')
      .select('id, name, username')
      .eq('id', req.user.id)
      .maybeSingle();

    const usersById = new Map([
      [String(recipient.id), recipient],
      ...(currentUser ? [[String(currentUser.id), currentUser]] : []),
    ]);

    return sendSuccess(res, 200, 'Personal messages fetched successfully', {
      user: {
        id: String(recipient.id),
        name: recipient.name,
        username: recipient.username || '',
      },
      chatStatus,
      pendingRequestMessage,
      messages: messages.map(message => serializeMessage(message, req.user.id, usersById)),
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const sendPersonalMessage = async (req, res) => {
  try {
    const { userId } = req.params;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!isValidUuid(userId) || String(userId) === String(req.user?.id)) {
      return sendError(res, 400, 'A valid user is required');
    }
    if (!text) return sendError(res, 400, 'A message is required');
    if (text.length > 2000) return sendError(res, 400, 'Messages must be 2000 characters or fewer');

    const clientMessageId = req.body?.clientMessageId;
    if (
      clientMessageId !== undefined &&
      (typeof clientMessageId !== 'string' || !/^[\w-]{1,100}$/.test(clientMessageId))
    ) {
      return sendError(res, 400, 'The message request ID is malformed');
    }

    const supabase = getSupabaseAdmin();
    const { data: recipient, error: recipientError } = await supabase
      .from('users')
      .select('id, name')
      .eq('id', userId)
      .in('role', ['customer', 'author'])
      .maybeSingle();
    if (recipientError) throw new Error(recipientError.message);
    if (!recipient) return sendError(res, 404, 'User not found');

    const conversationKey = getConversationKey(req.user.id, userId);
    const { data: existingConversation, error: convError } = await supabase
      .from('personal_conversations')
      .select('*')
      .eq('conversation_key', conversationKey)
      .maybeSingle();
    if (convError) throw new Error(convError.message);

    const chatIsEstablished = Boolean(existingConversation?.messages?.length);
    if (!chatIsEstablished) {
      const { data: pendingRequest, error: pendingError } = await supabase
        .from('personal_chat_requests')
        .select('*')
        .eq('status', 'pending')
        .or(`and(sender_id.eq.${req.user.id},recipient_id.eq.${userId}),and(sender_id.eq.${userId},recipient_id.eq.${req.user.id})`)
        .limit(1)
        .maybeSingle();
      if (pendingError) throw new Error(pendingError.message);

      if (pendingRequest) {
        if (String(pendingRequest.sender_id) === String(req.user.id)) {
          return sendSuccess(res, 200, 'Chat request is awaiting a response', {
            requestPending: true,
            requestId: String(pendingRequest.id),
          });
        }
        return sendError(res, 409, 'This user has already sent you a chat request. Accept it from Community notifications.');
      }

      if (clientMessageId) {
        const { data: duplicateRequest } = await supabase
          .from('personal_chat_requests')
          .select('id')
          .eq('sender_id', req.user.id)
          .eq('recipient_id', userId)
          .eq('client_request_id', clientMessageId)
          .maybeSingle();
        if (duplicateRequest) {
          return sendSuccess(res, 200, 'Chat request is awaiting a response', {
            requestPending: true,
            requestId: String(duplicateRequest.id),
          });
        }
      }

      const { data: request, error: createReqError } = await supabase
        .from('personal_chat_requests')
        .insert({
          sender_id: req.user.id,
          recipient_id: userId,
          text,
          client_request_id: clientMessageId || '',
          status: 'pending',
        })
        .select('*')
        .single();
      if (createReqError) throw new Error(createReqError.message);

      let pushNotification = { status: 'realtime', successCount: 0, failureCount: 0 };
      try {
        const { data: sender } = await supabase
          .from('users')
          .select('name')
          .eq('id', req.user.id)
          .maybeSingle();
        pushNotification = await sendPersonalChatRequestNotification({
          recipientId: userId,
          senderId: req.user.id,
          senderName: sender?.name,
          requestId: request.id,
        });
      } catch (notificationError) {
        console.error('[Personal chat request] Notification helper error.', {
          requestId: String(request.id),
          recipientId: String(userId),
          errorCode: notificationError?.code || notificationError?.name || 'unknown',
        });
      }

      return sendSuccess(res, 201, 'Chat request sent', {
        requestPending: true,
        requestId: String(request.id),
        pushNotification,
      });
    }

    const conversation = existingConversation;
    const participantIds = new Set((conversation.participants || []).map(String));
    if (!participantIds.has(String(req.user.id)) || !participantIds.has(String(userId))) {
      return sendError(res, 403, 'You are not a participant in this conversation');
    }

    const messages = Array.isArray(conversation.messages) ? conversation.messages : [];
    let message = null;
    let duplicateRequest = false;

    if (clientMessageId) {
      const existingMessage = messages.find(item => item.clientMessageId === clientMessageId);
      if (existingMessage) {
        if (String(existingMessage.sender?._id || existingMessage.sender) !== String(req.user.id)) {
          return sendError(res, 409, 'The message request ID has already been used');
        }
        message = existingMessage;
        duplicateRequest = true;
      }
    }

    if (!message) {
      message = {
        id: crypto.randomUUID(),
        sender: String(req.user.id),
        text,
        clientMessageId: clientMessageId || '',
        readBy: [String(req.user.id)],
        createdAt: new Date().toISOString(),
      };
      const { error: updateError } = await supabase
        .from('personal_conversations')
        .update({ messages: [...messages, message] })
        .eq('id', conversation.id);
      if (updateError) throw new Error(updateError.message);
    }

    const { data: sender } = await supabase
      .from('users')
      .select('id, name, username')
      .eq('id', req.user.id)
      .maybeSingle();

    const usersById = new Map(sender ? [[String(sender.id), sender]] : []);

    let pushNotification = {
      status: duplicateRequest ? 'duplicate_request_not_resent' : 'realtime',
      successCount: 0,
      failureCount: 0,
    };
    if (!duplicateRequest) {
      try {
        pushNotification = await sendPersonalChatNotification({
          recipientId: userId,
          senderId: req.user.id,
          senderName: sender?.name,
          text: message.text,
          messageId: message.id,
        });
      } catch (notificationError) {
        console.error('[Personal chat] Notification helper error.', {
          conversationId: conversation.conversation_key,
          recipientId: userId,
          messageId: String(message.id),
          errorCode: notificationError?.code || notificationError?.name || 'unknown',
        });
      }
    }

    return sendSuccess(res, 201, duplicateRequest ? 'Message already sent' : 'Message sent', {
      ...serializeMessage(message, req.user.id, usersById),
      pushNotification,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getPersonalChatRequests = async (req, res) => {
  try {
    if (!isValidUuid(req.user?.id)) {
      return sendSuccess(res, 200, 'Personal chat requests fetched successfully', []);
    }

    const supabase = getSupabaseAdmin();
    const { data: requests, error } = await supabase
      .from('personal_chat_requests')
      .select('*')
      .eq('recipient_id', req.user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    const senderIds = [...new Set((requests || []).map(r => r.sender_id).filter(Boolean))];
    let sendersById = new Map();
    if (senderIds.length > 0) {
      const { data: senders, error: sendersError } = await supabase
        .from('users')
        .select('id, name, username')
        .in('id', senderIds);
      if (sendersError) throw new Error(sendersError.message);
      sendersById = new Map((senders || []).map(u => [String(u.id), u]));
    }

    const formatted = (requests || [])
      .map(request => {
        const sender = sendersById.get(String(request.sender_id));
        if (!sender) return null;
        return {
          id: String(request.id),
          sender: {
            id: String(sender.id),
            name: sender.name || 'BookBazar user',
            username: sender.username || '',
          },
          text: request.text,
          createdAt: request.created_at,
        };
      })
      .filter(Boolean);

    return sendSuccess(res, 200, 'Personal chat requests fetched successfully', formatted);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const respondToPersonalChatRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { decision } = req.body || {};
    if (!isValidUuid(requestId)) {
      return sendError(res, 404, 'Chat request not found');
    }
    if (!['accept', 'decline'].includes(decision)) {
      return sendError(res, 400, 'Decision must be accept or decline');
    }

    const supabase = getSupabaseAdmin();
    const { data: request, error: fetchError } = await supabase
      .from('personal_chat_requests')
      .select('*')
      .eq('id', requestId)
      .eq('recipient_id', req.user.id)
      .maybeSingle();
    if (fetchError) throw new Error(fetchError.message);
    if (!request) return sendError(res, 404, 'Chat request not found');
    if (request.status !== 'pending') {
      return sendError(res, 409, 'This chat request has already been answered');
    }

    if (decision === 'decline') {
      const { error: declineError } = await supabase
        .from('personal_chat_requests')
        .update({ status: 'declined' })
        .eq('id', request.id);
      if (declineError) throw new Error(declineError.message);
      return sendSuccess(res, 200, 'Chat request declined', { status: 'declined' });
    }

    const conversation = await findOrCreateConversation(supabase, request.sender_id, request.recipient_id);
    const requestMessageId = `chat-request-${request.id}`;
    const existingMessages = Array.isArray(conversation.messages) ? conversation.messages : [];
    let acceptedMessage = existingMessages.find(message => message.clientMessageId === requestMessageId);

    if (!acceptedMessage) {
      acceptedMessage = {
        id: crypto.randomUUID(),
        sender: String(request.sender_id),
        text: request.text,
        clientMessageId: requestMessageId,
        readBy: [String(request.sender_id)],
        createdAt: request.created_at || new Date().toISOString(),
      };
      const { error: updateConvError } = await supabase
        .from('personal_conversations')
        .update({ messages: [...existingMessages, acceptedMessage] })
        .eq('id', conversation.id);
      if (updateConvError) throw new Error(updateConvError.message);
    }

    const { error: acceptError } = await supabase
      .from('personal_chat_requests')
      .update({ status: 'accepted' })
      .eq('id', request.id);
    if (acceptError) throw new Error(acceptError.message);

    const { data: users } = await supabase
      .from('users')
      .select('id, name, username')
      .in('id', [request.sender_id, request.recipient_id]);
    const usersById = new Map((users || []).map(u => [String(u.id), u]));

    const acceptingUser = usersById.get(String(req.user.id));
    let pushNotification = { status: 'realtime', successCount: 0, failureCount: 0 };
    try {
      pushNotification = await sendPersonalChatNotification({
        recipientId: request.sender_id,
        senderId: request.recipient_id,
        senderName: acceptingUser?.name,
        text: acceptedMessage.text,
        messageId: acceptedMessage.id,
      });
    } catch (notificationError) {
      console.error('[Personal chat acceptance] Notification helper error.', {
        requestId: String(request.id),
        recipientId: String(request.sender_id),
        errorCode: notificationError?.code || notificationError?.name || 'unknown',
      });
    }

    return sendSuccess(res, 200, 'Chat request accepted', {
      status: 'accepted',
      userId: String(request.sender_id),
      message: serializeMessage(acceptedMessage, req.user.id, usersById),
      pushNotification,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  searchUsers,
  getPersonalChats,
  getPersonalMessages,
  sendPersonalMessage,
  getPersonalChatRequests,
  respondToPersonalChatRequest,
};
