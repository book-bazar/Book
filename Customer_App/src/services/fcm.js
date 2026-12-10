import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { supabase } from '../config/supabase';
import { navigationRef } from '../navigation/AppNavigator';

const { AppNotificationModule } = NativeModules;
const LAST_REGISTERED_TOKEN_KEY = '@bookbazar/fcm-token';
const PENDING_NOTIFICATION_TAP_KEY = '@bookbazar/pending-notification-tap';
const foregroundChatMessageListeners = new Set();
const foregroundNotificationListeners = new Set();

let activeRealtimeChannel = null;

export const subscribeToForegroundChatMessages = listener => {
  foregroundChatMessageListeners.add(listener);
  return () => foregroundChatMessageListeners.delete(listener);
};

export const subscribeToForegroundNotifications = listener => {
  foregroundNotificationListeners.add(listener);
  return () => foregroundNotificationListeners.delete(listener);
};

const getBookCatalog = () => {
  try {
    const { ALL_BOOKS_DATA } = require('../screens/NotificationScreen');
    return Array.isArray(ALL_BOOKS_DATA) ? ALL_BOOKS_DATA : [];
  } catch (error) {
    return [];
  }
};

const getStoredUserId = async () => {
  try {
    const raw = await AsyncStorage.getItem('@bookbazar/user');
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.id || parsed?._id || null;
  } catch (_) {
    return null;
  }
};

const resolveNotificationTarget = remoteMessage => {
  const data = remoteMessage?.data || {};
  const screen = String(data.screen || data.Screen || data.route || data.screenName || '').trim();
  const type = String(data.type || '').trim();
  const bookId = data.bookId || data.book_id || data.id || null;

  if (screen) {
    const normalizedScreen = screen === 'BookDetails' || screen === 'BookDetail' ? 'ViewBook' : screen;

    if (type === 'personal_chat_request' || data.requestId) {
      return {
        screen: 'Community',
        params: { openChatRequests: true },
      };
    }

    if (normalizedScreen === 'ViewBook') {
      const matchedBook = bookId ? getBookCatalog().find(item => String(item.id) === String(bookId)) : null;
      return {
        screen: 'ViewBook',
        params: matchedBook ? { book: matchedBook } : bookId ? { book: { id: bookId } } : {},
      };
    }

    if (normalizedScreen === 'CommunityChat') {
      if (data.chatType === 'personal' || data.type === 'personal_chat') {
        const userId = data.userId || data.senderId || '';
        return {
          screen: 'CommunityChat',
          params: {
            chat: {
              type: 'personal',
              id: userId,
              userId,
              name: data.senderName || 'BookBazar user',
            },
          },
        };
      }
      const communityId = data.communityId || data.community_id || data.id || '';
      return {
        screen: 'CommunityChat',
        params: {
          chat: {
            type: 'community',
            id: communityId,
            name: data.communityName || 'Community chat',
          },
        },
      };
    }

    return {
      screen: normalizedScreen,
      params: type ? { type } : {},
    };
  }

  if (bookId) {
    const matchedBook = getBookCatalog().find(item => String(item.id) === String(bookId));
    return {
      screen: 'ViewBook',
      params: matchedBook ? { book: matchedBook } : { book: { id: bookId } },
    };
  }

  return { screen: 'Home', params: {} };
};

export const handleNotificationTap = async remoteMessage => {
  try {
    const target = resolveNotificationTarget(remoteMessage);
    if (!navigationRef?.isReady?.()) {
      await AsyncStorage.setItem(PENDING_NOTIFICATION_TAP_KEY, JSON.stringify(remoteMessage));
      return false;
    }

    await AsyncStorage.removeItem(PENDING_NOTIFICATION_TAP_KEY);
    navigationRef.navigate(target.screen, target.params || {});
    return true;
  } catch (error) {
    console.log('[Notifications] Tap handling failed', {
      message: error?.message || 'Unknown notification navigation error',
    });

    if (navigationRef?.isReady?.()) {
      navigationRef.navigate('Home');
    }

    return false;
  }
};

