import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { showAppAlert } from '../../components/AppAlert';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { createCommunityPost } from '../../services/api';

const GREEN = '#54AE44';

const BackIcon = () => <Svg width={21} height={21} viewBox="0 0 24 24" fill="none"><Path d="M15 18l-6-6 6-6" stroke="#0F172A" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /></Svg>;

const CreatePostScreen = ({ navigation, route }) => {
  useStatusBar('dark-content');
  const [text, setText] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState('');
  const communityName = route?.params?.communityName || '';

  const selectImage = async () => {
    try {
      const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
      if (!result.didCancel && result.assets?.[0]?.uri) setImageUri(result.assets[0].uri);
    } catch (pickerError) {
      showAppAlert('Image picker unavailable', pickerError.message || 'Please rebuild the app after installing the image picker.');
    }
  };

  const publishPost = async () => {
    const body = text.trim();
    const communityId = route?.params?.communityId;
    if ((!body && !imageUri) || !communityId || isPublishing) return;
    setIsPublishing(true);
    setError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to publish a community post.');
      await createCommunityPost(token, communityId, body, imageUri || '');
      navigation.goBack();
    } catch (publishError) {
      setError(publishError.message || 'Unable to publish your post.');
    } finally {
      setIsPublishing(false);
    }
  };

  return <SafeAreaView style={styles.container}><StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" /><View style={styles.header}><TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}><BackIcon /></TouchableOpacity><Text variant="h2" style={styles.title}>Create Post</Text><View style={styles.headerSpacer} /></View><KeyboardAvoidingView style={styles.keyboardArea} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><View style={styles.content}>{communityName ? <Text style={styles.communityLabel}>Posting in {communityName}</Text> : null}<Text variant="h2" style={styles.heading}>Share something with your community</Text><TextInput style={styles.input} value={text} onChangeText={setText} placeholder="Write your post..." placeholderTextColor="#94A3B8" multiline maxLength={500} textAlignVertical="top"/>{imageUri && <View style={styles.imagePreviewWrapper}><Image source={{ uri: imageUri }} style={styles.imagePreview} /><TouchableOpacity style={styles.removeImageButton} onPress={() => setImageUri(null)}><Text style={styles.removeImageText}>Remove</Text></TouchableOpacity></View>}<TouchableOpacity style={styles.imagePickerButton} onPress={selectImage} activeOpacity={0.8}><Text style={styles.imagePickerText}>{imageUri ? 'Change image' : 'Add image'}</Text></TouchableOpacity>{error ? <Text style={styles.errorText}>{error}</Text> : null}<View style={styles.footer}><Text style={styles.count}>{text.length}/500</Text><TouchableOpacity style={[styles.postButton, (!text.trim() && !imageUri || isPublishing) && styles.postButtonDisabled]} disabled={(!text.trim() && !imageUri) || isPublishing} onPress={publishPost}><Text style={styles.postButtonText}>{isPublishing ? 'Posting…' : 'Post'}</Text></TouchableOpacity></View></View></KeyboardAvoidingView></SafeAreaView>;
};

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: '#FFFFFF' }, header: { height: 58, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }, backButton: { width: 36, height: 36, justifyContent: 'center' }, title: { color: '#0F172A', fontSize: 16, fontWeight: '800' }, headerSpacer: { width: 36 }, keyboardArea: { flex: 1 }, content: { flex: 1, padding: 20 }, communityLabel: { color: GREEN, fontSize: 12, fontWeight: '700', marginBottom: 18 }, heading: { color: '#0F172A', fontSize: 20, fontWeight: '800', marginBottom: 14 }, input: { minHeight: 170, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14, color: '#0F172A', fontSize: 15, lineHeight: 22 }, imagePickerButton: { alignSelf: 'flex-start', borderWidth: 1, borderColor: '#B9DDB3', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9, marginTop: 12 }, imagePickerText: { color: GREEN, fontSize: 13, fontWeight: '700' }, imagePreviewWrapper: { marginTop: 12, position: 'relative' }, imagePreview: { width: '100%', height: 180, borderRadius: 10 }, removeImageButton: { position: 'absolute', right: 8, top: 8, backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 }, removeImageText: { color: '#DC2626', fontSize: 11, fontWeight: '700' }, errorText: { color: '#B91C1C', fontSize: 12, marginTop: 10 }, footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }, count: { color: '#94A3B8', fontSize: 11 }, postButton: { minWidth: 90, height: 44, borderRadius: 12, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' }, postButtonDisabled: { backgroundColor: '#CBD5E1' }, postButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 } });

export default CreatePostScreen;
