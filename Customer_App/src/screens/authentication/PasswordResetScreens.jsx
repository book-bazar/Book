import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import { showAppAlert } from '../../components/AppAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { usePasswordReset } from '../../context/PasswordResetContext';
import { OtpBoxes, PrimaryButton, ProgressRail, RegistrationHeader, RegistrationShell, RegistrationSurface, styles as signupStyles } from './SignupUi';
import {
  sendResetEmailOtp,
  verifyResetEmailOtp,
  sendResetPhoneOtp,
  verifyResetPhoneOtp,
  resetPassword as submitPasswordReset,
} from '../../services/api';

const PRIMARY_GREEN = '#54AE44';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneDigits = value => value.replace(/\D/g, '');

const Arrow = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#1D281F" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const Eye = ({ hidden }) => (
  <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
    {hidden ? (
      <Path d="M17.9 17.9A10.1 10.1 0 0112 20c-7 0-11-8-11-8a18.5 18.5 0 015-5.9M9.9 4.2A9.1 9.1 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.2 3.2M1 1l22 22" stroke="#829085" strokeWidth={1.8} strokeLinecap="round" />
    ) : (
      <>
        <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="#829085" strokeWidth={1.8} />
        <Circle cx="12" cy="12" r="3" stroke="#829085" strokeWidth={1.8} />
      </>
    )}
  </Svg>
);

const PhoneIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path d="M6.6 10.8a15.7 15.7 0 006.6 6.6l2.2-2.2a1.4 1.4 0 011.5-.3l2.8 1.1a1.4 1.4 0 01.9 1.3v2.1a1.7 1.7 0 01-1.8 1.7A16.8 16.8 0 013.9 5.8 1.7 1.7 0 015.6 4h2.1a1.4 1.4 0 011.3.9l1.1 2.8a1.4 1.4 0 01-.3 1.5l-2.2 1.6z" stroke={PRIMARY_GREEN} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const Shell = ({ navigation, children, contentStyle }) => (
  <SafeAreaView style={styles.container}>
    <StatusBar barStyle="dark-content" backgroundColor="#F5F7F2" />
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
      <ScrollView contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Arrow />
        </TouchableOpacity>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
);

const Header = ({ eyebrow, title, subtitle, detail }) => (
  <View style={styles.header}>
    <Text style={styles.eyebrow}>{eyebrow}</Text>
    <Text variant="h2" style={styles.title}>{title}</Text>
    <Text style={styles.subtitle}>{subtitle}</Text>
    {detail ? <View style={styles.destination}><View style={styles.destinationDot} /><Text style={styles.destinationText}>{detail}</Text></View> : null}
  </View>
);

const ActionButton = ({ title, onPress, disabled }) => (
  <TouchableOpacity style={[styles.action, disabled && styles.disabled]} onPress={onPress} disabled={disabled} activeOpacity={0.85}>
    <Text style={styles.actionText}>{title}</Text>
    <Text style={styles.actionArrow}>→</Text>
  </TouchableOpacity>
);

const Field = ({ label, inputStyle, ...props }) => (
  <View style={styles.fieldGroup}>
    <Text style={styles.label}>{label}</Text>
    <TextInput {...props} style={[styles.input, inputStyle]} placeholderTextColor="#9AA59C" />
  </View>
);

export const ResetEmailScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { reset, updateReset } = usePasswordReset();
  const [email, setEmail] = useState(reset.email);
  const send = async () => {
    if (!emailPattern.test(email.trim())) return showAppAlert('Invalid email', 'Please enter a valid email address.');
    try {
      await sendResetEmailOtp(email.trim());
      updateReset({
        email: email.trim(),
        method: 'email',
        resetToken: '',
        emailOtpResendAt: Date.now() + 30000,
        emailOtpAttempts: 0,
        emailOtpLockedUntil: 0,
        emailOtpRequiresNew: false,
        emailOtpMessage: '',
      });
      navigation.navigate('ResetEmailCode');
    } catch (error) {
      showAppAlert('Unable to send code', error.message || 'Please try again later.');
    }
  };
  return (
    <Shell navigation={navigation}>
      <Header eyebrow="EMAIL RECOVERY" title="Reset password" subtitle="We will send a secure verification code to your email so you can get back in." />
      <View style={styles.surface}>
        <Text style={styles.surfaceLabel}>DELIVERY DETAILS</Text>
        <Field label="Email" placeholder="example@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} inputStyle={styles.tallInput} />
        <ActionButton title="Send code" onPress={send} disabled={!emailPattern.test(email.trim())} />
      </View>
      <Text style={styles.helper}>The code will expire after a short time.</Text>
    </Shell>
  );
};

