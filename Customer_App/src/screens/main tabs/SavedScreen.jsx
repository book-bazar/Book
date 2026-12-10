import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar
} from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import BottomTabBar from '../../components/BottomTabBar';
import { useSaved } from '../../context/SavedContext';
import { ALL_BOOKS_DATA } from './BookScreen';

const PRIMARY_GREEN = '#54AE44';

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

const BookmarkIcon = ({ filled }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill={filled ? PRIMARY_GREEN : "none"}>
    <Path
      d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
      stroke={filled ? PRIMARY_GREEN : "#475569"}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const StarIcon = () => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="#F59E0B">
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </Svg>
);

const BOOK_COVER_FALLBACKS = [
  require('../../../assets/Books/Book1.jpg'),
  require('../../../assets/Books/Book2.jpg'),
  require('../../../assets/Books/Book3.jpg'),
  require('../../../assets/Books/Book4.jpg'),
  require('../../../assets/Books/Book5.jpg'),
  require('../../../assets/Books/Book6.jpg'),
];

const resolveCoverImage = (img, index = 0) => {
  if (typeof img === 'number') return img;
  if (img && typeof img === 'object' && img.uri) return img;
  if (typeof img === 'string' && img.trim()) return { uri: img };
  return BOOK_COVER_FALLBACKS[index % BOOK_COVER_FALLBACKS.length];
};

const SavedScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const { savedBookIds, savedBooksObjects, toggleSaveBook, isBookSaved } = useSaved();
  const [searchQuery, setSearchQuery] = useState('');

  // Map savedBooksObjects first, then append any matching ALL_BOOKS_DATA items not already included
  const allSavedPool = [
    ...(savedBooksObjects || []).map((b, idx) => ({
      id: String(b.bookId || b.id || b._id || `saved-${idx}`),
      title: b.title || 'Book',
      author: b.author || 'Unknown Author',
      rating: String(b.rating || '4.8'),
      image: resolveCoverImage(b.image, idx),
      price: b.rupeesPrice || b.price || '₹499',
      rupeesPrice: b.rupeesPrice || b.price || '₹499',
      category: b.category || 'General',
    })),
    ...ALL_BOOKS_DATA.filter(b => isBookSaved(b.id) && !savedBooksObjects?.some(s => String(s.bookId || s.id || s._id) === String(b.id))),
  ];

  const filteredSavedBooks = allSavedPool.filter(
    book =>
      (book.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (book.author || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header Bar */}
      <View style={styles.header}>
        <Image
          source={require('../../../assets/BookBazar.png')}
          style={styles.logoImage}
          resizeMode="contain"
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>

        {/* Search Bar with Clear X Button */}
        <View style={styles.searchContainer}>
          <SearchIcon />
          <TextInput
            style={styles.searchInput}
            placeholder="Search saved books..."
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

        {/* Saved Heading Row */}
        <View style={styles.exploreRow}>
          <Text style={styles.exploreTitle}>Saved Books 🔖</Text>
          <Text style={styles.resultsCount}>{allSavedPool.length} Saved</Text>
        </View>

        {/* Empty State when no books are saved */}
        {allSavedPool.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <BookmarkIcon filled={true} />
            </View>
            <Text style={styles.emptyTitle}>No Saved Books Yet</Text>
            <Text style={styles.emptySub}>
              Tap the bookmark icon 🔖 on any book to save it to your collection.
            </Text>
            <TouchableOpacity
              style={styles.browseBtn}
              onPress={() => navigation.navigate('Home')}
              activeOpacity={0.85}>
              <Text style={styles.browseBtnText}>Explore Books</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* 2-Column Saved Books Grid */
          <View style={styles.gridContainer}>
            {filteredSavedBooks.map((book, idx) => (
              <TouchableOpacity
                key={book.id || idx}
                style={styles.bookCard}
                onPress={() => navigation.navigate('ViewBook', { book })}
                activeOpacity={0.85}>
                <View style={styles.imageWrapper}>
                  <Image source={resolveCoverImage(book.image, idx)} style={styles.coverImage} resizeMode="cover" />
                  <TouchableOpacity
                    style={styles.bookmarkBtn}
                    onPress={() => toggleSaveBook(book)}
                    activeOpacity={0.8}>
                    <BookmarkIcon filled={true} />
                  </TouchableOpacity>
                </View>
                <Text variant="bookTitle" style={styles.bookTitle} numberOfLines={1}>
                  {book.title}
                </Text>
                <Text style={styles.bookAuthor} numberOfLines={1}>
                  {book.author}
                </Text>
                <View style={styles.ratingRow}>
                  <StarIcon />
                  <Text style={styles.ratingText}>{book.rating}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

      </ScrollView>

      {/* Bottom Main Tab Bar */}
      <BottomTabBar activeTab="Saved" navigation={navigation} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  logoImage: {
    width: 130,
    height: 44,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 90,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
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
  exploreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  exploreTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0F172A',
  },
  resultsCount: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
  },
  bookCard: {
    width: '47.5%',
    marginBottom: 8,
  },
  imageWrapper: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
  },
  coverImage: {
    width: '100%',
    height: 210,
    borderRadius: 16,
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
  bookTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
  },
  bookAuthor: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 10,
  },
  emptyIconBg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  browseBtn: {
    backgroundColor: PRIMARY_GREEN,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  browseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default SavedScreen;
