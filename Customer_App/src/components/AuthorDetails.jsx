import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  StatusBar,
} from 'react-native';
import { AppText as Text } from './AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../hooks/useStatusBar';
import { getBooksByAuthor } from '../services/api';

const PRIMARY_GREEN = '#54AE44';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_ITEM_WIDTH = (SCREEN_WIDTH - 40 - 16) / 2;

const getInitials = (name = '') => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getUriSource = (raw) => {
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

const formatBookPrice = (book) => {
  const raw = book?.appPrice ?? book?.app_price ?? book?.price;
  if (raw === undefined || raw === null || raw === '') return '';
  const str = String(raw).trim();
  if (!str) return '';
  return str.startsWith('₹') ? str : `₹${str}`;
};

const AuthorDetails = ({ route, navigation }) => {
  useStatusBar('dark-content');
  const passedAuthor = route?.params?.author || null;

  const [books, setBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadBooks = async () => {
      if (!passedAuthor) {
        if (isMounted) {
          setBooks([]);
          setLoadingBooks(false);
        }
        return;
      }
      setLoadingBooks(true);
      setErrorMessage('');
      try {
        const res = await getBooksByAuthor(passedAuthor);
        const list = Array.isArray(res?.data) ? res.data : [];
        if (isMounted) {
          setBooks(list);
        }
      } catch (err) {
        if (isMounted) {
          setBooks([]);
          setErrorMessage(err?.message || 'Unable to load books.');
        }
      } finally {
        if (isMounted) {
          setLoadingBooks(false);
        }
      }
    };
    loadBooks();
    return () => {
      isMounted = false;
    };
  }, [passedAuthor]);

  const authorName = passedAuthor?.name || passedAuthor?.penName || 'Author';
  const authorRole =
    passedAuthor?.genre ||
    passedAuthor?.role ||
    (passedAuthor?.publisherName ? `Published by ${passedAuthor.publisherName}` : 'Author');
  const authorAbout = passedAuthor?.bio || passedAuthor?.desc || passedAuthor?.about || '';
  const authorImage = getUriSource(
    passedAuthor?.profilePhoto ||
      passedAuthor?.profile_photo ||
      passedAuthor?.avatarUrl ||
      passedAuthor?.photoUrl ||
      passedAuthor?.image,
  );
  const numericRating = Number(passedAuthor?.rating);
  const hasRating = Number.isFinite(numericRating) && numericRating > 0;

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
        <Text variant="h2" style={styles.headerTitle}>Authors</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Author Avatar & Header Info */}
        <View style={styles.profileSection}>
          {authorImage ? (
            <Image source={authorImage} style={styles.profileAvatar} resizeMode="cover" />
          ) : (
            <View style={styles.profileAvatarFallback}>
              <Text style={styles.profileAvatarInitials}>{getInitials(authorName)}</Text>
            </View>
          )}
          <Text style={styles.roleText}>{authorRole}</Text>
          <Text style={styles.authorName}>{authorName}</Text>

          {passedAuthor?.publisherName ? (
            <Text style={styles.publisherText}>{passedAuthor.publisherName}</Text>
          ) : null}

          {hasRating && (
            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Svg
                  key={star}
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill={star <= Math.round(numericRating) ? '#F59E0B' : '#CBD5E1'}>
                  <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </Svg>
              ))}
              <Text style={styles.ratingValue}>({numericRating.toFixed(1)})</Text>
            </View>
          )}
        </View>

        {/* About Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionHeading}>About</Text>
          </View>
          <Text style={styles.aboutText}>
            {authorAbout || 'No biography available yet.'}
          </Text>
        </View>

        {/* Books Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionHeading}>Books</Text>
          </View>

          {loadingBooks ? (
            <View style={styles.stateBox}>
              <ActivityIndicator size="small" color={PRIMARY_GREEN} />
              <Text style={styles.stateText}>Loading books...</Text>
            </View>
          ) : errorMessage ? (
            <View style={styles.stateBox}>
              <Text style={styles.stateText}>{errorMessage}</Text>
            </View>
          ) : books.length > 0 ? (
            <View style={styles.productsGrid}>
              {books.map((book) => {
                const coverSource = getUriSource(
                  book?.image ||
                    book?.coverUrl ||
                    book?.cover_url ||
                    book?.files?.cover?.url,
                );
                const priceLabel = formatBookPrice(book);
                return (
                  <TouchableOpacity
                    key={String(book?.id || book?.bookId || book?.title)}
                    style={styles.productCard}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('ViewBook', { book })}>
                    {coverSource ? (
                      <Image source={coverSource} style={styles.productImage} resizeMode="cover" />
                    ) : (
                      <View style={styles.productImageFallback}>
                        <Text style={styles.productImageInitials}>
                          {getInitials(book?.title || 'Book')}
                        </Text>
                      </View>
                    )}
                    <Text variant="bookTitle" style={styles.productTitle} numberOfLines={1}>
                      {book?.title || 'Untitled Book'}
                    </Text>
                    {priceLabel ? (
                      <Text style={styles.productPrice}>{priceLabel}</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.stateBox}>
              <Text style={styles.stateText}>No books published by this author yet.</Text>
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
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  profileSection: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 24,
  },
  profileAvatar: {
    width: 130,
    height: 130,
    borderRadius: 65,
    marginBottom: 12,
    backgroundColor: '#F1F5F9',
  },
  profileAvatarFallback: {
    width: 130,
    height: 130,
    borderRadius: 65,
    marginBottom: 12,
    backgroundColor: '#E8F5E5',
    borderWidth: 1.5,
    borderColor: '#CBE7C5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarInitials: {
    fontSize: 40,
    fontWeight: '800',
    color: '#2B7A1E',
  },
  roleText: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
  },
  authorName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  publisherText: {
    fontSize: 13,
    fontWeight: '600',
    color: PRIMARY_GREEN,
    marginBottom: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  ratingValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginLeft: 6,
  },
  sectionBlock: {
    marginBottom: 24,
  },
  verticalGreenLine: {
    width: 3.5,
    height: 18,
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 2,
    marginRight: 8,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  aboutText: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 22,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 6,
  },
  productCard: {
    width: GRID_ITEM_WIDTH,
    marginBottom: 8,
  },
  productImage: {
    width: GRID_ITEM_WIDTH,
    height: GRID_ITEM_WIDTH * 1.15,
    borderRadius: 14,
    marginBottom: 8,
    backgroundColor: '#F1F5F9',
  },
  productImageFallback: {
    width: GRID_ITEM_WIDTH,
    height: GRID_ITEM_WIDTH * 1.15,
    borderRadius: 14,
    marginBottom: 8,
    backgroundColor: '#E8F5E5',
    borderWidth: 1,
    borderColor: '#CBE7C5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productImageInitials: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2B7A1E',
  },
  productTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  stateBox: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 8,
  },
  stateText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
});

export default AuthorDetails;
