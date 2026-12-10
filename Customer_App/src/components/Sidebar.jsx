import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
  ScrollView
} from 'react-native';
import { AppTextInput as TextInput } from './AppTextInput';
import { AppText as Text } from './AppText';
import { showAppAlert } from './AppAlert';
import Svg, { Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BookBazarLogo from '../../assets/BookBazar.svg';
import { useRegistration } from '../context/RegistrationContext';
import { useCart } from '../context/CartContext';
import { getCurrentUser, updateUserProfile } from '../services/api';
import { unregisterCurrentCustomerFcmToken } from '../services/fcm';
import { resolveUserProfile } from '../utils/userProfile';
import { resetActiveReadingAccount } from '../utils/readingProgress';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.82;
const PRIMARY_GREEN = '#54AE44';
const CURRENT_USERNAME_KEY = '@bookbazar/current-username';

const UserIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      stroke={PRIMARY_GREEN}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const MailIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
      stroke={PRIMARY_GREEN}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const PhoneIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
      stroke={PRIMARY_GREEN}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ShieldCheckIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
      stroke={PRIMARY_GREEN}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SupportIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 13v-1a8 8 0 0116 0v1m-16 0v3a2 2 0 002 2h1v-6H6a2 2 0 00-2 2zm16 0v3a2 2 0 01-2 2h-1v-6h1a2 2 0 012 2zm-8 5h2"
      stroke={PRIMARY_GREEN}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const GreenCheckIcon = () => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 6L9 17l-5-5"
      stroke="#54AE44"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const USER_PROFILE_KEY = '@bookbazar/user-profile-details';

const Sidebar = ({ visible, onClose, navigation, userDetails }) => {
  const slideAnim = useRef(new Animated.Value(-width)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { registration, updateRegistration } = useRegistration();
  const { resetLocalCart } = useCart();
  const [storedUsername, setStoredUsername] = useState('');

  const [localProfile, setLocalProfile] = useState({
    name: '',
    email: '',
    mobile: '',
    username: '',
    emailVerified: false,
    phoneVerified: true,
  });

  const [userName, setUserName] = useState(userDetails?.name || '');
  const [userMobile, setUserMobile] = useState(userDetails?.phone || userDetails?.mobile || '');
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editMobile, setEditMobile] = useState('');

  useEffect(() => {
    let mounted = true;

    const loadSavedProfile = async () => {
      try {
        const username = await AsyncStorage.getItem(CURRENT_USERNAME_KEY);
        if (mounted && username) setStoredUsername(username);

        const savedData = await AsyncStorage.getItem(USER_PROFILE_KEY);
        if (!mounted || !savedData) return;

        try {
          const parsed = JSON.parse(savedData);
          const nextProfile = {
            name: parsed.name || '',
            email: parsed.email || '',
            mobile: parsed.mobile || parsed.phone || '',
            username: parsed.username || '',
            emailVerified: Boolean(parsed.emailVerified),
            phoneVerified: parsed.phoneVerified !== false,
          };

          setLocalProfile(nextProfile);
          if (parsed.name) setUserName(parsed.name);
          if (parsed.mobile || parsed.phone) setUserMobile(parsed.mobile || parsed.phone);
        } catch (e) {
          console.warn('Unable to parse saved profile', e);
        }
      } catch (error) {
        console.warn('Unable to load the saved profile.', error);
      }
    };

    loadSavedProfile();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!visible) return;

    let mounted = true;
    const loadServerProfile = async () => {
      try {
        const token = await AsyncStorage.getItem('@bookbazar/auth-token');
        if (!token) return;

        const response = await getCurrentUser(token);
        const userData = response?.data || response?.user || response || {};
        if (!mounted || !userData) return;

        const nextProfile = {
          name: userData.name || '',
          email: userData.email || '',
          mobile: userData.mobile || userData.phone || '',
          username: userData.username || userData.name || '',
          emailVerified: userData.emailVerified !== false,
          phoneVerified: userData.phoneVerified !== false,
        };

        setLocalProfile(nextProfile);
        setUserName(nextProfile.name || userName);
        setUserMobile(nextProfile.mobile || userMobile);

        await AsyncStorage.setItem('@bookbazar/user', JSON.stringify(userData));
        await AsyncStorage.setItem(
          USER_PROFILE_KEY,
          JSON.stringify({
            name: nextProfile.name,
            mobile: nextProfile.mobile,
            email: nextProfile.email,
            username: nextProfile.username,
            emailVerified: nextProfile.emailVerified,
            phoneVerified: nextProfile.phoneVerified,
          })
        );
      } catch (error) {
        const savedUser = await AsyncStorage.getItem('@bookbazar/user');
        if (!mounted || !savedUser) return;

        try {
          const parsed = JSON.parse(savedUser);
          const nextProfile = {
            name: parsed.name || '',
            email: parsed.email || '',
            mobile: parsed.mobile || parsed.phone || '',
            username: parsed.username || '',
            emailVerified: typeof parsed.emailVerified === 'boolean' ? parsed.emailVerified : true,
            phoneVerified: parsed.phoneVerified !== false,
          };
          setLocalProfile(nextProfile);
          setUserName(nextProfile.name || userName);
          setUserMobile(nextProfile.mobile || userMobile);
        } catch (parseError) {
          console.warn('Unable to restore saved user profile.', parseError);
        }
      }
    };

    loadServerProfile();
    return () => {
      mounted = false;
    };
  }, [visible, userName, userMobile]);

  useEffect(() => {
    if (userDetails?.name) setUserName(userDetails.name);
    if (userDetails?.phone || userDetails?.mobile) setUserMobile(userDetails.phone || userDetails.mobile);
  }, [userDetails]);

  const handleStartEdit = () => {
    setEditName(userName || userInfo.name);
    setEditMobile(userMobile || userInfo.mobile);
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    const finalName = editName.trim() || userName || userInfo.name;
    const finalMobile = editMobile.trim() || userMobile || userInfo.mobile;
    setUserName(finalName);
    setUserMobile(finalMobile);
    setIsEditing(false);

    if (updateRegistration) {
      updateRegistration({ name: finalName, phone: finalMobile });
    }

    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      let updatedUser = null;
      if (token) {
        try {
          const res = await updateUserProfile(token, { name: finalName, phone: finalMobile });
          updatedUser = res?.data;
        } catch (err) {
          console.warn('Backend update profile failed, updating locally', err);
        }
      }

      const phoneChanged = finalMobile !== userInfo.mobile;
      const newProfile = {
        name: finalName,
        mobile: finalMobile,
        email: userInfo.email,
        username: updatedUser?.username || userInfo.username,
        emailVerified: userInfo.isEmailVerified,
        phoneVerified: phoneChanged ? true : userInfo.isMobileVerified,
      };

      setLocalProfile(newProfile);
      await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(newProfile));
      if (updatedUser) {
        await AsyncStorage.setItem('@bookbazar/user', JSON.stringify(updatedUser));
      }
    } catch (e) {
      console.warn('Unable to save user profile', e);
    }
  };

  // Default sign up details if none passed dynamically
  const userInfo = resolveUserProfile({
    userDetails,
    fallbackProfile: localProfile,
    registration,
    storedUsername,
  });

  useEffect(() => {
    if (userInfo.name) setUserName(userInfo.name);
    if (userInfo.phone) setUserMobile(userInfo.phone);
  }, [userInfo.name, userInfo.phone]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -width,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, slideAnim, fadeAnim]);

  const closeDrawerThen = action => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: -width, duration: 200, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!finished) return;
      onClose();
      action();
    });
  };

  return (
    <View
      style={styles.overlayContainer}
      pointerEvents={visible ? 'auto' : 'none'}>
      
      {/* Semi-transparent Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
      </TouchableWithoutFeedback>

      {/* Drawer Panel */}
      <Animated.View
        style={[
          styles.sidebarPanel,
          { transform: [{ translateX: slideAnim }] },
        ]}>
        
        {/* Top Header with Close Button */}
        <View style={styles.topHeaderArea}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton} activeOpacity={0.7}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M18 6L6 18M6 6l12 12"
                stroke="#64748B"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            </Svg>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>

          {/* User Avatar & Name Banner */}
          <View style={styles.profileHeaderCard}>
            <BookBazarLogo width={48} height={48} style={styles.profileLogo} />
            <View style={styles.topRightActions}>
              {isEditing ? (
                <TouchableOpacity
                  style={styles.badgeBtn}
                  onPress={handleSaveEdit}
                  activeOpacity={0.75}>
                  <Text style={styles.badgeBtnText}>Save</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.badgeBtn}
                  onPress={handleStartEdit}
                  activeOpacity={0.75}>
                  <Text style={styles.badgeBtnText}>Edit</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.profileContent}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarLetter}>
                  {(userInfo.username || userInfo.name || 'J').charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.profileName}>{userInfo.username || userInfo.name}</Text>
            </View>
          </View>

          {/* Sign Up Details Card Section */}
          <Text style={styles.sectionHeaderTitle}>Account Sign Up Details</Text>

          <View style={styles.detailsContainer}>

            {/* Name Field Card */}
            <View style={[styles.detailCard, isEditing && styles.detailCardEditing]}>
              <View style={styles.iconBox}>
                <UserIcon />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Full Name</Text>
                {isEditing ? (
                  <TextInput
                    style={styles.editInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Full Name"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="words"
                  />
                ) : (
                  <Text style={styles.detailValue}>{userInfo.name}</Text>
                )}
              </View>
            </View>

            {/* Email Field Card */}
            <View style={styles.detailCard}>
              <View style={styles.iconBox}>
                <MailIcon />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Email Address</Text>
                <Text style={styles.detailValue}>{userInfo.email}</Text>
              </View>
              {userInfo.isEmailVerified && (
                <View style={styles.statusBadge}>
                  <GreenCheckIcon />
                  <Text style={styles.statusBadgeText}>Verified</Text>
                </View>
              )}
              {!userInfo.isEmailVerified && !isEditing && (
                <TouchableOpacity
                  style={styles.resetBadge}
                  onPress={() => closeDrawerThen(() => navigation.navigate('ProfileEmailVerification', { email: userInfo.email }))}
                  activeOpacity={0.75}>
                  <Text style={styles.resetBadgeText}>Verify</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Mobile Number Field Card */}
            <View style={[styles.detailCard, isEditing && styles.detailCardEditing]}>
              <View style={styles.iconBox}>
                <PhoneIcon />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Mobile Number</Text>
                {isEditing ? (
                  <TextInput
                    style={styles.editInput}
                    value={editMobile}
                    onChangeText={setEditMobile}
                    placeholder="Mobile Number"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                  />
                ) : (
                  <Text style={styles.detailValue}>{userInfo.mobile}</Text>
                )}
              </View>
              {userInfo.isMobileVerified && !isEditing && (
                <View style={styles.statusBadge}>
                  <GreenCheckIcon />
                  <Text style={styles.statusBadgeText}>Verified</Text>
                </View>
              )}
            </View>

            {/* Security Status Card */}
            <View style={styles.detailCard}>
              <View style={styles.iconBox}>
                <ShieldCheckIcon />
              </View>
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Password & Security</Text>
                <Text style={styles.detailValue}>•••••••• (Encrypted)</Text>
              </View>
              <TouchableOpacity
                style={styles.resetBadge}
                onPress={() => closeDrawerThen(() => navigation.navigate('ResetPassword'))}
                activeOpacity={0.75}>
                <Text style={styles.resetBadgeText}>Reset</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => closeDrawerThen(() => navigation.navigate('HelpSupport'))}
              accessibilityRole="button"
              accessibilityLabel="Open Help and Support">
              <View style={styles.detailCard}>
                <View style={styles.iconBox}>
                  <SupportIcon />
                </View>
                <View style={styles.detailTextContainer}>
                  <Text style={styles.detailLabel}>Help &amp; Support</Text>
                  <Text style={styles.detailValue}>Find answers and get back to reading</Text>
                </View>
                <View style={styles.resetBadge}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M9 18l6-6-6-6"
                      stroke={PRIMARY_GREEN}
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </View>
              </View>
            </TouchableOpacity>

          </View>

        </ScrollView>

        {/* Logout Footer Section */}
        <View style={styles.footerArea}>
          <TouchableOpacity
            style={styles.subscribeButton}
            onPress={() => closeDrawerThen(() => navigation.navigate('Subscription'))}
            activeOpacity={0.85}>
            <Text style={styles.subscribeButtonText}>Subscribe Now</Text>
            <Text style={styles.subscribeButtonArrow}>→</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={async () => {
              try {
                const tokenUnregistered = await unregisterCurrentCustomerFcmToken();
                if (!tokenUnregistered) {
                  showAppAlert(
                    'Unable to log out safely',
                    'BookBazar could not unregister this device from push notifications. Please try again.'
                  );
                  return;
                }
                resetActiveReadingAccount();
                await AsyncStorage.multiRemove([
                  '@bookbazar/auth-token',
                  'userToken',
                  '@bookbazar/user',
                  '@bookbazar/cart',
                  USER_PROFILE_KEY,
                  CURRENT_USERNAME_KEY,
                ]);
                await resetLocalCart();
              } catch (err) {
                console.warn('Error clearing storage on logout', err);
              }
              closeDrawerThen(() => navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              }));
            }}
            activeOpacity={0.8}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={styles.logoutIcon}>
              <Path
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                stroke="#EF4444"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </View>

      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlayContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 9999,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sidebarPanel: {
    width: SIDEBAR_WIDTH,
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 48,
    paddingBottom: 24,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    elevation: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  topHeaderArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  closeButton: {
    padding: 6,
  },
  scrollBody: {
    paddingBottom: 16,
  },
  profileHeaderCard: {
    position: 'relative',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  profileContent: {
    alignItems: 'center',
    transform: [{ translateX: 18 }],
  },
  profileLogo: {
    position: 'absolute',
    left: 12,
    top: 52,
  },
  topRightActions: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 6,
  },
  badgeBtn: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeBtnText: {
    color: PRIMARY_GREEN,
    fontSize: 12,
    fontWeight: '700',
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: PRIMARY_GREEN,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  avatarLetter: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  accountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  accountBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailsContainer: {
    gap: 12,
  },
  detailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginTop: 2,
  },
  detailCardEditing: {
    borderColor: PRIMARY_GREEN,
    backgroundColor: '#FFFFFF',
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  editInput: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginTop: 2,
    paddingVertical: 2,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: PRIMARY_GREEN,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  resetBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  resetBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  footerArea: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  subscribeButton: {
    minHeight: 48,
    marginBottom: 10,
    borderRadius: 12,
    backgroundColor: PRIMARY_GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  subscribeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  subscribeButtonArrow: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingVertical: 14,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#EF4444',
  },
});

export default Sidebar;
