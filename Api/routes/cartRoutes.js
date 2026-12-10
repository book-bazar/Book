const express = require('express');
const { addToCart, getCart, updateCartItem, deleteCartItem, clearCart } = require('../controllers/cartController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, authorize('customer'), getCart);
router.post('/add', protect, authorize('customer'), addToCart);
router.put('/update/:itemId', protect, authorize('customer'), updateCartItem);
router.delete('/remove/:itemId', protect, authorize('customer'), deleteCartItem);
router.delete('/clear', protect, authorize('customer'), clearCart);

module.exports = router;
