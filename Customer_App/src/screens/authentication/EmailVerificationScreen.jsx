import React, { useEffect, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { showAppAlert } from '../../components/AppAlert';
import { AppText as Text } from '../../components/AppText';
import { useStatusBar } from '../../hooks/useStatusBar';
import { useRegistration } from '../../context/RegistrationContext';
import { sendEmailOtp, verifyEmailOtp } from '../../services/api';
import { OtpBoxes, PrimaryButton, RegistrationHeader, RegistrationShell, RegistrationSurface, ProgressRail, styles } from './SignupUi';

const EmailVerificationScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { registration, updateRegistration } = useRegistration();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [now, setNow] = useState(Date.now());
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState(registration.emailOtpMessage || '');
  const secondsRemaining = Math.max(0, Math.ceil((registration.emailOtpResendAt - now) / 1000));
  const lockSecondsRemaining = Math.max(0, Math.ceil((registration.emailOtpLockedUntil - now) / 1000));
  const requiresNewOtp = registration.emailOtpRequiresNew;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const continueToPhone = async () => {
    if (lockSecondsRemaining > 0 || requiresNewOtp) return;
    if (otp.join('').length !== 6) return showAppAlert('Invalid code', 'Please enter the 6-digit verification code.');
    setVerifying(true);
    try {
      await verifyEmailOtp(registration.email, otp.join(''));
      updateRegistration({ emailVerified: true, emailOtpMessage: '' });
      navigation.navigate('RegistrationPhone');
    } catch (error) {
      const message = error.message || 'Please check the code and try again.';
      const normalizedMessage = message.toLowerCase();
      if (normalizedMessage.includes('expired')) {
        const expiredMessage = 'This verification code has expired. Request a new OTP.';
        updateRegistration({ emailOtpRequiresNew: true, emailOtpMessage: expiredMessage });
        setVerificationMessage(expiredMessage);
      } else if (normalizedMessage.includes('incorrect') || normalizedMessage.includes('too many')) {
        const attempts = Math.max(0, registration.emailOtpAttempts || 0) + 1;
        const needsNewCode = normalizedMessage.includes('request a new code');
        const locked = !needsNewCode && (error.status === 429 || attempts >= 2 || normalizedMessage.includes('too many'));
        const lockUntil = locked ? Date.now() + 120000 : registration.emailOtpLockedUntil;
        const errorMessage = locked
          ? 'Too many incorrect attempts. Please try again in 120 seconds.'
          : needsNewCode
            ? 'The lock period has ended. Request a new OTP to continue.'
            : 'Incorrect verification code. Please try again.';
        updateRegistration({
          emailOtpAttempts: locked || needsNewCode ? 2 : attempts,
          emailOtpLockedUntil: lockUntil,
          emailOtpRequiresNew: locked || needsNewCode,
          emailOtpMessage: errorMessage,
        });
        setVerificationMessage(errorMessage);
      } else {
        showAppAlert('Email verification failed', message);
      }
    } finally {
      setVerifying(false);
    }
  };

  const resend = async () => {
    if (secondsRemaining > 0 || lockSecondsRemaining > 0 || resending) return;
    setResending(true);
    try {
      const result = await sendEmailOtp(registration.email);
      updateRegistration({
        emailDemoOtp: result?.data?.mode === 'demo' ? result.data.otp || '' : '',
        emailOtpResendAt: Date.now() + 30000,
        emailOtpAttempts: 0,
        emailOtpLockedUntil: 0,
        emailOtpRequiresNew: false,
        emailOtpMessage: '',
      });
      showAppAlert(
        'Code sent',
        result?.data?.mode === 'demo'
          ? `Demo verification code: ${result.data.otp}`
          : 'Check your inbox for the verification code.'
      );
      setOtp(['', '', '', '', '', '']);
      setVerificationMessage('');
    } catch (error) {
      showAppAlert('Unable to resend', error.message || 'Please try again later.');
    } finally {
      setResending(false);
    }
  };
  const statusMessage = lockSecondsRemaining > 0
    ? `Too many incorrect attempts. Please try again in ${lockSecondsRemaining} seconds.`
    : requiresNewOtp && registration.emailOtpAttempts >= 2
      ? 'The lock period has ended. Request a new OTP to continue.'
      : verificationMessage;
  return <RegistrationShell navigation={navigation}><RegistrationHeader step="02" eyebrow="VERIFY YOUR EMAIL" title="Check your inbox" subtitle="Enter the six-digit code we sent to confirm your email." /><ProgressRail active={2} /><RegistrationSurface label="EMAIL VERIFICATION"><View style={styles.destination}><View style={styles.destinationDot} /><Text style={styles.destinationText}>{registration.email}</Text></View><Text style={localStyles.prompt}>Your code</Text>{registration.emailDemoOtp ? <Text style={localStyles.demoText}>Demo email code: <Text style={localStyles.demoCode}>{registration.emailDemoOtp}</Text></Text> : null}{statusMessage ? <Text style={localStyles.error}>{statusMessage}</Text> : null}<OtpBoxes value={otp} onChange={setOtp} disabled={lockSecondsRemaining > 0 || requiresNewOtp} /><View style={styles.helperRow}><TouchableOpacity onPress={resend} disabled={secondsRemaining > 0 || lockSecondsRemaining > 0 || resending}><Text style={[styles.link, (secondsRemaining > 0 || lockSecondsRemaining > 0 || resending) && localStyles.disabledLink]}>{lockSecondsRemaining > 0 ? `Try again in ${lockSecondsRemaining}s` : secondsRemaining > 0 ? `Resend OTP in ${secondsRemaining}s` : 'Resend OTP'}</Text></TouchableOpacity></View><PrimaryButton title="Confirm email" onPress={continueToPhone} disabled={otp.join('').length !== 6 || verifying || lockSecondsRemaining > 0 || requiresNewOtp} /></RegistrationSurface></RegistrationShell>;
};
const localStyles = {
  prompt: { color: '#263128', fontSize: 13, fontWeight: '700', marginBottom: 10 },
  demoText: { color: '#3f7d3d', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  demoCode: { color: '#1f5e1f', letterSpacing: 1.2 },
  error: { color: '#B42318', fontSize: 12, lineHeight: 18, marginBottom: 12 },
  disabledLink: { opacity: 0.45 },
};
export default EmailVerificationScreen;
