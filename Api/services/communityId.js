const { getSupabaseAdmin } = require('../config/supabase');

const COMMUNITY_ID_PREFIX = 'BB-BC';
const COMMUNITY_COUNTER_KEY = 'community';

const formatCommunityId = sequence => (
  `${COMMUNITY_ID_PREFIX}${String(sequence).padStart(2, '0')}`
);

const getHighestCommunitySequence = async () => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('communities')
    .select('community_id')
    .like('community_id', `${COMMUNITY_ID_PREFIX}%`);
  if (error) throw new Error(error.message);

  let maxSequence = 0;
  for (const row of data || []) {
    const match = String(row.community_id || '').match(/^BB-BC(\d+)$/);
    if (match) {
      const seq = Number(match[1]);
      if (Number.isInteger(seq) && seq > maxSequence) {
        maxSequence = seq;
      }
    }
  }
  return maxSequence;
};

const synchronizeCommunityCounter = async () => {
  const supabase = getSupabaseAdmin();
  const highestSequence = await getHighestCommunitySequence();
  const { data: existing, error: fetchError } = await supabase
    .from('id_counters')
    .select('sequence')
    .eq('name', COMMUNITY_COUNTER_KEY)
    .maybeSingle();
  if (fetchError) throw new Error(fetchError.message);

  const nextSeq = Math.max(Number(existing?.sequence || 0), highestSequence);
  const { error } = await supabase
    .from('id_counters')
    .upsert({ name: COMMUNITY_COUNTER_KEY, sequence: nextSeq }, { onConflict: 'name' });
  if (error) throw new Error(error.message);
  return nextSeq;
};

const generateNextCommunityId = async () => {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('next_formatted_id', {
    p_counter_name: COMMUNITY_COUNTER_KEY,
    p_prefix: COMMUNITY_ID_PREFIX,
    p_pad_length: 2,
  });
  if (error || !data) {
    throw new Error(error?.message || 'Unable to allocate a unique Community ID.');
  }
  return data;
};

const ensureCommunityIds = async () => {
  const supabase = getSupabaseAdmin();
  const { data: missing, error } = await supabase
    .from('communities')
    .select('id')
    .or('community_id.is.null,community_id.eq.')
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  if (!missing || missing.length === 0) return 0;

  await synchronizeCommunityCounter();
  let assignedCount = 0;
  for (const row of missing) {
    const communityId = await generateNextCommunityId();
    const { error: updateError } = await supabase
      .from('communities')
      .update({ community_id: communityId })
      .eq('id', row.id)
      .or('community_id.is.null,community_id.eq.');
    if (!updateError) assignedCount += 1;
  }
  return assignedCount;
};

module.exports = {
  COMMUNITY_ID_PREFIX,
  COMMUNITY_COUNTER_KEY,
  formatCommunityId,
  getHighestCommunitySequence,
  synchronizeCommunityCounter,
  generateNextCommunityId,
  ensureCommunityIds,
};