export const ResetPhoneScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { reset, updateReset } = usePasswordReset();
  const normalizePhoneValue = value => {
    const digits = String(value || '').replace(/\D/g, '').replace(/^91/, '');
    return `+91${digits}`;
  };
  const [phone, setPhone] = useState(() => normalizePhoneValue(reset.phone || ''));
  const send = async () => {
    const digits = phoneDigits(phone);
    if (digits.length < 7) return showAppAlert('Invalid phone number', 'Please enter a valid phone number.');

    try {
      await sendResetPhoneOtp(phone.trim());
      updateReset({ phone: phone.trim(), method: 'phone', resetToken: '', phoneOtpResendAt: Date.now() + 30000, phoneOtpMessage: '' });
      navigation.navigate('ResetPhoneCode');
    } catch (error) {
      showAppAlert('Unable to send code', error.message || 'Please try again later.');
    }
  };
  return (
    <Shell navigation={navigation}>
      <Header eyebrow="SMS RECOVERY" title="Reset password" subtitle={<>We will send a secure verification code to your phone{`\n`}number so you can get back in.</>} />
      <View style={styles.surface}>
        <Text style={styles.surfaceLabel}>DELIVERY DETAILS</Text>
        <Text style={styles.label}>Phone Number</Text>
        <View style={styles.phoneShell}>
          <Text style={styles.countryCode}>+91</Text>
          <PhoneIcon />
          <TextInput
            style={styles.phoneInput}
            placeholder="98765 43210"
            placeholderTextColor="#9AA59C"
            value={phone.replace(/^\+91/, '')}
            onChangeText={text => setPhone(normalizePhoneValue(text))}
            keyboardType="phone-pad"
          />
        </View>
        <ActionButton title="Send code" onPress={send} disabled={phoneDigits(phone).length < 7} />
      </View>
      <Text style={styles.helper}>We will never share your phone number.</Text>
    </Shell>
  );
};

