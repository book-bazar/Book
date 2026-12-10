const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const { hasActiveSubscription, hasConfirmedBookPurchase } = require('../services/bookAccess');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reviews = [];

const canReviewBook = (userOrders, subscriptions, userId, bookId) => (
  hasConfirmedBookPurchase(userOrders, userId, bookId) ||
  hasActiveSubscription(subscriptions, userId, bookId)
);

const formatReviewRow = (review) => ({
  id: String(review.id || review._id),
  bookId: String(review.book_id ?? review.bookId ?? ''),
  userId: String(review.user_id ?? review.userId ?? ''),
  userName: review.user_name ?? review.userName ?? 'BookBazar Reader',
  rating: Number(review.rating || 0),
  comment: review.comment || '',
  status: review.status || 'Approved',
  createdAt: review.created_at ?? review.createdAt ?? null,
  updatedAt: review.updated_at ?? review.updatedAt ?? null,
});

const getReviewsByBook = async (req, res) => {
  try {
    const bookId = String(req.params.bookId || '').trim();
    if (!bookId) return sendError(res, 400, 'A book ID is required');

    const supabase = getSupabaseAdmin();
    const { data: bookReviews, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('book_id', bookId)
      .eq('status', 'Approved')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return sendSuccess(res, 200, 'Reviews fetched successfully', (bookReviews || []).map(formatReviewRow));
  } catch (error) {
    console.error('[ReviewController] Failed to fetch book reviews.', error);
    return sendError(res, 500, 'Unable to fetch reviews');
  }
};

const addReview = async (req, res) => {
  try {
    const bookId = String(req.body?.bookId || '').trim();
    const rating = Number(req.body?.rating);
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    const userId = String(req.user?.id || '');
    if (!bookId || !Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) {
      return sendError(res, 400, 'A book ID, a rating from 1 to 5, and a review are required');
    }
    if (comment.length > 2000) {
      return sendError(res, 400, 'Reviews must be 2000 characters or fewer');
    }
    if (!userId) return sendError(res, 401, 'Unauthorized');

    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();

    const [{ data: userOrders, error: ordersErr }, { data: subscriptions, error: subsErr }] = await Promise.all([
      supabase
        .from('orders')
        .select('user_id, status, items')
        .eq('user_id', userId)
        .ilike('status', 'confirmed'),
      supabase
        .from('subscriptions')
        .select('user_id, status, book_ids, expires_at')
        .eq('user_id', userId)
        .eq('status', 'active')
        .gt('expires_at', nowIso),
    ]);

    if (ordersErr) throw ordersErr;
    if (subsErr) throw subsErr;

    if (!canReviewBook(userOrders || [], subscriptions || [], userId, bookId)) {
      return sendError(res, 403, 'Purchase this book or select it in your active subscription before leaving a review');
    }

    const newReview = {
      book_id: bookId,
      user_id: userId,
      user_name: String(req.user.name || 'BookBazar Reader').trim(),
      rating,
      comment,
      status: 'Pending',
    };

    const { data: savedReview, error: upsertErr } = await supabase
      .from('reviews')
      .upsert(newReview, { onConflict: 'book_id,user_id' })
      .select('*')
      .single();

    if (upsertErr) throw upsertErr;

    return sendSuccess(res, 201, 'Review saved successfully', formatReviewRow(savedReview));
  } catch (error) {
    console.error('[ReviewController] Failed to save a book review.', error);
    return sendError(res, 500, 'Unable to save review');
  }
};

const getAdminReviews = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();

    const [{ data: books, error: booksErr }, { data: reviewsList, error: reviewsErr }] = await Promise.all([
      supabase.from('books').select('id, title, author, category, image, files'),
      supabase.from('reviews').select('*').order('created_at', { ascending: false }),
    ]);

    if (booksErr) throw booksErr;
    if (reviewsErr) throw reviewsErr;

    const allReviews = reviewsList || [];
    const allBooks = books || [];

    const userIds = [...new Set(allReviews.map((review) => String(review.user_id || '')).filter(Boolean))];
    const uuidUserIds = userIds.filter((id) => UUID_REGEX.test(id));

    const [{ data: users }, { data: ordersList }] = await Promise.all([
      uuidUserIds.length
        ? supabase.from('users').select('id, name, username').in('id', uuidUserIds)
        : Promise.resolve({ data: [] }),
      userIds.length
        ? supabase
            .from('orders')
            .select('order_id, user_id, items, total, created_at')
            .in('user_id', userIds)
            .ilike('status', 'confirmed')
        : Promise.resolve({ data: [] }),
    ]);

    const booksById = new Map(allBooks.map((book) => [String(book.id), book]));
    const usersById = new Map((users || []).map((user) => [String(user.id), user]));
    const reviewCounts = new Map();
    const ratingTotals = new Map();
    const approvedRatingCounts = new Map();

    for (const review of allReviews) {
      const bookId = String(review.book_id);
      reviewCounts.set(bookId, (reviewCounts.get(bookId) || 0) + 1);
      if (!review.status || review.status === 'Approved') {
        ratingTotals.set(bookId, (ratingTotals.get(bookId) || 0) + Number(review.rating || 0));
        approvedRatingCounts.set(bookId, (approvedRatingCounts.get(bookId) || 0) + 1);
      }
    }

    const formattedBooks = allBooks
      .filter((book) => reviewCounts.has(String(book.id)))
      .map((book) => {
        const id = String(book.id);
        const files = Array.isArray(book.files)
          ? book.files
          : Object.values(book.files || {});
        const cover = files.find((file) => file?.type === 'cover' || file?.fieldname === 'cover');
        const count = reviewCounts.get(id);
        const approvedCount = approvedRatingCounts.get(id) || 0;
        return {
          id,
          title: book.title || 'Untitled Book',
          author: book.author || 'Unknown Author',
          genre: book.category || 'General',
          image: book.image || cover?.url || '',
          reviewCount: count,
          averageRating: approvedCount ? ratingTotals.get(id) / approvedCount : 0,
        };
      });

    const allOrders = ordersList || [];
    const formattedReviews = allReviews.map((review) => {
      const bookId = String(review.book_id);
      const book = booksById.get(bookId);
      const user = usersById.get(String(review.user_id));
      const matchingOrder = allOrders.find((order) => (
        String(order.user_id) === String(review.user_id) &&
        Array.isArray(order.items) &&
        order.items.some((item) => (
          String(item.bookId ?? item.book_id) === bookId ||
          (book?.title && String(item.title).toLowerCase() === String(book.title).toLowerCase())
        ))
      ));
      const matchingItem = matchingOrder?.items?.find((item) => (
        String(item.bookId ?? item.book_id) === bookId ||
        (book?.title && String(item.title).toLowerCase() === String(book.title).toLowerCase())
      ));
      const createdAt = review.created_at || review.updated_at || null;

      return {
        id: String(review.id),
        bookId,
        bookTitle: book?.title || 'Book no longer in catalog',
        customerName: user?.name || review.user_name || user?.username || 'BookBazar Reader',
        rating: Number(review.rating || 0),
        comment: review.comment || '',
        status: review.status || 'Approved',
        createdAt,
        orderId: matchingOrder?.order_id || '',
        purchaseAmount: matchingItem
          ? Number(matchingItem.price || 0) * Number(matchingItem.quantity || 1)
          : null,
      };
    });

    const genres = [...new Set(allBooks.map((book) => String(book.category || '').trim()).filter(Boolean))]
      .sort((left, right) => left.localeCompare(right));

    return sendSuccess(res, 200, 'Admin reviews fetched successfully', {
      books: formattedBooks,
      genres,
      reviews: formattedReviews,
    });
  } catch (error) {
    console.error('[ReviewController] Failed to fetch admin reviews.', error);
    return sendError(res, 500, 'Unable to fetch reviews');
  }
};

const updateAdminReviewStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['Approved', 'Pending', 'Flagged'].includes(status)) {
      return sendError(res, 400, 'Status must be Approved, Pending, or Flagged');
    }

    const supabase = getSupabaseAdmin();
    const { data: review, error } = await supabase
      .from('reviews')
      .update({ status })
      .eq('id', req.params.id)
      .select('id, status')
      .maybeSingle();

    if (error) {
      if (error.code === '22P02') return sendError(res, 404, 'Review not found');
      throw error;
    }
    if (!review) return sendError(res, 404, 'Review not found');

    return sendSuccess(res, 200, 'Review status updated successfully', {
      id: String(review.id),
      status: review.status,
    });
  } catch (error) {
    console.error('[ReviewController] Failed to update review status.', error);
    return sendError(res, 500, 'Unable to update review status');
  }
};

const deleteAdminReview = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: deleted, error } = await supabase
      .from('reviews')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) {
      if (error.code === '22P02') return sendError(res, 404, 'Review not found');
      throw error;
    }
    if (!deleted) return sendError(res, 404, 'Review not found');

    return sendSuccess(res, 200, 'Review deleted successfully', { id: String(deleted.id) });
  } catch (error) {
    console.error('[ReviewController] Failed to delete review.', error);
    return sendError(res, 500, 'Unable to delete review');
  }
};

module.exports = {
  reviews,
  canReviewBook,
  addReview,
  getReviewsByBook,
  getAdminReviews,
  updateAdminReviewStatus,
  deleteAdminReview,
};
