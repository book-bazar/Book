const express = require('express');
const { createOrder, getOrders, getOrderById } = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, authorize('customer'), createOrder);
router.get('/', protect, authorize('customer', 'admin'), getOrders);
router.get('/:id', protect, authorize('customer', 'admin'), getOrderById);

module.exports = router;
