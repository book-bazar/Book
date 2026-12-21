const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { getSupabaseAdmin } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/response');
const { generateNextBookId, ensureBookIds } = require('../services/bookId');
const {
  hasActiveSubscription,
  hasConfirmedBookPurchase,
  hasReadingAccess,
} = require('../services/bookAccess');
const {
  BOOK_BUCKET,
  COVER_BUCKET,
  createBookSignedUrl,
  getBackCoverPublicUrl,
  getBookAssetTarget,
  getCoverPublicUrl,
  removeStorageFile,
  uploadStorageFile,
} = require('../services/supabaseStorage');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getUploadedFile = (req, fieldName) => req.files?.[fieldName]?.[0] || null;
const getBookMimeType = (file) => ({
  '.pdf': 'application/pdf',
  '.epub': 'application/epub+zip',
}[path.extname(file.originalname || '').toLowerCase()] || null);

const getReadingFileType = (file, fallbackUrl = '') => {
  const hints = [
    file?.mimetype,
    file?.mimeType,
    file?.originalName,
    file?.originalname,
    file?.filename,
    file?.url,
    file?.path,
    file?.storagePath,
    fallbackUrl,
  ].filter(Boolean).map((value) => String(value).toLowerCase());

  if (hints.some((value) => value.includes('application/epub+zip') || /\.epub(?:$|[?#/\\])/.test(value))) {
    return 'epub';
  }
  if (hints.some((value) => value.includes('application/pdf') || /\.pdf(?:$|[?#/\\])/.test(value))) {
    return 'pdf';
  }
  return null;
};

const getPreferredReadingFile = (files) => (
  files.find((file) => file?.fieldname === 'book' || file?.type === 'book') ||
  files.find((file) => getReadingFileType(file) === 'epub') ||
  files.find((file) => getReadingFileType(file) === 'pdf') ||
  files[0]
);

const getStoredBookAsset = (rawFiles, filesList) => {
  if (!Array.isArray(rawFiles) && rawFiles && typeof rawFiles === 'object' && rawFiles.book?.storagePath) {
    return rawFiles.book;
  }
  return filesList.find((file) => file?.storagePath && (file.type === 'book' || file.fieldname === 'book'));
};

const getUploadValidationError = (req) => {
  const bookFile = getUploadedFile(req, 'book');
  if (bookFile && !getBookMimeType(bookFile)) {
    return 'Book file must be a PDF or EPUB.';
  }

  const coverFiles = ['cover', 'backCover'].map((fieldName) => getUploadedFile(req, fieldName)).filter(Boolean);
  if (coverFiles.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype))) {
    return 'Cover image must be JPEG, PNG, or WebP.';
  }

  return null;
};

const cleanupLocalBookFiles = async (req) => {
  const temporaryFiles = ['book', 'cover', 'backCover']
    .map((fieldName) => getUploadedFile(req, fieldName))
    .filter((file) => file?.path);

  await Promise.all(temporaryFiles.map(async (file) => {
    try {
      await fs.promises.unlink(file.path);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.warn('Unable to remove temporary book upload:', error.message);
      }
    }
  }));
};

const uploadBookAsset = async (file, bookId, kind, uploadedAssets, replacing = false) => {
  const contentType = kind === 'book' ? getBookMimeType(file) : file.mimetype;
  const { bucket, filename, storagePath } = getBookAssetTarget(bookId, kind, contentType, replacing);
  const fileBuffer = await fs.promises.readFile(file.path);

  await uploadStorageFile(bucket, storagePath, fileBuffer, contentType);
  uploadedAssets.push({ bucket, storagePath });

  const asset = {
    fieldname: kind,
    filename,
    type: kind,
    mimetype: contentType,
    storagePath,
  };

  if (kind === 'cover') {
    asset.url = getCoverPublicUrl(storagePath);
  } else if (kind === 'backCover') {
    asset.bucket = bucket;
    asset.url = getBackCoverPublicUrl(storagePath);
  }

  return asset;
};

const rollbackStorageUploads = async (uploadedAssets) => {
  await Promise.all(uploadedAssets.map(async ({ bucket, storagePath }) => {
    try {
      await removeStorageFile(bucket, storagePath);
    } catch (error) {
      console.warn('Unable to clean up Supabase upload:', error.message);
    }
  }));
};

const findBookByIdOrBookId = async (supabase, value) => {
  const bookId = String(value || '').trim();
  if (!bookId) return null;

  const query = supabase.from('books').select('*');
  const { data, error } = UUID_REGEX.test(bookId)
    ? await query.or(`id.eq.${bookId},book_id.eq.${bookId}`).maybeSingle()
    : await query.eq('book_id', bookId).maybeSingle();

  if (error) throw error;
  return data;
};

const books = [];

const normalizeBook = (book) => {
  let imageUrl = book.image || '';

  const rawFiles = book.files;
  const filesList = Array.isArray(rawFiles)
    ? rawFiles
    : (rawFiles && typeof rawFiles === 'object')
      ? Object.values(rawFiles)
      : [];

  if (!imageUrl || imageUrl.startsWith('http://localhost') || imageUrl.startsWith('http://127.0.0.1')) {
    const coverFile = filesList.find((f) => f.type === 'cover' || f.fieldname === 'cover') || filesList[0];
    if (coverFile?.url && !coverFile.url.startsWith('http://localhost') && !coverFile.url.startsWith('http://127.0.0.1')) {
      imageUrl = coverFile.url;
    } else {
      imageUrl = 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80';
    }
  }

  const price = Number(book.price || 0);

  return {
    id: String(book.id ?? book._id ?? book.title),
    bookId: book.book_id ?? book.bookId ?? '',
    title: book.title,
    author: book.author || 'Unknown Author',
    authorId: book.author_id ?? book.authorId ?? '',
    category: book.category || 'General',
    isbn: book.isbn || '',
    language: book.language || '',
    keywords: book.keywords || '',
    format: book.format || '',
    pages: book.pages ?? null,
    description: book.description || '',
    shortDescription: book.short_description ?? book.shortDescription ?? '',
    detailedDescription: book.detailed_description ?? book.detailedDescription ?? '',
    audience: book.audience || '',
    edition: book.edition || '',
    publisherName: book.publisher_name ?? book.publisherName ?? '',
    publishedDate: book.published_date ?? book.publishedDate ?? '',
    price,
    appPrice: Number(book.app_price ?? book.appPrice ?? 0),
    discount: book.discount || '',
    vendor: book.vendor || '',
    scheduledAt: book.scheduled_at ?? book.scheduledAt ?? null,
    scheduledDate: book.scheduled_date ?? book.scheduledDate ?? '',
    scheduledTime: book.scheduled_time ?? book.scheduledTime ?? '',
    isScheduled: Boolean(book.is_scheduled ?? book.isScheduled ?? false),
    stock: Number(book.stock || 0),
    copies: book.copies || '',
    bookStock: book.book_stock ?? book.bookStock ?? '',
    rupeesPrice: book.rupees_price ?? book.rupeesPrice ?? `₹${price.toFixed(2)}`,
    image: imageUrl,
    rating: Number(book.rating || 0),
    viewCount: Number(book.view_count ?? book.viewCount ?? 0),
    status: book.status || 'pending',
    live: Boolean(book.live ?? false),
    approved: Boolean(book.approved ?? false),
    files: book.files || {},
    createdAt: book.created_at ?? book.createdAt ?? null,
    updatedAt: book.updated_at ?? book.updatedAt ?? null,
  };
};

const getBooks = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    await ensureBookIds();

    const nowIso = new Date().toISOString();
    // Automatically activate scheduled books once the scheduled date/time is reached
    await supabase
      .from('books')
      .update({ is_scheduled: false, status: 'active', live: true, approved: true })
      .eq('is_scheduled', true)
      .lte('scheduled_at', nowIso);

    const isAdmin = req.query.admin === 'true' || req.query.role === 'admin' || req.user?.role === 'admin';
    let query = supabase.from('books').select('*');

    if (!isAdmin) {
      query = query
        .eq('approved', true)
        .neq('status', 'scheduled')
        .or(`is_scheduled.neq.true,scheduled_at.lte.${nowIso}`);
    }

    const { data: dbBooks, error } = await query
      .order('approved', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: true });

    if (error) throw error;

    return sendSuccess(res, 200, 'Books fetched successfully', (dbBooks || []).map(normalizeBook));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getBookById = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();
    const book = await findBookByIdOrBookId(supabase, id);

    const isAdmin = req.user?.role === 'admin';
    if (!book || (!isAdmin && (book.approved !== true || book.is_scheduled === true || book.status === 'scheduled'))) {
      return sendError(res, 404, 'Book not found');
    }

    return sendSuccess(res, 200, 'Book fetched successfully', normalizeBook(book));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const recordBookView = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id || req.user?._id || null;

    if (!id) {
      return sendError(res, 400, 'Book ID is required');
    }
    if (!userId) {
      return sendError(res, 401, 'Unauthorized: user not found');
    }

    const supabase = getSupabaseAdmin();
    const book = await findBookByIdOrBookId(supabase, id);
    if (!book) {
      return sendError(res, 404, 'Book not found');
    }

    const normalizedBookId = String(book.id);
    const { data: existingView, error: viewErr } = await supabase
      .from('book_views')
      .select('id')
      .eq('book_id', normalizedBookId)
      .eq('user_id', String(userId))
      .maybeSingle();

    if (viewErr) throw viewErr;

    if (existingView) {
      return res.status(200).json({
        success: true,
        viewCount: Number(book.view_count || 0),
        alreadyViewed: true,
      });
    }

    const { error: insertErr } = await supabase
      .from('book_views')
      .insert({ book_id: normalizedBookId, user_id: String(userId) });

    if (insertErr) {
      if (insertErr.code === '23505') {
        return res.status(200).json({
          success: true,
          viewCount: Number(book.view_count || 0),
          alreadyViewed: true,
        });
      }
      throw insertErr;
    }

    const nextViewCount = Number(book.view_count || 0) + 1;
    const { data: updatedBook } = await supabase
      .from('books')
      .update({ view_count: nextViewCount })
      .eq('id', normalizedBookId)
      .select('view_count')
      .maybeSingle();

    return res.status(200).json({
      success: true,
      viewCount: Number(updatedBook?.view_count ?? nextViewCount),
      alreadyViewed: false,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const getBookReadingAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();
    const book = await findBookByIdOrBookId(supabase, id);

    if (!book) {
      return sendError(res, 404, 'Book not found');
    }

    const customerId = req.user?.id || req.user?._id;
    if (!customerId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const normalizedBookId = String(book.id);
    const nowIso = new Date().toISOString();

    const [{ data: subscriptions, error: subErr }, { data: userOrders, error: ordErr }] = await Promise.all([
      supabase
        .from('subscriptions')
        .select('user_id, status, book_ids, expires_at')
        .eq('user_id', String(customerId))
        .eq('status', 'active')
        .gt('expires_at', nowIso),
      supabase
        .from('orders')
        .select('user_id, status, items')
        .eq('user_id', String(customerId))
        .ilike('status', 'confirmed'),
    ]);

    if (subErr) throw subErr;
    if (ordErr) throw ordErr;

    const hasSubscriptionAccess = hasActiveSubscription(subscriptions || [], customerId);
    const hasPurchaseAccess = hasConfirmedBookPurchase(userOrders || [], customerId, normalizedBookId);

    if (!hasReadingAccess(hasSubscriptionAccess, hasPurchaseAccess)) {
      return sendError(res, 403, 'Reading access requires an active subscription or a confirmed purchase of this book.');
    }

    const rawFiles = book.files;
    const filesList = Array.isArray(rawFiles)
      ? rawFiles
      : (rawFiles && typeof rawFiles === 'object')
        ? Object.values(rawFiles)
        : [];

    const storedBookAsset = getStoredBookAsset(rawFiles, filesList);
    if (storedBookAsset) {
      const storedPath = storedBookAsset.storagePath;
      const fileType = getReadingFileType(storedBookAsset, storedPath)
        || getReadingFileType({ originalName: book.format }, book.format);
      if (!fileType) {
        return sendError(res, 422, 'The stored book format is not supported.');
      }
      const fileUrl = await createBookSignedUrl(storedPath);

      return sendSuccess(res, 200, 'Reading asset fetched', {
        bookId: String(book.id),
        title: book.title,
        fileUrl,
        fileType,
      });
    }

    const readingFile = getPreferredReadingFile(filesList);

    if (!readingFile) {
      return sendError(res, 404, 'No reading file available for this book');
    }

    const rawUrl = readingFile?.url || readingFile?.path || '';
    const fileType = getReadingFileType(readingFile, rawUrl)
      || getReadingFileType({ originalName: book.format }, book.format);
    if (!fileType) {
      return sendError(res, 422, 'The stored book format is not supported.');
    }

    let fileUrl = rawUrl;
    const reqHost = req.get('host') || 'localhost:5004';
    const protocol = req.protocol || 'http';

    if (rawUrl && !rawUrl.startsWith('http://') && !rawUrl.startsWith('https://')) {
      fileUrl = `${protocol}://${reqHost}/${rawUrl.replace(/^\//, '')}`;
    } else if (fileUrl.includes('localhost') || fileUrl.includes('127.0.0.1')) {
      fileUrl = fileUrl.replace(/localhost(:\d+)?/gi, reqHost).replace(/127\.0\.0\.1(:\d+)?/gi, reqHost);
    }

    return sendSuccess(res, 200, 'Reading asset fetched', {
      bookId: String(book.id),
      title: book.title,
      fileUrl,
      fileType,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const searchBooks = async (req, res) => {
  try {
    const queryText = (req.query.q || '').trim();
    const supabase = getSupabaseAdmin();

    let dbQuery = supabase
      .from('books')
      .select('*')
      .eq('approved', true)
      .neq('is_scheduled', true)
      .neq('status', 'scheduled');

    if (queryText) {
      dbQuery = dbQuery.or(`title.ilike.%${queryText}%,author.ilike.%${queryText}%,category.ilike.%${queryText}%`);
    }

    const { data: dbBooks, error } = await dbQuery;
    if (error) throw error;

    return sendSuccess(res, 200, 'Books searched successfully', (dbBooks || []).map(normalizeBook));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const parseScheduledDateTime = (dateStr, timeStr) => {
  if (!dateStr) return null;
  const cleanTime = (timeStr || '').trim();
  if (!cleanTime) return new Date(`${dateStr}T00:00:00`);

  const ampmMatch = cleanTime.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = ampmMatch[2];
    const period = ampmMatch[3].toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    const hh = String(hours).padStart(2, '0');
    return new Date(`${dateStr}T${hh}:${minutes}:00`);
  }

  const hhmmMatch = cleanTime.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (hhmmMatch) {
    const hh = String(parseInt(hhmmMatch[1], 10)).padStart(2, '0');
    return new Date(`${dateStr}T${hh}:${hhmmMatch[2]}:00`);
  }

  const fallback = new Date(`${dateStr} ${cleanTime}`);
  if (!isNaN(fallback.getTime())) return fallback;
  return new Date(`${dateStr}T00:00:00`);
};

const createBook = async (req, res) => {
  const uploadedAssets = [];
  try {
    const body = req.body || {};
    const { title, author, category, price, description, isbn, language, format, keywords, edition, publisherName, publishedDate, pages } = body;
    const bookFile = getUploadedFile(req, 'book');
    const coverFile = getUploadedFile(req, 'cover');
    const backCoverFile = getUploadedFile(req, 'backCover');

    if (!title || !author || !category || !price) {
      return sendError(res, 400, 'Title, author, category and price are required');
    }

    const pageCount = pages === undefined || pages === '' ? null : Number(pages);
    if (pageCount !== null && (!Number.isInteger(pageCount) || pageCount < 1)) {
      return sendError(res, 400, 'Pages must be a positive whole number.');
    }

    const validationError = getUploadValidationError(req);
    if (validationError) {
      return sendError(res, 400, validationError);
    }

    const fileMap = {};
    const uploadedFiles = req.files || {};

    for (const [fieldName, fileList] of Object.entries(uploadedFiles)) {
      if (!fileList || !fileList.length) continue;
      const file = fileList[0];

      if (fieldName === 'book' || fieldName === 'cover' || fieldName === 'backCover') continue;

      fileMap[fieldName] = {
        fieldname: fieldName,
        originalName: file.originalname,
        filename: file.filename,
        path: file.path,
        url: `/uploads/books/${file.filename}`,
        type: fieldName,
      };
    }

    const scheduledAt = parseScheduledDateTime(body.scheduledDate, body.scheduledTime);
    const isFutureSchedule = Boolean(scheduledAt && scheduledAt > new Date());
    const id = crypto.randomUUID();
    const bookId = await generateNextBookId();

    let imageUrl = 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80';
    if (bookFile) {
      fileMap.book = await uploadBookAsset(bookFile, id, 'book', uploadedAssets);
    }
    if (coverFile) {
      fileMap.cover = await uploadBookAsset(coverFile, id, 'cover', uploadedAssets);
      imageUrl = fileMap.cover.url;
    }
    if (backCoverFile) {
      fileMap.backCover = await uploadBookAsset(backCoverFile, id, 'backCover', uploadedAssets);
    }

    const numericPrice = Number(price);
    const stockValue = body.bookStock !== undefined
      ? (Number(body.bookStock) || 0)
      : (body.stock !== undefined ? (Number(body.stock) || 0) : 0);

    const insertRow = {
      id,
      book_id: bookId,
      title,
      author,
      author_id: req.user?.id || 'author-1',
      category,
      price: numericPrice,
      rupees_price: `₹${numericPrice.toFixed(2)}`,
      discount: body.discount || '',
      app_price: body.appPrice ? Number(body.appPrice) : (numericPrice - (numericPrice * (Number(body.discount) || 0) / 100)),
      vendor: body.vendor || '',
      scheduled_date: body.scheduledDate || '',
      scheduled_time: body.scheduledTime || '',
      scheduled_at: scheduledAt ? scheduledAt.toISOString() : null,
      is_scheduled: isFutureSchedule,
      copies: body.copies || '',
      stock: stockValue,
      book_stock: body.bookStock !== undefined ? String(body.bookStock) : (body.stock !== undefined ? String(body.stock) : ''),
      image: imageUrl,
      description: description || 'New book description',
      short_description: body.shortDescription || '',
      detailed_description: body.detailedDescription || '',
      audience: body.audience || '',
      isbn: isbn || '',
      language: language || '',
      format: format || '',
      keywords: keywords || '',
      edition: edition || '',
      publisher_name: publisherName || '',
      published_date: publishedDate || '',
      pages: pageCount,
      files: Object.keys(fileMap).length ? fileMap : {},
      approved: !isFutureSchedule,
      status: isFutureSchedule ? 'scheduled' : 'active',
      live: !isFutureSchedule,
    };

    const supabase = getSupabaseAdmin();
    const { data: savedBook, error } = await supabase
      .from('books')
      .insert(insertRow)
      .select('*')
      .single();

    if (error) throw error;

    uploadedAssets.length = 0;
    return sendSuccess(res, 201, 'Book created successfully', normalizeBook(savedBook));
  } catch (error) {
    await rollbackStorageUploads(uploadedAssets);
    console.error('CREATE BOOK ERROR:', error.message);
    return sendError(res, error.statusCode || 500, error.message);
  } finally {
    await cleanupLocalBookFiles(req);
  }
};

const EDITABLE_FIELD_MAP = {
  title: 'title',
  author: 'author',
  category: 'category',
  description: 'description',
  isbn: 'isbn',
  language: 'language',
  format: 'format',
  keywords: 'keywords',
  edition: 'edition',
  publisherName: 'publisher_name',
  publishedDate: 'published_date',
  discount: 'discount',
  copies: 'copies',
  shortDescription: 'short_description',
  detailedDescription: 'detailed_description',
  audience: 'audience',
  vendor: 'vendor',
  appPrice: 'app_price',
  scheduledDate: 'scheduled_date',
  scheduledTime: 'scheduled_time',
  scheduledAt: 'scheduled_at',
  isScheduled: 'is_scheduled',
  stock: 'stock',
  bookStock: 'book_stock',
};

const updateBook = async (req, res) => {
  const uploadedAssets = [];
  try {
    const validationError = getUploadValidationError(req);
    if (validationError) {
      return sendError(res, 400, validationError);
    }

    const supabase = getSupabaseAdmin();
    const book = await findBookByIdOrBookId(supabase, req.params.id);
    if (!book) {
      return sendError(res, 404, 'Book not found');
    }

    if (req.user?.role === 'author' && String(book.author_id || '') !== String(req.user.id || '')) {
      return sendError(res, 403, 'You can only update your own books.');
    }

    const body = req.body || {};
    const updates = {};

    if (Object.prototype.hasOwnProperty.call(body, 'pages')) {
      const pageCount = Number(body.pages);
      if (!Number.isInteger(pageCount) || pageCount < 1) {
        return sendError(res, 400, 'Pages must be a positive whole number.');
      }
      updates.pages = pageCount;
    }

    for (const [camelKey, snakeKey] of Object.entries(EDITABLE_FIELD_MAP)) {
      if (Object.prototype.hasOwnProperty.call(body, camelKey)) {
        updates[snakeKey] = body[camelKey];
      }
    }

    if (body.scheduledDate !== undefined) {
      const scheduledAt = parseScheduledDateTime(body.scheduledDate, body.scheduledTime || book.scheduled_time);
      const isFutureSchedule = Boolean(scheduledAt && scheduledAt > new Date());
      updates.scheduled_date = body.scheduledDate;
      updates.scheduled_time = body.scheduledTime || book.scheduled_time || '';
      updates.scheduled_at = scheduledAt ? scheduledAt.toISOString() : null;
      updates.is_scheduled = isFutureSchedule;
      updates.approved = !isFutureSchedule;
      updates.status = isFutureSchedule ? 'scheduled' : 'active';
      updates.live = !isFutureSchedule;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'price')) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price <= 0) {
        return sendError(res, 400, 'Price must be a positive number.');
      }
      updates.price = price;
      updates.rupees_price = `₹${price.toFixed(2)}`;
    }

    const files = book.files && typeof book.files === 'object' && !Array.isArray(book.files)
      ? { ...book.files }
      : {};
    const previousAssets = [];
    const bookFile = getUploadedFile(req, 'book');
    const coverFile = getUploadedFile(req, 'cover');
    const backCoverFile = getUploadedFile(req, 'backCover');
    const bookId = String(book.id);

    if (bookFile) {
      if (files.book?.storagePath) {
        previousAssets.push({ bucket: BOOK_BUCKET(), storagePath: files.book.storagePath });
      }
      files.book = await uploadBookAsset(bookFile, bookId, 'book', uploadedAssets, true);
    }

    if (coverFile) {
      if (files.cover?.storagePath) {
        previousAssets.push({ bucket: COVER_BUCKET(), storagePath: files.cover.storagePath });
      }
      files.cover = await uploadBookAsset(coverFile, bookId, 'cover', uploadedAssets, true);
      updates.image = files.cover.url;
    }

    if (backCoverFile) {
      if (files.backCover?.storagePath) {
        previousAssets.push({
          bucket: files.backCover.bucket || COVER_BUCKET(),
          storagePath: files.backCover.storagePath,
        });
      }
      files.backCover = await uploadBookAsset(backCoverFile, bookId, 'backCover', uploadedAssets, true);
    }

    for (const [fieldName, fileList] of Object.entries(req.files || {})) {
      if (!fileList?.length || fieldName === 'book' || fieldName === 'cover' || fieldName === 'backCover') continue;
      const file = fileList[0];
      files[fieldName] = {
        fieldname: fieldName,
        originalName: file.originalname,
        filename: file.filename,
        path: file.path,
        url: `/uploads/books/${file.filename}`,
        type: fieldName,
      };
    }

    updates.files = files;

    const { data: updatedBook, error: updateErr } = await supabase
      .from('books')
      .update(updates)
      .eq('id', bookId)
      .select('*')
      .single();

    if (updateErr) throw updateErr;

    uploadedAssets.length = 0;
    for (const previousAsset of previousAssets) {
      try {
        await removeStorageFile(previousAsset.bucket, previousAsset.storagePath);
      } catch (error) {
        console.warn('Unable to remove replaced Supabase asset:', error.message);
      }
    }

    return sendSuccess(res, 200, 'Book updated successfully', normalizeBook(updatedBook));
  } catch (error) {
    await rollbackStorageUploads(uploadedAssets);
    console.error('UPDATE BOOK ERROR:', error.message);
    return sendError(res, error.statusCode || 500, error.message);
  } finally {
    await cleanupLocalBookFiles(req);
  }
};

const buildAdminBookUpdates = (body) => {
  const updates = {};

  if (body.name !== undefined || body.title !== undefined) {
    updates.title = String(body.title || body.name || '').trim();
  }

  if (body.category !== undefined) {
    updates.category = String(body.category || '').trim();
  }

  if (body.description !== undefined) {
    updates.description = String(body.description || '');
  }

  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price)) {
      return { error: 'Price must be a valid number' };
    }
    updates.price = price;
    updates.rupees_price = `₹${price.toFixed(2)}`;
  }

  if (body.stock !== undefined || body.bookStock !== undefined) {
    const rawStock = body.stock !== undefined ? body.stock : body.bookStock;
    const num = Number(rawStock);
    updates.stock = Number.isFinite(num) && num >= 0 ? num : 0;
    updates.book_stock = String(rawStock);
  }

  const toBoolean = (value) => value === true || value === 'true' || value === 1 || value === '1';

  if (body.live !== undefined) {
    updates.live = toBoolean(body.live);
    if (updates.live) {
      updates.status = 'active';
      updates.approved = true;
    }
  }

  if (body.status !== undefined) {
    const allowedStatuses = new Set(['active', 'pending', 'rejected']);
    if (!allowedStatuses.has(body.status)) {
      return { error: 'Status must be active, pending, or rejected' };
    }

    updates.status = body.status;
    updates.approved = body.status === 'active';
    updates.live = body.status === 'active'
      ? (body.live === undefined ? true : toBoolean(body.live))
      : false;
  }

  if (body.approved !== undefined) {
    updates.approved = toBoolean(body.approved);
    if (updates.approved) {
      updates.status = 'active';
      updates.live = body.live === undefined ? true : toBoolean(body.live);
    } else if (!updates.status) {
      updates.status = 'pending';
    }
  }

  return { data: updates };
};

const updateBookStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = buildAdminBookUpdates(req.body || {});

    if (updates.error) {
      return sendError(res, 400, updates.error);
    }

    if (!UUID_REGEX.test(id)) {
      return sendError(res, 400, 'Invalid book id');
    }

    const supabase = getSupabaseAdmin();
    const { data: updatedBook, error } = await supabase
      .from('books')
      .update(updates.data)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!updatedBook) {
      return sendError(res, 404, 'Book not found');
    }

    return sendSuccess(res, 200, 'Book updated successfully', normalizeBook(updatedBook));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const batchUpdateBookStatus = async (req, res) => {
  try {
    const { ids: rawIds, bookIds, status, stock, bookStock, items } = req.body || {};
    const ids = Array.isArray(rawIds) && rawIds.length > 0 ? rawIds : (Array.isArray(bookIds) ? bookIds : rawIds);
    const supabase = getSupabaseAdmin();

    if (Array.isArray(items) && items.length > 0) {
      await Promise.all(items.map(async (item) => {
        const num = Number(item.stock);
        const val = Number.isFinite(num) && num >= 0 ? num : 0;
        const itemId = String(item.id || '').trim();
        if (!itemId) return;

        const query = supabase
          .from('books')
          .update({ stock: val, book_stock: String(val) });

        if (UUID_REGEX.test(itemId)) {
          await query.or(`id.eq.${itemId},book_id.eq.${itemId}`);
        } else {
          await query.eq('book_id', itemId);
        }
      }));
      return sendSuccess(res, 200, `Successfully updated stock for ${items.length} books`);
    }

    if (!Array.isArray(ids) || !ids.length) {
      return sendError(res, 400, 'ids or items array is required');
    }

    const updates = {};
    if (status) {
      const allowedStatuses = new Set(['active', 'pending', 'rejected']);
      if (!allowedStatuses.has(status)) {
        return sendError(res, 400, 'Status must be active, pending, or rejected');
      }
      updates.status = status;
      updates.live = status === 'active';
      updates.approved = status === 'active';
    }

    if (stock !== undefined || bookStock !== undefined) {
      const rawStock = stock !== undefined ? stock : bookStock;
      const num = Number(rawStock);
      updates.stock = Number.isFinite(num) && num >= 0 ? num : 0;
      updates.book_stock = String(rawStock);
    }

    if (Object.keys(updates).length === 0) {
      return sendError(res, 400, 'No updates specified');
    }

    const uuidIds = ids.filter((id) => UUID_REGEX.test(String(id)));
    const textIds = ids.filter((id) => !UUID_REGEX.test(String(id)));

    if (uuidIds.length > 0) {
      const { error } = await supabase.from('books').update(updates).in('id', uuidIds);
      if (error) throw error;
    }
    if (textIds.length > 0) {
      const { error } = await supabase.from('books').update(updates).in('book_id', textIds);
      if (error) throw error;
    }

    return sendSuccess(res, 200, `Successfully updated ${ids.length} books`);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const ALLOWED_UPLOAD_BUCKETS = new Set(['book-covers', 'book-backcovers', 'book-pdfs']);

const sanitizeAssetSegment = (value = '') =>
  String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'file';

const uploadBookAssetHandler = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return sendError(res, 400, 'A file is required');
    }

    const bucket = String(req.body?.bucket || '').trim();
    if (!ALLOWED_UPLOAD_BUCKETS.has(bucket)) {
      return sendError(res, 400, `Unsupported storage bucket: ${bucket || 'missing'}`);
    }

    const rawFolder = String(req.body?.folder || 'uploads').trim();
    const folder = rawFolder
      .split('/')
      .map((seg) => seg.trim())
      .filter((seg) => seg && seg !== '.' && seg !== '..')
      .map(sanitizeAssetSegment)
      .join('/') || 'uploads';

    const safeName = sanitizeAssetSegment(file.originalname || 'file');
    const storagePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;

    const supabase = getSupabaseAdmin();
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(storagePath, file.buffer, {
        upsert: false,
        contentType: file.mimetype || undefined,
      });

    if (uploadError) {
      return sendError(res, 500, uploadError.message || 'Failed to upload file');
    }

    const isPublic = bucket !== 'book-pdfs' || String(req.body?.isPublic || '').toLowerCase() === 'true';
    const url = isPublic
      ? supabase.storage.from(bucket).getPublicUrl(storagePath)?.data?.publicUrl || storagePath
      : storagePath;

    return sendSuccess(res, 200, 'File uploaded successfully', {
      bucket,
      path: storagePath,
      url,
      originalName: file.originalname || safeName,
      name: file.originalname || safeName,
      size: file.size || 0,
      type: file.mimetype || '',
    });
  } catch (error) {
    return sendError(res, 500, error.message || 'Failed to upload file');
  }
};

module.exports = {
  books,
  getBooks,
  getBookById,
  getBookReadingAsset,
  getStoredBookAsset,
  getReadingFileType,
  getPreferredReadingFile,
  searchBooks,
  getUploadValidationError,
  createBook,
  updateBook,
  updateBookStatus,
  batchUpdateBookStatus,
  recordBookView,
  uploadBookAssetHandler,
};
