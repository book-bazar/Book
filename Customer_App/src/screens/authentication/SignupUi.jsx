import React, { useRef, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export const PRIMARY_GREEN = '#54AE44';

export const ArrowIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#1D281F" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const EyeIcon = ({ hidden }) => (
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

export const RegistrationShell = ({ navigation, children, contentStyle, showBack = true }) => (
  <SafeAreaView style={styles.container}>
    <StatusBar barStyle="dark-content" backgroundColor="#F5F7F2" />
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
      <ScrollView contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {showBack ? <TouchableOpacity onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.replace('Login'))} style={styles.back} activeOpacity={0.7}>
          <ArrowIcon />
        </TouchableOpacity> : null}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
);

export const RegistrationHeader = ({ step, eyebrow, title, subtitle }) => (
  <View style={styles.headerRow}>
    <View style={styles.headerCopy}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text variant="h2" style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
    <View style={styles.stepBadge}><Text style={styles.stepNumber}>{step}</Text><Text style={styles.stepCaption}>STEP</Text></View>
  </View>
);

export const ProgressRail = ({ active }) => (
  <View style={styles.progressRail}>
    {[1, 2, 3].map(step => <View key={step} style={[styles.progressTrack, step <= active && styles.progressActive]} />)}
  </View>
);

export const RegistrationSurface = ({ children, label }) => (
  <View style={styles.surface}>
    {label ? <Text style={styles.surfaceLabel}>{label}</Text> : null}
    {children}
  </View>
);

export const Field = ({ label, inputStyle, ...props }) => (
  <View style={styles.fieldGroup}>
    <Text style={styles.label}>{label}</Text>
    <TextInput {...props} style={[styles.input, inputStyle]} placeholderTextColor="#9AA59C" />
  </View>
);

export const PrimaryButton = ({ title, onPress, disabled }) => (
  <TouchableOpacity style={[styles.primaryButton, disabled && styles.disabled]} onPress={onPress} disabled={disabled} activeOpacity={0.85}>
    <Text style={styles.primaryText}>{title}</Text>
    <Text style={styles.primaryArrow}>→</Text>
  </TouchableOpacity>
);

export const OtpBoxes = ({ value, onChange, disabled = false }) => {
  const refs = useRef([]);
  const [focused, setFocused] = useState(0);

  const update = (index, text) => {
    const cleaned = text.replace(/\D/g, '');
    const next = [...value];

    if (!cleaned) {
      next[index] = '';
      for (let i = index; i < next.length - 1; i += 1) {
        next[i] = next[i + 1];
      }
      next[next.length - 1] = '';
      onChange(next);
      if (index > 0) {
        refs.current[index - 1]?.focus();
      }
      return;
    }

    if (cleaned.length > 1) {
      cleaned.split('').forEach((digit, offset) => {
        const targetIndex = index + offset;
        if (targetIndex < next.length) {
          next[targetIndex] = digit;
        }
      });
      onChange(next);
      const targetIndex = Math.min(index + cleaned.length, next.length - 1);
      refs.current[targetIndex]?.focus();
      return;
    }

    next[index] = cleaned;
    onChange(next);

    if (cleaned && index < next.length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  return (
    <View style={styles.otpRow}>
      {value.map((digit, index) => (
        <TextInput
          key={index}
          ref={ref => { refs.current[index] = ref; }}
          value={digit}
          style={[styles.otpBox, focused === index && styles.otpFocused]}
          onFocus={() => setFocused(index)}
          onChangeText={text => update(index, text)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === 'Backspace') {
              if (value[index]) {
                update(index, '');
                return;
              }
              if (index > 0) {
                refs.current[index - 1]?.focus();
              }
            }
          }}
          keyboardType="number-pad"
          maxLength={1}
          editable={!disabled}
          selectTextOnFocus
        />
      ))}
    </View>
  );
};

