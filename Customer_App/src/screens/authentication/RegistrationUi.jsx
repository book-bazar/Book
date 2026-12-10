import React, { useRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

export const PRIMARY_GREEN = '#54AE44';

export const BackIcon = () => <Svg width={24} height={24} viewBox="0 0 24 24" fill="none"><Path d="M15 18l-6-6 6-6" stroke="#1A1A1A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
export const EyeIcon = ({ hidden }) => <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">{hidden ? <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19M1 1l22 22" stroke="#A0A0A0" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /> : <><Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="#A0A0A0" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /><Circle cx="12" cy="12" r="3" stroke="#A0A0A0" strokeWidth={1.8} /></>}</Svg>;
export const CheckMark = ({ valid }) => <Text style={[styles.ruleMark, { color: valid ? PRIMARY_GREEN : '#EF6868' }]}>{valid ? '✓' : '×'}</Text>;

export const Screen = ({ children, contentStyle }) => <SafeAreaView style={styles.container}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}><ScrollView contentContainerStyle={[styles.scrollContent, contentStyle]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView></KeyboardAvoidingView></SafeAreaView>;
export const Header = ({ navigation, title, subtitle, detail }) => <><TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}><BackIcon /></TouchableOpacity><Text variant="h2" style={styles.title}>{title}</Text><Text style={styles.subtitle}>{subtitle}</Text>{detail ? <Text style={styles.detail}>{detail}</Text> : null}</>;
export const Field = ({ label, inputStyle, ...props }) => <View style={styles.fieldGroup}><Text style={styles.label}>{label}</Text><TextInput {...props} style={[styles.input, inputStyle]} placeholderTextColor="#B8B8B8" /></View>;
export const PrimaryButton = ({ title, onPress, disabled }) => <TouchableOpacity style={[styles.primaryButton, disabled && styles.disabledButton]} onPress={onPress} disabled={disabled} activeOpacity={0.85}><Text style={styles.primaryButtonText}>{title}</Text></TouchableOpacity>;

export const OtpInputs = ({ value, onChange }) => {
  const refs = useRef([]);
  const [focusedIndex, setFocusedIndex] = React.useState(0);
  const setDigit = (index, text) => {
    const digits = [...value];
    const clean = text.replace(/\D/g, '');
    if (clean.length > 1) clean.slice(0, 4 - index).split('').forEach((digit, offset) => { digits[index + offset] = digit; });
    else digits[index] = clean;
    onChange(digits);
    if (clean && index < 3) refs.current[Math.min(index + clean.length, 3)]?.focus();
  };
  return <View style={styles.otpRow}>{value.map((digit, index) => <TextInput key={index} ref={ref => { refs.current[index] = ref; }} style={[styles.otpInput, focusedIndex === index && styles.otpInputFocused]} value={digit} onChangeText={text => setDigit(index, text)} onFocus={() => setFocusedIndex(index)} onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Backspace' && !value[index] && index > 0) refs.current[index - 1]?.focus(); }} keyboardType="number-pad" maxLength={1} selectTextOnFocus />)}</View>;
};

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' }, flex: { flex: 1 }, scrollContent: { flexGrow: 1, paddingHorizontal: 17, paddingTop: 17, paddingBottom: 30 }, backButton: { width: 28, height: 30, justifyContent: 'center', marginBottom: 22 }, title: { fontSize: 22, fontWeight: '600', color: '#171717', marginBottom: 6 }, subtitle: { fontSize: 15, lineHeight: 20, color: '#B4B4B4', marginBottom: 21 }, detail: { alignSelf: 'center', fontSize: 15, color: '#333333', marginTop: -14, marginBottom: 26 }, fieldGroup: { marginBottom: 12 }, label: { fontSize: 15, fontWeight: '600', color: '#242424', marginBottom: 6 }, input: { height: 35, borderRadius: 6, backgroundColor: '#FAFAFA', paddingHorizontal: 12, fontSize: 15, color: '#333333', borderWidth: 1, borderColor: '#F7F7F7' }, primaryButton: { height: 35, borderRadius: 20, backgroundColor: PRIMARY_GREEN, alignItems: 'center', justifyContent: 'center', marginTop: 17 }, disabledButton: { opacity: 0.45 }, primaryButtonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', letterSpacing: 0.3 }, ruleMark: { width: 17, fontSize: 17, lineHeight: 18, fontWeight: '700' }, otpRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 2 }, otpInput: { width: 37, height: 38, borderRadius: 6, backgroundColor: '#FAFAFA', borderWidth: 1, borderColor: '#F6F6F6', textAlign: 'center', color: '#222222', fontSize: 17, fontWeight: '700' }, otpInputFocused: { borderColor: PRIMARY_GREEN, borderWidth: 1.5 },
});
