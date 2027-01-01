import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { getPublishers } from '../../services/api';

const PRIMARY_GREEN = '#54AE44';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_ITEM_WIDTH = (SCREEN_WIDTH - 40 - 24) / 3;

const getInitials = (name = '') => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getRemoteImageUri = (item) => {
  const raw = item?.image || item?.profilePhoto || item?.logoUrl || item?.avatarUrl || '';
  return typeof raw === 'string' && raw.trim() ? raw.trim() : '';
};

const VendorsScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [publishers, setPublishers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPublishers = useCallback(async () => {
    try {
      const response = await getPublishers();
      setPublishers(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setPublishers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublishers();
  }, [loadPublishers]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadPublishers();
    } finally {
      setRefreshing(false);
    }
  };

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        publishers
          .map(p => String(p.category || '').trim())
          .filter(Boolean)
      )
    );
    return ['All', ...unique];
  }, [publishers]);

  const filteredPublishers = useMemo(() => {
    if (selectedCategory === 'All') return publishers;
    return publishers.filter(
      p => String(p.category || '').trim().toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [publishers, selectedCategory]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.iconButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path
              d="M15 18l-6-6 6-6"
              stroke="#0F172A"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </TouchableOpacity>

        <ScreenHeaderTitle style={styles.headerTitle}>Publishers</ScreenHeaderTitle>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => navigation.navigate('Search')}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path
              d="M21 21l-4.35-4.35M19 11a8 8 0 11-16 0 8 8 0 0116 0z"
              stroke="#0F172A"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[PRIMARY_GREEN]}
            tintColor={PRIMARY_GREEN}
          />
        }>
        {/* Title Group */}
        <View style={styles.titleSection}>
          <Text style={styles.subHeading}>Our Publishers</Text>
          <Text variant="h1" style={styles.mainTitle}>Publishers</Text>
        </View>

        {/* Filter Tabs */}
        {categories.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsContainer}>
            {categories.map(cat => {
              const isSelected = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={styles.tabItem}>
                  <Text
                    style={[
                      styles.tabText,
                      isSelected && styles.activeTabText,
                    ]}>
                    {cat}
                  </Text>
                  {isSelected && <View style={styles.activeTabIndicator} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Publishers 3-Column Grid */}
        {loading ? (
          <Text style={styles.emptyText}>Loading publishers...</Text>
        ) : filteredPublishers.length === 0 ? (
          <Text style={styles.emptyText}>No publishers found.</Text>
        ) : (
          <View style={styles.vendorsGrid}>
            {filteredPublishers.map(vendor => {
              const imageUri = getRemoteImageUri(vendor);
              const displayName = vendor.storeName || vendor.name || 'Publisher';
              return (
                <TouchableOpacity
                  key={vendor.id}
                  style={styles.vendorCardItem}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('PublisherAuthors', { publisher: vendor })}>
                  <View style={styles.vendorLogoBox}>
                    {imageUri ? (
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.vendorLogo}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.vendorInitialsCircle}>
                        <Text style={styles.vendorInitialsText}>{getInitials(displayName)}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.vendorName} numberOfLines={1}>
                    {displayName}
                  </Text>
                  {vendor.category ? (
                    <Text style={styles.vendorMeta} numberOfLines={1}>{vendor.category}</Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  iconButton: {
    padding: 4,
  },
  headerTitle: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  titleSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  subHeading: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 4,
  },
  mainTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: PRIMARY_GREEN,
  },
  tabsContainer: {
    flexDirection: 'row',
    gap: 24,
    paddingBottom: 16,
    marginBottom: 16,
  },
  tabItem: {
    position: 'relative',
    paddingBottom: 6,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#94A3B8',
  },
  activeTabText: {
    color: '#0F172A',
    fontWeight: '700',
  },
  activeTabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 2,
  },
  vendorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  vendorCardItem: {
    width: GRID_ITEM_WIDTH,
    marginBottom: 16,
  },
  vendorLogoBox: {
    width: GRID_ITEM_WIDTH,
    height: GRID_ITEM_WIDTH,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  vendorLogo: {
    width: '100%',
    height: '100%',
  },
  vendorInitialsCircle: {
    width: '100%',
    height: '100%',
    backgroundColor: '#EDF8EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  vendorInitialsText: {
    fontSize: 22,
    fontWeight: '800',
    color: PRIMARY_GREEN,
  },
  vendorName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  vendorMeta: {
    fontSize: 11,
    color: '#64748B',
  },
  emptyText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    paddingVertical: 32,
  },
});

export default VendorsScreen;
