const sendCommunityChatNotification = async ({
  community,
  senderId,
  senderName,
  text,
  messageId,
  senderRole = 'member',
}) => ({
  status: 'realtime',
  channel: 'supabase_realtime',
  communityId: String(community?.id || community?._id || ''),
  senderId: String(senderId || ''),
  senderName: senderName?.trim() || 'A community member',
  senderRole,
  messageId: String(messageId || ''),
  preview: typeof text === 'string' && text.length > 160 ? `${text.slice(0, 157)}...` : (text || ''),
  successCount: 0,
  failureCount: 0,
});

module.exports = { sendCommunityChatNotification };
