const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');
const Author = require('../models/Author');
const Vendor = require('../models/Vendor');
const emailService = require('../services/emailService');
const { approveAuthor } = require('../controllers/authorController');
const { approveVendor } = require('../controllers/vendorController');

const createResponse = () => ({
  statusCode: 200,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const withApprovalMocks = async ({ model, controller, application, accountType }) => {
  const connection = mongoose.connection;
  const readyStateDescriptor = Object.getOwnPropertyDescriptor(connection, 'readyState');
  const originalFindByIdAndUpdate = model.findByIdAndUpdate;
  const originalSendEmail = emailService.sendApplicationApprovedEmail;
  let emailDetails;

  Object.defineProperty(connection, 'readyState', { configurable: true, writable: true, value: 1 });
  model.findByIdAndUpdate = (id, updates) => {
    assert.equal(id, 'application-id');
    assert.equal(updates.status, 'approved');
    return { select: async () => application };
  };
  emailService.sendApplicationApprovedEmail = async details => {
    emailDetails = details;
    return { dummy: false };
  };

  try {
    const response = createResponse();
    await controller({ params: { id: 'application-id' }, body: {} }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.notificationSent, true);
    assert.equal(response.body.data._id, application._id);
    assert.equal(emailDetails.email, application.email);
    assert.equal(emailDetails.name, application.name || application.ownerName);
    assert.equal(emailDetails.accountType, accountType);
  } finally {
    model.findByIdAndUpdate = originalFindByIdAndUpdate;
    emailService.sendApplicationApprovedEmail = originalSendEmail;
    if (readyStateDescriptor) Object.defineProperty(connection, 'readyState', readyStateDescriptor);
    else delete connection.readyState;
  }
};

test('author approval sends an application-approved email', async () => {
  await withApprovalMocks({
    model: Author,
    controller: approveAuthor,
    application: { _id: 'author-id', email: 'author@example.test', name: 'Author' },
    accountType: 'author',
  });
});

test('vendor approval sends an application-approved email', async () => {
  await withApprovalMocks({
    model: Vendor,
    controller: approveVendor,
    application: { _id: 'vendor-id', email: 'vendor@example.test', ownerName: 'Vendor Owner' },
    accountType: 'vendor',
  });
});