export const SuccessIllustration = () => (
  <Svg width={220} height={132} viewBox="0 0 320 190" fill="none">
    <Path d="M70 151h180" stroke={PRIMARY_GREEN} strokeWidth={2} />
    <Path d="M129 151v-47h62v47M119 104h82l-10-18h-62l-10 18Z" stroke={PRIMARY_GREEN} strokeWidth={3} />
    <Path d="M160 104v47M140 125h15m-15 12h15" stroke={PRIMARY_GREEN} strokeWidth={3} />
    <Path d="M160 86V42M143 52c-10 5-16 14-18 25m35-25c10 5 16 14 18 25M134 67c-7 4-11 10-12 16m45-16c7 4 11 10 12 16" stroke={PRIMARY_GREEN} strokeWidth={3} strokeLinecap="round" />
    <Path d="M160 31l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1 5-10Z" stroke="#F0B500" strokeWidth={3} />
    <Rect x="151" y="126" width="18" height="25" stroke={PRIMARY_GREEN} strokeWidth={2} />
  </Svg>
);

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F2' },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 15, paddingBottom: 28 },
  back: { width: 34, height: 34, justifyContent: 'center', marginBottom: 21 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerCopy: { flex: 1, paddingRight: 16 },
  eyebrow: { color: PRIMARY_GREEN, fontSize: 10, fontWeight: '800', letterSpacing: 1.7, marginBottom: 8 },
  title: { color: '#172019', lineHeight: 34, fontWeight: '700' },
  subtitle: { color: '#7F8B82', fontSize: 14, lineHeight: 21, marginTop: 6 },
  stepBadge: { width: 55, height: 55, borderRadius: 18, backgroundColor: '#E5F1E1', alignItems: 'center', justifyContent: 'center' },
  stepNumber: { color: PRIMARY_GREEN, fontSize: 17, fontWeight: '800' },
  stepCaption: { color: '#7C927C', fontSize: 8, fontWeight: '800', letterSpacing: 1, marginTop: 2 },
  progressRail: { flexDirection: 'row', gap: 6, marginTop: 24, marginBottom: 19 },
  progressTrack: { flex: 1, height: 4, borderRadius: 4, backgroundColor: '#DDE7DA' },
  progressActive: { backgroundColor: PRIMARY_GREEN },
  surface: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 21, shadowColor: '#52634F', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 4 },
  surfaceLabel: { color: '#96A49A', fontSize: 14, fontWeight: '800', letterSpacing: 1.4, marginBottom: 18 },
  fieldGroup: { marginBottom: 16 },
  label: { color: '#263128', fontSize: 13, fontWeight: '700', marginBottom: 8 },
  input: { height: 52, borderRadius: 14, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', paddingHorizontal: 15, color: '#1E281F', fontSize: 15 },
  inputFocused: { borderColor: PRIMARY_GREEN, backgroundColor: '#FFFFFF' },
  passwordShell: { height: 52, borderRadius: 14, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', paddingLeft: 15, paddingRight: 12, flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, height: '100%', color: '#1E281F', fontSize: 15 },
  eye: { padding: 5 },
  rules: { paddingTop: 9, gap: 4 },
  rule: { flexDirection: 'row', alignItems: 'center' },
  ruleIcon: { width: 19, fontSize: 16, fontWeight: '800' },
  ruleGood: { color: PRIMARY_GREEN },
  ruleBad: { color: '#E56A6A' },
  ruleText: { color: '#9AA59C', fontSize: 12 },
  primaryButton: { height: 56, borderRadius: 16, backgroundColor: PRIMARY_GREEN, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4, shadowColor: PRIMARY_GREEN, shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 4 },
  disabled: { opacity: 0.42 },
  primaryText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  primaryArrow: { color: '#FFFFFF', fontSize: 20, marginLeft: 10 },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 18 },
  otpBox: { width: 42, height: 54, borderRadius: 12, backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E3EAE2', textAlign: 'center', color: '#1E281F', fontSize: 22, fontWeight: '800', paddingVertical: 0 },
  otpFocused: { borderColor: PRIMARY_GREEN, backgroundColor: '#F4FAF2', borderWidth: 2 },
  destination: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F4E5', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, marginTop: 13 },
  destinationDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: PRIMARY_GREEN, marginRight: 8 },
  destinationText: { color: '#426345', fontSize: 13, fontWeight: '700' },
  helperRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 18, marginBottom: 20 },
  helper: { color: '#A7B0A8', fontSize: 12 },
  link: { color: PRIMARY_GREEN, fontSize: 12, fontWeight: '800' },
  successContent: { justifyContent: 'center', paddingHorizontal: 22 },
  successSurface: { alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 28, paddingHorizontal: 22, paddingVertical: 27, shadowColor: '#52634F', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 4 },
  successIcon: { width: 220, height: 132, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  successTitle: { color: '#172019', fontSize: 25, fontWeight: '700', marginBottom: 8 },
  successText: { color: '#8B968D', fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 22 },
});
