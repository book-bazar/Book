import React, { useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import { showAppAlert } from '../../components/AppAlert';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import { useStatusBar } from '../../hooks/useStatusBar';
import { useRegistration } from '../../context/RegistrationContext';
import { checkUsernameAvailability, sendEmailOtp } from '../../services/api';
import { EyeIcon, Field, PrimaryButton, ProgressRail, RegistrationHeader, RegistrationShell, RegistrationSurface, styles } from './SignupUi';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[a-z0-9._]{3,20}$/;
const SignupScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { registration, updateRegistration } = useRegistration();
  const [name, setName] = useState(registration.name);
  const [username, setUsername] = useState(registration.username);
  const [email, setEmail] = useState(registration.email);
  const [password, setPassword] = useState(registration.password);
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState('');
  const [registering, setRegistering] = useState(false);
  const valid = password.length >= 8 && /\d/.test(password) && /[a-zA-Z]/.test(password);
  const normalizedUsername = username.trim().toLowerCase();
  const register = async () => {
    if (!name.trim()) return showAppAlert('Name required', 'Please enter your name.');
    if (!usernamePattern.test(normalizedUsername)) return showAppAlert('Invalid username', 'Use 3–20 lowercase letters, numbers, periods, or underscores.');
    if (!emailPattern.test(email)) return showAppAlert('Invalid email', 'Please enter a valid email address.');
    if (!valid) return showAppAlert('Password is too weak', 'Use at least 8 characters, including a letter and a number.');
    setRegistering(true);
    let failedStep = 'username check';
    try {
      const usernameResult = await checkUsernameAvailability(normalizedUsername);
      if (!usernameResult?.data?.available) {
        showAppAlert('Username unavailable', 'That username is already taken. Please choose another.');
        return;
      }
      updateRegistration({ name: name.trim(), username: normalizedUsername, email: email.trim(), password });
      failedStep = 'email verification';
      const otpResponse = await sendEmailOtp(email.trim());
      updateRegistration({
        name: name.trim(),
        username: normalizedUsername,
        email: email.trim(),
        password,
        emailDemoOtp: otpResponse?.data?.mode === 'demo' ? otpResponse.data.otp || '' : '',
        emailOtpResendAt: Date.now() + 30000,
        emailOtpAttempts: 0,
        emailOtpLockedUntil: 0,
        emailOtpRequiresNew: false,
        emailOtpMessage: '',
        phone: '',
        phoneDemoOtp: '',
        emailVerified: false,
        phoneVerified: false,
      });
      navigation.navigate('EmailVerification');
    } catch (error) {
      showAppAlert(
        failedStep === 'username check' ? 'Username check unavailable' : 'Email verification unavailable',
        error.message || `We could not complete the ${failedStep}. Please try again.`
      );
    } finally {
      setRegistering(false);
    }
  };
  const rule = (label, passes) => <View style={styles.rule}><Text style={[styles.ruleIcon, passes ? styles.ruleGood : styles.ruleBad]}>{passes ? '✓' : '×'}</Text><Text style={styles.ruleText}>{label}</Text></View>;
  return <RegistrationShell navigation={navigation}><RegistrationHeader step="01" eyebrow="BEGIN YOUR JOURNEY" title="Create your account" subtitle="A little closer to your next favorite book." /><ProgressRail active={1} /><RegistrationSurface label="YOUR DETAILS"><Field label="Name" placeholder="Your name" value={name} onChangeText={setName} autoCapitalize="words" onFocus={() => setFocused('name')} onBlur={() => setFocused('')} inputStyle={focused === 'name' && styles.inputFocused} /><Field label="Username" placeholder="Choose a unique username" value={username} onChangeText={value => setUsername(value.toLowerCase().replace(/\s/g, ''))} autoCapitalize="none" autoCorrect={false} onFocus={() => setFocused('username')} onBlur={() => setFocused('')} inputStyle={focused === 'username' && styles.inputFocused} /><Text style={localStyles.usernameHint}>3–20 characters: letters, numbers, periods, or underscores.</Text><Field label="Email" placeholder="Your email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} onFocus={() => setFocused('email')} onBlur={() => setFocused('')} inputStyle={focused === 'email' && styles.inputFocused} /><View style={styles.fieldGroup}><Text style={styles.label}>Password</Text><View style={[styles.passwordShell, focused === 'password' && styles.inputFocused]}><TextInput style={styles.passwordInput} placeholder="Your password" placeholderTextColor="#9AA59C" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} onFocus={() => setFocused('password')} onBlur={() => setFocused('')} /><TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eye}><EyeIcon hidden={!showPassword} /></TouchableOpacity></View>{(focused === 'password' || password.length > 0) && <View style={styles.rules}>{rule('Minimum 8 characters', password.length >= 8)}{rule('Atleast 1 number (1-9)', /\d/.test(password))}{rule('Atleast lowercase or uppercase letters', /[a-zA-Z]/.test(password))}</View>}</View><PrimaryButton title={registering ? 'Checking username...' : 'Register'} onPress={register} disabled={registering || !name.trim() || !usernamePattern.test(normalizedUsername) || !emailPattern.test(email) || !valid} /></RegistrationSurface><View style={localStyles.signin}><Text style={styles.helper}>Have an account? </Text><TouchableOpacity onPress={() => navigation.navigate('Login')}><Text style={styles.link}>Sign In</Text></TouchableOpacity></View><TouchableOpacity style={localStyles.supportCard} onPress={() => navigation.navigate('HelpSupport')} activeOpacity={0.88} accessibilityRole="button"><LinearGradient colors={['#173D2A', '#236B3B', '#328C47']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={localStyles.supportGradient}><View style={localStyles.supportIcon}><Svg width={22} height={22} viewBox="0 0 24 24" fill="none"><Path d="M4 13v-1a8 8 0 0116 0v1m-16 0v3a2 2 0 002 2h1v-6H6a2 2 0 00-2 2zm16 0v3a2 2 0 01-2 2h-1v-6h1a2 2 0 012 2zm-8 5h2" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg></View><View style={localStyles.supportCopy}><Text style={localStyles.supportEyebrow}>BOOKBAZAR CARE</Text><Text style={localStyles.supportTitle}>Need a hand?</Text><Text style={localStyles.supportDescription}>Chat with our support assistant</Text></View><View style={localStyles.supportArrow}><Svg width={18} height={18} viewBox="0 0 24 24" fill="none"><Path d="M9 18l6-6-6-6" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg></View></LinearGradient></TouchableOpacity><View style={localStyles.terms}><Text style={styles.helper}>By clicking Register, you agree to our</Text><TouchableOpacity><Text style={styles.link}>Terms and Data Policy.</Text></TouchableOpacity></View></RegistrationShell>;
};

const localStyles = {
  signin: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  supportCard: {
    marginTop: 22,
    borderRadius: 18,
    shadowColor: '#173D2A',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  supportGradient: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderRadius: 18,
    overflow: 'hidden',
  },
  supportIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginRight: 13,
  },
  supportCopy: { flex: 1 },
  supportEyebrow: {
    color: '#C9F5D0',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  supportTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  supportDescription: { color: '#E1F4E5', fontSize: 11, marginTop: 3 },
  supportArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginLeft: 8,
  },
  terms: { alignItems: 'center', marginTop: 20 },
  usernameHint: { color: '#9AA59C', fontSize: 11, marginTop: -9, marginBottom: 16 },
};
export default SignupScreen;
