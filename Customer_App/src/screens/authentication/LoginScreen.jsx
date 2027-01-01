import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import BookBazarLogo from '../../../assets/BookBazar.svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { useCart } from '../../context/CartContext';
import { loginUser } from '../../services/api';
import { registerCurrentCustomerFcmToken } from '../../services/fcm';

import { useSaved } from '../../context/SavedContext';

const PRIMARY_GREEN = '#54AE44';

const EyeIcon = ({ hidden }) => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">{hidden ? <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19M1 1l22 22" stroke="#7D8A80" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /> : <><Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="#7D8A80" strokeWidth={1.8} /><Circle cx="12" cy="12" r="3" stroke="#7D8A80" strokeWidth={1.8} /></>}</Svg>;
const MailIcon = () => <Svg width={18} height={18} viewBox="0 0 24 24" fill="none"><Rect x="3" y="5" width="18" height="14" rx="2" stroke="#7D8A80" strokeWidth={1.8} /><Path d="m4 7 8 6 8-6" stroke="#7D8A80" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>;

const LoginScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [focusedField, setFocusedField] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [lockoutEndsAt, setLockoutEndsAt] = useState(0);
  const [lockoutSecondsRemaining, setLockoutSecondsRemaining] = useState(0);
  const [longLockout, setLongLockout] = useState(false);
  const { refreshCart } = useCart();
  const { syncWithServer: syncWishlist } = useSaved();
  const passwordInput = useRef(null);
  const isLockedOut = lockoutSecondsRemaining > 0;
  useEffect(() => {
    if (!lockoutEndsAt) {
      setLockoutSecondsRemaining(0);
      return undefined;
    }

    const updateRemainingTime = () => {
      const secondsRemaining = Math.max(0, Math.ceil((lockoutEndsAt - Date.now()) / 1000));
      setLockoutSecondsRemaining(secondsRemaining);
      if (secondsRemaining === 0) {
        setLockoutEndsAt(0);
        setLongLockout(false);
        setPasswordError('');
      }
    };

    updateRemainingTime();
    const timer = setInterval(updateRemainingTime, 250);
    return () => clearInterval(timer);
  }, [lockoutEndsAt]);

  const handleLogin = async () => {
    if (loggingIn || lockoutSecondsRemaining > 0) return;

    setEmailError('');
    setPasswordError('');
    if (!email.trim()) {
      setEmailError('Email, phone number, or username is required');
      return;
    }
    if (!password) {
      setPasswordError('Password is required');
      return;
    }

    setLoggingIn(true);
    try {
      const response = await loginUser(email.trim(), password);
      const token = response?.data?.token;
      const user = response?.data?.user;
      if (!token || !user) {
        throw new Error('Login succeeded but the server returned an incomplete session.');
      }
      await AsyncStorage.setItem('@bookbazar/auth-token', token);
      await AsyncStorage.setItem('@bookbazar/user', JSON.stringify(user));
      if (user.username || user.name) {
        await AsyncStorage.setItem('@bookbazar/current-username', user.username || user.name);
      }
      await AsyncStorage.setItem(
        '@bookbazar/user-profile-details',
        JSON.stringify({
          name: user.name || '',
          email: user.email || '',
          mobile: user.phone || user.mobile || '',
          username: user.username || user.name || '',
        })
      );

      await AsyncStorage.setItem('hasSeenSubscription', 'false');
      await refreshCart();
      await syncWishlist().catch(() => { });

      // Directly register the device token right after login so real Android push notifications work immediately.
      await registerCurrentCustomerFcmToken().catch(fcmError => {
        console.log('[LoginScreen] FCM registration failed after login', {
          message: fcmError?.message || 'Unknown FCM error',
        });
      });
      navigation.reset({
        index: 0,
        routes: [{ name: 'Subscription' }],
      });
    } catch (error) {
      const message = error?.message || 'Invalid credentials';
      const isNetworkFailure =
        message === 'Unable to reach the BookBazar server' ||
        message.toLowerCase().includes('network request failed') ||
        message.toLowerCase().includes('failed to fetch');

      console.log('[LoginScreen] Auth error', {
        message,
        isNetworkFailure,
      });

      if (isNetworkFailure) {
        setPasswordError('Check your internet connection and try again.');
        return;
      }

      const cleanMessage = message.startsWith('[') ? message.replace(/^\[[^\]]+\]\s*/, '') : message;
      if (error?.status === 429 && error?.retryAfter > 0) {
        setLongLockout(error.retryAfter >= 60 * 60);
        setLockoutEndsAt(Date.now() + error.retryAfter * 1000);
      }
      setPasswordError(cleanMessage || 'Login failed. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const formatLockoutTime = () => {
    if (!longLockout) return `${lockoutSecondsRemaining}s`;
    const totalMinutes = Math.ceil(lockoutSecondsRemaining / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7F2" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.topRow, headerStyles.topRow]}>
            <View style={headerStyles.welcomeBlock}>
              <Text variant="h2" style={styles.heading}>Welcome Back!</Text>
              <Text style={styles.subheading}>Pick up where your next story begins.</Text>
            </View>
            <View style={headerStyles.brandBlock}>
              <BookBazarLogo width={130} height={52} style={headerStyles.brandLogo} />
              <Text style={headerStyles.eyebrow}>BOOKBAZAR</Text>
            </View>
          </View>
          <View style={[styles.formCard, headerStyles.formCard]}>
            <Text style={styles.cardKicker}>YOUR READING ROOM</Text>
            <Text variant="h2" style={styles.cardTitle}>Sign in to continue</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email, phone number, or username</Text>
              <View
                style={[
                  styles.inputShell,
                  focusedField === 'email' && styles.inputFocused,
                  emailError && styles.inputError,
                ]}>
                <MailIcon />
                <TextInput
                  style={styles.input}
                  placeholder="Email, Phone number, Username"
                  placeholderTextColor="#9AA59C"
                  value={email}
                  onChangeText={value => {
                    setEmail(value);
                    setEmailError('');
                  }}
                  keyboardType="default"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField('')}
                  onSubmitEditing={() => passwordInput.current?.focus()}
                />
              </View>
              {emailError ? <Text style={styles.error}>{emailError}</Text> : null}
            </View>
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Password</Text>
                <TouchableOpacity
                  onPress={() => {
                    const entered = email.trim();
                    const initialEmail = entered.includes('@') ? entered : '';
                    navigation.navigate('ResetPassword', { email: initialEmail });
                  }}>
                  <Text style={styles.forgot}>Forgot password?</Text>
                </TouchableOpacity>
              </View>
              <View
                style={[
                  styles.inputShell,
                  focusedField === 'password' && styles.inputFocused,
                  passwordError && styles.inputError,
                ]}>
                <TextInput
                  ref={passwordInput}
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor="#9AA59C"
                  value={password}
                  onChangeText={value => {
                    setPassword(value);
                    setPasswordError('');
                  }}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField('')}
                  onSubmitEditing={handleLogin}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eye}>
                  <EyeIcon hidden={!showPassword} />
                </TouchableOpacity>
              </View>
              {passwordError || isLockedOut ? (
                <Text style={styles.error}>
                  {isLockedOut
                    ? `Login is temporarily locked. Try again in ${longLockout ? formatLockoutTime() : `${lockoutSecondsRemaining} seconds`}.`
                    : passwordError}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              style={[styles.loginButton, (loggingIn || isLockedOut) && styles.loginButtonDisabled]}
              onPress={handleLogin}
              activeOpacity={0.85}
              disabled={loggingIn || isLockedOut}>
              <Text style={styles.loginButtonText}>
                {isLockedOut ? `Try again in ${formatLockoutTime()}` : loggingIn ? 'Signing in...' : 'Login'}
              </Text>
              {!isLockedOut ? <Text style={styles.buttonArrow}>↗</Text> : null}
            </TouchableOpacity>
            <View style={styles.signupRow}>
              <Text style={styles.muted}>New to BookBazar? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                <Text style={styles.link}>Create an account</Text>
              </TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity
            style={helpSupportStyles.button}
            onPress={() => navigation.navigate('HelpSupport')}
            activeOpacity={0.8}
            accessibilityRole="button">
            <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
              <Path
                d="M4 13v-1a8 8 0 0116 0v1m-16 0v3a2 2 0 002 2h1v-6H6a2 2 0 00-2 2zm16 0v3a2 2 0 01-2 2h-1v-6h1a2 2 0 012 2zm-8 5h2"
                stroke={PRIMARY_GREEN}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <Text style={helpSupportStyles.text}>Help &amp; Support</Text>
          </TouchableOpacity>
          <View style={styles.footer}>
            <Text style={styles.footerText}>Curated stories. Delivered beautifully.</Text>
            <View style={styles.footerRule} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: '#F5F7F2' }, flex: { flex: 1 }, content: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 26, paddingBottom: 24 }, topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, brandLogo: { width: 173, height: 68 }, eyebrow: { color: PRIMARY_GREEN, fontSize: 11, fontWeight: '800', letterSpacing: 2.2, marginBottom: 10 }, heading: { color: '#172019', fontWeight: '700' }, subheading: { color: '#7F8B82', fontSize: 14, lineHeight: 20, marginTop: 5, maxWidth: 225 }, accentLine: { height: 4, backgroundColor: '#DCE8D8', borderRadius: 4, marginTop: 24, marginBottom: 20 }, accentFill: { width: '34%', height: 4, borderRadius: 4, backgroundColor: PRIMARY_GREEN }, formCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 22, marginTop: 20, shadowColor: '#52634F', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 22, elevation: 5 }, cardKicker: { color: '#96A49A', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 }, cardTitle: { color: '#1B241D', fontSize: 23, fontWeight: '700', marginTop: 7, marginBottom: 22 }, inputGroup: { marginBottom: 18 }, labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, label: { color: '#263128', fontSize: 13, fontWeight: '700', marginBottom: 8 }, forgot: { color: PRIMARY_GREEN, fontSize: 12, fontWeight: '700', marginBottom: 8 }, inputShell: { height: 54, borderRadius: 14, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15 }, inputFocused: { borderColor: PRIMARY_GREEN, backgroundColor: '#FFFFFF' }, inputError: { borderColor: '#BA1A1A' }, input: { flex: 1, height: '100%', fontSize: 15, color: '#1E281F', paddingHorizontal: 11 }, eye: { padding: 5 }, error: { color: '#BA1A1A', fontSize: 12, marginTop: 5 }, loginButton: { height: 56, backgroundColor: PRIMARY_GREEN, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 3, shadowColor: PRIMARY_GREEN, shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.22, shadowRadius: 10, elevation: 4 }, loginButtonDisabled: { backgroundColor: '#93B98B', shadowOpacity: 0, elevation: 0 }, loginButtonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' }, buttonArrow: { color: '#FFFFFF', fontSize: 20, marginLeft: 10, marginTop: -2 }, signupRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 21 }, muted: { color: '#8A958C', fontSize: 13 }, link: { color: PRIMARY_GREEN, fontSize: 13, fontWeight: '800' }, footer: { alignItems: 'center', marginTop: 'auto', paddingTop: 30 }, footerText: { color: '#A7B0A8', fontSize: 11 }, footerRule: { width: 42, height: 3, borderRadius: 3, backgroundColor: '#C9DDC5', marginTop: 10 } });
const helpSupportStyles = StyleSheet.create({
  button: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 16,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE8D8',
  },
  text: {
    color: PRIMARY_GREEN,
    fontSize: 14,
    fontWeight: '700',
  },
});
const headerStyles = StyleSheet.create({ topRow: { alignItems: 'flex-start' }, welcomeBlock: { paddingTop: 2 }, brandBlock: { alignItems: 'center' }, brandLogo: { width: 130, height: 52 }, eyebrow: { color: PRIMARY_GREEN, marginTop: 4, marginBottom: 0, fontSize: 10, letterSpacing: 2 }, formCard: { marginTop: 16 } });

export default LoginScreen;