export const flushPendingNotificationTap = async () => {
  try {
    const pendingMessage = await AsyncStorage.getItem(PENDING_NOTIFICATION_TAP_KEY);
    if (!pendingMessage) return false;

    await handleNotificationTap(JSON.parse(pendingMessage));
    return true;
  } catch (error) {
    console.warn('[Notifications] Pending notification tap could not be restored.', {
      code: error?.code || 'unknown',
      message: error?.message || 'Unknown notification tap error',
    });
    return false;
  }
};

export const consumeLocalNotificationTap = async () => {
  if (!AppNotificationModule || typeof AppNotificationModule.consumeNotificationTap !== 'function') {
    return false;
  }
  try {
    const dataJson = await AppNotificationModule.consumeNotificationTap();
    if (!dataJson) return false;
    await handleNotificationTap({ data: JSON.parse(dataJson) });
    return true;
  } catch (error) {
    console.warn('[Notifications] Local notification tap could not be handled.', {
      code: error?.code || error?.name || 'unknown',
    });
    return false;
  }
};

const emitForegroundNotification = async (remoteMessage, isChatNotification = false) => {
  const title = remoteMessage?.notification?.title || remoteMessage?.data?.title || 'BookBazar';
  const body = remoteMessage?.notification?.body || remoteMessage?.data?.body || 'You received a new update.';
  const data = remoteMessage?.data || {};

  foregroundNotificationListeners.forEach(listener => {
    try {
      listener(remoteMessage);
    } catch (error) {
      console.warn('[Notifications] Foreground listener failed.', {
        code: error?.code || error?.name || 'unknown',
      });
    }
  });

  if (AppNotificationModule && typeof AppNotificationModule.displayNotification === 'function') {
    try {
      await AppNotificationModule.displayNotification(
        title,
        body,
        JSON.stringify(data),
        isChatNotification,
      );
    } catch (error) {
      console.warn('[Notifications] System notification could not be displayed.', {
        message: error?.message || 'Unknown native notification error',
      });
    }
  }
};

const emitForegroundChatMessage = async remoteMessage => {
  const data = remoteMessage?.data || {};
  const currentRoute = navigationRef?.getCurrentRoute?.();
  const currentChat = currentRoute?.name === 'CommunityChat'
    ? currentRoute.params?.chat
    : null;
  const isSameOpenChat = currentChat && (
    (data.chatType === 'personal' &&
      currentChat.type === 'personal' &&
      String(currentChat.userId) === String(data.userId || data.senderId)) ||
    (data.chatType === 'community' &&
      currentChat.type !== 'personal' &&
      String(currentChat.id) === String(data.communityId))
  );

  if (isSameOpenChat) {
    foregroundChatMessageListeners.forEach(listener => {
      try {
        listener(remoteMessage);
      } catch (error) {
        console.warn('[Notifications] Active chat refresh failed.', {
          code: error?.code || error?.name || 'unknown',
        });
      }
    });
    return;
  }

  await emitForegroundNotification(remoteMessage, true);
};

