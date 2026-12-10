const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');
const EmailOTP = require('../models/EmailOTP');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const {
  registerVendor,
  updateVendorProfile,
  updateVendorProfilePhoto,
} = require('../controllers/vendorController');
const supabaseStorage = require('../services/supabaseStorage');
const { sendVendorEmailOtpCode } = require('../controllers/authController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const validVendor = {
  ownerName: 'Alex Smith',
  storeName: 'Page House',
  email: 'vendor@example.test',
  phone: '9876543210',
  password: 'password',
  address: '12 Main Street',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
};

test('vendor registration rejects phone numbers that are not exactly 10 digits', async () => {
  const response = createResponse();
  await registerVendor({ body: { ...validVendor, phone: '12345abcde' } }, response);

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /exactly 10 digits/i);
});

test('vendor registration rejects PIN codes that are not exactly 6 digits', async () => {
  const response = createResponse();
  await registerVendor({ body: { ...validVendor, pincode: '12345a' } }, response);

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /exactly 6 digits/i);
});

test('vendor registration rejects malformed GSTIN values', async () => {
  const response = createResponse();
  await registerVendor({ body: { ...validVendor, taxId: 'not-a-gstin' } }, response);

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /valid 15-character GSTIN/i);
});

test('vendor registration rejects placeholder-like store details', async () => {
  const response = createResponse();
  await registerVendor({ body: { ...validVendor, address: 'www' } }, response);

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /valid address/i);
});

