const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');
const {
  createDiscountCode,
  getDiscountCodes,
  processScheduledDiscounts,
} = require('../controllers/discountCodeController');
const { getDiscountDetails } = require('../controllers/bannerController');
const DiscountCode = require('../models/DiscountCode');
const { getDiscountStatus } = require('../utils/discountStatus');

const response = () => ({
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

const createDiscount = (overrides = {}) => ({
  _id: 'discount-id',
  code: 'SAVE10',
  type: 'percentage',
  value: 10,
  minOrder: 0,
  startDate: new Date(Date.now() - 86_400_000),
  expiryDate: new Date(Date.now() + 86_400_000),
  status: 'active',
  ...overrides,
});

const withDiscounts = async (discounts, action) => {
  const originalReadyState = mongoose.connection.readyState;
  const originalFind = DiscountCode.find;
  mongoose.connection.readyState = 1;
  DiscountCode.find = () => ({ sort: async () => discounts });
  try {
    return await action();
  } finally {
    DiscountCode.find = originalFind;
    mongoose.connection.readyState = originalReadyState;
  }
};

test('a date-only expiry remains valid through the selected end date', () => {
  const discount = createDiscount({
    startDate: new Date('2026-01-01T00:00:00.000Z'),
    expiryDate: new Date('2026-10-31T00:00:00.000Z'),
  });

  assert.equal(getDiscountStatus(discount, new Date('2026-10-31T23:59:59.999Z')), 'active');
  assert.equal(getDiscountStatus(discount, new Date('2026-11-01T00:00:00.000Z')), 'expired');
});

test('discount status is derived from dates and scheduled activation', () => {
  const futureExpiry = new Date(Date.now() + 86_400_000);
  const scheduledAt = new Date(Date.now() + 60_000);
  assert.equal(getDiscountStatus(createDiscount({ status: 'expired', expiryDate: futureExpiry })), 'active');
  assert.equal(getDiscountStatus(createDiscount({ expiryDate: new Date(Date.now() - 86_400_000) })), 'expired');
  assert.equal(getDiscountStatus(createDiscount({ scheduledAt })), 'scheduled');
  assert.equal(getDiscountStatus(createDiscount({ scheduledAt }), new Date(scheduledAt.getTime() + 1)), 'active');
  assert.equal(getDiscountStatus(createDiscount({ status: 'inactive' })), 'inactive');
});

test('discounts without a stored start date do not get a moving default start time', () => {
  const discount = new DiscountCode({
    code: 'NOSTART',
    type: 'percentage',
    value: 10,
    expiryDate: new Date('2030-10-30T00:00:00.000Z'),
  });

  assert.equal(discount.startDate, null);
  assert.equal(getDiscountStatus(discount, new Date()), 'active');
});

test('admin discount endpoint returns status calculated from expiry dates', async () => {
  const now = new Date();
  const discounts = [
    createDiscount({ _id: 'active', code: 'ACTIVE', status: 'expired' }),
    createDiscount({ _id: 'expired', code: 'OLD', expiryDate: new Date(now.getTime() - 86_400_000) }),
    createDiscount({ _id: 'scheduled', code: 'LATER', scheduledAt: new Date(now.getTime() + 60_000) }),
  ];

  await withDiscounts(discounts, async () => {
    const res = response();
    await getDiscountCodes({}, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data.map(({ code, status }) => ({ code, status })), [
      { code: 'ACTIVE', status: 'active' },
      { code: 'OLD', status: 'expired' },
      { code: 'LATER', status: 'scheduled' },
    ]);
  });
});

test('scheduled discount uses the browser-provided timezone-aware timestamp', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originalCreate = DiscountCode.create;
  const scheduledAt = new Date('2030-10-30T09:30:00.000Z');
  mongoose.connection.readyState = 1;
  DiscountCode.create = async payload => ({ ...payload, _id: 'scheduled-discount-id' });

  try {
    const res = response();
    await createDiscountCode({
      body: {
        code: 'LATER15',
        type: 'percentage',
        value: 15,
        startDate: '2030-10-30',
        expiryDate: '2030-11-30',
        scheduledDate: '2030-10-30',
        scheduledTime: '03:00 PM',
        scheduledAt: scheduledAt.toISOString(),
        isScheduled: true,
        status: 'scheduled',
      },
    }, res);

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.data.scheduledAt, scheduledAt.toISOString());
    assert.equal(res.body.data.startDate, scheduledAt.toISOString());
    assert.equal(res.body.data.status, 'scheduled');
  } finally {
    DiscountCode.create = originalCreate;
    mongoose.connection.readyState = originalReadyState;
  }
});

test('scheduled discount worker activates due offers and expires past offers', async () => {
  const originalFind = DiscountCode.find;
  const originalUpdateOne = DiscountCode.updateOne;
  const now = new Date('2030-10-30T09:30:00.000Z');
  const scheduledDiscounts = [
    createDiscount({
      _id: 'due',
      status: 'scheduled',
      scheduledAt: new Date('2030-10-30T09:00:00.000Z'),
      expiryDate: new Date('2030-11-30T00:00:00.000Z'),
    }),
    createDiscount({
      _id: 'future',
      status: 'scheduled',
      scheduledAt: new Date('2030-10-30T10:00:00.000Z'),
      expiryDate: new Date('2030-11-30T00:00:00.000Z'),
    }),
    createDiscount({
      _id: 'expired',
      status: 'scheduled',
      scheduledAt: new Date('2030-10-01T09:00:00.000Z'),
      expiryDate: new Date('2030-10-15T00:00:00.000Z'),
    }),
  ];
  const updates = [];
  DiscountCode.find = async filter => {
    assert.deepEqual(filter, { status: 'scheduled' });
    return scheduledDiscounts;
  };
  DiscountCode.updateOne = async (filter, update) => {
    updates.push({ filter, update });
  };

  try {
    await processScheduledDiscounts(now);

    assert.deepEqual(updates.map(({ filter, update }) => ({
      id: filter._id,
      status: update.$set.status,
      isScheduled: update.$set.isScheduled,
    })), [
      { id: 'due', status: 'active', isScheduled: false },
      { id: 'expired', status: 'expired', isScheduled: false },
    ]);
  } finally {
    DiscountCode.find = originalFind;
    DiscountCode.updateOne = originalUpdateOne;
  }
});

test('public discounts endpoint excludes expired, scheduled, and inactive offers', async () => {
  const now = new Date();
  const discounts = [
    createDiscount({ _id: 'active', code: 'ACTIVE', status: 'expired' }),
    createDiscount({ _id: 'expired', code: 'OLD', expiryDate: new Date(now.getTime() - 86_400_000) }),
    createDiscount({ _id: 'scheduled', code: 'LATER', scheduledAt: new Date(now.getTime() + 60_000) }),
    createDiscount({ _id: 'inactive', code: 'OFF', status: 'inactive' }),
  ];

  await withDiscounts(discounts, async () => {
    const res = response();
    await getDiscountDetails({}, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.data.activeCodes.map(({ code }) => code), ['ACTIVE']);
  });
});

test('public discount banner uses its uploaded banner image', async () => {
  const discount = createDiscount({
    _id: 'image-discount',
    code: 'IMAGE10',
    bannerImage: 'data:image/png;base64,dGVzdA==',
  });

  await withDiscounts([discount], async () => {
    const res = response();
    await getDiscountDetails({}, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.banners[0].image, discount.bannerImage);
  });
});
