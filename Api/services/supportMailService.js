const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');

const isImapConfigured = () =>
  Boolean(
    String(process.env.IMAP_HOST || '').trim() &&
    String(process.env.IMAP_USER || '').trim() &&
    String(process.env.IMAP_PASS || '').trim()
  );

const stripHtml = (html = '') =>
  String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const extractFormFields = (bodyText = '') => {
  const lines = String(bodyText || '').split(/\r?\n/);
  const fields = {};
  for (const line of lines) {
    const match = line.match(/^\s*(name|full name|sender|email|e-mail|phone|mobile|subject|category|topic|priority|message|inquiry)\s*[:\-]\s*(.+)$/i);
    if (match) {
      const key = match[1].toLowerCase();
      const val = match[2].trim();
      if (val && !fields[key]) fields[key] = val;
    }
  }
  const emailVal = fields.email || fields['e-mail'] || '';
  const nameVal = fields.name || fields['full name'] || fields.sender || '';
  const subjectVal = fields.subject || fields.topic || '';
  const categoryVal = fields.category || '';
  const phoneVal = fields.phone || fields.mobile || '';
  return { emailVal, nameVal, subjectVal, categoryVal, phoneVal };
};

const DEFAULT_FORM_SENDER = 'notify@web3forms.com';

const getAllowedFormSenders = () => {
  const raw = String(process.env.IMAP_FORM_SENDER || DEFAULT_FORM_SENDER).trim();
  return raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
};

const DEFAULT_FORM_SUBJECT = 'BookBazar Customer App - Help & Support';

const isAllowedFormEmail = (fromAddress = '', subject = '') => {
  const normalizedFrom = String(fromAddress || '').trim().toLowerCase();
  const normalizedSubject = String(subject || '').trim().toLowerCase();
  const allowed = getAllowedFormSenders();
  if (normalizedFrom && allowed.some((sender) => normalizedFrom === sender)) {
    return true;
  }
  return normalizedSubject.includes('bookbazar customer app - help & support');
};

const fetchSupportInboxEmails = async ({ limit = 100 } = {}) => {
  if (!isImapConfigured()) {
    return { configured: false, emails: [] };
  }

  const client = new ImapFlow({
    host: String(process.env.IMAP_HOST).trim(),
    port: Number(process.env.IMAP_PORT || 993),
    secure: String(process.env.IMAP_SECURE || 'true').toLowerCase() !== 'false',
    auth: {
      user: String(process.env.IMAP_USER).trim(),
      pass: String(process.env.IMAP_PASS).trim(),
    },
    logger: false,
  });

  const mailbox = String(process.env.IMAP_MAILBOX || 'INBOX').trim() || 'INBOX';
  const allowedSenders = getAllowedFormSenders();
  const emails = [];

  await client.connect();
  try {
    const lock = await client.getMailboxLock(mailbox);
    try {
      let uids = [];
      for (const sender of allowedSenders) {
        const matched = await client.search({ from: sender }, { uid: true });
        if (Array.isArray(matched) && matched.length) {
          uids.push(...matched);
        }
      }
      const appMatched = await client.search({ subject: DEFAULT_FORM_SUBJECT }, { uid: true });
      if (Array.isArray(appMatched) && appMatched.length) {
        uids.push(...appMatched);
      }
      uids = [...new Set(uids)].sort((a, b) => a - b).slice(-limit);

      if (uids.length > 0) {
        for await (const msg of client.fetch(uids, { source: true, uid: true, envelope: true }, { uid: true })) {
          try {
            const parsed = await simpleParser(msg.source);
            const fromAddr = parsed.from?.value?.[0];
            if (!isAllowedFormEmail(fromAddr?.address, parsed.subject)) continue;

            const rawText = (parsed.text && parsed.text.trim()) || stripHtml(parsed.html || '');
            const extracted = extractFormFields(rawText);

            const replyToAddr = parsed.replyTo?.value?.[0];
            const senderEmail = (extracted.emailVal || replyToAddr?.address || fromAddr?.address || '').trim();
            const senderName = (extracted.nameVal || replyToAddr?.name || fromAddr?.name || senderEmail.split('@')[0] || 'Support Inquiry').trim();
            const subject = (extracted.subjectVal || parsed.subject || 'Support Form Submission').trim();
            const messageId = String(parsed.messageId || `imap-${mailbox}-${msg.uid}`).trim();

            if (!senderEmail && !rawText) continue;

            emails.push({
              uid: msg.uid,
              messageId,
              senderName,
              senderEmail,
              phone: extracted.phoneVal || '',
              category: extracted.categoryVal || 'Web3Forms',
              subject: subject.slice(0, 160),
              message: rawText.slice(0, 4000) || subject,
              createdAt: (parsed.date ? new Date(parsed.date) : new Date()).toISOString(),
            });
          } catch (parseErr) {
            console.warn('[SupportMailService] Skipping unparseable email:', parseErr?.message);
          }
        }
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {});
  }

  return {
    configured: true,
    emails: emails.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
  };
};

module.exports = {
  isImapConfigured,
  fetchSupportInboxEmails,
};
