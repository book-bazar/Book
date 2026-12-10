import React, { useCallback, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  FlatList,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { AppText as Text } from '../components/AppText';
import { fonts } from '../theme/typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../hooks/useStatusBar';
import { getCustomerNotifications } from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { subscribeToForegroundNotifications } from '../services/fcm';

const DARK = '#111827';
const FONT_REGULAR = fonts.inter.regular;
const FONT_BOLD = fonts.inter.bold;

const TYPE_STYLES = {
  'General': { bg: '#E0F2FE', color: '#0284C7' },
  'Normal': { bg: '#E0F2FE', color: '#0284C7' },
  'Store Alert': { bg: '#EDE9FE', color: '#7C3AED' },
  'Promo': { bg: '#FEF3C7', color: '#D97706' },
  'Order Update': { bg: '#DBEAFE', color: '#2563EB' },
  'Out of Stock': { bg: '#DCFCE7', color: '#16A34A' },
};

const NotificationScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const token = (await AsyncStorage.getItem('@bookbazar/auth-token')) || (await AsyncStorage.getItem('userToken'));
      const res = await getCustomerNotifications(token);
      if (res && res.success && Array.isArray(res.data)) {
        setNotifications(res.data);
      }
    } catch (err) {
      console.log('[NotificationScreen] Fetch error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications();
      return subscribeToForegroundNotifications(() => {
        fetchNotifications();
      });
    }, [fetchNotifications])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const renderItem = ({ item }) => {
    const badgeStyle = TYPE_STYLES[item.type] || { bg: '#F1F5F9', color: '#475569' };
    const sentDate = item.sentAt ? new Date(item.sentAt) : new Date();
    const formattedDate = sentDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <View style={[styles.badge, { backgroundColor: badgeStyle.bg }]}>
            <Text style={[styles.badgeText, { color: badgeStyle.color }]}>{item.type || 'Alert'}</Text>
          </View>
        </View>
        <Text style={styles.cardMessage}>{item.message}</Text>
        <Text style={styles.cardTime}>{formattedDate}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path d="M15 18l-6-6 6-6" stroke={DARK} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
        <Text variant="h2" style={styles.headerTitle}>Notification</Text>
        <View style={styles.headerBtn} />
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#059669" />
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Svg width={100} height={100} viewBox="0 0 100 100" fill="none">
            <Path
              d="M50 18C36 18 28 28 28 46V56L22 68H78L72 56V46C72 28 64 18 50 18Z"
              stroke="#E2E8F0"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M42 74C44 78 47 80 50 80C53 80 56 78 58 74"
              stroke="#CBD5E1"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </Svg>
          <Text style={styles.emptyText}>Have a no notifications.</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item, idx) => item._id || item.id || String(idx)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#059669']} />}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  headerBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FONT_BOLD,
    fontSize: 16,
    color: DARK,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
    fontFamily: FONT_BOLD,
    marginTop: 18,
  },
  listContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardTitle: {
    fontFamily: FONT_BOLD,
    fontSize: 14,
    color: DARK,
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontFamily: FONT_BOLD,
    fontSize: 11,
  },
  cardMessage: {
    fontFamily: FONT_REGULAR,
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 8,
  },
  cardTime: {
    fontFamily: FONT_REGULAR,
    fontSize: 11,
    color: '#94A3B8',
  },
});

export default NotificationScreen;
