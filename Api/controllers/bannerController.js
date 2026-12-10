const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const { getDiscountStatus } = require('../utils/discountStatus');

// Sample fallback discount codes if DB has none
const fallbackDiscountCodes = [
  {
    id: 'DISC-001',
    code: 'SAVE10',
    type: 'percentage',
    value: 10,
    minOrder: 499,
    uses: 24,
    expiryDate: '2026-12-31T00:00:00.000Z',
    status: 'active',
  },
  {
    id: 'DISC-002',
    code: 'BOOK50',
    type: 'fixed',
    value: 50,
    minOrder: 799,
    uses: 12,
    expiryDate: '2026-11-30T00:00:00.000Z',
    status: 'active',
  },
];

const bgColors = ['#059669', '#4F46E5', '#E11D48', '#D97706'];
const decoColors = ['#10B981', '#6366F1', '#F43F5E', '#FBBF24'];
const sampleImages = ['Book10.jpg', 'Book2.jpg', 'Book3.jpg', 'Book1.jpg'];

const mapDiscountRow = (row) => ({
  id: row.id,
  code: row.code,
  type: row.type,
  value: Number(row.value || 0),
  minOrder: Number(row.min_order || 0),
  uses: Number(row.uses || 0),
  bannerImage: row.banner_image || '',
  startDate: row.start_date,
  expiryDate: row.expiry_date,
  scheduledAt: row.scheduled_at,
  status: row.status,
});

// Convert a DiscountCode record into a Home Screen Banner object
const buildBannerFromDiscountCode = (disc, idx, sampleBook) => {
  const isPercentage = disc.type === 'percentage';
  const valueText = isPercentage ? `${disc.value}% OFF` : `₹${disc.value} OFF`;
  const code = disc.code;
  const minOrderText = disc.minOrder > 0 ? ` on orders over ₹${disc.minOrder}` : '';

  return {
    id: String(disc.id || `banner-${idx}`),
    badge: isPercentage ? `🔥 ${valueText} SPECIAL` : `🎁 ${valueText} DEAL`,
    title: `Get ${valueText} Discount\nUse code ${code}${minOrderText}!`,
    buttonText: `Use ${code}`,
    image: disc.bannerImage || sampleBook?.image || sampleImages[idx % sampleImages.length],
    bgColor: bgColors[idx % bgColors.length],
    decoColor: decoColors[idx % decoColors.length],
    discountPercentage: isPercentage ? disc.value : 0,
    discountCode: code,
    minOrder: disc.minOrder || 0,
    targetBook: sampleBook || {
      id: String(idx + 1),
      title: idx % 3 === 0 ? 'Atomic Habits' : idx % 3 === 1 ? 'The Great Gatsby' : 'Creative Minds',
      author: idx % 3 === 0 ? 'James Clear' : idx % 3 === 1 ? 'F. Scott Fitzgerald' : 'David Vance',
      price: isPercentage ? `$${(18 * (1 - disc.value / 100)).toFixed(2)}` : `$${Math.max(5, 18 - disc.value).toFixed(2)}`,
      image: sampleImages[idx % sampleImages.length],
    },
    status: 'active',
    priority: idx + 1,
  };
};

const toBannerInsertRow = (banner) => ({
  badge: banner.badge,
  title: banner.title,
  button_text: banner.buttonText || 'Order Now',
  image: banner.image || '',
  bg_color: banner.bgColor || '#059669',
  deco_color: banner.decoColor || '#10B981',
  discount_percentage: Number(banner.discountPercentage || 0),
  discount_code: banner.discountCode || '',
  target_book: banner.targetBook || {},
  status: banner.status || 'active',
  priority: Number(banner.priority || 0),
});

const getBanners = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const now = new Date();

    const [{ data: candidates, error: discErr }, { data: booksData }] = await Promise.all([
      supabase
        .from('discount_codes')
        .select('*')
        .neq('status', 'inactive')
        .order('created_at', { ascending: false }),
      supabase
        .from('books')
        .select('id, book_id, title, author, price, app_price, image')
        .eq('approved', true)
        .limit(5),
    ]);

    if (discErr) throw discErr;

    const mappedCandidates = (candidates || []).map(mapDiscountRow);
    const useFallbackDiscounts = mappedCandidates.length === 0;
    const activeDiscounts = (useFallbackDiscounts ? fallbackDiscountCodes : mappedCandidates)
      .filter((discount) => getDiscountStatus(discount, now) === 'active');

    const dbBooks = (booksData || []).map((b) => ({
      id: b.id,
      bookId: b.book_id,
      title: b.title,
      author: b.author,
      price: Number(b.app_price || b.price || 0),
      image: b.image || '',
    }));

    const dynamicBanners = activeDiscounts.map((disc, idx) => {
      const book = dbBooks.length > 0 ? dbBooks[idx % dbBooks.length] : null;
      return buildBannerFromDiscountCode(disc, idx, book);
    });

    if (dynamicBanners.length > 0) {
      try {
        await supabase.from('banners').delete().not('id', 'is', null);
        await supabase.from('banners').insert(dynamicBanners.map(toBannerInsertRow));
      } catch (_) {
        // Log sync error silently
      }
    }

    return sendSuccess(res, 200, 'Discount banners fetched from active discount codes', dynamicBanners);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getDiscountDetails = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const now = new Date();

    const { data: candidates, error } = await supabase
      .from('discount_codes')
      .select('*')
      .neq('status', 'inactive')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const mappedCandidates = (candidates || []).map(mapDiscountRow);
    const useFallbackDiscounts = mappedCandidates.length === 0;
    const discountCodes = (useFallbackDiscounts ? fallbackDiscountCodes : mappedCandidates)
      .filter((discount) => getDiscountStatus(discount, now) === 'active');

    const banners = discountCodes.map((disc, idx) => buildBannerFromDiscountCode(disc, idx, null));

    return sendSuccess(res, 200, 'Discount details fetched successfully', {
      banners,
      activeCodes: discountCodes.map((code) => ({
        id: String(code.id),
        code: code.code,
        type: code.type,
        typeLabel: code.type === 'percentage' ? 'Percentage' : 'Fixed Amount',
        value: code.value,
        formattedValue: code.type === 'percentage' ? `${code.value}% OFF` : `₹${code.value} OFF`,
        minOrder: code.minOrder || 0,
        uses: code.uses || 0,
        expiryDate: code.expiryDate,
        status: getDiscountStatus(code, now),
      })),
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const seedBanners = async () => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: candidates, error } = await supabase
      .from('discount_codes')
      .select('*')
      .neq('status', 'inactive');

    if (error) throw error;

    const activeDiscounts = (candidates || [])
      .map(mapDiscountRow)
      .filter((discount) => getDiscountStatus(discount) === 'active');

    if (activeDiscounts.length > 0) {
      const dynamicBanners = activeDiscounts.map((disc, idx) => buildBannerFromDiscountCode(disc, idx, null));
      await supabase.from('banners').delete().not('id', 'is', null);
      await supabase.from('banners').insert(dynamicBanners.map(toBannerInsertRow));
      console.log('✅ Banners table updated from active discount codes in database');
    }
  } catch (error) {
    console.error('Failed to seed/sync discount banners:', error.message);
  }
};

module.exports = {
  getBanners,
  getDiscountDetails,
  seedBanners,
};
