const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const orders = [
  {
    id: 'BK-1789468456641',
    orderId: 'BK-1789468456641',
    userId: 'customer-1',
    date: 'Today (16 Jan)',
    time: 'Between 09:00 AM - 12:00 PM',
    status: 'Confirmed',
    payment: 'UPI',
    total: 1030.49,
    items: [
      { bookId: '1', title: 'Silent Echoes', author: 'Elena Vance', quantity: 1, price: 12.5 },
      { bookId: '2', title: 'Beyond the Stars', author: 'Marcus Vance', quantity: 1, price: 9.99 },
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

const formatOrderRow = (row) => ({
  id: row.order_id || String(row.id),
  orderId: row.order_id,
  userId: row.user_id,
  items: row.items || [],
  total: Number(row.total || 0),
  payment: row.payment,
  status: row.status,
  date: row.date,
  time: row.time,
  purchaseType: row.purchase_type,
  deliveryType: row.delivery_type,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const generateOrderId = async (supabase) => {
  const { data, error } = await supabase.rpc('next_formatted_id', {
    p_counter_name: 'order',
    p_prefix: 'BK-',
    p_pad_length: 2,
  });
  if (!error && data) return data;
  return `BK-${Date.now()}`;
};

const createOrder = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized: user information missing');
    }

    const supabase = getSupabaseAdmin();
    let itemsToPurchase = req.body?.items;
    const bodyPayment = req.body?.payment || 'UPI';

    // If items were not provided in request body, retrieve items from the user's cart
    if (!itemsToPurchase || !Array.isArray(itemsToPurchase) || itemsToPurchase.length === 0) {
      const { data: userCart } = await supabase
        .from('carts')
        .select('items')
        .eq('user_id', String(userId))
        .maybeSingle();

      if (userCart && Array.isArray(userCart.items) && userCart.items.length > 0) {
        itemsToPurchase = userCart.items;
      }
    }

    if (!itemsToPurchase || !Array.isArray(itemsToPurchase) || itemsToPurchase.length === 0) {
      return sendError(res, 400, 'Order items are required');
    }

    const orderItems = itemsToPurchase.map((item) => {
      const book = item.book || item;
      const bookId = String(book.bookId || book.id || item.bookId || item.id || 'book').trim();
      const title = String(book.title || item.title || 'Book').trim();
      const author = String(book.author || item.author || '').trim();
      const quantity = Math.max(1, Number(item.quantity || 1));
      const rawPrice = book.price ?? item.price ?? book.rupeesPrice ?? item.rupeesPrice ?? 0;
      const priceVal = parsePrice(rawPrice);
      const rupeesPriceVal = String(book.rupeesPrice || item.rupeesPrice || `₹${priceVal.toFixed(2)}`);
      const imageVal = book.image || item.image || '';

      return {
        bookId,
        title,
        author,
        quantity,
        price: priceVal,
        rupeesPrice: rupeesPriceVal,
        image: imageVal,
        purchaseType: book.purchaseType || item.purchaseType || 'ebook',
        deliveryType: book.deliveryType || item.deliveryType || 'digital',
      };
    });

    const purchasedBookIds = orderItems.map((item) => item.bookId).filter(Boolean);
    const rawTotal = req.body?.total;
    const parsedTotal = parsePrice(rawTotal);
    const itemsTotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const computedTotal = parsedTotal > 0 ? parsedTotal : itemsTotal;

    const orderId = await generateOrderId(supabase);

    const { data: createdOrder, error: createErr } = await supabase
      .from('orders')
      .insert({
        order_id: orderId,
        user_id: String(userId),
        date: 'Today',
        time: 'Digital delivery',
        status: 'Confirmed',
        payment: bodyPayment,
        total: computedTotal,
        purchase_type: 'ebook',
        delivery_type: 'digital',
        items: orderItems,
      })
      .select('*')
      .single();

    if (createErr) throw createErr;

    // Remove purchased items from active cart only after successful order save
    const { data: cart } = await supabase
      .from('carts')
      .select('items')
      .eq('user_id', String(userId))
      .maybeSingle();

    if (cart) {
      const remainingItems = purchasedBookIds.length > 0
        ? (cart.items || []).filter((cartItem) => !purchasedBookIds.includes(String(cartItem.bookId)))
        : [];
      await supabase
        .from('carts')
        .update({ items: remainingItems })
        .eq('user_id', String(userId));
    }

    return sendSuccess(res, 201, 'Order created successfully', formatOrderRow(createdOrder));
  } catch (error) {
    console.error('[OrderController] ORDER CREATION FAILED:', error.message);
    return sendError(res, 500, `Order creation failed: ${error.message}`);
  }
};

const getOrders = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const supabase = getSupabaseAdmin();
    const { data: dbOrders, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', String(userId))
      .order('created_at', { ascending: false });

    if (error) throw error;

    return sendSuccess(res, 200, 'Orders fetched successfully', (dbOrders || []).map(formatOrderRow));
  } catch (error) {
    console.error('[OrderController] GET ORDERS ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

const getOrderById = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    const supabase = getSupabaseAdmin();
    const query = supabase
      .from('orders')
      .select('*')
      .eq('user_id', String(userId));

    const { data: orderDoc, error } = UUID_REGEX.test(id)
      ? await query.or(`order_id.eq.${id},id.eq.${id}`).maybeSingle()
      : await query.eq('order_id', id).maybeSingle();

    if (error) throw error;
    if (!orderDoc) {
      return sendError(res, 404, 'Order not found');
    }

    return sendSuccess(res, 200, 'Order fetched successfully', formatOrderRow(orderDoc));
  } catch (error) {
    console.error('[OrderController] GET ORDER BY ID ERROR:', error.message);
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  orders,
  createOrder,
  getOrders,
  getOrderById,
};
