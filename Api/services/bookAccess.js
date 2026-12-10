const hasActiveSubscription = (subscriptions, userId, bookIdOrNow = undefined, maybeNow = Date.now()) => {
  const now = (
    typeof bookIdOrNow === 'number' || bookIdOrNow instanceof Date
      ? (bookIdOrNow instanceof Date ? bookIdOrNow.getTime() : Number(bookIdOrNow))
      : Number(maybeNow)
  ) || Date.now();

  const requestedBookId = (
    typeof bookIdOrNow === 'string' || typeof bookIdOrNow === 'number' || bookIdOrNow === null
      ? bookIdOrNow
      : undefined
  );

  return (subscriptions || []).some((subscription) => {
    const subUserId = subscription.userId ?? subscription.user_id;
    if (String(subUserId) !== String(userId)) {
      return false;
    }

    if (String(subscription.status || '').toLowerCase() !== 'active') {
      return false;
    }

    const expiresAt = subscription.expiresAt ?? subscription.expires_at;
    if (expiresAt && new Date(expiresAt).getTime() <= now) {
      return false;
    }

    if (requestedBookId !== undefined && requestedBookId !== null && requestedBookId !== '') {
      const rawBookIds = subscription.bookIds ?? subscription.book_ids ?? [];
      const selectedBookIds = rawBookIds.map((book) => String(book));
      if (!selectedBookIds.includes(String(requestedBookId))) {
        return false;
      }
    }

    return true;
  });
};

const hasConfirmedBookPurchase = (orders, userId, bookId) => (orders || []).some((order) => {
  const orderUserId = order.userId ?? order.user_id;
  return (
    String(orderUserId) === String(userId) &&
    String(order.status || '').toLowerCase() === 'confirmed' &&
    (order.items || []).some((item) => String(item.bookId ?? item.book_id) === String(bookId))
  );
});

const hasReadingAccess = (hasSubscriptionAccess, hasPurchaseAccess) => (
  Boolean(hasSubscriptionAccess || hasPurchaseAccess)
);

module.exports = {
  hasActiveSubscription,
  hasConfirmedBookPurchase,
  hasReadingAccess,
};
