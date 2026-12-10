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
    publisherType: row.publisher_type || 'bookbazar',
    publisherVendorId: row.publisher_vendor_id || '',
    publisherName: row.publisher_name || 'BookBazar',
    rejectionReason: row.rejection_reason || '',
  };
}

export async function fetchAuthorProfile(authUser) {
  if (!authUser) return null;
  const { data: byUid, error: uidError } = await supabase
    .from('authors')
    .select('*')
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (uidError) throw uidError;
  if (byUid) return normalizeAuthor(byUid);

  if (authUser.email) {
    const { data: byEmail, error: emailError } = await supabase
      .from('authors')
      .select('*')
      .ilike('email', authUser.email.trim())
      .maybeSingle();

    if (emailError) throw emailError;
    if (byEmail) return normalizeAuthor(byEmail);
  }

  return null;
}
