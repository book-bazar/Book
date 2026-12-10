const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

let supabaseClient;

const getSupabase = () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    throw new Error('Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.');
  }

  if (!supabaseClient) {
    const apiKey = process.env.SUPABASE_SECRET_KEY;
    const storageAuthorizationKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (apiKey.startsWith('sb_secret_') && !storageAuthorizationKey) {
      throw new Error('Set SUPABASE_SERVICE_ROLE_KEY to the project legacy service_role JWT when using an sb_secret_ API key.');
    }

    supabaseClient = createClient(
      process.env.SUPABASE_URL,
      apiKey,
      {
        global: {
          headers: storageAuthorizationKey
            ? { Authorization: `Bearer ${storageAuthorizationKey}` }
            : {},
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    );
  }

  return supabaseClient;
};

const BOOK_BUCKET = () => process.env.SUPABASE_BOOK_BUCKET || 'book-pdfs';
const COVER_BUCKET = () => process.env.SUPABASE_COVER_BUCKET || 'book-covers';
const BACKCOVER_BUCKET = () => process.env.SUPABASE_BACKCOVER_BUCKET || 'book-backcovers';
const PROFILE_PHOTO_BUCKET = COVER_BUCKET;

const getBookAssetTarget = (bookId, kind, contentType, replacing = false) => {
  const extensionByMimeType = {
    'application/pdf': '.pdf',
    'application/epub+zip': '.epub',
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const extension = extensionByMimeType[contentType];
  const allowedMimeTypes = kind === 'book'
    ? ['application/pdf', 'application/epub+zip']
    : ['image/jpeg', 'image/png', 'image/webp'];
  if (!extension || !allowedMimeTypes.includes(contentType)) {
    throw new Error(`Unsupported file type: ${contentType || 'unknown'}`);
  }

  const isBackCover = kind === 'backCover';
  const isCover = kind === 'cover' || isBackCover;
  const bucket = isBackCover
    ? BACKCOVER_BUCKET()
    : isCover
      ? COVER_BUCKET()
      : BOOK_BUCKET();
  const fileBaseName = isBackCover ? 'backcover' : kind;
  const suffix = replacing ? `-${crypto.randomUUID()}` : '';
  const filename = `${fileBaseName}${suffix}${extension}`;

  return { bucket, filename, storagePath: `${bookId}/${filename}` };
};

const uploadStorageFile = async (bucket, storagePath, fileBuffer, contentType) => {
  const { data, error } = await getSupabase()
    .storage
    .from(bucket)
    .upload(storagePath, fileBuffer, { contentType, upsert: false });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  return data;
};

const removeStorageFile = async (bucket, storagePath) => {
  const { error } = await getSupabase().storage.from(bucket).remove([storagePath]);
  if (error) {
    throw new Error(`Supabase file cleanup failed: ${error.message}`);
  }
};

const createBookSignedUrl = async (storagePath) => {
  const configuredExpiry = Number(process.env.SUPABASE_SIGNED_URL_EXPIRES || 3600);
  const expiresIn = Number.isFinite(configuredExpiry) && configuredExpiry > 0 ? configuredExpiry : 3600;
  const { data, error } = await getSupabase()
    .storage
    .from(BOOK_BUCKET())
    .createSignedUrl(storagePath, expiresIn);

  if (error) {
    throw new Error(`Unable to create a temporary book URL: ${error.message}`);
  }

  return data.signedUrl;
};

const getCoverPublicUrl = (storagePath) => {
  const { data } = getSupabase().storage.from(COVER_BUCKET()).getPublicUrl(storagePath);
  return data.publicUrl;
};

const getBackCoverPublicUrl = (storagePath) => {
  const { data } = getSupabase().storage.from(BACKCOVER_BUCKET()).getPublicUrl(storagePath);
  return data.publicUrl;
};

const uploadCommunityImage = async file => {
  const extensionByMimeType = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const extension = extensionByMimeType[file?.mimetype];
  if (!extension) {
    throw new Error('Community photo must be a JPEG, PNG, or WebP image.');
  }

  const storagePath = `communities/${crypto.randomUUID()}${extension}`;
  await uploadStorageFile(COVER_BUCKET(), storagePath, file.buffer, file.mimetype);
  return {
    bucket: COVER_BUCKET(),
    storagePath,
    url: getCoverPublicUrl(storagePath),
  };
};

const uploadProfilePhoto = async (accountId, role, file) => {
  const extensionByMimeType = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const extension = extensionByMimeType[file?.mimetype];
  if (!extension) {
    throw new Error('Profile photo must be a JPEG, PNG, or WebP image.');
  }

  const bucket = PROFILE_PHOTO_BUCKET();
  const storagePath = `profiles/${role}/${accountId}/${crypto.randomUUID()}${extension}`;
  await uploadStorageFile(bucket, storagePath, file.buffer, file.mimetype);
  return {
    bucket,
    storagePath,
    url: getCoverPublicUrl(storagePath),
  };
};

module.exports = {
  BACKCOVER_BUCKET,
  BOOK_BUCKET,
  COVER_BUCKET,
  PROFILE_PHOTO_BUCKET,
  createBookSignedUrl,
  getBackCoverPublicUrl,
  getBookAssetTarget,
  getCoverPublicUrl,
  removeStorageFile,
  uploadCommunityImage,
  uploadProfilePhoto,
  uploadStorageFile,
};
