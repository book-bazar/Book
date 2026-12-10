const express = require('express');
const { getBanners, getDiscountDetails } = require('../controllers/bannerController');

const router = express.Router();

router.get('/', getBanners);
router.get('/discounts', getDiscountDetails);

module.exports = router;
