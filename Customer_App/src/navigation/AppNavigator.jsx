import React, { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import SplashScreen from '../screens/landing screens/SplashScreen';
import TutorialScreen from '../screens/landing screens/TutorialScreen';
import LoginScreen from '../screens/authentication/LoginScreen';
import SignupScreen from '../screens/authentication/SignupScreen';
import EmailVerificationScreen from '../screens/authentication/EmailVerificationScreen';
import ProfileEmailVerificationScreen from '../screens/authentication/ProfileEmailVerificationScreen';
import PhoneNumberScreen from '../screens/authentication/PhoneNumberScreen';
import PhoneVerificationScreen from '../screens/authentication/PhoneVerificationScreen';
import RegistrationSuccessScreen from '../screens/authentication/RegistrationSuccessScreen';
import ResetpasswordScreen from '../screens/authentication/ResetpasswordScreen';
import { ResetEmailScreen, ResetPhoneScreen, ResetEmailCodeScreen, ResetPhoneCodeScreen, NewPasswordScreen, PasswordChangedScreen } from '../screens/authentication/PasswordResetScreens';
import OtpScreen from '../screens/authentication/OtpScreen';
import SubscriptionScreen from '../screens/subscription/SubscriptionScreen';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import HomeScreen from '../screens/main tabs/HomeScreen';
import BookScreen from '../screens/main tabs/BookScreen';
import LibraryScreen from '../screens/main tabs/LibraryScreen';
import CommunityScreen from '../screens/main tabs/CommunityScreen';
import RecommendedCommunitiesScreen from '../screens/main tabs/RecommendedCommunitiesScreen';
import CommunitySuccessScreen from '../screens/main tabs/CommunitySuccessScreen';
import CommunityChatScreen from '../screens/main tabs/CommunityChatScreen';
import CommunityChatDetailsScreen from '../screens/main tabs/CommunityChatDetailsScreen';
import CommunityDetailsScreen from '../screens/main tabs/CommunityDetailsScreen';
import CreatePostScreen from '../screens/main tabs/CreatePostScreen';
import SavedScreen from '../screens/main tabs/SavedScreen';
import MyShoppingScreen from '../screens/main tabs/MyShoppingScreen';
import LiveScreen from '../screens/main tabs/LiveScreen';
import ViewBook from '../components/ViewBook';
import BookReaderScreen from '../screens/reader/BookReaderScreen';
import CreateCommunity from '../components/CreateCommunity';
import AuthorsScreen from '../screens/main tabs/AuthorsScreen';
import VendorsScreen from '../screens/main tabs/VendorsScreen';
import PublisherAuthorsScreen from '../screens/main tabs/PublisherAuthorsScreen';
import AuthorDetails from '../components/AuthorDetails';
import VendorDetails from '../components/VendorDetails';
import SearchScreen from '../screens/main tabs/SearchScreen';
import MyCartScreen from '../screens/checkout/MyCartScreen';
import ConfirmOrderScreen from '../screens/checkout/ConfirmOrderScreen';
import NotificationScreen from '../screens/NotificationScreen';
import FloatingCartPopup from '../components/FloatingCartPopup';
import { AppAlertProvider } from '../components/AppAlert';
import { RegistrationProvider } from '../context/RegistrationContext';
import { PasswordResetProvider } from '../context/PasswordResetContext';
import { fonts } from '../theme/typography';
import { flushPendingNotificationTap } from '../services/fcm';

const Stack = createNativeStackNavigator();
export const navigationRef = createNavigationContainerRef();

const MAIN_SECTION_ORDER = ['Home', 'Book', 'Community', 'Library', 'MyShopping'];
const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});

