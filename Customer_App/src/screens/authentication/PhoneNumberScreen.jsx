import React, { useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { showAppAlert } from '../../components/AppAlert';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { useRegistration } from '../../context/RegistrationContext';
import { sendPhoneOtp } from '../../services/api';
import { PrimaryButton, RegistrationHeader, RegistrationShell, RegistrationSurface, ProgressRail, PRIMARY_GREEN } from './SignupUi';

const PhoneIcon = () => <Svg width={19} height={19} viewBox="0 0 24 24" fill="none"><Path d="M6.6 10.8a15.7 15.7 0 006.6 6.6l2.2-2.2a1.4 1.4 0 011.5-.3l2.8 1.1a1.4 1.4 0 01.9 1.3v2.1a1.7 1.7 0 01-1.8 1.7A16.8 16.8 0 013.9 5.8 1.7 1.7 0 015.6 4h2.1a1.4 1.4 0 011.3.9l1.1 2.8a1.4 1.4 0 01-.3 1.5l-2.2 1.6z" stroke={PRIMARY_GREEN} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>;

const PhoneNumberScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  const { registration, updateRegistration } = useRegistration();
  const countryCodes = ['+91', '+965', '+1', '+44'];
  const initialCountryCode = countryCodes.find(code => (registration.phone || '').startsWith(code)) || '+91';
  const initialPhone = (registration.phone || '').startsWith(initialCountryCode)
    ? registration.phone.slice(initialCountryCode.length)
    : registration.phone || '';
  const [phone, setPhone] = useState(initialPhone);
  const [countryCode, setCountryCode] = useState(initialCountryCode);
  const [sending, setSending] = useState(false);
  const submit = async () => { const digits = phone.replace(/\D/g, ''); if (digits.length < 7 || digits.length > 15) return showAppAlert('Invalid phone number', 'Please enter a valid phone number.'); const fullPhone = `${countryCode}${digits}`; setSending(true); try { const result = await sendPhoneOtp(fullPhone); updateRegistration({ phone: fullPhone, phoneDemoOtp: result?.data?.mode === 'demo' ? result.data.otp || '' : '' }); navigation.navigate('PhoneVerification'); } catch (error) { showAppAlert('Verification unavailable', error.message || 'We could not send the SMS code.'); } finally { setSending(false); } };
  return <RegistrationShell navigation={navigation}><RegistrationHeader step="03" eyebrow="DELIVERY DETAILS" title="Add your phone" subtitle={<>We’ll use this number to make delivery updates easier.{`\n`}It also adds another layer of security.</>} /><ProgressRail active={3} /><RegistrationSurface label="PHONE NUMBER"><View style={localStyles.phoneShell}><TouchableOpacity style={localStyles.country} onPress={() => setCountryCode(countryCodes[(countryCodes.indexOf(countryCode) + 1) % countryCodes.length])}><Text style={localStyles.countryText}>{countryCode}</Text><Text style={localStyles.chevron}>⌄</Text></TouchableOpacity><PhoneIcon /><TextInput style={localStyles.input} value={phone} onChangeText={setPhone} placeholder="123 435 7565" placeholderTextColor="#9AA59C" keyboardType="phone-pad" /></View><PrimaryButton title="Continue" onPress={submit} disabled={phone.replace(/\D/g, '').length < 7 || sending} /></RegistrationSurface></RegistrationShell>;
};
const localStyles = { phoneShell: { height: 54, borderRadius: 14, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10 }, country: { height: 30, paddingHorizontal: 8, borderRightWidth: 1, borderRightColor: '#DCE6DA', flexDirection: 'row', alignItems: 'center', gap: 5 }, countryText: { color: '#426345', fontSize: 13, fontWeight: '700' }, chevron: { color: '#829085', fontSize: 15 }, input: { flex: 1, height: '100%', fontSize: 15, color: '#1E281F', paddingHorizontal: 2 } };
export default PhoneNumberScreen;
