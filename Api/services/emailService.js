const nodemailer = require('nodemailer');

const parseSender = (rawFrom) => {
  const value = String(rawFrom || '').trim();
  const match = value.match(/^(.*)<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^["']|["']$/g, '') || 'BookBazar',
      email: match[2].trim(),
    };
  }
  return { name: 'BookBazar', email: value };
};

const sendViaBrevoApi = async ({ to, subject, text, html, replyTo }) => {
  const apiKey = String(process.env.BREVO_API_KEY || '').trim();
  if (!apiKey) return false;

  const sender = parseSender(process.env.SMTP_FROM || 'BookBazar <dev@bookbazar.in>');
  const body = {
    sender,
    to: [{ email: to }],
    subject,
    textContent: text,
    htmlContent: html,
  };
  if (replyTo) {
    body.replyTo = typeof replyTo === 'string' ? { email: replyTo } : replyTo;
  }
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`Brevo API error (${response.status}): ${errBody.slice(0, 200)}`);
  }
  return true;
};

const createTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
};

const sanitizeSmtpLogValue = value => String(value || '')
  .replace(/[\r\n\t]/g, ' ')
  .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email]')
  .replace(/\b\d{6}\b/g, '[redacted]')
  .slice(0, 300);

const sendEmailOtp = async (email, otp) => {
  const allowDemoOtp = process.env.SMTP_DUMMY_MODE === 'true';

  if (allowDemoOtp) {
    console.log('ℹ️ [Email Service] SMTP dummy mode active.');
    return { dummy: true, otp };
  }

  const subject = 'BookBazar - Verify Your Email';
  const text = `Your BookBazar verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`;
  const html = `
    <div style="margin:0;background:#f5f7f2;padding:32px 16px;font-family:Arial,sans-serif;color:#263128">
      <div style="max-width:520px;margin:auto;background:#ffffff;border:1px solid #e3eae2;border-radius:12px;padding:32px">
        <h1 style="margin:0 0 20px;color:#426345;font-size:26px">BookBazar</h1>
        <p style="font-size:16px;line-height:1.5">Use this code to verify your email address:</p>
        <div style="margin:24px 0;padding:18px;text-align:center;background:#f5f7f2;border-radius:8px;color:#263128;font-size:32px;font-weight:700;letter-spacing:8px">${otp}</div>
        <p style="font-size:14px;line-height:1.5;color:#68746b">This code expires in 5 minutes. Do not share it with anyone, including BookBazar support.</p>
      </div>
    </div>
  `;

  if (process.env.BREVO_API_KEY) {
    await sendViaBrevoApi({ to: email, subject, text, html });
    return { dummy: false, otp };
  }

  const transporter = createTransporter();
  if (!transporter) {
    console.log('ℹ️ [Email Service] SMTP not configured and demo mode is disabled.');
    throw new Error('SMTP is not configured');
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject,
      text,
      html,
    });

    const accepted = Array.isArray(info.accepted) ? info.accepted : [];
    const rejected = Array.isArray(info.rejected) ? info.rejected : [];
    const recipientAccepted = accepted.some(address => String(address).toLowerCase() === String(email).toLowerCase());
    const senderDomain = (String(process.env.SMTP_FROM || '').match(/@([^>\s]+)/) || [])[1] || 'unavailable';
    console.info('[Email Service] SMTP handoff result', {
      smtpHost: sanitizeSmtpLogValue(process.env.SMTP_HOST) || 'unavailable',
      smtpPort: Number(process.env.SMTP_PORT),
      senderDomain: sanitizeSmtpLogValue(senderDomain),
      recipientAccepted,
      acceptedCount: accepted.length,
      rejectedCount: rejected.length,
      messageId: sanitizeSmtpLogValue(info.messageId) || 'unavailable',
      response: sanitizeSmtpLogValue(info.response) || 'unavailable',
    });

    if (!recipientAccepted) {
      const error = new Error('SMTP server did not accept the OTP recipient');
      error.code = 'EENVELOPE';
      throw error;
    }
  } catch (error) {
    console.error('[Email Service] SMTP delivery failed', {
      code: error?.code || 'unknown',
      command: error?.command || 'unknown',
      responseCode: error?.responseCode || null,
      response: sanitizeSmtpLogValue(error?.response) || 'unavailable',
    });
    throw error;
  }

  return { dummy: false, otp };
};

const escapeHtml = value => String(value || '').replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
})[character]);

