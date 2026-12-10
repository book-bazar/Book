const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const test = require('node:test');
const Admin = require('../models/Admin');
const SupportTicket = require('../models/SupportTicket');
const SupportTicketCounter = require('../models/SupportTicketCounter');
const User = require('../models/User');
const {
  createSupportTicket,
  getAdminSupportTicketMessages,
  getCustomerSupportTicketMessages,
  getAdminSupportTickets,
  sendAdminSupportTicketMessage,
  sendCustomerSupportTicketMessage,
  updateAdminSupportTicket,
} = require('../controllers/supportTicketController');

const response = () => ({
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
  set(name, value) {
    this.headers = { ...this.headers, [name.toLowerCase()]: value };
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('admin ticket listing joins the customer email and maps stored open to Request', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originalTicketFind = SupportTicket.find;
  const originalTicketUpdateOne = SupportTicket.updateOne;
  const originalCounterUpdate = SupportTicketCounter.findOneAndUpdate;
  const originalUserFind = User.find;
  SupportTicket.find = filter => ({
    sort() {
      return this;
    },
    select() {
      return this;
    },
    lean: async () => filter?.ticketId
      ? [{
          _id: 'ticket-1',
          ticketId: 'BB-MVZ2MCEU-C7B9F2',
        }]
      : [{
        _id: 'ticket-1',
        ticketId: 'BB-H01',
        userId: '64b000000000000000000001',
        subject: 'Reading issue',
        category: 'Books',
        message: 'A real customer request',
        priority: 'High',
        status: 'open',
        createdAt: new Date('2026-10-23T12:00:00.000Z'),
      }],
  });
  SupportTicket.updateOne = async (_filter, update) => {
    assert.equal(update.$set.ticketId, 'BB-H01');
    return { modifiedCount: 1 };
  };
  SupportTicketCounter.findOneAndUpdate = () => ({
    lean: async () => ({ sequence: 1 }),
  });
  User.find = () => ({
    select: () => ({
      lean: async () => [{
        _id: '64b000000000000000000001',
        name: 'Actual Customer',
        email: 'customer@example.com',
      }],
    }),
  });
  mongoose.connection.readyState = 1;

  try {
    const res = response();
    await getAdminSupportTickets({}, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data[0].name, 'Actual Customer');
    assert.equal(res.body.data[0].email, 'customer@example.com');
    assert.equal(res.body.data[0].status, 'Open');
    assert.equal(res.body.data[0].ticketId, 'BB-H01');
  } finally {
    mongoose.connection.readyState = originalReadyState;
    SupportTicket.find = originalTicketFind;
    SupportTicket.updateOne = originalTicketUpdateOne;
    SupportTicketCounter.findOneAndUpdate = originalCounterUpdate;
    User.find = originalUserFind;
  }
});

test('customer ticket creation uses the authenticated customer and defaults new tickets to open', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originalCreate = SupportTicket.create;
  const originalTicketFind = SupportTicket.find;
  const originalCounterUpdate = SupportTicketCounter.findOneAndUpdate;
  const originalFindById = User.findById;
  let created;
  User.findById = () => ({
    select: () => ({ lean: async () => ({ _id: '64b000000000000000000001' }) }),
  });
  SupportTicket.find = () => ({
    sort() { return this; },
    select() { return this; },
    lean: async () => [],
  });
  SupportTicketCounter.findOneAndUpdate = () => ({
    lean: async () => ({ sequence: 1 }),
  });
  SupportTicket.create = async value => {
    created = value;
    return { ...value, _id: 'ticket-1' };
  };
  mongoose.connection.readyState = 1;

  try {
    const res = response();
    await createSupportTicket({
      user: { id: '64b000000000000000000001' },
      body: { subject: 'Reading issue', category: 'Books', message: 'My book will not open.' },
    }, res);

    assert.equal(res.statusCode, 201);
    assert.equal(created.userId, '64b000000000000000000001');
    assert.equal(created.status, 'open');
    assert.equal(created.ticketId, 'BB-H01');
    assert.equal(created.messages[0].senderRole, 'customer');
    assert.equal(created.messages[0].text, 'My book will not open.');
    assert.equal(res.body.data.status, 'Request');
  } finally {
    mongoose.connection.readyState = originalReadyState;
    SupportTicket.create = originalCreate;
    SupportTicket.find = originalTicketFind;
    SupportTicketCounter.findOneAndUpdate = originalCounterUpdate;
    User.findById = originalFindById;
  }
});

test('admin approval moves a request to in progress in the database', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originalTicketFindById = SupportTicket.findById;
  const originalFindOneAndUpdate = SupportTicket.findOneAndUpdate;
  const originalUserFindById = User.findById;
  User.findById = () => ({
    select: () => ({ lean: async () => ({ _id: '64b000000000000000000001', name: 'Actual Customer', email: 'customer@example.com' }) }),
  });
  mongoose.connection.readyState = 1;
  SupportTicket.findById = () => ({ lean: async () => ({
    _id: 'ticket-1',
    ticketId: 'BB-H01',
    userId: '64b000000000000000000001',
    subject: 'Reading issue',
    message: 'A request',
    status: 'open',
  }) });
  let filter;
  let update;
  SupportTicket.findOneAndUpdate = (query, change) => {
    filter = query;
    update = change;
    return { lean: async () => ({
      _id: 'ticket-1',
      ticketId: 'BB-H01',
      userId: '64b000000000000000000001',
      subject: 'Reading issue',
      message: 'A request',
      status: 'In Progress',
    }) };
  };

  try {
    const res = response();
    await updateAdminSupportTicket({ params: { id: '64b000000000000000000002' }, body: { status: 'In Progress' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(filter.status, 'open');
    assert.equal(update.$set.status, 'In Progress');
    assert.equal(res.body.data.status, 'In Progress');
  } finally {
    mongoose.connection.readyState = originalReadyState;
    SupportTicket.findById = originalTicketFindById;
    SupportTicket.findOneAndUpdate = originalFindOneAndUpdate;
    User.findById = originalUserFindById;
  }
});

test('admin rejection preserves the ticket and stores rejected status', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originalTicketFindById = SupportTicket.findById;
  const originalFindOneAndUpdate = SupportTicket.findOneAndUpdate;
  const originalUserFindById = User.findById;
  mongoose.connection.readyState = 1;
  SupportTicket.findById = () => ({ lean: async () => ({
    _id: 'ticket-1',
    ticketId: 'BB-H01',
    userId: '64b000000000000000000001',
    subject: 'Reading issue',
    status: 'open',
  }) });
  SupportTicket.findOneAndUpdate = (_filter, update) => ({
    lean: async () => ({
      _id: 'ticket-1',
      ticketId: 'BB-H01',
      userId: '64b000000000000000000001',
      subject: 'Reading issue',
      status: update.$set.status,
    }),
  });
  User.findById = () => ({
    select: () => ({ lean: async () => ({ _id: '64b000000000000000000001', name: 'Actual Customer' }) }),
  });

  try {
    const res = response();
    await updateAdminSupportTicket({
      params: { id: '64b000000000000000000002' },
      body: { status: 'Rejected' },
    }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.status, 'Rejected');
  } finally {
    mongoose.connection.readyState = originalReadyState;
    SupportTicket.findById = originalTicketFindById;
    SupportTicket.findOneAndUpdate = originalFindOneAndUpdate;
    User.findById = originalUserFindById;
  }
});

test('admin can resolve an in-progress ticket without deleting its conversation', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originalTicketFindById = SupportTicket.findById;
  const originalFindOneAndUpdate = SupportTicket.findOneAndUpdate;
  const originalUserFindById = User.findById;
  mongoose.connection.readyState = 1;
  SupportTicket.findById = () => ({ lean: async () => ({
    _id: 'ticket-1',
    ticketId: 'BB-H01',
    userId: '64b000000000000000000001',
    subject: 'Reading issue',
    status: 'In Progress',
  }) });
  SupportTicket.findOneAndUpdate = (_filter, update) => ({
    lean: async () => ({
      _id: 'ticket-1',
      ticketId: 'BB-H01',
      userId: '64b000000000000000000001',
      subject: 'Reading issue',
      status: update.$set.status,
      messages: [{ senderRole: 'customer', text: 'Original request' }],
    }),
  });
  User.findById = () => ({
    select: () => ({ lean: async () => ({ _id: '64b000000000000000000001', name: 'Actual Customer' }) }),
  });

  try {
    const res = response();
    await updateAdminSupportTicket({
      params: { id: '64b000000000000000000002' },
      body: { status: 'Resolved' },
    }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.status, 'Resolved');
  } finally {
    mongoose.connection.readyState = originalReadyState;
    SupportTicket.findById = originalTicketFindById;
    SupportTicket.findOneAndUpdate = originalFindOneAndUpdate;
    User.findById = originalUserFindById;
  }
});

test('terminal ticket status cannot be moved back to in progress', async () => {
  const originalReadyState = mongoose.connection.readyState;
  const originalTicketFindById = SupportTicket.findById;
  mongoose.connection.readyState = 1;
  SupportTicket.findById = () => ({ lean: async () => ({
    _id: 'ticket-1',
    userId: '64b000000000000000000001',
    status: 'rejected',
  }) });

  try {
    const res = response();
    await updateAdminSupportTicket({
      params: { id: '64b000000000000000000002' },
      body: { status: 'In Progress' },
    }, res);
    assert.equal(res.statusCode, 409);
  } finally {
    mongoose.connection.readyState = originalReadyState;
    SupportTicket.findById = originalTicketFindById;
  }
});

test('customer replies are saved with the authenticated customer sender role', async () => {
  const originalTicketFindOneAndUpdate = SupportTicket.findOneAndUpdate;
  let capturedFilter;
  let capturedUpdate;
  SupportTicket.findOneAndUpdate = (filter, update) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return {
      lean: async () => ({
        messages: [{
          _id: 'message-1',
          ...update.$push.messages,
        }],
      }),
    };
  };

  try {
    const res = response();
    await sendCustomerSupportTicketMessage({
      params: { id: '64b000000000000000000002' },
      user: { id: '64b000000000000000000001' },
      body: { text: 'Here is the requested information.' },
    }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(capturedFilter.userId, '64b000000000000000000001');
    assert.equal(capturedFilter.status, 'In Progress');
    assert.equal(capturedUpdate.$push.messages.senderRole, 'customer');
    assert.equal(res.body.data.text, 'Here is the requested information.');
  } finally {
    SupportTicket.findOneAndUpdate = originalTicketFindOneAndUpdate;
  }
});

test('admin replies are saved with the authenticated admin sender role', async () => {
  const originalAdminFindById = Admin.findById;
  const originalTicketFindOneAndUpdate = SupportTicket.findOneAndUpdate;
  Admin.findById = () => ({
    select: () => ({ lean: async () => ({ _id: '64b000000000000000000004' }) }),
  });
  SupportTicket.findOneAndUpdate = (_filter, update) => ({
    lean: async () => ({
      messages: [{
        _id: 'message-2',
        ...update.$push.messages,
      }],
    }),
  });

  try {
    const res = response();
    await sendAdminSupportTicketMessage({
      params: { id: '64b000000000000000000002' },
      user: { id: '64b000000000000000000004' },
      body: { text: 'We are checking this for you.' },
    }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.data.senderRole, 'admin');
    assert.equal(res.body.data.senderId, '64b000000000000000000004');
  } finally {
    Admin.findById = originalAdminFindById;
    SupportTicket.findOneAndUpdate = originalTicketFindOneAndUpdate;
  }
});

test('customers cannot read another customer’s ticket conversation', async () => {
  const originalTicketFindById = SupportTicket.findById;
  SupportTicket.findById = () => ({ lean: async () => ({
    _id: '64b000000000000000000002',
    userId: '64b000000000000000000003',
    message: 'Private request',
  }) });

  try {
    const res = response();
    await getCustomerSupportTicketMessages({
      params: { id: '64b000000000000000000002' },
      user: { id: '64b000000000000000000001' },
    }, res);
    assert.equal(res.statusCode, 404);
  } finally {
    SupportTicket.findById = originalTicketFindById;
  }
});

test('admin conversation includes the original message for legacy tickets', async () => {
  const originalTicketFindById = SupportTicket.findById;
  const originalUserFindById = User.findById;
  SupportTicket.findById = () => ({ lean: async () => ({
    _id: '64b000000000000000000002',
    ticketId: 'BB-H01',
    userId: '64b000000000000000000001',
    subject: 'Reading issue',
    message: 'The purchased book will not open.',
    status: 'In Progress',
    createdAt: new Date('2026-10-23T12:00:00.000Z'),
  }) });
  User.findById = () => ({
    select: () => ({ lean: async () => ({
      _id: '64b000000000000000000001',
      name: 'Actual Customer',
      email: 'customer@example.com',
    }) }),
  });

  try {
    const res = response();
    await getAdminSupportTicketMessages({
      params: { id: '64b000000000000000000002' },
    }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.body.data.ticket.email, 'customer@example.com');
    assert.equal(res.body.data.messages[0].senderRole, 'customer');
    assert.equal(res.body.data.messages[0].text, 'The purchased book will not open.');
  } finally {
    SupportTicket.findById = originalTicketFindById;
    User.findById = originalUserFindById;
  }
});
