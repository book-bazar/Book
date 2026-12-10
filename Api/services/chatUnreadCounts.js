const countUnreadMessages = (messages, userId, senderField) => (
  (messages || []).filter(message => (
    String(message[senderField]?._id || message[senderField]) !== String(userId) &&
    !(Array.isArray(message.readBy) && message.readBy.some(readerId => (
      String(readerId?._id || readerId) === String(userId)
    )))
  )).length
);

module.exports = { countUnreadMessages };
