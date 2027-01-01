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
import { getAuthorsByPublisher, getBooksByAuthor } from '../services/api';

const PRIMARY_GREEN = '#54AE44';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_ITEM_WIDTH = (SCREEN_WIDTH - 40 - 16) / 2;

const getInitials = (name = '') => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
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

const VendorDetails = ({ route, navigation }) => {
  useStatusBar('dark-content');
  const passedVendor = route?.params?.vendor || route?.params?.publisher || null;

  const [authors, setAuthors] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadPublisherHierarchy = async () => {
      if (!passedVendor) {
        if (isMounted) {
          setAuthors([]);
          setBooks([]);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      setErrorMessage('');
      try {
        const authorsRes = await getAuthorsByPublisher(passedVendor);
        const fetchedAuthors = Array.isArray(authorsRes?.data) ? authorsRes.data : [];
        const bookResponses = await Promise.all(
          fetchedAuthors.map((author) => getBooksByAuthor(author).catch(() => ({ data: [] }))),
        );
        const seen = new Set();
        const combinedBooks = [];
        bookResponses.forEach((res) => {
          const list = Array.isArray(res?.data) ? res.data : [];
          list.forEach((book) => {
            const key = String(book?.id || book?.bookId || book?.title || '');
            if (!key || seen.has(key)) return;
            seen.add(key);
            combinedBooks.push(book);
          });
        });

        if (isMounted) {
          setAuthors(fetchedAuthors);
          setBooks(combinedBooks);
        }
      } catch (err) {
        if (isMounted) {
          setAuthors([]);
          setBooks([]);
          setErrorMessage(err?.message || 'Unable to load publisher details.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    loadPublisherHierarchy();
    return () => {
      isMounted = false;
    };
  }, [passedVendor]);

  const vendorName =
    passedVendor?.storeName ||
    passedVendor?.store_name ||
    passedVendor?.name ||
    passedVendor?.ownerName ||
    passedVendor?.owner_name ||
    'Publisher';
  const vendorCategory = passedVendor?.category || 'Publisher';
  const vendorLocation = [passedVendor?.city, passedVendor?.state].filter(Boolean).join(', ');
  const vendorAbout =
    passedVendor?.about ||
    passedVendor?.bio ||
    (vendorLocation ? `Based in ${vendorLocation}.` : '');
  const vendorImage = getUriSource(
    passedVendor?.profilePhoto ||
      passedVendor?.profile_photo ||
      passedVendor?.logoUrl ||
      passedVendor?.avatarUrl ||
      passedVendor?.image,
  );
  const numericRating = Number(passedVendor?.rating);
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
        <Text variant="h2" style={styles.headerTitle}>Publisher</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Publisher Logo & Header Info */}
        <View style={styles.profileSection}>
          <View style={styles.vendorLogoCard}>
            {vendorImage ? (
              <Image source={vendorImage} style={styles.vendorLogo} resizeMode="contain" />
            ) : (
              <Text style={styles.vendorLogoInitials}>{getInitials(vendorName)}</Text>
            )}
          </View>
          <Text style={styles.categoryText}>{vendorCategory}</Text>
          <Text style={styles.vendorName}>{vendorName}</Text>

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
        {vendorAbout ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionTitleContainer}>
              <View style={styles.verticalGreenLine} />
              <Text variant="h3" style={styles.sectionHeading}>About</Text>
            </View>
            <Text style={styles.aboutText}>{vendorAbout}</Text>
          </View>
        ) : null}

        {/* Authors Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionHeading}>Authors</Text>
          </View>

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
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.authorsRow}>
              {authors.map((author) => {
                const authorName = author?.name || author?.penName || 'Author';
                const avatarSource = getUriSource(
                  author?.profilePhoto ||
                    author?.profile_photo ||
                    author?.avatarUrl ||
                    author?.photoUrl ||
                    author?.image,
                );
                return (
                  <TouchableOpacity
                    key={String(author?.id || author?.authorId || authorName)}
                    style={styles.authorChip}
                    activeOpacity={0.8}
                    onPress={() =>
                      navigation.navigate('AuthorDetails', {
                        author,
                        publisher: passedVendor,
                      })
                    }>
                    {avatarSource ? (
                      <Image source={avatarSource} style={styles.authorAvatar} resizeMode="cover" />
                    ) : (
                      <View style={styles.authorAvatarFallback}>
                        <Text style={styles.authorAvatarInitials}>
                          {getInitials(authorName)}
                        </Text>
                      </View>
                    )}
                    <Text style={styles.authorChipName} numberOfLines={1}>
                      {authorName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : (
            <View style={styles.stateBox}>
              <Text style={styles.stateText}>No authors found for this publisher.</Text>
            </View>
          )}
        </View>

        {/* Books Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionHeading}>Books</Text>
          </View>

          {loading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator size="small" color={PRIMARY_GREEN} />
              <Text style={styles.stateText}>Loading books...</Text>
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
              <Text style={styles.stateText}>
                No books available from this publisher yet.
              </Text>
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
  vendorLogoCard: {
    width: 120,
    height: 120,
    borderRadius: 24,
    backgroundColor: '#E8F5E5',
    borderWidth: 1.5,
    borderColor: '#CBE7C5',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    marginBottom: 14,
  },
  vendorLogo: {
    width: '85%',
    height: '85%',
  },
  vendorLogoInitials: {
    fontSize: 36,
    fontWeight: '800',
    color: '#2B7A1E',
  },
  categoryText: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
  },
  vendorName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
  authorsRow: {
    gap: 16,
    paddingVertical: 4,
  },
  authorChip: {
    width: 78,
    alignItems: 'center',
  },
  authorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F1F5F9',
    marginBottom: 6,
  },
  authorAvatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E8F5E5',
    borderWidth: 1,
    borderColor: '#CBE7C5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  authorAvatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2B7A1E',
  },
  authorChipName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'center',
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
    paddingVertical: 18,
    alignItems: 'center',
    gap: 8,
  },
  stateText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
});

export default VendorDetails;
