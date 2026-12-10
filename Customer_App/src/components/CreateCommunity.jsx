import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'react-native';
import { showAppAlert } from './AppAlert';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Modal
} from 'react-native';
import { AppTextInput as TextInput } from './AppTextInput';
import { AppText as Text } from './AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import { launchImageLibrary } from 'react-native-image-picker';
import ReadingBookIllustration from '../../assets/Reading book-pana.svg';
import { useStatusBar } from '../hooks/useStatusBar';
import { createCommunity, createCommunityWithPhoto } from '../services/api';

const PRIMARY_GREEN = '#54AE44';

const BackArrowIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke="#0F172A"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CameraIcon = () => (
  <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 9a2 2 0 012-2h3l2-3h4l2 3h3a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
      stroke="#8E8E93"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx={12} cy={13} r={4} stroke="#8E8E93" strokeWidth={1.8} />
  </Svg>
);

const RightChevronIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 18l6-6-6-6"
      stroke="#FFFFFF"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CreateCommunity = ({ navigation }) => {
  useStatusBar('dark-content');

  const [communityName, setCommunityName] = useState('');
  const [communityDescription, setCommunityDescription] = useState('');
  const [communityType, setCommunityType] = useState('public');
  const [chatAccess, setChatAccess] = useState('all_members');
  const [communityPhoto, setCommunityPhoto] = useState(null);
  const [isCommunityInfoVisible, setCommunityInfoVisible] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  const selectCommunityPhoto = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.85,
      });
      if (result.didCancel) return;
      if (result.errorCode) {
        throw new Error(result.errorMessage || 'Unable to open the photo library.');
      }
      const photo = result.assets?.[0];
      if (photo?.uri) {
        setCommunityPhoto(photo);
        setError('');
      }
    } catch (pickerError) {
      showAppAlert('Unable to select photo', pickerError.message || 'Please try again.');
    }
  };

  const handleCreate = async () => {
    if (!communityName.trim() || isCreating) return;
    setIsCreating(true);
    setError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) {
        throw new Error('Sign in to create a community.');
      }
      const community = {
        name: communityName.trim(),
        description: communityDescription.trim(),
        type: communityType,
        chatAccess,
      };
      if (communityPhoto) {
        await createCommunityWithPhoto(token, community, communityPhoto);
      } else {
        await createCommunity(token, community);
      }
      navigation.replace('CommunitySuccess');
    } catch (createError) {
      const message = createError.message || 'Unable to create the community.';
      setError(
        communityPhoto && message.includes('Community name is required')
          ? 'The server could not read the photo upload. Update the API backend, then try again.'
          : message
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#9DCE9D" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>

        {/* Top Green Hero Banner */}
        <LinearGradient
          colors={['#54AE55', '#9DCE9D']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.heroBanner}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}>
            <BackArrowIcon />
          </TouchableOpacity>

          <View style={styles.heroContentRow}>
            <View style={styles.heroTextContent}>
              <Text variant="h2" style={styles.heroTitle}>Create a{ '\n' }Community</Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setCommunityInfoVisible(true)}>
                <Text style={styles.whatIsCommunityText}>What is a Community ?</Text>
              </TouchableOpacity>
            </View>
            <ReadingBookIllustration
              width={150}
              height={150}
              style={styles.heroBookImage}
              pointerEvents="none"
            />
          </View>
        </LinearGradient>

        {/* Upload Community Photo Container */}
        <TouchableOpacity
          style={styles.photoUploadBox}
          activeOpacity={0.85}
          onPress={selectCommunityPhoto}
          accessibilityRole="button"
          accessibilityLabel={communityPhoto ? 'Change community photo' : 'Choose community photo'}>
          {communityPhoto?.uri ? (
            <Image source={{ uri: communityPhoto.uri }} style={styles.photoPreview} />
          ) : (
            <>
              <CameraIcon />
              <Text style={styles.photoUploadText}>Add Community Photo</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Form Controls Section */}
        <View style={styles.formContainer}>

          {/* Community Name Field */}
          <Text style={styles.fieldLabel}>Community Name</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="Enter Community Name"
              placeholderTextColor="#A2A2A7"
              value={communityName}
              onChangeText={setCommunityName}
            />
          </View>

          <Text style={styles.fieldLabel}>Description</Text>
          <View style={[styles.inputWrapper, styles.descriptionInputWrapper]}>
            <TextInput
              style={[styles.textInput, styles.descriptionInput]}
              placeholder="Tell people what this community is about"
              placeholderTextColor="#A2A2A7"
              value={communityDescription}
              onChangeText={setCommunityDescription}
              multiline
              maxLength={500}
              textAlignVertical="top"
            />
          </View>

          {/* Community Type Selection */}
          <Text style={styles.fieldLabel}>Community Type</Text>
          <View style={styles.radioOptionsRow}>
            {/* Public Option */}
            <TouchableOpacity
              style={styles.radioOptionBtn}
              onPress={() => setCommunityType('public')}
              activeOpacity={0.8}>
              <View style={styles.radioCircleOuter}>
                {communityType === 'public' && <View style={styles.radioCircleInner} />}
              </View>
              <Text style={styles.radioOptionLabel}>Public</Text>
            </TouchableOpacity>

            {/* Private Option */}
            <TouchableOpacity
              style={styles.radioOptionBtn}
              onPress={() => setCommunityType('private')}
              activeOpacity={0.8}>
              <View style={styles.radioCircleOuter}>
                {communityType === 'private' && <View style={styles.radioCircleInner} />}
              </View>
              <Text style={styles.radioOptionLabel}>Private</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.fieldLabel, styles.chatAccessLabel]}>Who can send messages?</Text>
          <View style={styles.chatAccessOptions}>
            <TouchableOpacity
              style={styles.chatAccessOption}
              onPress={() => setChatAccess('all_members')}
              activeOpacity={0.8}>
              <View style={styles.radioCircleOuter}>
                {chatAccess === 'all_members' && <View style={styles.radioCircleInner} />}
              </View>
              <View style={styles.chatAccessOptionCopy}>
                <Text style={styles.radioOptionLabel}>All community members</Text>
                <Text style={styles.chatAccessDescription}>Everyone in the community can chat.</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.chatAccessOption}
              onPress={() => setChatAccess('admin_only')}
              activeOpacity={0.8}>
              <View style={styles.radioCircleOuter}>
                {chatAccess === 'admin_only' && <View style={styles.radioCircleInner} />}
              </View>
              <View style={styles.chatAccessOptionCopy}>
                <Text style={styles.radioOptionLabel}>Community admin only</Text>
                <Text style={styles.chatAccessDescription}>Members can read; only the admin can send.</Text>
              </View>
            </TouchableOpacity>
          </View>
          {!!error && <Text style={styles.errorText}>{error}</Text>}

        </View>

      </ScrollView>

      {/* Bottom Submit Button */}
      <View style={styles.bottomBarContainer}>
        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleCreate}
          disabled={!communityName.trim() || isCreating}
          activeOpacity={0.85}>
          <Text style={styles.submitBtnText}>{isCreating ? 'Creating…' : 'Create Community'}</Text>
          <View style={styles.btnIconPos}>
            <RightChevronIcon />
          </View>
        </TouchableOpacity>
      </View>

      <Modal
        visible={isCommunityInfoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCommunityInfoVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.infoModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>What is a Community?</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setCommunityInfoVisible(false)}
                activeOpacity={0.7}>
                <Text style={styles.modalCloseText}>×</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDescription}>
              A community is a place where readers can connect, share book recommendations, and discuss the stories they love.
            </Text>
            <TouchableOpacity
              style={styles.modalDoneButton}
              onPress={() => setCommunityInfoVisible(false)}
              activeOpacity={0.85}>
              <Text style={styles.modalDoneText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingBottom: 100,
  },
  heroBanner: {
    minHeight: 275,
    overflow: 'hidden',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 36,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  heroContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroTextContent: {
    flex: 1,
  },
  backBtn: {
    paddingVertical: 6,
    paddingRight: 12,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 36,
    marginBottom: 6,
  },
  heroBookImage: {
    width: 150,
    height: 150,
    marginRight: -12,
  },
  whatIsCommunityText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    textDecorationLine: 'underline',
  },
  photoUploadBox: {
    backgroundColor: '#EBECEE',
    borderRadius: 20,
    height: 175,
    marginHorizontal: 20,
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  photoUploadText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#48484A',
    marginTop: 8,
  },
  formContainer: {
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 10,
  },
  inputWrapper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    height: 50,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  textInput: {
    fontSize: 15,
    color: '#0F172A',
    height: '100%',
  },
  descriptionInputWrapper: {
    height: 112,
    paddingVertical: 12,
  },
  descriptionInput: {
    height: '100%',
    lineHeight: 21,
  },
  radioOptionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 36,
    marginTop: 4,
  },
  chatAccessLabel: {
    marginTop: 24,
  },
  chatAccessOptions: {
    gap: 16,
  },
  chatAccessOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatAccessOptionCopy: {
    flex: 1,
  },
  chatAccessDescription: {
    color: '#74747A',
    fontSize: 12,
    marginTop: 3,
  },
  radioOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radioCircleOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    borderColor: '#8E8E93',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: PRIMARY_GREEN,
  },
  radioOptionLabel: {
    fontSize: 15,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12,
    marginTop: 14,
  },
  bottomBarContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
  },
  submitBtn: {
    backgroundColor: PRIMARY_GREEN,
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    elevation: 3,
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  btnIconPos: {
    position: 'absolute',
    right: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  infoModal: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 22,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    flex: 1,
    color: '#172019',
    fontSize: 19,
    fontWeight: '800',
  },
  modalCloseButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF4EC',
    marginLeft: 12,
  },
  modalCloseText: {
    color: '#426345',
    fontSize: 23,
    lineHeight: 25,
    fontWeight: '400',
  },
  modalDescription: {
    color: '#59645B',
    fontSize: 14,
    lineHeight: 21,
  },
  modalDoneButton: {
    height: 46,
    borderRadius: 12,
    backgroundColor: PRIMARY_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  modalDoneText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default CreateCommunity;
