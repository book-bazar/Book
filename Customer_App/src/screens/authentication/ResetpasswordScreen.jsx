import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { showAppAlert } from '../../components/AppAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { usePasswordReset } from '../../context/PasswordResetContext';
import { sendResetEmailOtp } from '../../services/api';

const PRIMARY_GREEN = '#54AE44';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RecoveryMark = () => (
  <Svg width={112} height={96} viewBox="0 0 112 96" fill="none">
    <Circle cx="56" cy="48" r="46" fill="#E8F4E5" />
    <Path d="M33 45a24 24 0 112 16" stroke={PRIMARY_GREEN} strokeWidth={3} strokeLinecap="round" />
    <Path d="m29 39 6 7 8-5" stroke={PRIMARY_GREEN} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M55 35h26a6 6 0 016 6v18a6 6 0 01-6 6H55a6 6 0 01-6-6V41a6 6 0 016-6Z" stroke="#D39C33" strokeWidth={2.5} />
    <Path d="M52 39l16 12 16-12" stroke="#D39C33" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const MailIcon = () => (
  <Svg width={25} height={25} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 6.5A2.5 2.5 0 015.5 4h13A2.5 2.5 0 0121 6.5v11a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 17.5v-11zM4 6l8 6 8-6"
      stroke={PRIMARY_GREEN}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ResetpasswordScreen = ({ navigation, route }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { reset, updateReset } = usePasswordReset();
  const routeEmail = String(route?.params?.email || '').trim();
  const [email, setEmail] = useState(routeEmail || reset.email || '');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (routeEmail) {
      setEmail(routeEmail);
      return undefined;
    }
    let active = true;
    const loadSavedEmail = async () => {
      try {
        const rawUser = await AsyncStorage.getItem('@bookbazar/user');
        if (!rawUser || !active) return;
        const user = JSON.parse(rawUser);
        if (active && user?.email) {
          setEmail(prev => prev || String(user.email).trim());
        }
      } catch {
        // Ignore storage read errors
      }
    };
    loadSavedEmail();
    return () => { active = false; };
  }, [routeEmail]);

  const trimmedEmail = email.trim();
  const isValidEmail = emailPattern.test(trimmedEmail);

  const handleResetPassword = async () => {
    if (!isValidEmail) {
      showAppAlert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    setSending(true);
    try {
      await sendResetEmailOtp(trimmedEmail);
      updateReset({
        email: trimmedEmail,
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
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7F2" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <View style={styles.hero}>
            <RecoveryMark />
            <Text style={styles.eyebrow}>ACCOUNT RECOVERY</Text>
            <Text variant="h2" style={styles.title}>Forgot your password?</Text>
            <Text style={styles.subtitle}>
              We will send a 6-digit verification code to your email to get you back into your reading room.
            </Text>
          </View>
          <View style={styles.selectionCard}>
            <Text style={styles.sectionLabel}>EMAIL ADDRESS</Text>
            <View style={[styles.option, styles.optionSelected]}>
              <View style={styles.iconCircle}>
                <MailIcon />
              </View>
              <View style={styles.optionCopy}>
                <Text style={styles.optionTitle}>Email</Text>
                <TextInput
                  style={styles.emailInput}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email address"
                  placeholderTextColor="#93A095"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={handleResetPassword}
                />
              </View>
            </View>
            <TouchableOpacity
              style={[styles.continueButton, (!isValidEmail || sending) && styles.continueButtonDisabled]}
              onPress={handleResetPassword}
              disabled={!isValidEmail || sending}
              activeOpacity={0.85}
            >
              {sending ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text style={styles.continueText}>Reset Password</Text>
                  <Text style={styles.continueArrow}>→</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.footer}>Your account security matters to us.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#F5F7F2' },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 15, paddingBottom: 28 },
  back: { width: 34, height: 34, justifyContent: 'center', marginBottom: 18 },
  backArrow: { color: '#1D281F', fontSize: 37, lineHeight: 30, fontWeight: '300' },
  hero: { alignItems: 'center' },
  eyebrow: { color: PRIMARY_GREEN, fontSize: 10, fontWeight: '800', letterSpacing: 1.8, marginTop: 14 },
  title: { color: '#172019', fontSize: 28, fontWeight: '700', marginTop: 8, textAlign: 'center' },
  subtitle: { color: '#7F8B82', fontSize: 14, lineHeight: 21, maxWidth: 310, textAlign: 'center', marginTop: 8 },
  selectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 19,
    marginTop: 27,
    shadowColor: '#52634F',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 4,
  },
  sectionLabel: { color: '#96A49A', fontSize: 10, fontWeight: '800', letterSpacing: 1.3, marginBottom: 14 },
  option: {
    minHeight: 76,
    borderRadius: 16,
    backgroundColor: '#F7F9F6',
    borderWidth: 1,
    borderColor: '#E7EDE5',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 14,
  },
  optionSelected: { backgroundColor: '#F4FAF2', borderColor: PRIMARY_GREEN },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E8F4E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCopy: { flex: 1, paddingLeft: 12 },
  optionTitle: { color: '#243026', fontSize: 13, fontWeight: '700', marginBottom: 2 },
  emailInput: {
    color: '#172019',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  continueButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: PRIMARY_GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  continueButtonDisabled: { opacity: 0.6 },
  continueText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  continueArrow: { color: '#FFFFFF', fontSize: 20, marginLeft: 10 },
  footer: { color: '#A7B0A8', fontSize: 11, textAlign: 'center', marginTop: 24 },
});

export default ResetpasswordScreen;
