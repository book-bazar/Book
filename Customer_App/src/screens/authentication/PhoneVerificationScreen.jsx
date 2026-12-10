import React, { useEffect, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { showAppAlert } from '../../components/AppAlert';
import { AppText as Text } from '../../components/AppText';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStatusBar } from '../../hooks/useStatusBar';
import { useRegistration } from '../../context/RegistrationContext';
import { registerUser, resendPhoneOtp, verifyPhoneOtp } from '../../services/api';
import { OtpBoxes, PrimaryButton, RegistrationHeader, RegistrationShell, RegistrationSurface, ProgressRail, styles } from './SignupUi';

const PhoneVerificationScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { registration, updateRegistration, clearPassword } = useRegistration();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [secondsRemaining, setSecondsRemaining] = useState(60);
  const [verifying, setVerifying] = useState(false);
  useEffect(() => { if (secondsRemaining <= 0) return undefined; const timer = setInterval(() => setSecondsRemaining(value => value - 1), 1000); return () => clearInterval(timer); }, [secondsRemaining]);
  const submit = async () => {
    if (otp.join('').length !== 6) return showAppAlert('Invalid code', 'Please enter the 6-digit verification code.');
    setVerifying(true);
    try {
      await verifyPhoneOtp(registration.phone, otp.join(''));
      updateRegistration({ phoneVerified: true, phoneDemoOtp: '' });
      const registerResponse = await registerUser({
        name: registration.name,
        username: registration.username,
        email: registration.email,
        password: registration.password,
        phone: registration.phone,
      });

      const token = registerResponse?.data?.token;
      const user = registerResponse?.data?.user;
      if (!token || !user) {
        throw new Error('Account was created, but the sign-in session was not returned. Please sign in.');
      }
      const verifiedUser = {
        ...user,
        emailVerified: true,
        phoneVerified: true,
      };
      if (token) {
        await AsyncStorage.setItem('@bookbazar/auth-token', token);
      }
      if (verifiedUser) {
        await AsyncStorage.setItem('@bookbazar/user', JSON.stringify(verifiedUser));
        if (verifiedUser.username || verifiedUser.name) {
          await AsyncStorage.setItem('@bookbazar/current-username', verifiedUser.username || verifiedUser.name);
        }
        await AsyncStorage.setItem(
          '@bookbazar/user-profile-details',
          JSON.stringify({
            name: verifiedUser.name || '',
            email: verifiedUser.email || '',
            mobile: verifiedUser.phone || verifiedUser.mobile || '',
            username: verifiedUser.username || verifiedUser.name || '',
            emailVerified: Boolean(verifiedUser.emailVerified),
            phoneVerified: Boolean(verifiedUser.phoneVerified),
          })
        );
      }

      clearPassword();
      navigation.reset({
        index: 0,
        routes: [{ name: 'RegistrationSuccess' }],
      });
    } catch (error) {
      console.log('Registration save failed:', error?.message || error);
      showAppAlert('Save failed', error?.message || 'Please try again.');
    } finally {
      setVerifying(false);
    }
  };
  const resend = async () => { if (secondsRemaining > 0) return; try { const result = await resendPhoneOtp(registration.phone); updateRegistration({ phoneDemoOtp: result?.data?.mode === 'demo' ? result.data.otp || '' : '' }); setOtp(['', '', '', '', '', '']); setSecondsRemaining(60); } catch (error) { showAppAlert('Unable to resend', error.message || 'Please try again later.'); } };
  return <RegistrationShell navigation={navigation}><RegistrationHeader step="03" eyebrow="VERIFY YOUR PHONE" title="One last check" subtitle="Enter the code we sent to your phone to finish setting up your account." /><ProgressRail active={3} /><RegistrationSurface label="PHONE VERIFICATION"><View style={styles.destination}><View style={styles.destinationDot} /><Text style={styles.destinationText}>{registration.phone}</Text></View><Text style={localStyles.prompt}>Your code</Text>{registration.phoneDemoOtp ? <Text style={localStyles.demoText}>Demo SMS code: <Text style={localStyles.demoCode}>{registration.phoneDemoOtp}</Text></Text> : null}<OtpBoxes value={otp} onChange={setOtp} /><View style={styles.helperRow}><Text style={styles.helper}>{secondsRemaining > 0 ? `Resend in ${secondsRemaining}s` : 'Didn’t receive it? '}</Text><TouchableOpacity onPress={resend} disabled={secondsRemaining > 0}><Text style={styles.link}>Resend code</Text></TouchableOpacity></View><PrimaryButton title="Finish setup" onPress={submit} disabled={otp.join('').length !== 6 || verifying} /></RegistrationSurface></RegistrationShell>;
};
const localStyles = {
  prompt: { color: '#263128', fontSize: 13, fontWeight: '700', marginBottom: 10 },
  demoText: { color: '#3f7d3d', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  demoCode: { color: '#1f5e1f', letterSpacing: 1.2 },
};
export default PhoneVerificationScreen;
