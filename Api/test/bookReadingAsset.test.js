const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getPreferredReadingFile,
  getReadingFileType,
  getStoredBookAsset,
} = require('../controllers/bookController');

test('the primary EPUB book file wins over a PDF preview', () => {
  const epub = { fieldname: 'book', type: 'book', originalName: 'shri.epub' };
  const preview = { fieldname: 'preview', type: 'preview', originalName: 'shri-preview.pdf' };

  assert.equal(getPreferredReadingFile([preview, epub]), epub);
  assert.equal(getReadingFileType(epub), 'epub');
});

test('EPUB file type is detected from MIME type and signed URL paths', () => {
  assert.equal(getReadingFileType({ mimetype: 'application/epub+zip' }), 'epub');
  assert.equal(getReadingFileType(null, 'https://storage.example/books/shri.epub?token=hidden'), 'epub');
});

test('the canonical book asset is selected instead of an earlier preview asset', () => {
  const bookAsset = { storagePath: 'book-17/book.epub', mimetype: 'application/epub+zip' };
  const preview = { storagePath: 'book-17/preview.pdf', type: 'preview' };

  assert.equal(getStoredBookAsset({ preview, book: bookAsset }, [preview, bookAsset]), bookAsset);
});

test('PDF file type is still detected from MIME type and extension', () => {
  assert.equal(getReadingFileType({ mimetype: 'application/pdf' }), 'pdf');
  assert.equal(getReadingFileType({ originalname: 'shri.PDF' }), 'pdf');
});