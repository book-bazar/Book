const { getSupabaseAdmin } = require('../config/supabase');

const BOOK_ID_PREFIX = 'BB-B';
const BOOK_COUNTER_KEY = 'book';

const formatBookId = (sequence) => `${BOOK_ID_PREFIX}${String(sequence).padStart(2, '0')}`;

const getHighestBookSequence = async () => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('books')
    .select('book_id')
    .like('book_id', `${BOOK_ID_PREFIX}%`);

  if (error) throw error;

  let maxSequence = 0;
  for (const row of data || []) {
    const val = String(row.book_id || '');
    if (/^BB-B\d+$/.test(val)) {
      const seq = Number.parseInt(val.slice(BOOK_ID_PREFIX.length), 10);
      if (Number.isFinite(seq) && seq > maxSequence) {
        maxSequence = seq;
      }
    }
  }
  return maxSequence;
};

const synchronizeBookIdCounter = async () => {
  const supabase = getSupabaseAdmin();
  const existingSequence = await getHighestBookSequence();

  const { data: current } = await supabase
    .from('id_counters')
    .select('sequence')
    .eq('name', BOOK_COUNTER_KEY)
    .maybeSingle();

  const nextVal = Math.max(Number(current?.sequence || 0), existingSequence);
  const { error } = await supabase
    .from('id_counters')
    .upsert({ name: BOOK_COUNTER_KEY, sequence: nextVal }, { onConflict: 'name' });

  if (error) throw error;
};

const generateNextBookId = async () => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('next_formatted_id', {
    p_counter_name: BOOK_COUNTER_KEY,
    p_prefix: BOOK_ID_PREFIX,
    p_pad_length: 2,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Unable to allocate a unique Book ID.');
  }

  return data;
};

const ensureBookIds = async () => {
  const supabase = getSupabaseAdmin();
  const { data: missingBooks, error } = await supabase
    .from('books')
    .select('id')
    .or('book_id.is.null,book_id.eq.')
    .order('approved', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!missingBooks || missingBooks.length === 0) return 0;

  await synchronizeBookIdCounter();
  let assignedCount = 0;

  for (const book of missingBooks) {
    const bookId = await generateNextBookId();
    const { error: updateError } = await supabase
      .from('books')
      .update({ book_id: bookId })
      .eq('id', book.id)
      .or('book_id.is.null,book_id.eq.');

    if (!updateError) {
      assignedCount += 1;
    }
  }

  return assignedCount;
};

module.exports = {
  BOOK_ID_PREFIX,
  BOOK_COUNTER_KEY,
  formatBookId,
  getHighestBookSequence,
  synchronizeBookIdCounter,
  generateNextBookId,
  ensureBookIds,
};
