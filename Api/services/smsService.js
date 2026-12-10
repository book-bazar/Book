class SmsConfigurationError extends Error {}
class SmsProviderError extends Error {}

const sendPhoneOtp = async (phone, otp) => {
  const dummyMode = process.env.SMS_DUMMY_MODE !== 'false';

  if (dummyMode) {
    return;
  }

  const required = ['SMS_API_URL', 'SMS_USERNAME', 'SMS_PASSWORD', 'SMS_SENDER_ID', 'SMS_DLT_TEMPLATE_ID', 'SMS_CHANNEL', 'SMS_ROUTE', 'SMS_DCS', 'SMS_FLASHSMS', 'SMS_PE_ID'];
  if (required.some(key => !process.env[key])) {
    throw new SmsConfigurationError('SMS service is not configured');
  }

  const apiUrl = String(process.env.SMS_API_URL || 'http://indiasmstalks.in/api/mt/SendSMS');
  const cleanPhone = phone.replace(/\D/g, '');
  const messageText = (process.env.SMS_MESSAGE_TEMPLATE || 'Your BookBazar OTP is ##Field##. It expires in 5 minutes.')
    .replace(/\{OTP\}/gi, otp)
    .replace(/##Field##/gi, otp);

  const params = new URLSearchParams({
    user: process.env.SMS_USERNAME,
    password: process.env.SMS_PASSWORD,
    senderid: process.env.SMS_SENDER_ID,
    channel: process.env.SMS_CHANNEL,
    DCS: process.env.SMS_DCS,
    flashsms: process.env.SMS_FLASHSMS,
    number: cleanPhone,
    text: messageText,
    route: process.env.SMS_ROUTE,
    DLTTemplateId: process.env.SMS_DLT_TEMPLATE_ID,
    PEID: process.env.SMS_PE_ID,
  });

  const response = await fetch(`${apiUrl}?${params.toString()}`);
  const body = await response.text();
  let result;
  try {
    result = JSON.parse(body);
  } catch (error) {
    result = null;
  }

  if (!response.ok || (result && result.ErrorCode && result.ErrorCode !== '000')) {
    const error = new SmsProviderError('SMS provider rejected the request');
    error.providerCode = result?.ErrorCode || `HTTP_${response.status}`;
    error.body = body;
    throw error;
  }
};

module.exports = { sendPhoneOtp, SmsConfigurationError, SmsProviderError };