const ResetCodeScreen = ({ navigation, method }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { reset, updateReset } = usePasswordReset();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [errorMessage, setErrorMessage] = useState('');
  const [now, setNow] = useState(Date.now());
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const destination = method === 'email' ? reset.email : reset.phone;
  const resendAt = method === 'email' ? reset.emailOtpResendAt : reset.phoneOtpResendAt;
  const attempts = reset.emailOtpAttempts || 0;
  const lockedUntil = method === 'email' ? reset.emailOtpLockedUntil : 0;
  const requiresNewOtp = method === 'email' && reset.emailOtpRequiresNew;
  const secondsRemaining = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const lockSecondsRemaining = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const resend = async () => {
    if (secondsRemaining > 0 || lockSecondsRemaining > 0 || resending) return;
    setResending(true);
    try {
      if (method === 'email') {
        await sendResetEmailOtp(reset.email);
        updateReset({
          emailOtpResendAt: Date.now() + 30000,
          emailOtpAttempts: 0,
          emailOtpLockedUntil: 0,
          emailOtpRequiresNew: false,
          emailOtpMessage: '',
        });
      } else {
        await sendResetPhoneOtp(reset.phone);
        updateReset({ phoneOtpResendAt: Date.now() + 30000, phoneOtpMessage: '' });
      }
      setOtp(['', '', '', '', '', '']);
      setErrorMessage('');
    } catch (error) {
      showAppAlert('Unable to resend code', error.message || 'Please try again later.');
    } finally {
      setResending(false);
    }
  };
  const submit = async () => {
    if (lockSecondsRemaining > 0 || requiresNewOtp || verifying) return;
    if (otp.join('').length !== 6) return showAppAlert('Invalid code', 'Please enter the 6-digit verification code.');
    setVerifying(true);
    try {
      let verificationResponse;
      if (method === 'email') {
        verificationResponse = await verifyResetEmailOtp(reset.email, otp.join(''));
      } else {
        verificationResponse = await verifyResetPhoneOtp(reset.phone, otp.join(''));
      }
      const resetToken = verificationResponse?.data?.resetToken;
      if (!resetToken) {
        throw new Error('Password reset could not be authorized. Please update the BookBazar app and API, then request a new code.');
      }
      updateReset({ resetToken });
      updateReset({ emailOtpMessage: '', phoneOtpMessage: '' });
      setErrorMessage('');
      navigation.navigate('NewPassword');
    } catch (error) {
      const message = error.message || 'Please check the code and try again.';
      const normalizedMessage = message.toLowerCase();
      if (normalizedMessage.includes('expired')) {
        const expiredMessage = 'This verification code has expired. Request a new OTP.';
        updateReset(method === 'email'
          ? { emailOtpRequiresNew: true, emailOtpMessage: expiredMessage }
          : { phoneOtpMessage: expiredMessage });
        setErrorMessage(expiredMessage);
      } else if (normalizedMessage.includes('incorrect') || normalizedMessage.includes('too many')) {
        const nextAttempts = attempts + 1;
        const needsNewCode = method === 'email' && normalizedMessage.includes('request a new code');
        const locked = method === 'email' && !needsNewCode && (error.status === 429 || nextAttempts >= 2 || normalizedMessage.includes('too many'));
        const errorText = locked
          ? 'Too many incorrect attempts. Please try again in 120 seconds.'
          : needsNewCode
            ? 'The lock period has ended. Request a new OTP to continue.'
            : normalizedMessage.includes('too many')
            ? 'Too many incorrect attempts. Request a new OTP.'
            : 'Incorrect verification code. Please try again.';
        updateReset(method === 'email'
          ? {
            emailOtpAttempts: locked || needsNewCode ? 2 : nextAttempts,
            emailOtpLockedUntil: locked ? Date.now() + 120000 : 0,
            emailOtpRequiresNew: locked || needsNewCode,
            emailOtpMessage: errorText,
          }
          : { phoneOtpMessage: errorText });
        setErrorMessage(errorText);
      } else {
        setErrorMessage(message);
      }
    } finally {
      setVerifying(false);
    }
  };
  const displayedError = lockSecondsRemaining > 0
    ? `Too many incorrect attempts. Please try again in ${lockSecondsRemaining} seconds.`
    : requiresNewOtp && attempts >= 2
      ? 'The lock period has ended. Request a new OTP to continue.'
      : errorMessage || (method === 'email' ? reset.emailOtpMessage : reset.phoneOtpMessage);
  return (
    <RegistrationShell navigation={navigation}>
      <RegistrationHeader step="02" eyebrow={method === 'email' ? 'PASSWORD RECOVERY' : 'PHONE RECOVERY'} title={method === 'email' ? 'Check your inbox' : 'Check your phone'} subtitle={method === 'email' ? 'Enter the six-digit code we sent to reset your password.' : 'Enter the six-digit code we sent to reset your password.'} />
      <ProgressRail active={2} />
      <RegistrationSurface label={method === 'email' ? 'EMAIL VERIFICATION' : 'PHONE VERIFICATION'}>
        <View style={signupStyles.destination}><View style={signupStyles.destinationDot} /><Text style={signupStyles.destinationText}>{destination}</Text></View>
        <Text style={signupStyles.label}>Your code</Text>
        <OtpBoxes
          value={otp}
          onChange={value => { setOtp(value); setErrorMessage(''); }}
          disabled={lockSecondsRemaining > 0 || requiresNewOtp}
        />
        {displayedError ? <Text style={recoveryStyles.error}>{displayedError}</Text> : null}
        <View style={signupStyles.helperRow}>
          <TouchableOpacity onPress={resend} disabled={secondsRemaining > 0 || lockSecondsRemaining > 0 || resending}>
            <Text style={[signupStyles.link, (secondsRemaining > 0 || lockSecondsRemaining > 0 || resending) && recoveryStyles.disabledLink]}>
              {lockSecondsRemaining > 0
                ? `Try again in ${lockSecondsRemaining}s`
                : secondsRemaining > 0
                  ? `Resend OTP in ${secondsRemaining}s`
                  : 'Resend OTP'}
            </Text>
          </TouchableOpacity>
        </View>
        <PrimaryButton title={verifying ? 'Verifying...' : 'Verify code'} onPress={submit} disabled={otp.join('').length !== 6 || verifying || lockSecondsRemaining > 0 || requiresNewOtp} />
      </RegistrationSurface>
    </RegistrationShell>
  );
};

const recoveryStyles = {
  error: { color: '#B42318', fontSize: 12, lineHeight: 18, marginBottom: 12 },
  disabledLink: { opacity: 0.45 },
};

export const ResetEmailCodeScreen = props => <ResetCodeScreen {...props} method="email" />;
export const ResetPhoneCodeScreen = props => <ResetCodeScreen {...props} method="phone" />;

