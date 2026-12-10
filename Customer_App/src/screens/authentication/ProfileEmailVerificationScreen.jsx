import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { showAppAlert } from '../../components/AppAlert';
import { AppText as Text } from '../../components/AppText';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStatusBar } from '../../hooks/useStatusBar';
import { sendProfileEmailOtp, verifyProfileEmailOtp } from '../../services/api';
import {
  OtpBoxes,
  PrimaryButton,
  RegistrationHeader,
  RegistrationShell,
  RegistrationSurface,
  styles,
} from './SignupUi';

const ProfileEmailVerificationScreen = ({ navigation, route }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const email = route?.params?.email || '';
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const initialSendStarted = useRef(false);

  useEffect(() => {
    if (secondsRemaining <= 0) return undefined;
    const timer = setTimeout(() => setSecondsRemaining(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsRemaining]);

  const sendCode = useCallback(async () => {
    if (sending || secondsRemaining > 0) return;
    setSending(true);
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Please sign in again to verify your email.');

      const response = await sendProfileEmailOtp(token);
      setOtp(['', '', '', '', '', '']);
      setSecondsRemaining(30);
      if (response?.data?.mode === 'demo') {
        showAppAlert('Demo email code', `Your verification code is ${response.data.otp}`);
      } else {
        showAppAlert('Code sent', 'Check your inbox for the verification code.');
      }
    } catch (error) {
      showAppAlert('Unable to send code', error.message || 'Please try again later.');
    } finally {
      setSending(false);
    }
  }, [sending, secondsRemaining]);

  useEffect(() => {
    if (initialSendStarted.current) return;
    initialSendStarted.current = true;
    sendCode();
  }, [sendCode]);

  const verify = async () => {
    if (otp.join('').length !== 6) {
      showAppAlert('Invalid code', 'Please enter the 6-digit verification code.');
      return;
    }

    setVerifying(true);
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Please sign in again to verify your email.');
      await verifyProfileEmailOtp(token, otp.join(''));
      showAppAlert('Email verified', 'Your email address is now verified.', [
        { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      showAppAlert('Email verification failed', error.message || 'Please check the code and try again.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <RegistrationShell navigation={navigation}>
      <RegistrationHeader
        step="01"
        eyebrow="VERIFY YOUR EMAIL"
        title="Check your inbox"
        subtitle="Enter the six-digit code we sent to verify the email on your profile."
      />
      <RegistrationSurface label="EMAIL VERIFICATION">
        <View style={styles.destination}>
          <View style={styles.destinationDot} />
          <Text style={styles.destinationText}>{email}</Text>
        </View>
        <Text style={localStyles.prompt}>Your code</Text>
        <OtpBoxes value={otp} onChange={setOtp} disabled={verifying} />
        <View style={styles.helperRow}>
          <Text style={styles.helper}>
            {secondsRemaining > 0 ? `Resend in ${secondsRemaining}s` : 'Didn’t receive it?'}
          </Text>
          {secondsRemaining <= 0 && (
            <TouchableOpacity onPress={sendCode} disabled={sending}>
              <Text style={[styles.link, sending && localStyles.disabledLink]}>
                {sending ? 'Sending…' : ' Resend code'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <PrimaryButton
          title={verifying ? 'Verifying…' : 'Verify email'}
          onPress={verify}
          disabled={otp.join('').length !== 6 || verifying}
        />
      </RegistrationSurface>
    </RegistrationShell>
  );
};

const localStyles = {
  prompt: { color: '#263128', fontSize: 13, fontWeight: '700', marginBottom: 10 },
  disabledLink: { opacity: 0.45 },
};

export default ProfileEmailVerificationScreen;
