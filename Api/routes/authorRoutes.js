const express = require('express');
const {
  registerAuthor,
  registerAuthorByVendor,
  loginAuthor,
  updateAuthorProfile,
  updateAuthorProfilePhoto,
  getAllAuthors,
  approveAuthor,
  rejectAuthor,
  getAuthorById,
  getAuthorByName,
  getAuthors,
} = require('../controllers/authorController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadProfilePhoto } = require('../middleware/profilePhotoUpload');

const router = express.Router();

// Public
router.post('/register', registerAuthor);
router.post('/vendor', protect, authorize('vendor'), registerAuthorByVendor);
router.post('/login',    loginAuthor);
router.patch('/profile', protect, authorize('author'), updateAuthorProfile);
router.post('/profile/photo', protect, authorize('author'), uploadProfilePhoto, updateAuthorProfilePhoto);

// Admin only
router.get('/all',             protect, authorize('admin'), getAllAuthors);
router.patch('/:id/approve',   protect, authorize('admin'), approveAuthor);
router.patch('/:id/reject',    protect, authorize('admin'), rejectAuthor);

// General
router.get('/',    getAuthors);
router.get('/by-name/:name', getAuthorByName);
router.get('/:id', getAuthorById);

module.exports = router;
