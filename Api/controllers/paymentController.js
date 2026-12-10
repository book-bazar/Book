const Razorpay = require('razorpay');
const crypto = require('crypto');
const { sendSuccess, sendError } = require('../utils/response');
const { activateSubscription, subscriptionPlans } = require('./subscriptionController');

const getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  return keyId && keySecret
    ? new Razorpay({ key_id: keyId, key_secret: keySecret })
    : null;
};

const sendRazorpayNotConfigured = res => sendError(
  res,
  503,
  'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Api/.env.'
);

/**
 * POST /api/payments/order
 * Body: { amount: number (in rupees), currency?: string, receipt?: string }
 * Creates a Razorpay order. Returns { orderId, amount, currency, key }
 */
const createRazorpayOrder = async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;

    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      return sendError(res, 400, 'A valid amount (in rupees) is required');
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) return sendRazorpayNotConfigured(res);

    const options = {
      amount: Math.round(Number(amount) * 100), // Razorpay expects paise
      currency,
      receipt: receipt || `rcpt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    return sendSuccess(res, 201, 'Razorpay order created', {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('❌ Razorpay order creation failed:', error);
    return sendError(res, 500, error?.error?.description || error.message || 'Failed to create payment order');
  }
};

/**
 * POST /api/payments/verify
 * Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 * Verifies the payment signature from Razorpay webhook / SDK callback.
 */
const verifyRazorpayPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const subscriptionDetails = req.body.subscription;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return sendError(res, 400, 'razorpay_order_id, razorpay_payment_id and razorpay_signature are all required');
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) return sendRazorpayNotConfigured(res);

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return sendError(res, 400, 'Payment verification failed: invalid signature');
    }

    let subscription = null;
    if (subscriptionDetails) {
      const plan = subscriptionPlans.find(item => item.id === subscriptionDetails.planId);
      if (!plan) {
        return sendError(res, 400, 'A valid subscription plan is required');
      }

      const razorpayOrder = await razorpay.orders.fetch(razorpay_order_id);
      if (
        razorpayOrder.currency !== 'INR' ||
        Number(razorpayOrder.amount) !== Math.round(plan.price * 100)
      ) {
        return sendError(res, 400, 'The payment amount does not match the selected subscription plan');
      }

      subscription = await activateSubscription({
        userId: req.user.id,
        planId: plan.id,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
      });
    }

    return sendSuccess(res, 200, 'Payment verified successfully', {
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      status: 'paid',
      ...(subscription ? { subscription } : {}),
    });
  } catch (error) {
    console.error('❌ Razorpay verification error:', error);
    return sendError(res, 500, error.message || 'Payment verification failed');
  }
};

/**
 * GET /api/payments/key
 * Returns the Razorpay publishable key for use in the app.
 */
const getRazorpayKey = async (req, res) => {
  try {
    if (!process.env.RAZORPAY_KEY_ID) return sendRazorpayNotConfigured(res);
    return sendSuccess(res, 200, 'Razorpay key fetched', {
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const paymentIntents = [];

const createPaymentIntent = async (req, res) => {
  try {
    const { amount, currency = 'INR', method = 'UPI' } = req.body;

    if (!amount) {
      return sendError(res, 400, 'Amount is required');
    }

    const intent = {
      id: `pay-${Date.now()}`,
      amount: Number(amount),
      currency,
      method,
      status: 'pending',
    };

    paymentIntents.push(intent);
    return sendSuccess(res, 201, 'Payment intent created successfully', intent);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const confirmPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const payment = paymentIntents.find(item => item.id === paymentId);

    if (!payment) {
      return sendError(res, 404, 'Payment not found');
    }

    payment.status = 'paid';
    return sendSuccess(res, 200, 'Payment confirmed successfully', payment);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};


module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
  getRazorpayKey,
  paymentIntents,
  createPaymentIntent,
  confirmPayment,
};
