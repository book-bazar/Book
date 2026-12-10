const assert = require('node:assert/strict');
const test = require('node:test');
const { countUnreadMessages } = require('../services/chatUnreadCounts');

test('counts only incoming messages without a read receipt for this user', () => {
  const userId = 'reader';
  const messages = [
    { sender: 'sender', readBy: ['sender'] },
    { sender: 'sender', readBy: ['sender', userId] },
    { sender: userId, readBy: [userId] },
    { sender: 'sender', readBy: ['sender'] },
  ];

  assert.equal(countUnreadMessages(messages, userId, 'sender'), 2);
});

test('treats legacy messages without receipts as unread and handles populated sender IDs', () => {
  const userId = 'reader';
  const messages = [
    { author: 'sender' },
    { author: { _id: 'sender' }, readBy: [{ _id: 'sender' }] },
    { author: { _id: userId }, readBy: [{ _id: userId }] },
    { author: 'sender', readBy: ['sender', userId] },
  ];

  assert.equal(countUnreadMessages(messages, userId, 'author'), 2);
});

test('counts unread messages independently per user and stays stable across refreshes', () => {
  const messages = [
    { sender: 'sender', readBy: ['sender'] },
    { sender: 'sender', readBy: ['sender'] },
    { sender: 'sender', readBy: ['sender'] },
    { sender: 'reader', readBy: ['reader'] },
  ];

  const readerCount = countUnreadMessages(messages, 'reader', 'sender');
  const senderCount = countUnreadMessages(messages, 'sender', 'sender');

  assert.equal(readerCount, 3);
  assert.equal(countUnreadMessages(messages, 'reader', 'sender'), readerCount);
  assert.equal(senderCount, 1);
});