test('vendor registration requires a verified email code', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalVendorFindOne = Vendor.findOne;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalVendorCreate = Vendor.create;
  let created = false;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Vendor.findOne = async () => null;
  EmailOTP.findOne = () => ({ sort: async () => null });
  Vendor.create = async () => {
    created = true;
    throw new Error('Unverified vendor registration must not create an account');
  };

  try {
    const response = createResponse();
    await registerVendor({ body: validVendor }, response);

    assert.equal(response.statusCode, 403);
    assert.match(response.body.message, /verify your email/i);
    assert.equal(created, false);
  } finally {
    Vendor.findOne = originalVendorFindOne;
    EmailOTP.findOne = originalEmailOtpFindOne;
    Vendor.create = originalVendorCreate;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('vendor registration consumes the verified email code after account creation', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalVendorFindOne = Vendor.findOne;
  const originalVendorCreate = Vendor.create;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalEmailOtpDeleteOne = EmailOTP.deleteOne;
  const verifiedOtp = { _id: 'verified-vendor-email-otp' };
  let createdFields;
  let deletedOtp;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Vendor.findOne = async () => null;
  Vendor.create = async fields => {
    createdFields = fields;
    return { ...fields, _id: 'vendor-id' };
  };
  EmailOTP.findOne = query => {
    assert.equal(query.email, validVendor.email);
    assert.equal(query.verified, true);
    assert.ok(query.expiresAt.$gt instanceof Date);
    return { sort: async () => verifiedOtp };
  };
  EmailOTP.deleteOne = async query => { deletedOtp = query; };

  try {
    const response = createResponse();
    await registerVendor({ body: validVendor }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(createdFields.email, validVendor.email);
    assert.equal(createdFields.storeName, validVendor.storeName);
    assert.deepEqual(deletedOtp, { _id: verifiedOtp._id });
  } finally {
    Vendor.findOne = originalVendorFindOne;
    Vendor.create = originalVendorCreate;
    EmailOTP.findOne = originalEmailOtpFindOne;
    EmailOTP.deleteOne = originalEmailOtpDeleteOne;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('vendor profile updates persist signup fields without returning the password', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalVendorFindById = Vendor.findById;
  const vendor = {
    _id: 'vendor-id',
    email: validVendor.email,
    password: 'hashed-password',
    ownerName: 'Old Owner',
    storeName: 'Old Store',
    phone: '',
    address: 'Old address',
    city: 'Old City',
    state: 'Old State',
    pincode: '111111',
    taxId: '',
    category: '',
    async save() {},
    toObject() {
      return {
        _id: this._id,
        email: this.email,
        password: this.password,
        ownerName: this.ownerName,
        storeName: this.storeName,
        phone: this.phone,
        address: this.address,
        city: this.city,
        state: this.state,
        pincode: this.pincode,
        taxId: this.taxId,
        category: this.category,
      };
    },
  };

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Vendor.findById = async id => {
    assert.equal(id, 'vendor-id');
    return vendor;
  };

  try {
    const response = createResponse();
    await updateVendorProfile({
      user: { id: 'vendor-id' },
      body: {
        ownerName: 'Alex Smith',
        storeName: 'Page House',
        phone: '9876543210',
        address: '12 Main Street',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
        taxId: '29ABCDE1234F1Z5',
        category: 'Books & Stationery',
      },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(vendor.ownerName, 'Alex Smith');
    assert.equal(vendor.storeName, 'Page House');
    assert.equal(vendor.phone, '9876543210');
    assert.equal(vendor.address, '12 Main Street');
    assert.equal(vendor.city, 'Bengaluru');
    assert.equal(vendor.state, 'Karnataka');
    assert.equal(vendor.pincode, '560001');
    assert.equal(vendor.taxId, '29ABCDE1234F1Z5');
    assert.equal(vendor.category, 'Books & Stationery');
    assert.equal(response.body.data.email, validVendor.email);
    assert.equal('password' in response.body.data, false);
  } finally {
    Vendor.findById = originalVendorFindById;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('vendor profile photo upload updates the saved profile without exposing the password', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalVendorFindById = Vendor.findById;
  const originalUploadProfilePhoto = supabaseStorage.uploadProfilePhoto;
  const originalRemoveStorageFile = supabaseStorage.removeStorageFile;
  const vendor = {
    _id: 'vendor-id',
    email: validVendor.email,
    password: 'hashed-password',
    profilePhoto: '',
    profilePhotoPath: '',
    async save() {},
    toObject() {
      return {
        _id: this._id,
        email: this.email,
        password: this.password,
        profilePhoto: this.profilePhoto,
        profilePhotoPath: this.profilePhotoPath,
      };
    },
  };
  const uploadedPhoto = {
    bucket: 'book-covers',
    storagePath: 'profiles/vendor/vendor-id/photo.jpg',
    url: 'https://storage.example/photo.jpg',
  };
  let uploadedFile;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Vendor.findById = async () => vendor;
  supabaseStorage.uploadProfilePhoto = async (id, role, file) => {
    assert.equal(id, 'vendor-id');
    assert.equal(role, 'vendor');
    uploadedFile = file;
    return uploadedPhoto;
  };
  supabaseStorage.removeStorageFile = async () => {};

  try {
    const response = createResponse();
    const file = { mimetype: 'image/jpeg', buffer: Buffer.from('image') };
    await updateVendorProfilePhoto({
      user: { id: 'vendor-id' },
      file,
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(uploadedFile, file);
    assert.equal(vendor.profilePhoto, uploadedPhoto.url);
    assert.equal(vendor.profilePhotoPath, uploadedPhoto.storagePath);
    assert.equal(response.body.data.profilePhoto, uploadedPhoto.url);
    assert.equal('password' in response.body.data, false);
  } finally {
    Vendor.findById = originalVendorFindById;
    supabaseStorage.uploadProfilePhoto = originalUploadProfilePhoto;
    supabaseStorage.removeStorageFile = originalRemoveStorageFile;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('vendor email verification allows an email already used by a customer account', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalVendorFindOne = Vendor.findOne;
  const originalUserFindOne = User.findOne;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalEmailOtpSave = EmailOTP.prototype.save;
  const originalDummyMode = process.env.SMTP_DUMMY_MODE;
  let savedOtp = false;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  process.env.SMTP_DUMMY_MODE = 'true';
  Vendor.findOne = async () => null;
  User.findOne = async () => ({ _id: 'existing-customer-user' });
  EmailOTP.findOne = () => ({ sort: async () => null });
  EmailOTP.prototype.save = async function saveOtp() {
    savedOtp = true;
    return this;
  };

  try {
    const response = createResponse();
    await sendVendorEmailOtpCode({ body: { email: ' CUSTOMER@example.test ' } }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.mode, 'demo');
    assert.equal(savedOtp, true);
  } finally {
    Vendor.findOne = originalVendorFindOne;
    User.findOne = originalUserFindOne;
    EmailOTP.findOne = originalEmailOtpFindOne;
    EmailOTP.prototype.save = originalEmailOtpSave;
    if (originalDummyMode === undefined) delete process.env.SMTP_DUMMY_MODE;
    else process.env.SMTP_DUMMY_MODE = originalDummyMode;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});
