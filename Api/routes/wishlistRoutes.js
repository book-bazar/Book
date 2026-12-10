const express = require('express');
const { getWishlist, addToWishlist, removeFromWishlist, toggleWishlist } = require('../controllers/wishlistController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, getWishlist);
router.post('/add', protect, addToWishlist);
router.post('/toggle', protect, toggleWishlist);
router.delete('/remove/:bookId', protect, removeFromWishlist);

module.exports = router;
