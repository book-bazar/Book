import React, { useState, useEffect, useCallback } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  useWindowDimensions,
  RefreshControl
} from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { useSaved } from '../../context/SavedContext';
import { useCart } from '../../context/CartContext';
import BottomTabBar from '../../components/BottomTabBar';
import { READING_BOOKS } from '../../data/readingBooks';
import { getBooks } from '../../services/api';
import { getApprovedBooks } from '../../utils/bookCatalog';

const PRIMARY_GREEN = '#54AE44';

const bookCover1 = require('../../../assets/Books/Book1.jpg');
const bookCover2 = require('../../../assets/Books/Book2.jpg');
const bookCover3 = require('../../../assets/Books/Book3.jpg');
const bookCover4 = require('../../../assets/Books/Book4.jpg');
const bookCover5 = require('../../../assets/Books/Book5.jpg');
const bookCover6 = require('../../../assets/Books/Book6.jpg');
const bookCover7 = require('../../../assets/Books/Book7.jpg');
const bookCover8 = require('../../../assets/Books/Book8.jpg');
const bookCover9 = require('../../../assets/Books/Book9.jpg');
const bookCover10 = require('../../../assets/Books/Book10.jpg');
const bookCover11 = require('../../../assets/Books/Book11.jpg');
const bookCover12 = require('../../../assets/Books/Book12.jpg');
const featuredCover = require('../../../assets/Stitch/stitch-featured.png');
const stitchPopular1 = require('../../../assets/Stitch/stitch-popular-1.png');
const stitchPopular2 = require('../../../assets/Stitch/stitch-popular-2.png');
const stitchPopular3 = require('../../../assets/Stitch/stitch-popular-3.png');
const stitchPopular4 = require('../../../assets/Stitch/stitch-popular-4.png');

const assetBookCovers = [bookCover1, bookCover2, bookCover3, bookCover4, bookCover5, bookCover6, bookCover7, bookCover8, bookCover9, bookCover10, bookCover11, bookCover12];

const resolveAssetBookImage = (book, index = 0) => {
  if (book?.image && typeof book.image === 'number') {
    return book.image;
  }
  if (book?.image && typeof book.image === 'object' && book.image.uri) {
    return book.image;
  }
  if (typeof book?.image === 'string' && book.image.trim()) {
    return { uri: book.image.trim() };
  }
  return assetBookCovers[index % assetBookCovers.length];
};

export const ALL_BOOKS_DATA = [
  {
    id: 'asset-1',
    title: 'Atomic Habits',
    author: 'James Clear',
    rating: '4.9',
    image: bookCover1,
    category: 'Self Help',
  },
  {
    id: 'asset-2',
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    rating: '4.7',
    image: bookCover2,
    category: 'Fiction',
  },
  {
    id: 'asset-3',
    title: 'Creative Minds',
    author: 'David Vance',
    rating: '4.5',
    image: bookCover3,
    category: 'Academic',
  },
  {
    id: 'asset-4',
    title: 'Wild Memories',
    author: 'S. K. Lewis',
    rating: '4.6',
    image: bookCover4,
    category: 'Romance',
  },
  {
    id: '1',
    title: 'Silent Echoes',
    author: 'Elena Vance',
    rating: '4.8',
    image: stitchPopular1,
    category: 'Fiction',
  },
  {
    id: '2',
    title: 'Beyond the Stars',
    author: 'Marcus Vance',
    rating: '4.9',
    image: stitchPopular2,
    category: 'Non-Fiction',
  },
  {
    id: '3',
    title: "The Alchemist's Secret",
    author: 'Sarah Jenkins',
    rating: '4.5',
    image: stitchPopular3,
    category: 'Self-Help',
  },
  {
    id: '4',
    title: 'Shadows of Time',
    author: 'Arthur Pendelton',
    rating: '4.7',
    image: stitchPopular4,
    category: 'Mystery',
  },
  {
    id: '5',
    title: 'The Quantum Realm',
    author: 'Dr. Aris Vance',
    rating: '4.9',
    image: bookCover5,
    category: 'Sci-Fi',
  },
  {
    id: '6',
    title: 'Botanical Wonders',
    author: 'Blanca Naves',
    rating: '4.6',
    image: bookCover6,
    category: 'Non-Fiction',
  },
  {
    id: '7',
    title: 'Structural Logic',
    author: 'Leon Hayes',
    rating: '4.8',
    image: bookCover7,
    category: 'Self-Help',
  },
  {
    id: '8',
    title: 'The Silent Manor',
    author: 'Elara Vance',
    rating: '4.7',
    image: bookCover8,
    category: 'Mystery',
  },
  {
    id: '9',
    title: 'The Last Chapter',
    author: 'Maya Sterling',
    rating: '4.6',
    image: bookCover9,
    category: 'Fiction',
  },
  {
    id: '10',
    title: 'Atomic Habits',
    author: 'James Clear',
    rating: '4.9',
    image: bookCover10,
    category: 'Self Help',
  },
  {
    id: '11',
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    rating: '4.7',
    image: bookCover11,
    category: 'Fiction',
  },
  {
    id: '12',
    title: 'Creative Minds',
    author: 'David Vance',
    rating: '4.5',
    image: bookCover12,
    category: 'Academic',
  },
  ...READING_BOOKS,
];

