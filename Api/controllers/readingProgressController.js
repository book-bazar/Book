const { getSupabaseAdmin } = require('../config/supabase');
const { sendError, sendSuccess } = require('../utils/response');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const normalizeNumber = (value, fieldName, { integer = true } = {}) => {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 1 || (integer && !Number.isInteger(number))) {
    throw new Error(`${fieldName} must be a positive ${integer ? 'integer' : 'number'}`);
  }
  return number;
};

const serializeProgress = (record) => {
  const bookId = String(record.book_id ?? record.bookId ?? '');
  return {
    id: bookId,
    bookId,
    userId: String(record.user_id ?? record.userId ?? ''),
    startedAt: record.started_at ?? record.startedAt ?? null,
    progress: Math.min(100, Math.max(0, Number(record.progress) || 0)),
    page: record.page || null,
    totalPages: record.total_pages ?? record.totalPages ?? null,
    cfi: record.cfi || '',
    chapter: record.chapter || null,
    sectionCount: record.section_count ?? record.sectionCount ?? null,
    completed: Boolean(record.completed),
    lastReadAt: record.last_read_at ?? record.lastReadAt ?? null,
    positionUpdatedAt: record.position_updated_at ?? record.positionUpdatedAt ?? null,
    createdAt: record.created_at ?? record.createdAt ?? null,
    updatedAt: record.updated_at ?? record.updatedAt ?? null,
  };
};

const getReadingProgress = async (req, res) => {
  try {
    const userId = String(req.user?.id || req.user?._id || '');
    const supabase = getSupabaseAdmin();
    const { data: records, error } = await supabase
      .from('book_views')
      .select('*')
      .eq('user_id', userId)
      .not('started_at', 'is', null)
      .order('last_read_at', { ascending: false, nullsFirst: false })
      .order('position_updated_at', { ascending: false, nullsFirst: false })
      .order('started_at', { ascending: false });

    if (error) throw error;

    return sendSuccess(res, 200, 'Reading progress fetched successfully', (records || []).map(serializeProgress));
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const saveReadingProgress = async (req, res) => {
  const userId = req.user?.id || req.user?._id;
  const bookId = String(req.params.id || '').trim();
  if (!userId) return sendError(res, 401, 'Unauthorized: user not found');
  if (!bookId) return sendError(res, 400, 'Book ID is required');

  try {
    const supabase = getSupabaseAdmin();
    const bookQuery = supabase.from('books').select('id, book_id');
    const { data: book, error: bookErr } = UUID_REGEX.test(bookId)
      ? await bookQuery.or(`id.eq.${bookId},book_id.eq.${bookId}`).maybeSingle()
      : await bookQuery.eq('book_id', bookId).maybeSingle();

    if (bookErr) throw bookErr;
    if (!book) return sendError(res, 404, 'Book not found');
    const normalizedBookId = String(book.id);

    const requestedProgress = Number(req.body?.progress);
    if (!Number.isFinite(requestedProgress) || requestedProgress < 0 || requestedProgress > 100) {
      return sendError(res, 400, 'Progress must be a number between 0 and 100');
    }

    const page = normalizeNumber(req.body?.page, 'page');
    const totalPages = normalizeNumber(req.body?.totalPages, 'totalPages');
    const chapter = normalizeNumber(req.body?.chapter, 'chapter');
    const sectionCount = normalizeNumber(req.body?.sectionCount, 'sectionCount');
    const cfi = req.body?.cfi === undefined ? '' : req.body.cfi;
    if (typeof cfi !== 'string' || cfi.length > 4096) {
      return sendError(res, 400, 'CFI must be a string no longer than 4096 characters');
    }
    if (req.body?.completed !== undefined && typeof req.body.completed !== 'boolean') {
      return sendError(res, 400, 'completed must be a boolean');
    }
    if (totalPages !== null && page !== null && page > totalPages) {
      return sendError(res, 400, 'page cannot be greater than totalPages');
    }
    if ((totalPages === null) !== (page === null)) {
      return sendError(res, 400, 'page and totalPages must be provided together');
    }

    const positionProgress = totalPages !== null
      ? (totalPages > 1 ? ((page - 1) / (totalPages - 1)) * 100 : 0)
      : requestedProgress;
    const completed = Boolean(
      req.body?.completed &&
      positionProgress >= 100 &&
      (totalPages === null || (page !== null && page === totalPages))
    );
    const progress = completed ? 100 : Math.min(99.9, positionProgress);
    const positionUpdatedAt = req.body?.positionUpdatedAt
      ? new Date(req.body.positionUpdatedAt)
      : new Date();
    if (Number.isNaN(positionUpdatedAt.getTime())) {
      return sendError(res, 400, 'positionUpdatedAt must be a valid date');
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('book_views')
      .select('*')
      .eq('book_id', normalizedBookId)
      .eq('user_id', String(userId))
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    if (
      existing?.position_updated_at &&
      new Date(existing.position_updated_at).getTime() > positionUpdatedAt.getTime()
    ) {
      return sendSuccess(res, 200, 'Reading progress saved successfully', serializeProgress(existing));
    }

    const nowIso = new Date().toISOString();
    const upsertPayload = {
      book_id: normalizedBookId,
      user_id: String(userId),
      started_at: existing?.started_at || nowIso,
      progress,
      page,
      total_pages: totalPages,
      cfi,
      chapter,
      section_count: sectionCount,
      completed,
      last_read_at: nowIso,
      position_updated_at: positionUpdatedAt.toISOString(),
    };

    const { data: record, error: upsertErr } = await supabase
      .from('book_views')
      .upsert(upsertPayload, { onConflict: 'book_id,user_id' })
      .select('*')
      .single();

    if (upsertErr) throw upsertErr;

    return sendSuccess(res, 200, 'Reading progress saved successfully', serializeProgress(record));
  } catch (error) {
    if (
      error.message?.startsWith('page ') ||
      error.message?.startsWith('totalPages ') ||
      error.message?.startsWith('chapter ') ||
      error.message?.startsWith('sectionCount ')
    ) {
      return sendError(res, 400, error.message);
    }
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getReadingProgress,
  saveReadingProgress,
  serializeProgress,
};
