import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  StatusBar
} from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { searchBooks } from '../../services/api';

const PRIMARY_GREEN = '#54AE44';

const fallbackCovers = [
  require('../../../assets/Books/Book1.jpg'),
  require('../../../assets/Books/Book2.jpg'),
  require('../../../assets/Books/Book3.jpg'),
  require('../../../assets/Books/Book4.jpg'),
  require('../../../assets/Books/Book5.jpg'),
  require('../../../assets/Books/Book6.jpg'),
];

const resolveBookImage = (book, index = 0) => {
  if (book?.image && typeof book.image === 'string' && (book.image.startsWith('http://') || book.image.startsWith('https://'))) {
    return { uri: book.image };
  }
  return fallbackCovers[index % fallbackCovers.length];
};

const SearchScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState([
    'The Good Sister',
    'Carrie Fisher',
    'The Da Vinci Code',
    'Atomic Habits',
  ]);
  const [filteredBooks, setFilteredBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredBooks([]);
      return;
    }

    // Debounce search to avoid spamming the API
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await searchBooks(searchQuery.trim());
        const booksData = Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
          ? response.data
          : [];
        setFilteredBooks(booksData);
      } catch (error) {
        console.log('[SearchScreen] Search failed:', error.message);
        setFilteredBooks([]);
      } finally {
        setIsLoading(false);
      }
    }, 400);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery]);

  const handleSelectQuery = queryText => {
    setSearchQuery(queryText);
  };

  const handleBookPress = book => {
    if (searchQuery.trim() && !recentSearches.includes(searchQuery.trim())) {
      setRecentSearches(prev => [searchQuery.trim(), ...prev.slice(0, 4)]);
    }
    const bookForNav = {
      ...book,
      id: book.id || book._id,
      price: book.rupeesPrice || (book.price ? `₹${Number(book.price).toFixed(2)}` : 'N/A'),
    };
    navigation.navigate('ViewBook', { book: bookForNav });
  };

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

        <ScreenHeaderTitle style={styles.headerTitle}>Search</ScreenHeaderTitle>

        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {/* Search Input Box */}
        <View style={styles.searchBarContainer}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={styles.searchIcon}>
            <Path
              d="M21 21l-4.35-4.35M19 11a8 8 0 11-16 0 8 8 0 0116 0z"
              stroke="#94A3B8"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
          <TextInput
            style={styles.searchInput}
            placeholder="Search"
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearIconBtn}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                <Path d="M18 6L6 18M6 6l12 12" stroke="#94A3B8" strokeWidth={2} strokeLinecap="round" />
              </Svg>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {searchQuery.trim().length === 0 ? (
            /* Recent Searches Section */
            <View style={styles.recentSection}>
              <Text variant="h3" style={styles.sectionHeading}>Recent Searches</Text>
              <View style={styles.recentList}>
                {recentSearches.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.recentItemRow}
                    activeOpacity={0.7}
                    onPress={() => handleSelectQuery(item)}>
                    <Text style={styles.recentItemText}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            /* Search Results Section */
            <View style={styles.resultsSection}>
              <Text variant="h3" style={styles.sectionHeading}>
                Search Results ({filteredBooks.length})
              </Text>
              {isLoading ? (
                <View style={styles.noResultsBox}>
                  <Text style={styles.noResultsText}>Searching...</Text>
                </View>
              ) : filteredBooks.length === 0 ? (
                <View style={styles.noResultsBox}>
                  <Text style={styles.noResultsText}>No books found for "{searchQuery}"</Text>
                </View>
              ) : (
                filteredBooks.map((book, index) => (
                  <TouchableOpacity
                    key={book.id || book._id || index.toString()}
                    style={styles.bookResultCard}
                    activeOpacity={0.8}
                    onPress={() => handleBookPress(book)}>
                    <Image source={resolveBookImage(book, index)} style={styles.bookThumb} resizeMode="cover" />
                    <View style={styles.bookInfo}>
                      <Text variant="bookTitle" style={styles.bookTitle}>{book.title}</Text>
                      <Text style={styles.bookAuthor}>{book.author}</Text>
                      <Text style={styles.bookPrice}>
                        {book.rupeesPrice || (book.price ? `₹${Number(book.price).toFixed(2)}` : '')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          )}
        </ScrollView>
      </View>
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    marginTop: 8,
    marginBottom: 24,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    paddingVertical: 0,
  },
  clearIconBtn: {
    padding: 4,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  recentSection: {},
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
  },
  recentList: {
    gap: 0,
  },
  recentItemRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  recentItemText: {
    fontSize: 15,
    color: '#94A3B8',
  },
  resultsSection: {
    gap: 14,
  },
  noResultsBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  noResultsText: {
    fontSize: 14,
    color: '#94A3B8',
  },
  bookResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  bookThumb: {
    width: 50,
    height: 66,
    borderRadius: 8,
    marginRight: 14,
  },
  bookInfo: {
    flex: 1,
  },
  bookTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  bookAuthor: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 4,
  },
  bookPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
});

export default SearchScreen;