export const setupForegroundMessageHandlers = () => {
  if (activeRealtimeChannel) {
    supabase.removeChannel(activeRealtimeChannel);
    activeRealtimeChannel = null;
  }

  const channel = supabase
    .channel('customer-realtime-notifications')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications' },
      async payload => {
        const row = payload?.new;
        if (!row) return;
        const status = String(row.status || 'sent').toLowerCase();
        if (status === 'scheduled') return;

        const currentUserId = await getStoredUserId();
        const recipient = String(row.recipient || 'All Customers');
        const matchesRecipient =
          recipient === 'All Customers' ||
          recipient === 'all' ||
          (currentUserId && recipient === String(currentUserId));

        if (!matchesRecipient) return;

        await emitForegroundNotification(
          {
            notification: {
              title: row.title || 'BookBazar',
              body: row.message || 'You received a new update.',
            },
            data: {
              id: row.id,
              type: row.type || 'Store Alert',
              title: row.title || 'BookBazar',
              body: row.message || '',
              screen: 'Notification',
            },
          },
          false,
        );
      },
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'personal_chat_requests' },
      async payload => {
        const row = payload?.new;
        if (!row) return;
        const currentUserId = await getStoredUserId();
        if (!currentUserId || String(row.recipient_id) !== String(currentUserId)) return;

        await emitForegroundNotification(
          {
            notification: {
              title: 'New Chat Request',
              body: row.text || 'Someone wants to start a conversation with you.',
            },
            data: {
              type: 'personal_chat_request',
              requestId: row.id,
              senderId: row.sender_id,
              screen: 'Community',
            },
          },
          true,
        );
      },
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'personal_conversations' },
      async payload => {
        const row = payload?.new;
        if (!row) return;
        const currentUserId = await getStoredUserId();
        const participants = Array.isArray(row.participants) ? row.participants.map(String) : [];
        if (!currentUserId || !participants.includes(String(currentUserId))) return;

        const messages = Array.isArray(row.messages) ? row.messages : [];
        const lastMessage = messages[messages.length - 1];
        if (!lastMessage) return;

        const senderId = String(lastMessage.senderId || lastMessage.sender_id || '');
        if (senderId && senderId === String(currentUserId)) return;

        await emitForegroundChatMessage({
          notification: {
            title: lastMessage.senderName || 'New Message',
            body: lastMessage.text || 'Sent you a message',
          },
          data: {
            type: 'personal_chat',
            chatType: 'personal',
            userId: senderId,
            senderId,
            senderName: lastMessage.senderName || 'BookBazar user',
            screen: 'CommunityChat',
          },
        });
      },
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'communities' },
      async payload => {
        const row = payload?.new;
        if (!row) return;
        const currentUserId = await getStoredUserId();
        const members = Array.isArray(row.members) ? row.members.map(String) : [];
        if (!currentUserId || !members.includes(String(currentUserId))) return;

        const chatMessages = Array.isArray(row.chat?.messages) ? row.chat.messages : [];
        const lastMessage = chatMessages[chatMessages.length - 1];
        if (!lastMessage) return;

        const senderId = String(lastMessage.senderId || lastMessage.sender_id || '');
        if (senderId && senderId === String(currentUserId)) return;

        await emitForegroundChatMessage({
          notification: {
            title: row.name || 'Community Chat',
            body: lastMessage.text || 'New community message',
          },
          data: {
            type: 'community_chat',
            chatType: 'community',
            communityId: row.id,
            communityName: row.name || 'Community chat',
            senderId,
            screen: 'CommunityChat',
          },
        });
      },
    )
    .subscribe();

  activeRealtimeChannel = channel;

  return () => {
    if (activeRealtimeChannel === channel) {
      activeRealtimeChannel = null;
    }
    supabase.removeChannel(channel);
  };
};

export const setupBackgroundMessageHandler = () => {
  return () => {};
};

export const ensureFcmPermission = async () => {
  try {
    if (AppNotificationModule && typeof AppNotificationModule.createChannel === 'function') {
      AppNotificationModule.createChannel();
    }

    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const hasPermissionAlready = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );

      if (!hasPermissionAlready) {
        const grantedAndroid = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: 'Notification Permission',
            message: 'BookBazar needs notification access to show order updates, promotions, and book alerts on your phone.',
            buttonPositive: 'Allow',
            buttonNegative: 'Deny',
          },
        );

        if (grantedAndroid !== PermissionsAndroid.RESULTS.GRANTED) {
          return false;
        }
      }
    }

    return true;
  } catch (error) {
    console.log('[Notifications] Permission check failed:', error?.message || error);
    return false;
  }
};

export const testFcmTokenRegistration = async () => ({
  ok: true,
  mode: 'supabase-realtime',
});

export const registerCurrentCustomerFcmToken = async () => {
  const granted = await ensureFcmPermission();
  return { ok: granted, mode: 'supabase-realtime' };
};

export const unregisterCurrentCustomerFcmToken = async () => {
  try {
    if (activeRealtimeChannel) {
      await supabase.removeChannel(activeRealtimeChannel);
      activeRealtimeChannel = null;
    }
    await AsyncStorage.removeItem(LAST_REGISTERED_TOKEN_KEY);
    return true;
  } catch (error) {
    console.warn('[Notifications] Cleanup failed during logout:', error?.message || error);
    return true;
  }
};

export const setupFcmTokenRefreshListener = () => () => {};
