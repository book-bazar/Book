const test = require('node:test');
const assert = require('node:assert/strict');
const { createBookSignedUrl, getBookAssetTarget } = require('../services/supabaseStorage');

test('back-cover image types use the dedicated bucket and safe names', () => {
  const previousBucket = process.env.SUPABASE_BACKCOVER_BUCKET;
  process.env.SUPABASE_BACKCOVER_BUCKET = 'book-backcovers';

  try {
    for (const [contentType, extension] of [
      ['image/jpeg', '.jpg'],
      ['image/png', '.png'],
      ['image/webp', '.webp'],
    ]) {
      assert.deepEqual(
        getBookAssetTarget('book-123', 'backCover', contentType),
        {
          bucket: 'book-backcovers',
          filename: `backcover${extension}`,
          storagePath: `book-123/backcover${extension}`,
        }
      );
    }
  } finally {
    if (previousBucket === undefined) delete process.env.SUPABASE_BACKCOVER_BUCKET;
    else process.env.SUPABASE_BACKCOVER_BUCKET = previousBucket;
  }
});

test('back-cover upload target rejects non-image MIME types', () => {
  assert.throws(
    () => getBookAssetTarget('book-123', 'backCover', 'application/pdf'),
    /Unsupported file type/
  );
});

test('back-cover replacements get unique names without changing other bucket paths', () => {
  const replacement = getBookAssetTarget('book-123', 'backCover', 'image/jpeg', true);
  assert.equal(replacement.bucket, 'book-backcovers');
  assert.match(replacement.storagePath, /^book-123\/backcover-[0-9a-f-]+\.jpg$/i);

  assert.deepEqual(getBookAssetTarget('book-123', 'cover', 'image/jpeg'), {
    bucket: 'book-covers',
    filename: 'cover.jpg',
    storagePath: 'book-123/cover.jpg',
  });
  assert.deepEqual(getBookAssetTarget('book-123', 'book', 'application/pdf'), {
    bucket: 'book-pdfs',
    filename: 'book.pdf',
    storagePath: 'book-123/book.pdf',
  });
  assert.deepEqual(getBookAssetTarget('book-123', 'book', 'application/epub+zip'), {
    bucket: 'book-pdfs',
    filename: 'book.epub',
    storagePath: 'book-123/book.epub',
  });
});

test('signed book URLs use the service-role JWT for Storage authorization', async () => {
  const previousEnvironment = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  const originalFetch = global.fetch;
  let requestHeaders;
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'legacy-service-role-jwt';
  global.fetch = async (_url, options) => {
    requestHeaders = new Headers(options.headers);
    return new Response(JSON.stringify({ signedURL: '/object/sign/book-pdfs/book.pdf?token=temporary' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const signedUrl = await createBookSignedUrl('book-123/book.pdf');
    assert.equal(requestHeaders.get('apikey'), 'sb_secret_test');
    assert.equal(requestHeaders.get('authorization'), 'Bearer legacy-service-role-jwt');
    assert.match(signedUrl, /\/object\/sign\/book-pdfs\/book\.pdf\?token=temporary$/);
  } finally {
    global.fetch = originalFetch;
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
