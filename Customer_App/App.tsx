import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { SavedProvider } from './src/context/SavedContext';
import { CartProvider } from './src/context/CartContext';
import {
  consumeLocalNotificationTap,
  registerCurrentCustomerFcmToken,
  setupFcmTokenRefreshListener,
  setupForegroundMessageHandlers,
} from './src/services/fcm';

function App() {
  useEffect(() => {
    registerCurrentCustomerFcmToken();
    consumeLocalNotificationTap();

    const unsubscribeForeground = setupForegroundMessageHandlers();
    const unsubscribeRefresh = setupFcmTokenRefreshListener();
    const appStateSubscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        registerCurrentCustomerFcmToken();
        consumeLocalNotificationTap();
      }
    });

    return () => {
      unsubscribeForeground();
      unsubscribeRefresh();
      appStateSubscription.remove();
    };
  }, []);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SavedProvider>
        <CartProvider>
          <AppNavigator />
        </CartProvider>
      </SavedProvider>
    </SafeAreaProvider>
  );
}

export default App;
