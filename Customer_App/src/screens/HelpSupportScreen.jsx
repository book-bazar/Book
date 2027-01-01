import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppText as Text } from '../components/AppText';

const PRIMARY_GREEN = '#54AE44';
const SUPPORT_FORM_API_URL = 'https://book-7cbb.onrender.com/api/customer/support-form';

const HelpSupportScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [successPopupVisible, setSuccessPopupVisible] = useState(false);

  useEffect(() => {
    let active = true;
    const loadUserDefaults = async () => {
      try {
        const rawUser = await AsyncStorage.getItem('@bookbazar/user');
        if (!rawUser || !active) return;
        const user = JSON.parse(rawUser);
        if (!active || !user) return;
        if (user.name) setName(prev => prev || String(user.name));
        if (user.email) setEmail(prev => prev || String(user.email));
        const rawPhone = String(user.phone || user.mobile || '').replace(/\D/g, '').slice(-10);
        if (rawPhone) setPhone(prev => prev || rawPhone);
      } catch {
        // Ignore storage read errors
      }
    };
    loadUserDefaults();
    return () => { active = false; };
  }, []);

  const handlePhoneChange = (text) => {
    const digitsOnly = String(text || '').replace(/\D/g, '').slice(0, 10);
    setPhone(digitsOnly);
    if (status.type === 'error') setStatus({ type: '', message: '' });
  };

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedDesc = description.trim();

    if (!trimmedName || !trimmedEmail || !trimmedPhone || !trimmedDesc) {
      setStatus({ type: 'error', message: 'Please fill in all fields.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setStatus({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    if (!/^\d{10}$/.test(trimmedPhone)) {
      setStatus({ type: 'error', message: 'Please enter a valid 10-digit mobile number.' });
      return;
    }

    setSubmitting(true);
    setStatus({ type: '', message: '' });

    try {
      const response = await fetch(SUPPORT_FORM_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          message: trimmedDesc,
          source: 'Customer App',
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.success) {
        setStatus({
          type: 'error',
          message: data?.message || 'Unable to send your request. Please try again.',
        });
        return;
      }

      setDescription('');
      setStatus({ type: '', message: '' });
      setSuccessPopupVisible(true);
    } catch {
      setStatus({
        type: 'error',
        message: 'Network error. Please check your connection and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuccessOk = () => {
    setSuccessPopupVisible(false);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M19 12H5M12 19l-7-7 7-7"
                stroke="#1A2E16"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle}>Help &amp; Support</Text>
            <Text style={styles.headerSubtitle}>
              Send us your issue and our team will reach out to you.
            </Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Name <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={(val) => {
                  setName(val);
                  if (status.type === 'error') setStatus({ type: '', message: '' });
                }}
                placeholder="Enter your name"
                placeholderTextColor="#9AA59C"
                autoCapitalize="words"
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Email <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={(val) => {
                  setEmail(val);
                  if (status.type === 'error') setStatus({ type: '', message: '' });
                }}
                placeholder="Enter your email"
                placeholderTextColor="#9AA59C"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Phone Number <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={handlePhoneChange}
                placeholder="Enter 10-digit mobile number"
                placeholderTextColor="#9AA59C"
                keyboardType="phone-pad"
                maxLength={10}
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Description <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={(val) => {
                  setDescription(val);
                  if (status.type === 'error') setStatus({ type: '', message: '' });
                }}
                placeholder="Describe your issue in detail..."
                placeholderTextColor="#9AA59C"
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
            </View>

            {status.type === 'error' && status.message ? (
              <View style={[styles.statusBox, styles.statusError]}>
                <Text style={[styles.statusText, styles.statusTextError]}>
                  {'⚠ '}
                  {status.message}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>Submit Request</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={successPopupVisible}
        transparent
        animationType="fade"
        onRequestClose={handleSuccessOk}
      >
        <View style={styles.popupOverlay}>
          <View style={styles.popupCard}>
            <View style={styles.popupIconCircle}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M20 6 9 17l-5-5"
                  stroke={PRIMARY_GREEN}
                  strokeWidth={2.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
            <Text style={styles.popupTitle}>Request Submitted</Text>
            <Text style={styles.popupMessage}>
              Our support team will contact you soon.
            </Text>
            <TouchableOpacity
              style={styles.popupButton}
              onPress={handleSuccessOk}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={styles.popupButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#F6FAF5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5EFE3',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#D4EBD0',
    backgroundColor: '#F7FBF6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A2E16',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#68746B',
    marginTop: 2,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D4EBD0',
    padding: 18,
    shadowColor: '#121E10',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#263128',
    marginBottom: 6,
  },
  required: {
    color: PRIMARY_GREEN,
    fontWeight: '700',
  },
  input: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#D4EBD0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#1A2E16',
  },
  textArea: {
    height: 128,
    paddingTop: 12,
    paddingBottom: 12,
  },
  statusBox: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
    borderWidth: 1,
  },
  statusSuccess: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  statusError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusTextSuccess: {
    color: '#166534',
  },
  statusTextError: {
    color: '#B91C1C',
  },
  submitButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: PRIMARY_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitButtonDisabled: {
    opacity: 0.65,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  popupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 30, 16, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  popupCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D4EBD0',
    paddingVertical: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#121E10',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
  popupIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EDF8EB',
    borderWidth: 1.5,
    borderColor: '#D4EBD0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  popupTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A2E16',
    marginBottom: 6,
    textAlign: 'center',
  },
  popupMessage: {
    fontSize: 14,
    color: '#5B6B5E',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  popupButton: {
    width: '100%',
    height: 44,
    borderRadius: 10,
    backgroundColor: PRIMARY_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default HelpSupportScreen;