const sendApplicationApprovedEmail = async ({
  email,
  name,
  accountType,
  penName,
  storeName,
  accountId,
}) => {
  if (process.env.SMTP_DUMMY_MODE === 'true') {
    console.info('[Email Service] SMTP dummy mode active; approval email was not sent.');
    return { dummy: true };
  }

  const isAuthor = accountType === 'author';
  const accountLabel = isAuthor ? 'Author' : 'Vendor';
  const rawName = String(name || accountLabel).trim();
  const greetingName = escapeHtml(rawName);
  const displayEntity = isAuthor ? String(penName || '').trim() : String(storeName || '').trim();
  const subject = isAuthor
    ? 'Welcome to BookBazar — Author Application Approved!'
    : 'Welcome to BookBazar — Vendor Application Approved!';

  const nextSteps = isAuthor
    ? [
        'Sign in to your BookBazar Author Portal using your registered email and password.',
        'Set up your author profile, upload manuscripts & cover art, and publish your titles.',
        'Track reader engagement, book sales, and royalty insights directly from your dashboard.',
      ]
    : [
        'Sign in to your BookBazar Vendor Portal using your registered email and password.',
        'Add your book catalog, manage stock availability, and keep pricing up to date.',
        'Monitor customer orders, fulfillment progress, and store analytics in real time.',
      ];

  const text = [
    `Dear ${rawName},`,
    '',
    `Welcome to BookBazar!`,
    '',
    `We are pleased to inform you that your ${accountLabel.toLowerCase()} verification application has been processed successfully and approved by our administration team.`,
    displayEntity ? `${isAuthor ? 'Pen Name' : 'Store Name'}: ${displayEntity}` : null,
    accountId ? `${accountLabel} ID: ${accountId}` : null,
    '',
    'What you can do next:',
    ...nextSteps.map((step, idx) => `${idx + 1}. ${step}`),
    '',
    'Thank you for partnering with BookBazar. We look forward to growing with you!',
    '',
    'Warm regards,',
    'The BookBazar Onboarding Team',
  ]
    .filter((line) => line !== null)
    .join('\n');

  const detailRows = [
    `<tr>
      <td style="padding:8px 0;color:#5b6b5e;font-size:13px;font-weight:600">Account Type</td>
      <td style="padding:8px 0;color:#1a2e16;font-size:13px;font-weight:700;text-align:right">${accountLabel} Partner</td>
    </tr>`,
    displayEntity
      ? `<tr>
      <td style="padding:8px 0;border-top:1px solid #e3efe0;color:#5b6b5e;font-size:13px;font-weight:600">${isAuthor ? 'Pen Name' : 'Store Name'}</td>
      <td style="padding:8px 0;border-top:1px solid #e3efe0;color:#1a2e16;font-size:13px;font-weight:700;text-align:right">${escapeHtml(displayEntity)}</td>
    </tr>`
      : '',
    accountId
      ? `<tr>
      <td style="padding:8px 0;border-top:1px solid #e3efe0;color:#5b6b5e;font-size:13px;font-weight:600">${accountLabel} ID</td>
      <td style="padding:8px 0;border-top:1px solid #e3efe0;color:#1a2e16;font-size:13px;font-weight:700;text-align:right">${escapeHtml(accountId)}</td>
    </tr>`
      : '',
    `<tr>
      <td style="padding:8px 0;border-top:1px solid #e3efe0;color:#5b6b5e;font-size:13px;font-weight:600">Verification Status</td>
      <td style="padding:8px 0;border-top:1px solid #e3efe0;text-align:right">
        <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#e5f6e2;color:#2e6924;font-size:12px;font-weight:700">Approved &amp; Active</span>
      </td>
    </tr>`,
  ].join('');

  const stepItemsHtml = nextSteps
    .map(
      (step, idx) => `
      <tr>
        <td style="padding:7px 0;vertical-align:top;width:28px">
          <span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;border-radius:999px;background:#54ae44;color:#ffffff;font-size:12px;font-weight:700">${idx + 1}</span>
        </td>
        <td style="padding:7px 0 7px 10px;color:#334236;font-size:14px;line-height:1.55">${escapeHtml(step)}</td>
      </tr>`
    )
    .join('');

  const html = `
    <div style="margin:0;background:#f4f8f3;padding:32px 16px;font-family:'Segoe UI',Arial,sans-serif;color:#263128">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #dcebd8;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(26,46,22,0.08)">
        <!-- Header Banner -->
        <div style="background:linear-gradient(135deg,#2e6924 0%,#54ae44 100%);padding:30px 32px;text-align:left;color:#ffffff">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.18);margin-bottom:14px">
            Account Verified &amp; Approved
          </div>
          <h1 style="margin:0 0 6px;font-size:28px;font-weight:800;letter-spacing:-0.4px;color:#ffffff">BookBazar</h1>
          <p style="margin:0;font-size:15px;color:#eaf7e7;font-weight:500">
            ${isAuthor ? 'Welcome to the BookBazar Author Community' : 'Welcome to the BookBazar Vendor Network'}
          </p>
        </div>

        <!-- Body -->
        <div style="padding:32px">
          <p style="margin:0 0 16px;font-size:16px;font-weight:700;color:#1a2e16">Dear ${greetingName},</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#334236">
            Congratulations! We are delighted to inform you that your <strong>${accountLabel}</strong> application has been reviewed and approved by the BookBazar verification team.
          </p>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#334236">
            ${
              isAuthor
                ? 'Your creative voice matters to us. You now have full access to publish your books, connect with readers, and grow your readership across BookBazar.'
                : 'We are excited to have your store on board. You now have full access to list your catalog, reach book lovers everywhere, and manage orders seamlessly.'
            }
          </p>

          <!-- Account Summary Card -->
          <div style="background:#f6fbf5;border:1px solid #d4ebd0;border-radius:12px;padding:18px 20px;margin-bottom:24px">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#2e6924;margin-bottom:10px">
              Account Summary
            </div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
              ${detailRows}
            </table>
          </div>

          <!-- Next Steps -->
          <div style="margin-bottom:26px">
            <div style="font-size:14px;font-weight:700;color:#1a2e16;margin-bottom:10px">Getting Started</div>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
              ${stepItemsHtml}
            </table>
          </div>

          <!-- Sign-off -->
          <div style="border-top:1px solid #e8f0e6;padding-top:20px">
            <p style="margin:0 0 6px;font-size:14px;color:#334236">Thank you for choosing BookBazar. We wish you tremendous success ahead!</p>
            <p style="margin:14px 0 2px;font-size:14px;color:#5b6b5e">Warm regards,</p>
            <p style="margin:0;font-size:15px;font-weight:700;color:#2e6924">The BookBazar Onboarding Team</p>
          </div>
        </div>

        <!-- Footer -->
        <div style="background:#f8fbf7;border-top:1px solid #e8f0e6;padding:16px 32px;text-align:center;font-size:12px;color:#748477">
          Need assistance? Reach out anytime via the <strong>Help &amp; Support</strong> section in your ${accountLabel} Portal.
        </div>
      </div>
    </div>
  `;

  if (process.env.BREVO_API_KEY) {
    await sendViaBrevoApi({ to: email, subject, text, html });
    return { dummy: false };
  }

  const transporter = createTransporter();
  if (!transporter) throw new Error('SMTP is not configured');

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject,
      text,
      html,
    });

    const accepted = Array.isArray(info.accepted) ? info.accepted : [];
    const recipientAccepted = accepted.some(address => String(address).toLowerCase() === String(email).toLowerCase());
    if (!recipientAccepted) {
      const error = new Error('SMTP server did not accept the approval email recipient');
      error.code = 'EENVELOPE';
      throw error;
    }

    return { dummy: false };
  } catch (error) {
    console.error('[Email Service] Approval email delivery failed', {
      code: error?.code || 'unknown',
      command: error?.command || 'unknown',
      responseCode: error?.responseCode || null,
      response: sanitizeSmtpLogValue(error?.response) || 'unavailable',
    });
    throw error;
  }
};

