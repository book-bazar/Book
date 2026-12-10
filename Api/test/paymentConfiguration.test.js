const assert = require('node:assert/strict');
const test = require('node:test');
const {
  createRazorpayOrder,
  getRazorpayKey,
  verifyRazorpayPayment,
} = require('../controllers/paymentController');

const originalKeyId = process.env.RAZORPAY_KEY_ID;
const originalKeySecret = process.env.RAZORPAY_KEY_SECRET;

test('payment routes report missing Razorpay credentials without preventing API startup', async () => {
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;

  const createResponse = createMockResponse();
  await createRazorpayOrder({
    body: { amount: 100 },
  }, createResponse);

  const verifyResponse = createMockResponse();
  await verifyRazorpayPayment({
    body: {
      razorpay_order_id: 'order_test',
      razorpay_payment_id: 'payment_test',
      razorpay_signature: 'signature_test',
    },
  }, verifyResponse);

  const keyResponse = createMockResponse();
  await getRazorpayKey({}, keyResponse);

  for (const response of [createResponse, verifyResponse, keyResponse]) {
    assert.equal(response.statusCode, 503);
    assert.match(response.body.message, /Razorpay is not configured/);
  }
});

const createMockResponse = () => ({
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test.after(() => {
  if (originalKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
  else process.env.RAZORPAY_KEY_ID = originalKeyId;

  if (originalKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
  else process.env.RAZORPAY_KEY_SECRET = originalKeySecret;
});
