const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = email => String(email || '').trim().toLowerCase();

const isValidEmail = email => emailPattern.test(normalizeEmail(email));

module.exports = { normalizeEmail, isValidEmail };