const sendSupportReplyEmail = async ({ to, customerName, ticketId, subject, replyText, originalMessage }) => {
  const recipient = String(to || '').trim();
  if (!recipient) {
    throw new Error('Recipient email address is required');
  }

  const cleanSubject = String(subject || 'Your BookBazar Support Request').trim();
  const mailSubject = cleanSubject.toLowerCase().startsWith('re:')
    ? cleanSubject
    : `Re: ${cleanSubject}${ticketId ? ` [${ticketId}]` : ''}`;
  const greetingName = customerName ? String(customerName).trim() : 'Customer';

  const text = [
    `Hello ${greetingName},`,
    '',
    String(replyText || '').trim(),
    '',
    ...(originalMessage ? ['--- Original Message ---', String(originalMessage).trim(), ''] : []),
    'Warm regards,',
    'BookBazar Support Team',
  ].join('\n');

  const html = `
    <div style="margin:0;background:#f5f7f2;padding:32px 16px;font-family:Arial,sans-serif;color:#263128">
      <div style="max-width:600px;margin:auto;background:#ffffff;border:1px solid #e2ebe0;border-radius:14px;overflow:hidden">
        <div style="background:#54ae44;padding:22px 28px;color:#ffffff">
          <div style="font-size:20px;font-weight:700">BookBazar Support</div>
          ${ticketId ? `<div style="font-size:12px;opacity:0.9;margin-top:4px">Ticket ${escapeHtml(ticketId)}</div>` : ''}
        </div>
        <div style="padding:28px">
          <p style="margin:0 0 14px;font-size:15px;font-weight:700;color:#1a2e16">Hello ${escapeHtml(greetingName)},</p>
          <div style="font-size:14px;line-height:1.65;color:#263128;white-space:pre-line">${escapeHtml(String(replyText || '').trim())}</div>
          ${
            originalMessage
              ? `<div style="margin-top:22px;padding:14px 16px;background:#f7faf6;border-left:3px solid #54ae44;border-radius:6px;font-size:12.5px;color:#5b6b5e">
                  <div style="font-weight:700;margin-bottom:6px;color:#2e6924">Original Message</div>
                  <div style="white-space:pre-line">${escapeHtml(String(originalMessage).trim())}</div>
                </div>`
              : ''
          }
          <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e8f0e6;font-size:13px;color:#5b6b5e">
            Warm regards,<br/>
            <strong style="color:#2e6924">BookBazar Support Team</strong>
          </div>
        </div>
      </div>
    </div>
  `;

  if (process.env.BREVO_API_KEY) {
    await sendViaBrevoApi({ to: recipient, subject: mailSubject, text, html });
    return { sent: true, via: 'brevo' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    throw new Error('SMTP/Brevo email service is not configured');
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: recipient,
    subject: mailSubject,
    text,
    html,
  });
  return { sent: true, via: 'smtp' };
};

