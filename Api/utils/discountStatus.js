const parseDate = value => {
  if (!value) return null;
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const isUtcStartOfDay = date => (
  date.getUTCHours() === 0 &&
  date.getUTCMinutes() === 0 &&
  date.getUTCSeconds() === 0 &&
  date.getUTCMilliseconds() === 0
);

const getDiscountStatus = (discount, now = new Date()) => {
  const status = String(discount.status || '').toLowerCase();
  if (status === 'inactive') return 'inactive';

  const expiryDate = parseDate(discount.expiryDate);
  if (!expiryDate) return status === 'scheduled' ? 'scheduled' : 'active';
  if (isUtcStartOfDay(expiryDate)) {
    expiryDate.setUTCHours(23, 59, 59, 999);
  }
  if (expiryDate < now) return 'expired';

  const startDate = parseDate(discount.scheduledAt || discount.startDate);
  if (startDate && startDate > now) return 'scheduled';

  return 'active';
};

module.exports = { getDiscountStatus };
