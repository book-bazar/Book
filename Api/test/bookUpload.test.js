const test = require('node:test');
const assert = require('node:assert/strict');
const { getUploadValidationError } = require('../controllers/bookController');

const validateBookFile = (originalname, mimetype) => getUploadValidationError({
  files: { book: [{ originalname, mimetype }] },
});

test('book uploads accept PDF and EPUB extensions with their standard MIME types', () => {
  assert.equal(validateBookFile('book.pdf', 'application/pdf'), null);
  assert.equal(validateBookFile('book.epub', 'application/epub+zip'), null);
});

test('EPUB extension is accepted when the browser sends an unexpected MIME type', () => {
  assert.equal(validateBookFile('book.epub', 'application/octet-stream'), null);
  assert.equal(validateBookFile('book.EPUB', 'application/octet-stream'), null);
});

test('book uploads reject extensions other than PDF and EPUB', () => {
  assert.equal(
    validateBookFile('book.txt', 'application/epub+zip'),
    'Book file must be a PDF or EPUB.'
  );
});