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

const sendViaBrevoApi = async ({ to, subject, text, html }) => {
  const apiKey = String(process.env.BREVO_API_KEY || '').trim();
  if (!apiKey) return false;

  const sender = parseSender(process.env.SMTP_FROM || 'BookBazar <dev@bookbazar.in>');
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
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

const sendApplicationApprovedEmail = async ({ email, name, accountType }) => {
  if (process.env.SMTP_DUMMY_MODE === 'true') {
    console.info('[Email Service] SMTP dummy mode active; approval email was not sent.');
    return { dummy: true };
  }

  const accountLabel = accountType === 'author' ? 'Author' : 'Vendor';
  const greetingName = escapeHtml(name) || accountLabel;
  const subject = 'BookBazar - Application Approved';
  const text = `Hello ${name || accountLabel}, your BookBazar ${accountLabel.toLowerCase()} application has been processed successfully and approved. You can now sign in to your ${accountLabel.toLowerCase()} account.`;
  const html = `
    <div style="margin:0;background:#f5f7f2;padding:32px 16px;font-family:Arial,sans-serif;color:#263128">
      <div style="max-width:520px;margin:auto;background:#ffffff;border:1px solid #e3eae2;border-radius:12px;padding:32px">
        <h1 style="margin:0 0 20px;color:#426345;font-size:26px">BookBazar</h1>
        <p style="font-size:16px;line-height:1.5">Hello ${greetingName},</p>
        <p style="font-size:16px;line-height:1.5">Your ${accountLabel.toLowerCase()} application has been processed successfully and approved.</p>
        <p style="font-size:14px;line-height:1.5;color:#68746b">You can now sign in to your ${accountLabel.toLowerCase()} account. Welcome to BookBazar!</p>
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

module.exports = { sendEmailOtp, sendApplicationApprovedEmail };