const sendCustomerSupportFormEmail = async ({ name, email, phone, message, source = 'Customer App' }) => {
  const supportInbox = String(process.env.IMAP_USER || 'dev@bookbazar.in').trim();
  const subject = `BookBazar ${source} - Help & Support`;
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanMessage = String(message || '').trim();

  const text = [
    `Name: ${cleanName}`,
    `Email: ${cleanEmail}`,
    `Phone: ${cleanPhone}`,
    `Source: ${source}`,
    '',
    `Message:`,
    cleanMessage,
  ].join('\n');

  const html = `
    <div style="margin:0;background:#f5f7f2;padding:24px 16px;font-family:Arial,sans-serif;color:#263128">
      <div style="max-width:560px;margin:auto;background:#ffffff;border:1px solid #e2ebe0;border-radius:12px;overflow:hidden">
        <div style="background:#54ae44;padding:18px 24px;color:#ffffff">
          <div style="font-size:18px;font-weight:700">${escapeHtml(subject)}</div>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.6">
          <p style="margin:0 0 8px"><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
          <p style="margin:0 0 8px"><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
          <p style="margin:0 0 8px"><strong>Phone:</strong> ${escapeHtml(cleanPhone)}</p>
          <p style="margin:0 0 12px"><strong>Source:</strong> ${escapeHtml(source)}</p>
          <div style="padding:14px 16px;background:#f7faf6;border-left:3px solid #54ae44;border-radius:6px;white-space:pre-line">${escapeHtml(cleanMessage)}</div>
        </div>
      </div>
    </div>
  `;

  if (process.env.BREVO_API_KEY) {
    await sendViaBrevoApi({
      to: supportInbox,
      subject,
      text,
      html,
      replyTo: { email: cleanEmail, name: cleanName },
    });
    return { sent: true, via: 'brevo' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    throw new Error('Email service is not configured on the server');
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: supportInbox,
    replyTo: cleanEmail,
    subject,
    text,
    html,
  });
  return { sent: true, via: 'smtp' };
};

module.exports = {
  sendEmailOtp,
  sendApplicationApprovedEmail,
  sendSupportReplyEmail,
  sendCustomerSupportFormEmail,
};
