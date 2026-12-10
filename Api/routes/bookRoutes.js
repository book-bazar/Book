const express = require('express');
const {
  getBooks,
  getBookById,
  getBookReadingAsset,
  searchBooks,
  createBook,
  updateBook,
  updateBookStatus,
  recordBookView,
} = require('../controllers/bookController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadBookFiles, uploadFields } = require('../middleware/bookUpload');
const { getReadingProgress, saveReadingProgress } = require('../controllers/readingProgressController');

const router = express.Router();

router.get('/', getBooks);
router.get('/search', searchBooks);
router.get('/reading-progress', protect, authorize('customer'), getReadingProgress);
router.put('/:id/reading-progress', protect, authorize('customer'), saveReadingProgress);
router.post('/:id/view', protect, recordBookView);
router.get('/:id/read', protect, authorize('customer'), getBookReadingAsset);
router.get('/:id', getBookById);

router.post(
  '/',
  protect,
  authorize('author', 'admin'),
  uploadBookFiles.fields(uploadFields),
  createBook
);

router.put(
  '/:id',
  protect,
  authorize('author', 'admin'),
  uploadBookFiles.fields(uploadFields),
  updateBook
);

// Backward-compatible admin status endpoint.
router.patch(
  '/:id',
  protect,
  authorize('author', 'admin'),
  updateBookStatus
);

module.exports = router;