const CATEGORIES = ['Fiction', 'Non-Fiction', 'Academic', 'Mystery', 'Romance', 'Self Help'];

const SearchIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      stroke="#94A3B8"
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

const ClearIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 6L6 18M6 6l12 12"
      stroke="#64748B"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const BookScreen = ({ navigation, route }) => {
  useStatusBar('dark-content');
  const { toggleSaveBook, isBookSaved } = useSaved();
  const { addToCart, removeFromCart, isBookInCart } = useCart();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [books, setBooks] = useState(getApprovedBooks(route?.params?.books));
  const [loadingBooks, setLoadingBooks] = useState(!Array.isArray(route?.params?.books));
  const [refreshing, setRefreshing] = useState(false);

  const fetchBooks = useCallback(async () => {
    const routeBooks = getApprovedBooks(route?.params?.books);
    if (routeBooks.length > 0) {
      setBooks(routeBooks.map((book, index) => ({
        ...book,
        id: String(book.id || book._id || `${book.title}-${index}`),
        author: book.author || 'Unknown Author',
        category: book.category || 'General',
        rating: String(book.rating || 4.5),
        image: resolveAssetBookImage(book, index),
      })));
      setLoadingBooks(false);
      return;
    }

    try {
      const response = await getBooks();
      const candidateBooks = getApprovedBooks(response);

      if (candidateBooks.length > 0) {
        setBooks(
          candidateBooks.map((book, index) => ({
            ...book,
            id: String(book.id || book._id || `${book.title}-${index}`),
            author: book.author || 'Unknown Author',
            category: book.category || 'General',
            rating: String(book.rating || 4.5),
            image: resolveAssetBookImage(book, index),
          }))
        );
      } else {
        setBooks([]);
      }
    } catch (error) {
      setBooks([]);
    } finally {
      setLoadingBooks(false);
      setRefreshing(false);
    }
  }, [route?.params?.books]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const onRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await fetchBooks();
    } finally {
      setRefreshing(false);
    }
  };

  const filteredBooks = books.filter(book => {
    const title = String(book.title || '').toLowerCase();
    const author = String(book.author || '').toLowerCase();
    const category = String(book.category || '').toLowerCase();
    const matchesSearch =
      title.includes(searchQuery.toLowerCase()) ||
      author.includes(searchQuery.toLowerCase()) ||
      category.includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'All' || category === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });
  const displayBooks = searchQuery.trim() || selectedCategory !== 'All'
    ? filteredBooks
    : books;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header Bar */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeLabel}>Welcome, Reader</Text>
          <ScreenHeaderTitle style={styles.headerTitleText}>Explore Books</ScreenHeaderTitle>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#54AE44']}
            tintColor="#54AE44"
          />
        }>

        {/* Search Bar with Clear X Button */}
        <View style={styles.searchContainer}>
          <SearchIcon />
          <TextInput
            style={styles.searchInput}
            placeholder="Search titles, authors, genres..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => setSearchQuery('')}
              activeOpacity={0.7}>
              <ClearIcon />
            </TouchableOpacity>
          )}
        </View>

        {/* Horizontal Categories Slider */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesSliderContainer}>
          {CATEGORIES.map(cat => {
            const isSelected = selectedCategory === cat || (selectedCategory === 'All' && cat === 'Fiction');
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.8}>
                <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.sectionHeaderRow}>
          <Text variant="h3" style={styles.sectionTitle}>Categories</Text>
          <Text style={styles.seeAllText}>See all</Text>
        </View>

        <TouchableOpacity
          style={styles.featuredBanner}
          activeOpacity={0.9}
          onPress={() =>
            navigation.navigate('ViewBook', {
              book: {
                id: 'featured',
                title: 'The Chronicles of Eldoria',
                author: 'Elena Vance',
                price: '₹14.99',
                image: featuredCover,
              },
            })
          }>
          <View style={styles.featuredCopy}>
            <Text style={styles.featuredLabel}>🔥 FEATURED DISCOUNT</Text>
            <Text variant="bookTitle" style={styles.featuredTitle}>The Chronicles of Eldoria</Text>
            <Text style={styles.featuredDescription}>Discover magical realms beyond your imagination.</Text>
            <View style={styles.readButton}>
              <Text style={styles.readButtonText}>Read Now - ₹14.99 →</Text>
            </View>
          </View>
          <Image source={featuredCover} style={styles.featuredCover} resizeMode="cover" />
        </TouchableOpacity>

        <View style={styles.sectionHeaderRow}>
          <Text variant="h3" style={styles.sectionTitle}>Popular Stories</Text>
          <Text style={styles.seeAllText}>Filter</Text>
        </View>

        {loadingBooks ? (
          <View style={styles.emptyStateContainer}>
            <Text style={styles.emptyStateText}>Loading books...</Text>
          </View>
        ) : displayBooks.length === 0 ? (
          <View style={styles.emptyStateContainer}>
            <Text style={styles.emptyStateText}>No books available right now.</Text>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {displayBooks.map(book => {
              const inCart = isBookInCart(book.id || book.title);
              const rawPrice = book.rupeesPrice || book.price || ['₹12.50', '₹9.99', '₹15.00', '₹11.20', '₹14.99', '₹12.00', '₹16.50', '₹13.80'][Number(book.id) - 1] || '₹14.99';
              const priceAmount = Number(String(rawPrice).replace(/[^0-9.]/g, ''));
              const price = `₹${Number.isFinite(priceAmount) ? priceAmount.toFixed(2) : '14.99'}`;
              return (
                <TouchableOpacity
                  key={book.id}
                  style={styles.bookCard}
                  onPress={() => navigation.navigate('ViewBook', { book })}
                  activeOpacity={0.85}>
                  <View style={styles.imageWrapper}>
                    <Image source={book.image} style={styles.coverImage} resizeMode="cover" />
                    <View style={styles.ratingBadge}><Text style={styles.ratingBadgeText}>{book.rating} ★</Text></View>
                    {inCart && (
                      <View style={styles.inCartBadge}>
                        <Text style={styles.inCartBadgeText}>In Cart</Text>
                      </View>
                    )}
                  </View>
                  <Text variant="bookTitle" style={styles.bookTitle} numberOfLines={1}>{book.title}</Text>
                  <Text style={styles.bookAuthor} numberOfLines={1}>{book.author}</Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.priceText}>{price}</Text>
                    <TouchableOpacity
                      style={[styles.addButton, inCart && styles.addedButton]}
                      onPress={() => {
                        if (inCart) {
                          removeFromCart(book.id || book.title);
                        } else {
                          addToCart({ ...book, price });
                        }
                      }}
                      activeOpacity={0.8}>
                      <Text style={[styles.addButtonText, inCart && styles.addedButtonText]}>{inCart ? '✓' : '+'}</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

      </ScrollView>

      {/* Bottom Main Tab Bar */}
      <BottomTabBar activeTab="Book" navigation={navigation} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCF9F8',
  },
  bookSurface: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  headerTitleText: {
    flexShrink: 1,
  },
  welcomeLabel: {
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: '700',
    color: PRIMARY_GREEN,
    marginBottom: 3,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 170,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6F3F2',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: '#BFCAB7',
    marginBottom: 14,
  },
  readingBooksRow: {
    gap: 12,
    paddingBottom: 22,
  },
  readingBookCard: {
    width: 260,
    minHeight: 118,
    flexDirection: 'row',
    padding: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D8E2D3',
  },
  readingBookCover: {
    width: 72,
    height: 96,
    borderRadius: 8,
  },
  readingBookCopy: {
    flex: 1,
    paddingLeft: 12,
    justifyContent: 'center',
  },
  readingBookTitle: {
    color: '#17221A',
    fontSize: 15,
    fontWeight: '700',
  },
  readingBookAuthor: {
    color: '#617064',
    fontSize: 12,
    marginTop: 5,
  },
  readingBookFormats: {
    color: PRIMARY_GREEN,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    marginLeft: 10,
    height: '100%',
  },
  clearBtn: {
    padding: 6,
    marginLeft: 4,
  },
  categoriesSliderContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFCAB7',
  },
  categoryChipActive: {
    backgroundColor: PRIMARY_GREEN,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#404A3B',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1C1B1B',
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  featuredBanner: {
    minHeight: 178,
    borderRadius: 16,
    backgroundColor: PRIMARY_GREEN,
    padding: 16,
    marginBottom: 22,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  featuredCopy: {
    flex: 1,
    paddingRight: 8,
    zIndex: 1,
  },
  featuredLabel: {
    alignSelf: 'flex-start',
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 10,
  },
  featuredTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '700',
    marginTop: 8,
  },
  featuredDescription: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  readButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
  },
  readButtonText: {
    color: PRIMARY_GREEN,
    fontSize: 10,
    fontWeight: '800',
  },
  featuredCover: {
    width: 82,
    height: 126,
    alignSelf: 'flex-end',
    borderRadius: 7,
    transform: [{ rotate: '6deg' }],
  },
  categorySectionGroup: {
    marginBottom: 20,
  },
  categorySideHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headingTitleWithBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greenVerticalBar: {
    width: 4,
    height: 18,
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 2,
  },
  categorySideHeadingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  categoryCountBadge: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  bookCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  imageWrapper: {
    position: 'relative',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F6F3F2',
  },
  coverImage: {
    width: '100%',
    height: 154,
    borderRadius: 8,
  },
  ratingBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  ratingBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  bookmarkBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  inCartBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: PRIMARY_GREEN,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  inCartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  bookTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
  },
  bookAuthor: {
    fontSize: 11,
    color: '#707A6A',
    marginTop: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  priceText: {
    fontSize: 13,
    fontWeight: '800',
    color: PRIMARY_GREEN,
  },
  addButton: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: PRIMARY_GREEN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    lineHeight: 22,
  },
  addedButton: {
    backgroundColor: '#059669',
  },
  addedButtonText: {
    fontSize: 15,
    fontWeight: '800',
  },
  savedLabel: {
    display: 'none',
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
});

export default BookScreen;