export const AppNavigator = () => {
  const swipeOriginIndex = useRef(-1);
  const swipeHasNavigated = useRef(false);

  const swipeResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, { dx, dy }) => {
      if (Math.abs(dx) < 24 || Math.abs(dx) < Math.abs(dy) * 1.35) return false;
      const sectionIndex = MAIN_SECTION_ORDER.indexOf(navigationRef.getCurrentRoute()?.name);
      const destinationIndex = sectionIndex + (dx < 0 ? 1 : -1);
      return sectionIndex >= 0 && destinationIndex >= 0 && destinationIndex < MAIN_SECTION_ORDER.length;
    },
    onPanResponderGrant: () => {
      swipeOriginIndex.current = MAIN_SECTION_ORDER.indexOf(navigationRef.getCurrentRoute()?.name);
      swipeHasNavigated.current = false;
    },
    onPanResponderMove: (_, { dx, dy }) => {
      if (swipeHasNavigated.current || Math.abs(dx) < 84 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
      const destinationIndex = swipeOriginIndex.current + (dx < 0 ? 1 : -1);
      if (destinationIndex < 0 || destinationIndex >= MAIN_SECTION_ORDER.length) return;
      swipeHasNavigated.current = true;
      navigationRef.navigate(MAIN_SECTION_ORDER[destinationIndex]);
    },
    onPanResponderRelease: (_, { dx, dy }) => {
      if (swipeHasNavigated.current) return;
      const swipeLeft = dx < 0;
      const isHorizontalSwipe = Math.abs(dx) > Math.abs(dy) * 1.35;
      const destinationIndex = swipeOriginIndex.current + (swipeLeft ? 1 : -1);
      if (Math.abs(dx) < 84 || !isHorizontalSwipe || destinationIndex < 0 || destinationIndex >= MAIN_SECTION_ORDER.length) return;
      navigationRef.navigate(MAIN_SECTION_ORDER[destinationIndex]);
    },
  }), []);

  return (
    <AppAlertProvider>
      <NavigationContainer
        ref={navigationRef}
        onReady={() => {
          flushPendingNotificationTap();
        }}>
      <RegistrationProvider>
        <PasswordResetProvider>
          <View style={styles.flex}>
            <View style={styles.flex} {...swipeResponder.panHandlers}>
              <Stack.Navigator
                initialRouteName="Splash"
                screenOptions={{
                  headerShown: false,
                  headerTitleStyle: {
                    fontFamily: fonts.inter.semiBold,
                  },
                  animation: 'slide_from_right',
                }}>
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Tutorial" component={TutorialScreen} />
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={({ route }) => ({ animation: route.params?.animation || 'slide_from_right' })}
          />
          <Stack.Screen name="Subscription" component={SubscriptionScreen} />
          <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
          <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />
          <Stack.Screen name="ProfileEmailVerification" component={ProfileEmailVerificationScreen} />
          <Stack.Screen name="RegistrationPhone" component={PhoneNumberScreen} />
          <Stack.Screen name="PhoneVerification" component={PhoneVerificationScreen} />
          <Stack.Screen name="RegistrationSuccess" component={RegistrationSuccessScreen} />
          <Stack.Screen name="ResetPassword" component={ResetpasswordScreen} />
          <Stack.Screen name="ResetEmail" component={ResetEmailScreen} />
          <Stack.Screen name="ResetPhone" component={ResetPhoneScreen} />
          <Stack.Screen name="ResetEmailCode" component={ResetEmailCodeScreen} />
          <Stack.Screen name="ResetPhoneCode" component={ResetPhoneCodeScreen} />
          <Stack.Screen name="NewPassword" component={NewPasswordScreen} />
          <Stack.Screen name="PasswordChanged" component={PasswordChangedScreen} />
          <Stack.Screen name="Otp" component={OtpScreen} />
          <Stack.Screen name="Home" component={HomeScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Book" component={BookScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Library" component={LibraryScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Community" component={CommunityScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="RecommendedCommunities" component={RecommendedCommunitiesScreen} />
          <Stack.Screen name="CommunitySuccess" component={CommunitySuccessScreen} />
          <Stack.Screen name="CommunityChat" component={CommunityChatScreen} />
          <Stack.Screen name="CommunityChatDetails" component={CommunityChatDetailsScreen} />
          <Stack.Screen name="CommunityDetails" component={CommunityDetailsScreen} />
          <Stack.Screen name="CreatePost" component={CreatePostScreen} />
          <Stack.Screen name="Saved" component={SavedScreen} />
          <Stack.Screen name="MyShopping" component={MyShoppingScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="Live" component={LiveScreen} />
          <Stack.Screen name="Authors" component={AuthorsScreen} />
          <Stack.Screen name="Vendors" component={VendorsScreen} />
          <Stack.Screen name="PublisherAuthors" component={PublisherAuthorsScreen} />
          <Stack.Screen name="AuthorDetails" component={AuthorDetails} />
          <Stack.Screen name="VendorDetails" component={VendorDetails} />
          <Stack.Screen name="Search" component={SearchScreen} />
          <Stack.Screen name="ViewBook" component={ViewBook} />
          <Stack.Screen name="BookReader" component={BookReaderScreen} />
          <Stack.Screen name="CreateCommunity" component={CreateCommunity} />
          <Stack.Screen name="Cart" component={MyCartScreen} />
          <Stack.Screen name="ConfirmOrder" component={ConfirmOrderScreen} />
          <Stack.Screen name="Notification" component={NotificationScreen} />
              </Stack.Navigator>
            </View>
            <FloatingCartPopup />
          </View>
        </PasswordResetProvider>
      </RegistrationProvider>
      </NavigationContainer>
    </AppAlertProvider>
  );
};

export default AppNavigator;