export const NewPasswordScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { reset, updateReset } = usePasswordReset();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [updating, setUpdating] = useState(false);
  const valid = password.length >= 8 && /\d/.test(password) && /[a-zA-Z]/.test(password) && password === confirm;
  const submit = async () => {
    if (!valid) return showAppAlert('Invalid password', 'Use at least 8 characters, including a letter and a number, and confirm it correctly.');
    if (!reset.resetToken) return showAppAlert('Reset expired', 'Verify a new code before changing your password.');
    setUpdating(true);
    try {
      await submitPasswordReset(reset.method, reset.method === 'email' ? reset.email : reset.phone, reset.resetToken, password);
      updateReset({ resetToken: '' });
      navigation.replace('PasswordChanged');
    } catch (error) {
      showAppAlert('Unable to update password', error.message || 'Please verify a new code and try again.');
    } finally {
      setUpdating(false);
    }
  };
  const passwordField = (label, value, setter, shown, toggle) => (
    <View style={styles.fieldGroup}><Text style={styles.label}>{label}</Text><View style={styles.passwordShell}><TextInput style={styles.passwordInput} value={value} onChangeText={setter} secureTextEntry={!shown} placeholder="Enter password" placeholderTextColor="#9AA59C" /><TouchableOpacity onPress={toggle} style={styles.eye}><Eye hidden={!shown} /></TouchableOpacity></View></View>
  );
  return (
    <Shell navigation={navigation}>
      <Header eyebrow="SECURITY UPDATE" title="Create a new password" subtitle="Choose something strong and memorable for your next login." />
      <View style={styles.surface}><Text style={styles.surfaceLabel}>NEW CREDENTIALS</Text>{passwordField('New Password', password, setPassword, showPassword, () => setShowPassword(!showPassword))}{passwordField('Confirm Password', confirm, setConfirm, showConfirm, () => setShowConfirm(!showConfirm))}<View style={styles.passwordRules}><Text style={[styles.ruleText, password.length >= 8 && styles.good]}>• 8+ characters</Text><Text style={[styles.ruleText, /\d/.test(password) && styles.good]}>• One number</Text><Text style={[styles.ruleText, /[a-zA-Z]/.test(password) && styles.good]}>• One letter</Text></View><ActionButton title={updating ? 'Updating password...' : 'Update password'} onPress={submit} disabled={!valid || updating} /></View>
    </Shell>
  );
};

const PasswordChangedIllustration = () => <Svg width={220} height={132} viewBox="0 0 320 190" fill="none"><Path d="M70 151h180" stroke={PRIMARY_GREEN} strokeWidth={2}/><Path d="M129 151v-47h62v47M119 104h82l-10-18h-62l-10 18Z" stroke={PRIMARY_GREEN} strokeWidth={3}/><Path d="M160 104v47M140 125h15m-15 12h15" stroke={PRIMARY_GREEN} strokeWidth={3}/><Path d="M160 86V42M143 52c-10 5-16 14-18 25m35-25c10 5 16 14 18 25M134 67c-7 4-11 10-12 16m45-16c7 4 11 10 12 16" stroke={PRIMARY_GREEN} strokeWidth={3} strokeLinecap="round"/><Path d="M160 31l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1 5-10Z" stroke="#F0B500" strokeWidth={3}/><Path d="M112 55l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Zm96 0 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z" stroke="#F0B500" strokeWidth={3}/><Rect x="151" y="126" width="18" height="25" stroke={PRIMARY_GREEN} strokeWidth={2}/></Svg>;

