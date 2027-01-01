const { getSupabaseAdmin } = require('../config/supabase');

const ACCOUNT_ID_CONFIG = {
  vendor: { prefix: 'BB-V', field: 'vendorId', column: 'vendor_id', table: 'vendors', padLength: 2 },
  author: { prefix: 'BBA', field: 'authorId', column: 'author_id', table: 'authors', padLength: 1 },
  customer: { prefix: 'BB-CU', field: 'customerId', column: 'customer_id', table: 'users', padLength: 2 },
};

const formatAccountId = (type, sequence) => {
  const config = ACCOUNT_ID_CONFIG[type];
  if (!config) throw new Error(`Unknown account ID type: ${type}`);
  return `${config.prefix}${String(sequence).padStart(config.padLength ?? 2, '0')}`;
};

const getAccountIdSources = (typeOrModel, maybeType) => {
  const type = typeof typeOrModel === 'string' ? typeOrModel : maybeType;
  const config = ACCOUNT_ID_CONFIG[type];
  if (!config) throw new Error(`Unknown account ID type: ${type}`);
  const sources = [{ table: config.table, column: config.column }];
  if (type === 'author') {
    sources.push({ table: 'users', column: 'author_id', filter: { role: 'author' } });
  }
  return sources;
};

const getHighestAccountSequence = async (typeOrModel, maybeType) => {
  const type = typeof typeOrModel === 'string' ? typeOrModel : maybeType;
  const config = ACCOUNT_ID_CONFIG[type];
  if (!config) throw new Error(`Unknown account ID type: ${type}`);

  const supabase = getSupabaseAdmin();
  const escapedPrefix = config.prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escapedPrefix}(\\d+)$`);

  const sequenceResults = await Promise.all(
    getAccountIdSources(type).map(async (source) => {
      let query = supabase.from(source.table).select(source.column).not(source.column, 'is', null);
      if (source.filter?.role) {
        query = query.eq('role', source.filter.role);
      }
      const { data, error } = await query;
      if (error || !data) return 0;
      return data.reduce((maxSeq, row) => {
        const match = pattern.exec(row[source.column] || '');
        if (!match) return maxSeq;
        const seq = Number.parseInt(match[1], 10);
        return Number.isFinite(seq) ? Math.max(maxSeq, seq) : maxSeq;
      }, 0);
    })
  );

  return Math.max(0, ...sequenceResults);
};

const generateNextAccountId = async (typeOrModel, maybeType) => {
  const type = typeof typeOrModel === 'string' ? typeOrModel : maybeType;
  const config = ACCOUNT_ID_CONFIG[type];
  if (!config) throw new Error(`Unknown account ID type: ${type}`);

  const supabase = getSupabaseAdmin();
  const escapedPrefix = config.prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escapedPrefix}(\\d+)$`);

  const highestSeq = await getHighestAccountSequence(type);
  const { data, error } = await supabase.rpc('next_formatted_id', {
    p_counter_name: type,
    p_prefix: config.prefix,
    p_pad_length: config.padLength ?? 2,
  });

  if (data) {
    const match = pattern.exec(data);
    const seq = match ? Number.parseInt(match[1], 10) : NaN;
    if (Number.isFinite(seq) && seq > highestSeq) {
      return data;
    }
  }

  if (error && !Number.isFinite(highestSeq)) {
    throw new Error(`Unable to allocate a unique ${type} ID.${error?.message ? ` ${error.message}` : ''}`);
  }

  return formatAccountId(type, highestSeq + 1);
};

const addAccountIdHook = () => {
  // No-op in Supabase: account IDs are generated via generateNextAccountId / next_formatted_id RPC.
};

const createMissingIdFilter = (field) => ({
  column: field,
  isNullOrEmpty: true,
});

const ensureAccountIds = async (typeOrModel, maybeType) => {
  const type = typeof typeOrModel === 'string' ? typeOrModel : maybeType;
  const config = ACCOUNT_ID_CONFIG[type];
  if (!config) throw new Error(`Unknown account ID type: ${type}`);

  const supabase = getSupabaseAdmin();
  let query = supabase
    .from(config.table)
    .select(`id, ${config.column}`)
    .or(`${config.column}.is.null,${config.column}.eq.`)
    .order('created_at', { ascending: true });

  if (type === 'customer') {
    query = query.eq('role', 'customer');
  }

  const { data: rows, error } = await query;
  if (error) throw new Error(error.message);
  if (!rows || !rows.length) return 0;

  let assignedCount = 0;
  for (const row of rows) {
    const readableId = await generateNextAccountId(type);
    const { error: updateError } = await supabase
      .from(config.table)
      .update({ [config.column]: readableId })
      .eq('id', row.id);
    if (!updateError) assignedCount += 1;
  }
  return assignedCount;
};

const auditDuplicateAccountIds = async (typeOrModel, maybeType) => {
  const type = typeof typeOrModel === 'string' ? typeOrModel : maybeType;
  const config = ACCOUNT_ID_CONFIG[type];
  if (!config) throw new Error(`Unknown account ID type: ${type}`);

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from(config.table)
    .select(config.column)
    .not(config.column, 'is', null)
    .neq(config.column, '');

  if (error) throw new Error(error.message);

  const counts = new Map();
  for (const row of data || []) {
    const val = row[config.column];
    counts.set(val, (counts.get(val) || 0) + 1);
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([_id, count]) => ({ _id, count }));
};

module.exports = {
  ACCOUNT_ID_CONFIG,
  formatAccountId,
  getAccountIdSources,
  getHighestAccountSequence,
  generateNextAccountId,
  addAccountIdHook,
  createMissingIdFilter,
  ensureAccountIds,
  auditDuplicateAccountIds,
};
