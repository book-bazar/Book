const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');

const inMemoryWishlist = [
  {
    userId: 'customer-1',
    bookIds: ['1', '2'],
    books: [],
  },
];

const normalizeWishlistDoc = (doc, userId) => {
  const rawIds = doc?.book_ids ?? doc?.bookIds;
  const bookIds = Array.isArray(rawIds) ? rawIds.map(String) : [];
  const books = Array.isArray(doc?.books) ? doc.books : [];
  return {
    userId: userId || doc?.user_id || doc?.userId,
    bookIds,
    books,
  };
};

const getUserId = (req) => String(req.user?.id || req.user?._id || req.user?.userId || 'customer-1');

const getWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    const supabase = getSupabaseAdmin();
    const { data: doc, error } = await supabase
      .from('wishlists')
      .select('user_id, book_ids, books')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;

    return sendSuccess(
      res,
      200,
      'Wishlist fetched successfully',
      normalizeWishlistDoc(doc || { user_id: userId, book_ids: [], books: [] }, userId)
    );
  } catch (error) {
    console.error('[WishlistController] GET ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const addToWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    const bookPayload = req.body?.book || req.body || {};
    const rawBookId = bookPayload.bookId || bookPayload.id || req.body.bookId || req.body.id;
    const bookId = rawBookId ? String(rawBookId).trim() : '';

    if (!bookId) {
      return sendError(res, 400, 'bookId is required');
    }

    const bookObj = {
      id: bookId,
      bookId,
      title: String(bookPayload.title || 'Book'),
      author: String(bookPayload.author || ''),
      rating: String(bookPayload.rating || '4.8'),
      price: bookPayload.price || bookPayload.rupeesPrice || '',
      rupeesPrice: String(bookPayload.rupeesPrice || bookPayload.price || ''),
      image: bookPayload.image || '',
      category: String(bookPayload.category || 'General'),
    };

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from('wishlists')
      .select('book_ids, books')
      .eq('user_id', userId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    const bookIds = Array.isArray(existing?.book_ids) ? existing.book_ids.map(String) : [];
    const books = Array.isArray(existing?.books) ? [...existing.books] : [];

    if (!bookIds.includes(bookId)) {
      bookIds.push(bookId);
    }

    const existingIndex = books.findIndex((b) => String(b.bookId || b.id) === bookId);
    if (existingIndex > -1) {
      books[existingIndex] = { ...books[existingIndex], ...bookObj };
    } else {
      books.push(bookObj);
    }

    const { error: upsertErr } = await supabase
      .from('wishlists')
      .upsert({ user_id: userId, book_ids: bookIds, books }, { onConflict: 'user_id' });

    if (upsertErr) throw upsertErr;

    return sendSuccess(
      res,
      201,
      'Book added to wishlist successfully',
      normalizeWishlistDoc({ user_id: userId, book_ids: bookIds, books }, userId)
    );
  } catch (error) {
    console.error('[WishlistController] ADD ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const removeFromWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    const bookId = String(req.params.bookId || req.body?.bookId || '').trim();
    if (!bookId) {
      return sendError(res, 400, 'bookId is required');
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from('wishlists')
      .select('book_ids, books')
      .eq('user_id', userId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    let bookIds = Array.isArray(existing?.book_ids) ? existing.book_ids.map(String) : [];
    let books = Array.isArray(existing?.books) ? [...existing.books] : [];

    if (existing) {
      bookIds = bookIds.filter((id) => String(id) !== bookId);
      books = books.filter((b) => String(b.bookId || b.id) !== bookId);

      const { error: updateErr } = await supabase
        .from('wishlists')
        .update({ book_ids: bookIds, books })
        .eq('user_id', userId);

      if (updateErr) throw updateErr;
    }

    return sendSuccess(
      res,
      200,
      'Book removed from wishlist successfully',
      normalizeWishlistDoc({ user_id: userId, book_ids: bookIds, books }, userId)
    );
  } catch (error) {
    console.error('[WishlistController] REMOVE ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const toggleWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    const bookPayload = req.body?.book || req.body || {};
    const rawBookId = bookPayload.bookId || bookPayload.id || req.body.bookId || req.body.id;
    const bookId = rawBookId ? String(rawBookId).trim() : '';

    if (!bookId) {
      return sendError(res, 400, 'bookId is required');
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from('wishlists')
      .select('book_ids, books')
      .eq('user_id', userId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    let bookIds = Array.isArray(existing?.book_ids) ? existing.book_ids.map(String) : [];
    let books = Array.isArray(existing?.books) ? [...existing.books] : [];

    if (bookIds.includes(bookId)) {
      bookIds = bookIds.filter((id) => String(id) !== bookId);
      books = books.filter((b) => String(b.bookId || b.id) !== bookId);
    } else {
      bookIds.push(bookId);
      books.push({
        id: bookId,
        bookId,
        title: String(bookPayload.title || 'Book'),
        author: String(bookPayload.author || ''),
        rating: String(bookPayload.rating || '4.8'),
        price: bookPayload.price || bookPayload.rupeesPrice || '',
        rupeesPrice: String(bookPayload.rupeesPrice || bookPayload.price || ''),
        image: bookPayload.image || '',
        category: String(bookPayload.category || 'General'),
      });
    }

    const { error: upsertErr } = await supabase
      .from('wishlists')
      .upsert({ user_id: userId, book_ids: bookIds, books }, { onConflict: 'user_id' });

    if (upsertErr) throw upsertErr;

    return sendSuccess(
      res,
      200,
      'Wishlist toggled successfully',
      normalizeWishlistDoc({ user_id: userId, book_ids: bookIds, books }, userId)
    );
  } catch (error) {
    console.error('[WishlistController] TOGGLE ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const seedWishlistCollection = async () => {
  try {
    const supabase = getSupabaseAdmin();
    const { count, error } = await supabase
      .from('wishlists')
      .select('id', { count: 'exact', head: true });

    if (error) throw error;

    if ((count || 0) === 0) {
      await supabase.from('wishlists').insert({
        user_id: 'customer-1',
        book_ids: ['1', '2'],
        books: [
          {
            id: '1',
            bookId: '1',
            title: 'The Silence of Echoes',
            author: 'Evelyn Thorne',
            rating: '4.8',
            price: '₹499',
            rupeesPrice: '₹499',
            category: 'Historical Fiction',
          },
        ],
      });
      console.log('✅ Wishlists table initialized and seeded in Supabase');
    }
  } catch (err) {
    console.error('❌ Failed to initialize wishlists table:', err.message);
  }
};

module.exports = {
  wishlist: inMemoryWishlist,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  toggleWishlist,
  seedWishlistCollection,
};
