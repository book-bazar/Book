import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://fmojdwtqcdltgyxaogvn.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_E8rsddi_-jiOrVGm-_o6Rg_Ye_aQcxz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function normalizeAuthor(row) {
  if (!row) return null;
  const rawPublisherName = String(row.publisher_name || row.publisherName || '').trim();
  const rawPublisherVendorId = String(row.publisher_vendor_id || row.publisherVendorId || '').trim();
  const rawPublisherType = String(row.publisher_type || row.publisherType || '').trim();
  const isVendorPublisher = rawPublisherType.toLowerCase() === 'vendor' || Boolean(rawPublisherVendorId);
  return {
    ...row,
    _id: row.id,
    id: row.id,
    authUserId: row.auth_user_id || '',
    authorId: row.author_id || '',
    penName: row.pen_name || '',
    profilePhoto: row.profile_photo || '',
    profilePhotoPath: row.profile_photo_path || '',
    publishedBooks: row.published_books ?? 0,
    publisherType: rawPublisherType || (isVendorPublisher ? 'vendor' : 'bookbazar'),
    publisherVendorId: rawPublisherVendorId,
    publisherName: rawPublisherName || (isVendorPublisher ? '' : 'BookBazar'),
    publisher_name: rawPublisherName || (isVendorPublisher ? '' : 'BookBazar'),
    publisher_vendor_id: rawPublisherVendorId,
    rejectionReason: row.rejection_reason || '',
  };
}

const isPlaceholderPublisherName = (name) => {
  const clean = String(name || '').trim().toLowerCase();
  return !clean || clean === 'bookbazar';
};

async function enrichAuthorWithVendorName(author) {
  if (!author) return null;
  const vendorId = String(author.publisher_vendor_id || author.publisherVendorId || '').trim();
  const currentName = String(author.publisher_name || author.publisherName || '').trim();

  if (vendorId && isPlaceholderPublisherName(currentName)) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(vendorId);
    const { data: vendorRow } = isUuid
      ? await supabase.from('vendors').select('id, vendor_id, store_name, owner_name').eq('id', vendorId).maybeSingle()
      : await supabase.from('vendors').select('id, vendor_id, store_name, owner_name').eq('vendor_id', vendorId).maybeSingle();

    const resolvedName = String(vendorRow?.store_name || vendorRow?.owner_name || '').trim();
    if (resolvedName) {
      return {
        ...author,
        publisherType: author.publisherType || 'vendor',
        publisher_type: author.publisher_type || 'vendor',
        publisherVendorId: vendorId,
        publisher_vendor_id: vendorId,
        publisherName: resolvedName,
        publisher_name: resolvedName,
      };
    }
  }

  return author;
}

export async function fetchAuthorProfile(authUser) {
  if (!authUser) return null;
  const { data: byUid, error: uidError } = await supabase
    .from('authors')
    .select('*')
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (uidError) throw uidError;
  if (byUid) return enrichAuthorWithVendorName(normalizeAuthor(byUid));

  if (authUser.email) {
    const { data: byEmail, error: emailError } = await supabase
      .from('authors')
      .select('*')
      .ilike('email', authUser.email.trim())
      .maybeSingle();

    if (emailError) throw emailError;
    if (byEmail) return enrichAuthorWithVendorName(normalizeAuthor(byEmail));
  }

  return null;
}
