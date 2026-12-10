import React, { useCallback, useMemo, useState } from 'react';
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
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import BottomTabBar from '../../components/BottomTabBar';
import { useCart } from '../../context/CartContext';
import { useFocusEffect } from '@react-navigation/native';
import { loadReadingProgress, getProgressPercent } from '../../utils/readingProgress';
import { getBooks } from '../../services/api';
import { getApprovedBooks } from '../../utils/bookCatalog';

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

const CheckIcon = () => (
  <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 6L9 17l-5-5"
      stroke="#54AE44"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const LibraryScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const { orders, refreshOrders } = useCart();

  const [searchQuery, setSearchQuery] = useState('');
  const [readingProgressByBook, setReadingProgressByBook] = useState({});
  const [catalogBooks, setCatalogBooks] = useState([]);

  const purchasedBooks = useMemo(() => orders
    .filter(order => String(order.status || '').toLowerCase() === 'confirmed')
    .flatMap(order => order.items || [])
    .reduce((books, item) => {
      const book = item.book;
      if (!book) return books;
      const bookId = String(book.id || book.bookId || book._id || book.title || '');
      if (bookId && !books.some(existingBook => existingBook.id === bookId)) {
        books.push({ ...book, id: bookId, isPurchased: true });
      }
      return books;
    }, []), [orders]);

  useFocusEffect(useCallback(() => {
    let isCurrent = true;
    refreshOrders();
    Promise.allSettled([loadReadingProgress(), getBooks()])
      .then(([progressResult, booksResult]) => {
        if (!isCurrent) return;
        if (progressResult.status === 'fulfilled') {
          setReadingProgressByBook(progressResult.value);
        } else {
          console.warn('[LibraryScreen] Failed to load reading progress.', progressResult.reason);
        }
        if (booksResult.status === 'fulfilled') {
          const response = booksResult.value;
          const books = getApprovedBooks(response);
          setCatalogBooks(books.map((book, index) => ({
            ...book,
            id: String(book.id || book._id || book.title || index),
          })));
        } else {
          console.warn('[LibraryScreen] Failed to load book details.', booksResult.reason);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [refreshOrders]));

  const collectionBooks = useMemo(() => {
    const catalogBooksById = new Map(catalogBooks.map(book => [String(book.id), book]));
    const booksById = new Map();
    purchasedBooks.forEach(book => {
      const bookId = String(book.id);
      const catalogBook = catalogBooksById.get(bookId);
      if (!catalogBook) return;
      booksById.set(bookId, {
        ...book,
        ...catalogBook,
        id: bookId,
        isPurchased: true,
      });
    });
    Object.entries(readingProgressByBook).forEach(([bookId, progress]) => {
      const hasStartedReading = progress.startedAt ||
        progress.lastReadAt ||
        Number(progress.page) > 1 ||
        getProgressPercent(progress) > 0;
      if (!hasStartedReading) return;

      const catalogBook = catalogBooksById.get(bookId);
      if (!catalogBook) return;
      const existingBook = booksById.get(bookId);
      booksById.set(bookId, {
        ...existingBook,
        ...catalogBook,
        id: bookId,
        isPurchased: Boolean(existingBook?.isPurchased),
        completed: Boolean(progress.completed),
      });
    });
    return Array.from(booksById.values()).map(book => ({
      ...book,
      format: book.format || 'eBook',
      category: 'Your Collection',
    }));
  }, [catalogBooks, purchasedBooks, readingProgressByBook]);

  const booksWithProgress = useMemo(() => collectionBooks.map(book => {
    const progressPercent = getProgressPercent(readingProgressByBook[book.id]);
    return {
      ...book,
      progress: `${progressPercent}%`,
      progressVal: progressPercent / 100,
      completed: Boolean(readingProgressByBook[book.id]?.completed),
    };
  }), [collectionBooks, readingProgressByBook]);

  const filteredBooks = booksWithProgress.filter(book =>
    String(book.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    String(book.author || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderBookCard = book => (
    <TouchableOpacity
      key={book.id || book.title}
      style={styles.bookCard}
      onPress={() => navigation.navigate('ViewBook', { book })}
      activeOpacity={0.85}>
      <View style={styles.imageWrapper}>
        <Image
          source={typeof book.image === 'string' ? { uri: book.image } : book.image}
          style={styles.coverImage}
          resizeMode="cover"
        />
        <View style={styles.purchasedBadge}>
          <CheckIcon />
          <Text style={styles.purchasedBadgeText}>
            {book.isPurchased ? 'Purchased' : 'Reading'}
          </Text>
        </View>
      </View>

      <Text variant="bookTitle" style={styles.bookTitle} numberOfLines={1}>
        {book.title}
      </Text>
      <Text style={styles.bookAuthor} numberOfLines={1}>
        {book.author || 'Book Bazar'}
      </Text>

      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(book.progressVal || 0) * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {book.completed ? 'Completed' : `Read ${book.progress || '0%'}`}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header Bar */}
      <View style={styles.header}>
        <ScreenHeaderTitle style={styles.headerTitleText}>My Library</ScreenHeaderTitle>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>

        {/* Search Bar with Clear X Button */}
        <View style={styles.searchContainer}>
          <SearchIcon />
          <TextInput
            style={styles.searchInput}
            placeholder="Search my library..."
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

        {/* Category Sections Rendering */}
        {searchQuery.trim() === '' ? (
          <>
            {collectionBooks.length > 0 && (
              <View style={styles.categorySectionGroup}>
                <View style={styles.categorySideHeadingRow}>
                  <View style={styles.headingTitleWithBar}>
                    <View style={styles.greenVerticalBar} />
                    <Text style={styles.categorySideHeadingTitle}>Your Collection</Text>
                  </View>
                  <Text style={styles.categoryCountBadge}>{collectionBooks.length} books</Text>
                </View>
                <View style={styles.gridContainer}>
                  {booksWithProgress.map(book => renderBookCard(book))}
                </View>
              </View>
            )}
            {collectionBooks.length === 0 && (
              <Text style={styles.emptyMessage}>Your collection is empty. Books you purchase or start reading will appear here.</Text>
            )}
          </>
        ) : (
          /* Search Results View */
          <View style={styles.categorySectionGroup}>
            <View style={styles.categorySideHeadingRow}>
              <View style={styles.headingTitleWithBar}>
                <View style={styles.greenVerticalBar} />
                <Text style={styles.categorySideHeadingTitle}>Search Results</Text>
              </View>
              <Text style={styles.categoryCountBadge}>{filteredBooks.length} books</Text>
            </View>

            <View style={styles.gridContainer}>
              {filteredBooks.map(book => renderBookCard(book))}
            </View>
            {filteredBooks.length === 0 && (
              <Text style={styles.emptyMessage}>No books in your library match your search.</Text>
            )}
          </View>
        )}

      </ScrollView>

      {/* Bottom Main Tab Bar */}
      <BottomTabBar activeTab="Library" navigation={navigation} />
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
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  headerTitleText: {
    flexShrink: 1,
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
    marginBottom: 20,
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
  emptyMessage: {
    color: '#64748B',
    fontSize: 14,
    paddingVertical: 18,
    textAlign: 'center',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justify: 'space-between',
    gap: 14,
    marginBottom: 8,
  },
  bookCard: {
    width: '47.5%',
    marginBottom: 12,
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
  purchasedBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  purchasedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#54AE44',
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
  progressContainer: {
    marginTop: 6,
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 2,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
});

export default LibraryScreen;
