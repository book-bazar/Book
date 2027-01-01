import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import BottomTabBar from '../../components/BottomTabBar';
import { getAuthors } from '../../services/api';

const PRIMARY_GREEN = '#54AE44';

const getInitials = (name = '') => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getRemoteImageUri = (item) => {
  const raw = item?.image || item?.profilePhoto || item?.avatarUrl || item?.photoUrl || '';
  return typeof raw === 'string' && raw.trim() ? raw.trim() : '';
};

const AuthorsScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAuthors = useCallback(async () => {
    try {
      const response = await getAuthors();
      setAuthors(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setAuthors([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuthors();
  }, [loadAuthors]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadAuthors();
    } finally {
      setRefreshing(false);
    }
  };

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        authors
          .map(a => String(a.genre || '').trim())
          .filter(Boolean)
      )
    );
    return ['All', ...unique];
  }, [authors]);

  const filteredAuthors = useMemo(() => {
    if (selectedCategory === 'All') return authors;
    return authors.filter(
      a => String(a.genre || '').trim().toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [authors, selectedCategory]);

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

        <ScreenHeaderTitle style={styles.headerTitle}>Authors</ScreenHeaderTitle>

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
          <Text style={styles.subHeading}>Check the authors</Text>
          <Text variant="h1" style={styles.mainTitle}>Authors</Text>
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

        {/* Authors List */}
        {loading ? (
          <Text style={styles.emptyText}>Loading authors...</Text>
        ) : filteredAuthors.length === 0 ? (
          <Text style={styles.emptyText}>No authors found.</Text>
        ) : (
          <View style={styles.authorsListContainer}>
            {filteredAuthors.map(author => {
              const imageUri = getRemoteImageUri(author);
              const displayName = author.name || author.penName || 'Author';
              const description = author.bio || author.genre || author.publisherName || '';
              return (
                <TouchableOpacity
                  key={author.id}
                  style={styles.authorCard}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('AuthorDetails', { author })}>
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.authorAvatar} resizeMode="cover" />
                  ) : (
                    <View style={styles.authorAvatarFallback}>
                      <Text style={styles.authorAvatarInitials}>{getInitials(displayName)}</Text>
                    </View>
                  )}
                  <View style={styles.authorInfo}>
                    <Text style={styles.authorName}>{displayName}</Text>
                    {description ? (
                      <Text style={styles.authorDesc} numberOfLines={2}>
                        {description}
                      </Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
      <BottomTabBar activeTab="" navigation={navigation} />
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
    paddingBottom: 110,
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
    marginBottom: 10,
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
  authorsListContainer: {
    gap: 20,
    marginTop: 6,
  },
  authorCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authorAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 16,
  },
  authorAvatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 16,
    backgroundColor: '#EDF8EB',
    borderWidth: 1,
    borderColor: '#D4EBD0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorAvatarInitials: {
    fontSize: 20,
    fontWeight: '800',
    color: PRIMARY_GREEN,
  },
  authorInfo: {
    flex: 1,
  },
  authorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  authorDesc: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  emptyText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    paddingVertical: 32,
  },
});

export default AuthorsScreen;
