const crypto = require('crypto');
const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');

const carts = [
  {
    userId: 'customer-1',
    items: [
      {
        id: 'cart-item-1',
        bookId: '1',
        title: 'Silent Echoes',
        author: 'Elena Vance',
        quantity: 1,
        price: 12.5,
        rupeesPrice: '₹12.50',
        image: '',
        purchaseType: 'ebook',
        deliveryType: 'digital',
      },
    ],
  },
];

const parsePrice = (priceVal) => {
  if (priceVal === undefined || priceVal === null || priceVal === '') return 0;
  if (typeof priceVal === 'number' && !isNaN(priceVal)) return priceVal;
  const cleaned = String(priceVal).replace(/[^0-9.]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

const normalizeCartPayload = (item) => ({
  id: item?._id?.toString?.() || item?.id || String(item?.bookId || `cart-item-${Date.now()}`),
  bookId: String(item?.bookId || item?.id || item?.book?.id || item?.title || ''),
  title: item?.title || item?.book?.title || 'Book',
  author: item?.author || item?.book?.author || '',
  quantity: Number(item?.quantity || 1),
  price: parsePrice(item?.price ?? item?.book?.price ?? item?.rupeesPrice),
  rupeesPrice: item?.rupeesPrice || item?.book?.rupeesPrice || `₹${parsePrice(item?.price ?? item?.book?.price ?? item?.rupeesPrice).toFixed(2)}`,
  image: item?.image || item?.book?.image || '',
  purchaseType: item?.purchaseType || 'ebook',
  deliveryType: item?.deliveryType || 'digital',
});

const getCart = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized: user ID missing');
    }

    const supabase = getSupabaseAdmin();
    const { data: cart, error } = await supabase
      .from('carts')
      .select('items')
      .eq('user_id', String(userId))
      .maybeSingle();

    if (error) throw error;

    const items = (cart?.items || []).map((item) => normalizeCartPayload(item));
    return sendSuccess(res, 200, 'Cart fetched successfully', {
      userId,
      items,
    });
  } catch (error) {
    console.error('[CartController] GET CART ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const addToCart = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized: user ID missing');
    }

    const payload = req.body?.book || req.body;
    const rawBookId = payload?.bookId || payload?.id || payload?._id || payload?.book?.bookId || payload?.book?.id || payload?.book?._id;
    const rawTitle = payload?.title || payload?.name || payload?.book?.title || payload?.book?.name;
    const bookId = rawBookId ? String(rawBookId).trim() : '';
    const title = rawTitle ? String(rawTitle).trim() : '';
    const price = payload?.price ?? payload?.book?.price ?? payload?.rupeesPrice ?? payload?.book?.rupeesPrice ?? 0;
    const requestedQuantity = Number(payload?.quantity);
    const quantity = Number.isFinite(requestedQuantity) && requestedQuantity > 0 ? requestedQuantity : 1;

    if (!bookId || !title) {
      return sendError(res, 400, 'bookId and title are required');
    }

    const priceNum = parsePrice(price);
    const cartItem = {
      id: crypto.randomUUID(),
      bookId,
      title,
      author: String(payload?.author || payload?.book?.author || '').trim(),
      quantity,
      price: priceNum,
      rupeesPrice: payload?.rupeesPrice || payload?.book?.rupeesPrice || `₹${priceNum.toFixed(2)}`,
      image: payload?.image || payload?.book?.image || '',
      purchaseType: 'ebook',
      deliveryType: 'digital',
    };

    const supabase = getSupabaseAdmin();
    const { data: cart, error: fetchError } = await supabase
      .from('carts')
      .select('items')
      .eq('user_id', String(userId))
      .maybeSingle();

    if (fetchError) throw fetchError;

    const items = Array.isArray(cart?.items) ? [...cart.items] : [];
    const existingItem = items.find(
      (item) => String(item.bookId) === bookId || String(item.id) === bookId
    );
    if (existingItem) {
      existingItem.quantity = Number(existingItem.quantity || 0) + quantity;
      existingItem.price = priceNum || existingItem.price;
      existingItem.rupeesPrice = cartItem.rupeesPrice || existingItem.rupeesPrice;
      if (cartItem.author) existingItem.author = cartItem.author;
      if (cartItem.image) existingItem.image = cartItem.image;
    } else {
      items.push(cartItem);
    }

    const { error: upsertError } = await supabase
      .from('carts')
      .upsert({ user_id: String(userId), items }, { onConflict: 'user_id' });

    if (upsertError) throw upsertError;

    return sendSuccess(res, 201, 'Book added to cart successfully', {
      userId,
      items: items.map((item) => normalizeCartPayload(item)),
    });
  } catch (error) {
    console.error('[CartController] ADD TO CART ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const updateCartItem = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized: user ID missing');
    }

    const { itemId } = req.params;
    const nextQuantity = Number(req.body?.quantity);

    if (!Number.isFinite(nextQuantity) || nextQuantity < 0) {
      return sendError(res, 400, 'Quantity must be a valid number greater than or equal to 0');
    }

    const supabase = getSupabaseAdmin();
    const { data: cart, error: fetchError } = await supabase
      .from('carts')
      .select('items')
      .eq('user_id', String(userId))
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!cart) {
      return sendError(res, 404, 'Cart not found');
    }

    let items = Array.isArray(cart.items) ? [...cart.items] : [];
    const item = items.find(
      (entry) => String(entry.id) === String(itemId) || String(entry.bookId) === String(itemId)
    );
    if (!item) {
      return sendError(res, 404, 'Cart item not found');
    }

    if (nextQuantity <= 0) {
      items = items.filter(
        (entry) => String(entry.id) !== String(itemId) && String(entry.bookId) !== String(itemId)
      );
    } else {
      item.quantity = nextQuantity;
    }

    const { error: updateError } = await supabase
      .from('carts')
      .update({ items })
      .eq('user_id', String(userId));

    if (updateError) throw updateError;

    return sendSuccess(res, 200, 'Cart updated successfully', {
      userId,
      items: items.map((entry) => normalizeCartPayload(entry)),
    });
  } catch (error) {
    console.error('[CartController] UPDATE CART ITEM ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const deleteCartItem = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized: user ID missing');
    }

    const { itemId } = req.params;
    const supabase = getSupabaseAdmin();
    const { data: cart, error: fetchError } = await supabase
      .from('carts')
      .select('items')
      .eq('user_id', String(userId))
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!cart) {
      return sendError(res, 404, 'Cart not found');
    }

    const items = (cart.items || []).filter(
      (entry) => String(entry.id) !== String(itemId) && String(entry.bookId) !== String(itemId)
    );

    const { error: updateError } = await supabase
      .from('carts')
      .update({ items })
      .eq('user_id', String(userId));

    if (updateError) throw updateError;

    return sendSuccess(res, 200, 'Cart item removed successfully', {
      userId,
      items: items.map((entry) => normalizeCartPayload(entry)),
    });
  } catch (error) {
    console.error('[CartController] DELETE CART ITEM ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const clearCart = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized: user ID missing');
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('carts')
      .update({ items: [] })
      .eq('user_id', String(userId));

    if (error) throw error;

    return sendSuccess(res, 200, 'Cart cleared successfully', { userId, items: [] });
  } catch (error) {
    console.error('[CartController] CLEAR CART ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  carts,
  getCart,
  addToCart,
  updateCartItem,
  deleteCartItem,
  clearCart,
};
