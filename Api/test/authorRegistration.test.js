const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const test = require('node:test');
const Author = require('../models/Author');
const EmailOTP = require('../models/EmailOTP');
const Vendor = require('../models/Vendor');
const {
  registerAuthor,
  registerAuthorByVendor,
  getAllAuthors,
  updateAuthorProfile,
  updateAuthorProfilePhoto,
} = require('../controllers/authorController');
const supabaseStorage = require('../services/supabaseStorage');
const User = require('../models/User');
const { sendAuthorEmailOtpCode, verifyEmailOtpCode } = require('../controllers/authController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test('admin author listing reports database unavailability instead of returning success-shaped empty data', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 0 });

  try {
    const response = createResponse();
    await getAllAuthors({}, response);

    assert.equal(response.statusCode, 503);
    assert.equal(response.body.success, false);
    assert.match(response.body.message, /database not available/i);
  } finally {
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('author registration requires an unexpired verified email code', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalAuthorFindOne = Author.findOne;
  const originalAuthorCreate = Author.create;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  let created = false;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Author.findOne = async () => null;
  Author.create = async () => {
    created = true;
    throw new Error('An unverified email must not create an author');
  };
  EmailOTP.findOne = () => ({ sort: async () => null });

  try {
    const response = createResponse();
    await registerAuthor({
      body: {
        name: 'Author',
        penName: 'Author Pen Name',
        email: 'AUTHOR@example.test',
        password: 'password',
      },
    }, response);

    assert.equal(response.statusCode, 403);
    assert.match(response.body.message, /verify your email/i);
    assert.equal(created, false);
  } finally {
    Author.findOne = originalAuthorFindOne;
    Author.create = originalAuthorCreate;
    EmailOTP.findOne = originalEmailOtpFindOne;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('email verification keeps signup OTP valid while the registration form is completed', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const otp = '654321';
  const secret = process.env.OTP_HASH_SECRET || process.env.JWT_SECRET || 'bookbazar-otp-secret';
  const otpRecord = {
    verified: false,
    attempts: 0,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    otpHash: crypto.createHash('sha256').update(`${otp}:${secret}`).digest('hex'),
    save: async function save() {},
  };

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  EmailOTP.findOne = query => {
    assert.equal(query.email, 'author@example.test');
    return { sort: async () => otpRecord };
  };

  try {
    const response = createResponse();
    await verifyEmailOtpCode({
      body: { email: 'AUTHOR@example.test', otp },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(otpRecord.verified, true);
    assert.ok(otpRecord.expiresAt.getTime() > Date.now() + 29 * 60 * 1000);
  } finally {
    EmailOTP.findOne = originalEmailOtpFindOne;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('author registration rejects non-10-digit phone numbers', async () => {
  const response = createResponse();
  await registerAuthor({
    body: {
      name: 'Author',
      penName: 'Author Pen Name',
      email: 'author@example.test',
      phone: '12345abcde',
      password: 'password',
    },
  }, response);

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /exactly 10 digits/i);
});

test('author registration consumes the verified email code after account creation', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalAuthorFindOne = Author.findOne;
  const originalAuthorCreate = Author.create;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalEmailOtpDeleteOne = EmailOTP.deleteOne;
  const verifiedOtp = { _id: 'verified-author-email-otp' };
  let createdFields;
  let deletedOtp;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Author.findOne = async () => null;
  Author.create = async fields => {
    createdFields = fields;
    return { ...fields, _id: 'author-id' };
  };
  EmailOTP.findOne = query => {
    assert.equal(query.email, 'author@example.test');
    assert.equal(query.verified, true);
    assert.ok(query.expiresAt.$gt instanceof Date);
    return { sort: async () => verifiedOtp };
  };
  EmailOTP.deleteOne = async query => { deletedOtp = query; };

  try {
    const response = createResponse();
    await registerAuthor({
      body: {
        name: 'Author',
        penName: 'Shared Pen Name',
        email: ' Author@Example.Test ',
        password: 'password',
        genre: 'Fiction',
        experience: '3–5 years',
        publishedBooks: '4',
        bio: 'A short author biography.',
      },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(createdFields.email, 'author@example.test');
    assert.equal(createdFields.name, 'Author');
    assert.equal(createdFields.penName, 'Shared Pen Name');
    assert.equal(createdFields.genre, 'Fiction');
    assert.equal(createdFields.experience, '3–5 years');
    assert.equal(createdFields.publishedBooks, 4);
    assert.equal(createdFields.bio, 'A short author biography.');
    assert.equal(createdFields.publisherType, 'bookbazar');
    assert.equal(createdFields.publisherName, 'BookBazar');
    assert.deepEqual(deletedOtp, { _id: verifiedOtp._id });
  } finally {
    Author.findOne = originalAuthorFindOne;
    Author.create = originalAuthorCreate;
    EmailOTP.findOne = originalEmailOtpFindOne;
    EmailOTP.deleteOne = originalEmailOtpDeleteOne;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('vendor-created author records the vendor publisher', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalVendorFindById = Vendor.findById;
  const originalAuthorFindOne = Author.findOne;
  const originalAuthorCreate = Author.create;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalEmailOtpDeleteOne = EmailOTP.deleteOne;
  const verifiedOtp = { _id: 'verified-vendor-author-email-otp' };
  let deletedOtp;
  let createdFields;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Vendor.findById = async id => {
    assert.equal(id, 'vendor-id');
    return { _id: id, storeName: 'Page House' };
  };
  Author.findOne = async () => null;
  EmailOTP.findOne = query => {
    assert.equal(query.email, 'taylor@example.test');
    assert.equal(query.verified, true);
    assert.ok(query.expiresAt.$gt instanceof Date);
    return { sort: async () => verifiedOtp };
  };
  EmailOTP.deleteOne = async query => { deletedOtp = query };
  Author.create = async fields => {
    createdFields = fields;
    return { ...fields, _id: 'created-author-id', authorId: 'BB-A20' };
  };

  try {
    const response = createResponse();
    await registerAuthorByVendor({
      user: { id: 'vendor-id', role: 'vendor' },
      body: {
        name: 'Taylor Writer',
        penName: 'T. Writer',
        email: ' Taylor@Example.Test ',
        phone: '1234567890',
        password: 'secure-password',
        confirmPassword: 'secure-password',
        genre: 'Fiction',
        experience: '3–5 years',
        publishedBooks: '4',
        bio: 'A short author biography.',
        termsAccepted: true,
      },
    }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(createdFields.email, 'taylor@example.test');
    assert.equal(createdFields.penName, 'T. Writer');
    assert.equal(createdFields.phone, '1234567890');
    assert.equal(createdFields.genre, 'Fiction');
    assert.equal(createdFields.experience, '3–5 years');
    assert.equal(createdFields.publishedBooks, 4);
    assert.equal(createdFields.bio, 'A short author biography.');
    assert.notEqual(createdFields.password, 'secure-password');
    assert.equal(createdFields.publisherType, 'vendor');
    assert.equal(createdFields.publisherName, 'Page House');
    assert.equal(createdFields.publisherVendorId, 'vendor-id');
    assert.equal(response.body.data.publisherType, 'vendor');
    assert.deepEqual(deletedOtp, { _id: verifiedOtp._id });
  } finally {
    Vendor.findById = originalVendorFindById;
    Author.findOne = originalAuthorFindOne;
    Author.create = originalAuthorCreate;
    EmailOTP.findOne = originalEmailOtpFindOne;
    EmailOTP.deleteOne = originalEmailOtpDeleteOne;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('author profile updates persist signup fields without returning the password', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalAuthorFindOne = Author.findOne;
  const originalAuthorFindById = Author.findById;
  const author = {
    _id: 'author-id',
    email: 'author@example.test',
    password: 'hashed-password',
    name: 'Old Author',
    penName: 'Old Pen',
    phone: '',
    genre: 'Fantasy',
    experience: 'Less than 1 year',
    publishedBooks: 0,
    bio: 'Old bio',
    async save() {},
    toObject() {
      return {
        _id: this._id,
        email: this.email,
        password: this.password,
        name: this.name,
        penName: this.penName,
        phone: this.phone,
        genre: this.genre,
        experience: this.experience,
        publishedBooks: this.publishedBooks,
        bio: this.bio,
      };
    },
  };

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Author.findOne = async () => null;
  Author.findById = async id => {
    assert.equal(id, 'author-id');
    return author;
  };

  try {
    const response = createResponse();
    await updateAuthorProfile({
      user: { id: 'author-id' },
      body: {
        name: 'Updated Author',
        penName: 'Updated Pen',
        phone: '1234567890',
        genre: 'Fiction',
        experience: '3–5 years',
        publishedBooks: '4',
        bio: 'Updated biography.',
      },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(author.name, 'Updated Author');
    assert.equal(author.penName, 'Updated Pen');
    assert.equal(author.phone, '1234567890');
    assert.equal(author.genre, 'Fiction');
    assert.equal(author.experience, '3–5 years');
    assert.equal(author.publishedBooks, 4);
    assert.equal(author.bio, 'Updated biography.');
    assert.equal(response.body.data.email, 'author@example.test');
    assert.equal('password' in response.body.data, false);
  } finally {
    Author.findOne = originalAuthorFindOne;
    Author.findById = originalAuthorFindById;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('author profile photo upload updates the saved profile without exposing the password', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalAuthorFindById = Author.findById;
  const originalUploadProfilePhoto = supabaseStorage.uploadProfilePhoto;
  const originalRemoveStorageFile = supabaseStorage.removeStorageFile;
  const author = {
    _id: 'author-id',
    email: 'author@example.test',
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
    storagePath: 'profiles/author/author-id/photo.jpg',
    url: 'https://storage.example/photo.jpg',
  };
  let uploadedFile;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Author.findById = async () => author;
  supabaseStorage.uploadProfilePhoto = async (id, role, file) => {
    assert.equal(id, 'author-id');
    assert.equal(role, 'author');
    uploadedFile = file;
    return uploadedPhoto;
  };
  supabaseStorage.removeStorageFile = async () => {};

  try {
    const response = createResponse();
    const file = { mimetype: 'image/jpeg', buffer: Buffer.from('image') };
    await updateAuthorProfilePhoto({
      user: { id: 'author-id' },
      file,
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(uploadedFile, file);
    assert.equal(author.profilePhoto, uploadedPhoto.url);
    assert.equal(author.profilePhotoPath, uploadedPhoto.storagePath);
    assert.equal(response.body.data.profilePhoto, uploadedPhoto.url);
    assert.equal('password' in response.body.data, false);
  } finally {
    Author.findById = originalAuthorFindById;
    supabaseStorage.uploadProfilePhoto = originalUploadProfilePhoto;
    supabaseStorage.removeStorageFile = originalRemoveStorageFile;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('author registration rejects a duplicate pen name without requiring full names to be unique', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalAuthorFindOne = Author.findOne;
  const originalAuthorCreate = Author.create;
  let created = false;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  Author.findOne = async query => query.penName
    ? { _id: 'existing-author-id' }
    : null;
  Author.create = async () => {
    created = true;
    throw new Error('A duplicate pen name must not create another author');
  };

  try {
    const response = createResponse();
    await registerAuthor({
      body: {
        name: 'Same Full Name',
        penName: 'Existing Pen Name',
        email: 'new-author@example.test',
        password: 'password',
      },
    }, response);

    assert.equal(response.statusCode, 409);
    assert.match(response.body.message, /pen name is already in use/i);
    assert.equal(created, false);
  } finally {
    Author.findOne = originalAuthorFindOne;
    Author.create = originalAuthorCreate;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});

test('author email verification allows an email already used by a customer account', async () => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalAuthorFindOne = Author.findOne;
  const originalUserFindOne = User.findOne;
  const originalEmailOtpFindOne = EmailOTP.findOne;
  const originalEmailOtpSave = EmailOTP.prototype.save;
  const originalDummyMode = process.env.SMTP_DUMMY_MODE;
  let savedOtp = false;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  process.env.SMTP_DUMMY_MODE = 'true';
  Author.findOne = async () => null;
  User.findOne = async () => ({ _id: 'existing-customer-user' });
  EmailOTP.findOne = () => ({ sort: async () => null });
  EmailOTP.prototype.save = async function saveOtp() {
    savedOtp = true;
    return this;
  };

  try {
    const response = createResponse();
    await sendAuthorEmailOtpCode({
      body: { email: ' CUSTOMER@example.test ' },
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.mode, 'demo');
    assert.equal(savedOtp, true);
  } finally {
    Author.findOne = originalAuthorFindOne;
    User.findOne = originalUserFindOne;
    EmailOTP.findOne = originalEmailOtpFindOne;
    EmailOTP.prototype.save = originalEmailOtpSave;
    if (originalDummyMode === undefined) delete process.env.SMTP_DUMMY_MODE;
    else process.env.SMTP_DUMMY_MODE = originalDummyMode;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
});
