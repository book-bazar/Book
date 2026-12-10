const nodemailer = require('nodemailer');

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
  const transporter = createTransporter();
  const allowDemoOtp = process.env.SMTP_DUMMY_MODE === 'true';

  if (!transporter) {
    if (allowDemoOtp) {
      console.log('ℹ️ [Email Service] SMTP not configured; using demo verification mode.');
      return { dummy: true, otp };
    }

    console.log('ℹ️ [Email Service] SMTP not configured and demo mode is disabled.');
    throw new Error('SMTP is not configured');
  }

  if (allowDemoOtp) {
    console.log('ℹ️ [Email Service] SMTP dummy mode active.');
    return { dummy: true, otp };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: 'BookBazar - Verify Your Email',
      text: `Your BookBazar verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
      html: `
        <div style="margin:0;background:#f5f7f2;padding:32px 16px;font-family:Arial,sans-serif;color:#263128">
          <div style="max-width:520px;margin:auto;background:#ffffff;border:1px solid #e3eae2;border-radius:12px;padding:32px">
            <h1 style="margin:0 0 20px;color:#426345;font-size:26px">BookBazar</h1>
            <p style="font-size:16px;line-height:1.5">Use this code to verify your email address:</p>
            <div style="margin:24px 0;padding:18px;text-align:center;background:#f5f7f2;border-radius:8px;color:#263128;font-size:32px;font-weight:700;letter-spacing:8px">${otp}</div>
            <p style="font-size:14px;line-height:1.5;color:#68746b">This code expires in 5 minutes. Do not share it with anyone, including BookBazar support.</p>
          </div>
        </div>
      `,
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
  const transporter = createTransporter();
  if (!transporter) throw new Error('SMTP is not configured');

  if (process.env.SMTP_DUMMY_MODE === 'true') {
    console.info('[Email Service] SMTP dummy mode active; approval email was not sent.');
    return { dummy: true };
  }

  const accountLabel = accountType === 'author' ? 'Author' : 'Vendor';
  const greetingName = escapeHtml(name) || accountLabel;
  const subject = 'BookBazar - Application Approved';

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject,
      text: `Hello ${name || accountLabel}, your BookBazar ${accountLabel.toLowerCase()} application has been processed successfully and approved. You can now sign in to your ${accountLabel.toLowerCase()} account.`,
      html: `
        <div style="margin:0;background:#f5f7f2;padding:32px 16px;font-family:Arial,sans-serif;color:#263128">
          <div style="max-width:520px;margin:auto;background:#ffffff;border:1px solid #e3eae2;border-radius:12px;padding:32px">
            <h1 style="margin:0 0 20px;color:#426345;font-size:26px">BookBazar</h1>
            <p style="font-size:16px;line-height:1.5">Hello ${greetingName},</p>
            <p style="font-size:16px;line-height:1.5">Your ${accountLabel.toLowerCase()} application has been processed successfully and approved.</p>
            <p style="font-size:14px;line-height:1.5;color:#68746b">You can now sign in to your ${accountLabel.toLowerCase()} account. Welcome to BookBazar!</p>
          </div>
        </div>
      `,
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
