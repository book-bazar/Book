const express = require('express');
const {
  registerVendor,
  loginVendor,
  updateVendorProfile,
  updateVendorProfilePhoto,
  getAllVendors,
  approveVendor,
  rejectVendor,
  getVendorById,
} = require('../controllers/vendorController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadProfilePhoto } = require('../middleware/profilePhotoUpload');

const router = express.Router();

// Public
router.post('/register', registerVendor);
router.post('/login',    loginVendor);
router.patch('/profile', protect, authorize('vendor'), updateVendorProfile);
router.post('/profile/photo', protect, authorize('vendor'), uploadProfilePhoto, updateVendorProfilePhoto);

// Admin only
router.get('/all',              protect, authorize('admin'), getAllVendors);
router.patch('/:id/approve',    protect, authorize('admin'), approveVendor);
router.patch('/:id/reject',     protect, authorize('admin'), rejectVendor);

// General
router.get('/:id', getVendorById);

module.exports = router;