export const PasswordChangedScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  return (
    <Shell navigation={navigation} contentStyle={styles.changedSuccessContent}>
      <View style={styles.changedIllustrationStage}>
        <View style={styles.changedSoftShape} />
        <View style={styles.changedAccentDot} />
        <View style={styles.changedIllustration}>
          <PasswordChangedIllustration />
        </View>
      </View>
      <View style={styles.changedCopyBlock}>
        <View style={styles.changedRule} />
        <Text style={styles.changedTitle}>Password updated</Text>
        <Text style={styles.changedDescription}>
          Your password has been changed successfully. You can now sign in with your new password.
        </Text>
      </View>
      <View style={styles.changedActionArea}>
        <TouchableOpacity
          style={styles.changedButton}
          onPress={() => navigation.replace('Login')}
          activeOpacity={0.85}>
          <Text style={styles.changedButtonText}>Back to Login</Text>
          <Text style={styles.changedArrow}>→</Text>
        </TouchableOpacity>
        <Text style={styles.changedFooter}>SECURE ACCOUNT RECOVERY</Text>
      </View>
    </Shell>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F2' },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 15, paddingBottom: 28 },
  back: { width: 34, height: 34, justifyContent: 'center', marginBottom: 22 },
  header: { marginBottom: 25 },
  eyebrow: { color: PRIMARY_GREEN, fontSize: 10, fontWeight: '800', letterSpacing: 1.7, marginBottom: 9 },
  title: { color: '#172019', fontSize: 29, lineHeight: 35, fontWeight: '700', maxWidth: 330 },
  subtitle: { color: '#7F8B82', fontSize: 14, lineHeight: 21, marginTop: 7, maxWidth: 325 },
  destination: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F4E5', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, marginTop: 13 },
  destinationDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: PRIMARY_GREEN, marginRight: 8 },
  destinationText: { color: '#426345', fontSize: 13, fontWeight: '700' },
  surface: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 21, shadowColor: '#52634F', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 4 },
  surfaceLabel: { color: '#96A49A', fontSize: 10, fontWeight: '800', letterSpacing: 1.4, marginBottom: 18 },
  fieldGroup: { marginBottom: 17 },
  label: { color: '#263128', fontSize: 13, fontWeight: '700', marginBottom: 8 },
  input: { height: 52, borderRadius: 14, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', paddingHorizontal: 15, color: '#1E281F', fontSize: 15 },
  tallInput: { height: 54 },
  phoneShell: { height: 54, borderRadius: 14, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10 },
  countryCode: { color: '#426345', fontSize: 14, fontWeight: '800', minWidth: 32 },
  phoneInput: { flex: 1, height: '100%', fontSize: 15, color: '#1E281F' },
  passwordShell: { height: 54, borderRadius: 14, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', paddingLeft: 15, paddingRight: 11, flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, height: '100%', fontSize: 15, color: '#1E281F' },
  eye: { padding: 5 },
  action: { height: 56, borderRadius: 16, backgroundColor: PRIMARY_GREEN, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4, shadowColor: PRIMARY_GREEN, shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 4 },
  disabled: { opacity: 0.42 },
  actionText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  actionArrow: { color: '#FFFFFF', fontSize: 20, marginLeft: 10 },
  helper: { color: '#A7B0A8', fontSize: 11, textAlign: 'center', marginTop: 20 },
  codeContent: { paddingBottom: 34 },
  codeSurface: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 21, shadowColor: '#52634F', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 4 },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 17 },
  otpBox: { width: 56, height: 62, borderRadius: 16, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', textAlign: 'center', textAlignVertical: 'center', color: '#1E281F', fontSize: 24, fontWeight: '800', paddingVertical: 0 },
  otpFocused: { borderColor: PRIMARY_GREEN, backgroundColor: '#F4FAF2', borderWidth: 2 },
  otpErrorBox: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0C7C7', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 16 },
  otpErrorTitle: { color: '#9E2B2B', fontSize: 13, fontWeight: '800', textAlign: 'left' },
  otpErrorText: { color: '#6F4A4A', fontSize: 12, lineHeight: 18, marginTop: 3, textAlign: 'left' },
  resend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  resendHelper: { color: '#A7B0A8', fontSize: 11, marginTop: 0, marginRight: 4 },
  link: { color: PRIMARY_GREEN, fontSize: 12, fontWeight: '800', includeFontPadding: false },
  passwordRules: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 5, marginTop: -4, marginBottom: 11 },
  ruleText: { color: '#9AA59C', fontSize: 11 },
  good: { color: PRIMARY_GREEN },
  changedSuccessContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 24,
  },
  changedIllustrationStage: {
    height: 260,
    marginTop: 8,
    alignItems: 'center',
    justify: 'center',
    position: 'relative',
  },
  changedSoftShape: {
    position: 'absolute',
    width: 238,
    height: 198,
    borderRadius: 118,
    backgroundColor: '#E5F1E1',
    transform: [{ rotate: '-8deg' }],
  },
  changedAccentDot: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#E7B13C',
    top: 34,
    right: 74,
  },
  changedIllustration: {
    zIndex: 1,
    transform: [{ scale: 1.15 }],
  },
  changedCopyBlock: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  changedRule: {
    width: 38,
    height: 4,
    borderRadius: 4,
    backgroundColor: PRIMARY_GREEN,
    marginBottom: 18,
  },
  changedTitle: {
    color: '#172019',
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '700',
    textAlign: 'center',
  },
  changedDescription: {
    color: '#7F8B82',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 300,
    marginTop: 10,
  },
  changedActionArea: {
    marginTop: 'auto',
    paddingTop: 30,
  },
  changedButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    backgroundColor: PRIMARY_GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  changedButtonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  changedArrow: { color: '#FFFFFF', fontSize: 20, marginLeft: 10 },
  changedFooter: {
    color: '#A7B0A8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    textAlign: 'center',
    marginTop: 14,
  },
});
