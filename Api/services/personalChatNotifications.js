const sendPersonalChatNotification = async ({
  recipientId,
  senderId,
  senderName,
  text,
  messageId,
}) => {
  const conversationId = [String(senderId), String(recipientId)].sort().join(':');
  return {
    status: 'realtime',
    channel: 'supabase_realtime',
    conversationId,
    recipientId: String(recipientId || ''),
    senderId: String(senderId || ''),
    senderName: senderName?.trim() || 'BookBazar user',
    messageId: String(messageId || ''),
    preview: typeof text === 'string' && text.length > 160 ? `${text.slice(0, 157)}...` : (text || ''),
    successCount: 0,
    failureCount: 0,
  };
};

const sendPersonalChatRequestNotification = async ({
  recipientId,
  senderId,
  senderName,
  requestId,
}) => {
  const conversationId = [String(senderId), String(recipientId)].sort().join(':');
  return {
    status: 'realtime',
    channel: 'supabase_realtime',
    conversationId,
    recipientId: String(recipientId || ''),
    senderId: String(senderId || ''),
    senderName: senderName?.trim() || 'BookBazar user',
    requestId: String(requestId || ''),
    successCount: 0,
    failureCount: 0,
  };
};

module.exports = { sendPersonalChatNotification, sendPersonalChatRequestNotification };
