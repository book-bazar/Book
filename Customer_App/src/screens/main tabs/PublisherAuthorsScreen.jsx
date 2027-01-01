import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  StatusBar,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { getAuthorsByPublisher } from '../../services/api';

const PRIMARY_GREEN = '#54AE44';

const getInitials = (name = '') => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getImageSource = (item) => {
  const raw =
    item?.profilePhoto ||
    item?.profile_photo ||
    item?.avatarUrl ||
    item?.photoUrl ||
    item?.image;
  if (!raw) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed ? { uri: trimmed } : null;
  }
  if (typeof raw === 'object' && typeof raw.uri === 'string' && raw.uri.trim()) {
    return { uri: raw.uri.trim() };
  }
  return null;
};

const PublisherAuthorsScreen = ({ route, navigation }) => {
  useStatusBar('dark-content');
  const publisher = route?.params?.publisher || route?.params?.vendor || null;
  const publisherName =
    publisher?.storeName ||
    publisher?.store_name ||
    publisher?.name ||
    publisher?.ownerName ||
    publisher?.owner_name ||
    'Publisher';

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [allAuthors, setAllAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadAuthors = async () => {
      if (!publisher) {
        if (isMounted) {
          setAllAuthors([]);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      setErrorMessage('');
      try {
        const res = await getAuthorsByPublisher(publisher);
        const list = Array.isArray(res?.data) ? res.data : [];
        if (isMounted) {
          setAllAuthors(list);
        }
      } catch (err) {
        if (isMounted) {
          setAllAuthors([]);
          setErrorMessage(err?.message || 'Unable to load authors.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    loadAuthors();
    return () => {
      isMounted = false;
    };
  }, [publisher]);

  const categories = useMemo(() => {
    const genreSet = new Set();
    allAuthors.forEach((author) => {
      const g = String(author?.genre || '').trim();
      if (g) genreSet.add(g);
    });
    return ['All', ...Array.from(genreSet), 'Other'];
  }, [allAuthors]);

  const authors = useMemo(() => {
    if (selectedCategory === 'All') return allAuthors;
    if (selectedCategory === 'Other') return [];
    const target = selectedCategory.toLowerCase();
    return allAuthors.filter(
      (author) => String(author?.genre || '').trim().toLowerCase() === target,
    );
  }, [allAuthors, selectedCategory]);

  const handleOtherPress = () => navigation.navigate('Authors');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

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

        <ScreenHeaderTitle style={styles.headerTitle}>{publisherName}</ScreenHeaderTitle>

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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.titleSection}>
          <Text style={styles.subHeading}>Check the authors</Text>
          <Text variant="h1" style={styles.mainTitle}>{publisherName}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContainer}>
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const isOther = cat === 'Other';

            return (
              <TouchableOpacity
                key={cat}
                onPress={() => (isOther ? handleOtherPress() : setSelectedCategory(cat))}
                style={styles.tabItem}>
                <Text style={[styles.tabText, isSelected && styles.activeTabText]}>{cat}</Text>
                {isSelected && !isOther && <View style={styles.activeTabIndicator} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.authorsListContainer}>
          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator size="small" color={PRIMARY_GREEN} />
              <Text style={styles.stateText}>Loading authors...</Text>
            </View>
          ) : errorMessage ? (
            <View style={styles.stateBox}>
              <Text style={styles.stateText}>{errorMessage}</Text>
            </View>
          ) : authors.length > 0 ? (
            authors.map((author) => {
              const displayName = author?.name || author?.penName || 'Author';
              const displayDesc = author?.bio || author?.genre || '';
              const avatarSource = getImageSource(author);

              return (
                <TouchableOpacity
                  key={String(author?.id || author?.authorId || displayName)}
                  style={styles.authorCard}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('AuthorDetails', { author, publisher })}>
                  {avatarSource ? (
                    <Image source={avatarSource} style={styles.authorAvatar} resizeMode="cover" />
                  ) : (
                    <View style={styles.authorAvatarFallback}>
                      <Text style={styles.authorAvatarInitials}>{getInitials(displayName)}</Text>
                    </View>
                  )}
                  <View style={styles.authorInfo}>
                    <Text style={styles.authorName}>{displayName}</Text>
                    {displayDesc ? (
                      <Text style={styles.authorDesc} numberOfLines={2}>{displayDesc}</Text>
                    ) : (
                      <Text style={styles.authorDescMuted}>Author</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={styles.stateBox}>
              <Text style={styles.stateText}>No authors found for this publisher.</Text>
              <TouchableOpacity onPress={handleOtherPress} style={styles.otherCard}>
                <Text style={styles.otherText}>Open all authors</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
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
    paddingBottom: 110,
  },
  titleSection: {
    marginTop: 10,
    marginBottom: 16,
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
    gap: 22,
    paddingBottom: 16,
    marginBottom: 6,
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
    marginTop: 8,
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
    backgroundColor: '#F1F5F9',
  },
  authorAvatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 16,
    backgroundColor: '#E8F5E5',
    borderWidth: 1,
    borderColor: '#CBE7C5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorAvatarInitials: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2B7A1E',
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
  authorDescMuted: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
  },
  stateBox: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 12,
  },
  stateText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  otherCard: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#F1F8EF',
    alignItems: 'center',
  },
  otherText: {
    color: PRIMARY_GREEN,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default PublisherAuthorsScreen;
