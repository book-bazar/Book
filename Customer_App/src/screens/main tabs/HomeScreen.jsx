import React, { useState, useEffect, useRef, useCallback, useMemo, useSyncExternalStore } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import Animated from 'react-native-reanimated';
import {
  View,
  ScrollView,
  Pressable,
  TouchableOpacity,
  Linking,
  StyleSheet,
  Image,
  Dimensions,
  StatusBar,
  Modal,
  RefreshControl
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import LinearGradient from 'react-native-linear-gradient';
import { useStatusBar } from '../../hooks/useStatusBar';
import Sidebar from '../../components/Sidebar';
import BottomTabBar from '../../components/BottomTabBar';
import BannerCarousel from '../../components/BannerCarousel';
import { useCart } from '../../context/CartContext';
import { SubscriptionModal } from '../subscription/SubscriptionScreen';
import { NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentUser, getDiscountBanners, getDiscountDetails, getBooks, getCustomerSubscription, updateCustomerSubscriptionBooks } from '../../services/api';
import {
  getReadingProgressSnapshot,
  loadReadingProgress,
  getProgressPercent,
  subscribeReadingProgress,
} from '../../utils/readingProgress';
import { getApprovedBooks } from '../../utils/bookCatalog';

const PRIMARY_GREEN = '#54AE44';
const BANNER_CARD_HEIGHT = 171;
const DISCOUNT_BANNER_PALETTES = [
  { start: '#B91C1C', end: '#D32F2F' },
  { start: '#C2410C', end: '#EA580C' },
  { start: '#1D4ED8', end: '#2563EB' },
];

// Sample assets
const bookCover1 = require('../../../assets/Books/Book1.jpg');
const bookCover2 = require('../../../assets/Books/Book2.jpg');
const bookCover3 = require('../../../assets/Books/Book3.jpg');
const bookCover4 = require('../../../assets/Books/Book4.jpg');
const bookCover5 = require('../../../assets/Books/Book5.jpg');
const bookCover6 = require('../../../assets/Books/Book6.jpg');

const author1 = require('../../../assets/Authors/Person1.jpg');
const author2 = require('../../../assets/Authors/Person2.jpg');
const author3 = require('../../../assets/Authors/Person3.jpg');
const author4 = require('../../../assets/Authors/Person4.jpg');
const author5 = require('../../../assets/Authors/Person5.jpg');

const vendor1 = require('../../../assets/Vendors/Vendor1.jpg');
const vendor2 = require('../../../assets/Vendors/Vendor2.jpg');
const vendor3 = require('../../../assets/Vendors/Vendor3.jpg');
const vendor4 = require('../../../assets/Vendors/Vendor4.jpg');
const vendor5 = require('../../../assets/Vendors/Vendor5.jpg');
const vendor6 = require('../../../assets/Vendors/Vendor6.jpg');
const vendor7 = require('../../../assets/Vendors/Vendor7.jpg');
const vendor8 = require('../../../assets/Vendors/Vendor8.jpg');
const vendor9 = require('../../../assets/Vendors/Vendor9.jpg');



// Fallback book covers (used when backend image is unavailable)
const fallbackCovers = [bookCover1, bookCover2, bookCover3, bookCover4, bookCover5, bookCover6, bookCover1, bookCover2, bookCover3, bookCover4, bookCover5, bookCover6];

const resolveBookImage = (book, index = 0) => {
  if (book?.image && typeof book.image === 'number') {
    return book.image;
  }
  if (book?.image && typeof book.image === 'object' && book.image.uri) {
    return book.image;
  }
  if (typeof book?.image === 'string' && book.image.trim()) {
    return { uri: book.image };
  }
  return fallbackCovers[index % fallbackCovers.length];
};

const shuffleBooks = books => {
  const shuffled = [...books];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
};

const BOOK_LANGUAGES = [
  'All', 'Telugu', 'Kannada', 'Tamil', 'English', 'Malayalam', 'Hindi',
];

const BOOK_LANGUAGE_ALIASES = {
  assamese: ['assamese', 'as', 'asm', 'অসমীয়া'],
  bengali: ['bengali', 'bangla', 'bn', 'ben', 'বাংলা'],
  bodo: ['bodo', 'brx', 'बड़ो'],
  dogri: ['dogri', 'doi', 'डोगरी'],
  english: ['english', 'en'],
  gujarati: ['gujarati', 'gu', 'guj', 'ગુજરાતી'],
  hindi: ['hindi', 'hi', 'hin', 'हिन्दी', 'हिंदी'],
  kannada: ['kannada', 'kn', 'kan', 'ಕನ್ನಡ'],
  kashmiri: ['kashmiri', 'ks', 'kas', 'कॉशुर', 'کٲشُر'],
  konkani: ['konkani', 'kok', 'gom', 'कोंकणी'],
  maithili: ['maithili', 'mai', 'मैथिली'],
  malayalam: ['malayalam', 'ml', 'mal', 'മലയാളം'],
  manipuri: ['manipuri', 'meitei', 'mni', 'মৈতৈলোন্'],
  marathi: ['marathi', 'mr', 'mar', 'मराठी'],
  nepali: ['nepali', 'ne', 'nep', 'नेपाली'],
  odia: ['odia', 'oriya', 'or', 'ori', 'ଓଡ଼ିଆ'],
  punjabi: ['punjabi', 'pa', 'pan', 'ਪੰਜਾਬੀ'],
  sanskrit: ['sanskrit', 'sa', 'san', 'संस्कृतम्', 'संस्कृत'],
  santali: ['santali', 'sat', 'संथाली'],
  sindhi: ['sindhi', 'sd', 'snd', 'سنڌي', 'सिन्धी'],
  tamil: ['tamil', 'ta', 'tam', 'தமிழ்'],
  telugu: ['telugu', 'telegu', 'te', 'tel', 'తెలుగు'],
  urdu: ['urdu', 'ur', 'urd', 'اردو'],
};

const bookMatchesLanguage = (book, language) => {
  if (language.toLocaleLowerCase() === 'all') return true;
  const bookLanguage = String(book.language || '').trim().toLocaleLowerCase();
  const selectedLanguageAliases = BOOK_LANGUAGE_ALIASES[language.toLocaleLowerCase()] || [language.toLocaleLowerCase()];
  return selectedLanguageAliases.includes(bookLanguage);
};

const vendorsList = [
  { id: '1', name: 'Wattpad', image: vendor1, rating: '4.9' },
  { id: '2', name: 'Kuromi', image: vendor2, rating: '4.7' },
  { id: '3', name: 'Crane & Co', image: vendor3, rating: '4.8' },
  { id: '4', name: 'GooDay', image: vendor4, rating: '4.6' },
  { id: '5', name: 'Warehouse', image: vendor5, rating: '4.8' },
  { id: '6', name: 'Peppa Pig', image: vendor6, rating: '4.5' },
  { id: '7', name: 'Jstor', image: vendor7, rating: '4.9' },
  { id: '8', name: 'Peloton', image: vendor8, rating: '4.7' },
  { id: '9', name: 'Haymarket', image: vendor9, rating: '4.9' },
];

const authorsList = [
  { id: '1', name: 'Elena Gilbert', image: author1 },
  { id: '2', name: 'Marcus Thorne', image: author2 },
  { id: '3', name: 'Sarah J. Maas', image: author3 },
  { id: '4', name: 'David Baldacci', image: author4 },
  { id: '5', name: 'Harper Lee', image: author5 },
  { id: '6', name: 'J. K. Rowling', image: author1 },
  { id: '7', name: 'G. R. Martin', image: author2 },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 40;

const bannerSlidesList = [
  {
    id: '1',
    badge: '🔥 25% OFF SPECIAL',
    title: "Get 25% Discount\non this week's favorite!",
    buttonText: 'Order Now',
    image: require('../../../assets/Books/Book10.jpg'),
    bgColor: '#059669',
    decoColor: '#10B981',
    targetBook: {
      id: '1',
      title: 'Atomic Habits',
      author: 'James Clear',
      price: '₹14.25',
      image: require('../../../assets/Books/Book10.jpg'),
    },
  },
  {
    id: '2',
    badge: '🎁 SPECIAL DEAL',
    title: 'Buy 2 Get 1 Free\non Academic Collection!',
    buttonText: 'Explore Now',
    image: require('../../../assets/Books/Book2.jpg'),
    bgColor: '#4F46E5',
    decoColor: '#6366F1',
    targetBook: {
      id: '2',
      title: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      price: '₹12.50',
      image: require('../../../assets/Books/Book2.jpg'),
    },
  },
  {
    id: '3',
    badge: '⚡ FLASH SALE 50% OFF',
    title: 'Up to 50% Off\non Top Bestsellers Today!',
    buttonText: 'Shop Sale',
    image: require('../../../assets/Books/Book3.jpg'),
    bgColor: '#E11D48',
    decoColor: '#F43F5E',
    targetBook: {
      id: '3',
      title: 'Creative Minds',
      author: 'David Vance',
      price: '₹11.00',
      image: require('../../../assets/Books/Book3.jpg'),
    },
  },
];

const resolveBannerImage = (img) => {
  if (!img) return bookCover1;
  if (typeof img === 'string') {
    if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('data:')) {
      return { uri: img };
    }
    if (img.includes('Book10')) return require('../../../assets/Books/Book10.jpg');
    if (img.includes('Book2')) return require('../../../assets/Books/Book2.jpg');
    if (img.includes('Book3')) return require('../../../assets/Books/Book3.jpg');
    if (img.includes('Book1')) return bookCover1;
    return { uri: img };
  }
  return img;
};

const notificationsList = [
  {
    id: '1',
    icon: '🏷️',
    title: '25% Discount Offer!',
    desc: "Get 25% off on this week's favorite books now.",
    time: '2 mins ago',
    unread: true,
  },
  {
    id: '2',
    icon: '✍️',
    title: 'New Author Featured',
    desc: 'Explore new titles and bio by Tess Gunty.',
    time: '1 hour ago',
    unread: true,
  },
  {
    id: '3',
    icon: '📦',
    title: 'Order Shipped',
    desc: 'Your book order #BK-8492 is on its way!',
    time: 'Yesterday',
    unread: false,
  },
];

const MiniCartIcon = () => (
  <Svg width={10} height={10} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H19M17 21a2 2 0 100-4 2 2 0 000 4zm-10 0a2 2 0 100-4 2 2 0 000 4z"
      stroke="#FFFFFF"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const HomeScreen = ({ navigation, route }) => {
  useStatusBar('dark-content');
  const { isBookInCart, orders, refreshOrders } = useCart();
  const [activeTab, setActiveTab] = useState('Home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [userDetails, setUserDetails] = useState(null);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [isSubscriptionOpen, setIsSubscriptionOpen] = useState(Boolean(route.params?.showSubscription));
  const [notifications, setNotifications] = useState(notificationsList);
  const [activeNewArrivalIndex, setActiveNewArrivalIndex] = useState(0);
  const [bannerSlides, setBannerSlides] = useState([]);
  const [allBooks, setAllBooks] = useState([]);
  const readingProgressByBook = useSyncExternalStore(
    subscribeReadingProgress,
    getReadingProgressSnapshot,
    getReadingProgressSnapshot
  );
  const [booksLoading, setBooksLoading] = useState(true);
  const [customerSubscription, setCustomerSubscription] = useState(null);
  const [subscriptionBookPickerOpen, setSubscriptionBookPickerOpen] = useState(false);
  const [subscriptionBookIds, setSubscriptionBookIds] = useState([]);
  const [savingSubscriptionBooks, setSavingSubscriptionBooks] = useState(false);
  const [subscriptionBookError, setSubscriptionBookError] = useState('');
  const [discountDetails, setDiscountDetails] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const homeInitializedRef = useRef(false);
  const subscriptionBookLimit = customerSubscription?.bookLimit || ({ month: 3, six: 8, year: 16 }[customerSubscription?.planId] || 0);
  const languageBooks = useMemo(
    () => allBooks.filter(book => bookMatchesLanguage(book, selectedLanguage)),
    [allBooks, selectedLanguage]
  );
  const topOfTheWeekBooks = useMemo(
    () => languageBooks.slice(0, Math.ceil(languageBooks.length / 2)),
    [languageBooks]
  );
  const newArrivalBooks = useMemo(
    () => languageBooks.slice(0, 4),
    [languageBooks]
  );
  const recommendedBooks = useMemo(
    () => shuffleBooks(languageBooks).slice(0, 10),
    [languageBooks]
  );
  const purchasedBooks = useMemo(() => {
    const booksById = new Map();
    orders
      .filter(order => String(order.status || '').toLowerCase() === 'confirmed')
      .flatMap(order => order.items || [])
      .forEach(item => {
        const orderedBook = item.book || item;
        const bookId = String(orderedBook.id || orderedBook.bookId || orderedBook._id || orderedBook.title || '');
        if (!bookId) return;
        const catalogBook = allBooks.find(book => String(book.id || book._id) === bookId);
        booksById.set(bookId, {
          ...orderedBook,
          ...catalogBook,
          id: bookId,
        });
      });
    return Array.from(booksById.values());
  }, [allBooks, orders]);
  const readingBookById = useMemo(() => {
    const booksById = new Map();
    [...allBooks, ...purchasedBooks].forEach(book => {
      const bookId = String(book.id || book.bookId || book._id || book.title || '');
      if (bookId) {
        booksById.set(bookId, {
          ...booksById.get(bookId),
          ...book,
          id: bookId,
        });
      }
    });
    return booksById;
  }, [allBooks, purchasedBooks]);
  const continueReadingBook = useMemo(() => Object.entries(readingProgressByBook)
    .map(([bookId, progress]) => {
      const book = readingBookById.get(bookId) || {
        id: bookId,
        title: progress.bookTitle || 'Recently read book',
        author: progress.author || 'Unknown author',
        image: progress.image || '',
        language: progress.language || '',
      };
      return {
        ...book,
        progress,
        progressPercent: getProgressPercent(progress),
      };
    })
    .filter(book => (
      book.progress.startedAt ||
      book.progress.lastReadAt ||
      Number(book.progress.page) > 1 ||
      book.progressPercent > 0
    ))
    .filter(book => bookMatchesLanguage(book, selectedLanguage))
    .sort((left, right) => (
      (Date.parse(right.progress.lastReadAt || '') || 0) -
      (Date.parse(left.progress.lastReadAt || '') || 0)
    ))[0] || null, [readingBookById, readingProgressByBook, selectedLanguage]);

  useFocusEffect(useCallback(() => {
    refreshOrders();
    loadReadingProgress()
      .catch(error => {
        console.warn('[HomeScreen] Failed to load reading progress.', error);
      });
  }, [refreshOrders]));

  const normalizeBannerData = payload => {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.banners)) return payload.banners;
    if (Array.isArray(payload.data)) return payload.data;
    if (payload.data && Array.isArray(payload.data.banners)) return payload.data.banners;
    return [];
  };

  const fetchHomeData = useCallback(async () => {
    try {
      const detailsRes = await getDiscountDetails();
      const detailsData = detailsRes?.data || detailsRes;
      if (Array.isArray(detailsData?.banners) || Array.isArray(detailsData)) {
        const bannerData = normalizeBannerData(detailsData);
        setDiscountDetails(detailsData);
        setBannerSlides(bannerData);
        return;
      }
    } catch (error) {
      // Fall through to the banner endpoint below.
    }

    try {
      const response = await getDiscountBanners();
      const bannerData = normalizeBannerData(response?.data || response);
      setBannerSlides(bannerData);
    } catch (err) {
      setBannerSlides(bannerSlidesList);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    fetchHomeData();
    const intervalId = setInterval(fetchHomeData, 15_000);
    return () => clearInterval(intervalId);
  }, [fetchHomeData]));

  const fetchBooks = useCallback(async () => {
    setBooksLoading(true);
    try {
      const response = await getBooks();
      const booksData = getApprovedBooks(response);
      const uniqueBooks = booksData
        .filter(book => book && (book.id || book._id))
        .map(book => ({ ...book, id: String(book.id || book._id) }))
        .filter((book, index, books) => books.findIndex(item => item.id === book.id) === index);
      const byNewest = [...uniqueBooks].sort((left, right) => {
        const leftDate = Date.parse(left.createdAt || left.uploadedAt || '') || 0;
        const rightDate = Date.parse(right.createdAt || right.uploadedAt || '') || 0;
        return rightDate - leftDate;
      });
      setAllBooks(byNewest);
      setActiveNewArrivalIndex(0);
    } catch (error) {
      console.log('[HomeScreen] Failed to fetch books:', error.message);
      setAllBooks([]);
    } finally {
      setBooksLoading(false);
    }
  }, []);

  const loadCustomerSubscription = useCallback(async () => {
    const token = await AsyncStorage.getItem('@bookbazar/auth-token');
    if (!token) return;
    try {
      const response = await getCustomerSubscription(token);
      const subscription = response?.data || null;
      const bookIds = Array.isArray(subscription?.bookIds) ? subscription.bookIds.map(String) : [];
      setCustomerSubscription(subscription);
      setSubscriptionBookIds(bookIds);
      const active = subscription?.status === 'active' && new Date(subscription.expiresAt).getTime() > Date.now();
      if (active && bookIds.length === 0) {
        setSubscriptionBookPickerOpen(true);
      }
    } catch (error) {
      console.log('[HomeScreen] Failed to load subscription:', error.message);
    }
  }, []);

  const loadUser = useCallback(async () => {
    const token = await AsyncStorage.getItem('@bookbazar/auth-token');
    if (!token) return;
    try {
      const response = await getCurrentUser(token);
      setUserDetails(response.data);
    } catch (error) {
      const savedUser = await AsyncStorage.getItem('@bookbazar/user');
      if (savedUser) setUserDetails(JSON.parse(savedUser));
    }
  }, []);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([fetchHomeData(), fetchBooks(), loadUser(), loadCustomerSubscription()]);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (homeInitializedRef.current) return undefined;
    homeInitializedRef.current = true;
    let mounted = true;

    const initializeHome = async () => {
      try {
        await fetchHomeData();
        await fetchBooks();
        await loadUser();
        if (!route.params?.openSubscriptionBookPicker) await loadCustomerSubscription();
      } catch (error) {
        if (mounted) {
          console.log('[HomeScreen] Failed to initialize home data:', error.message);
        }
      }
    };

    initializeHome();
    return () => { mounted = false; };
  }, [fetchHomeData, fetchBooks, loadUser, loadCustomerSubscription, route.params?.openSubscriptionBookPicker]);

  useEffect(() => {
    if (route.params?.showSubscription) {
      setIsSubscriptionOpen(true);
      navigation.setParams({ showSubscription: false });
    }
  }, [navigation, route.params?.showSubscription]);

  useEffect(() => {
    if (!route.params?.openSubscriptionBookPicker) return;
    setSubscriptionBookPickerOpen(true);
    loadCustomerSubscription();
    navigation.setParams({ openSubscriptionBookPicker: false });
  }, [loadCustomerSubscription, navigation, route.params?.openSubscriptionBookPicker]);

  const clearNotification = id => {
    setNotifications(prev => prev.filter(item => item.id !== id));
  };

  const handleNewArrivalsScroll = event => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const snapWidth = CARD_WIDTH + 12;
    const currentIndex = Math.round(contentOffsetX / snapWidth);
    if (currentIndex >= 0 && currentIndex < newArrivalBooks.length) {
      setActiveNewArrivalIndex(currentIndex);
    }
  };

  const openAllBooks = () => navigation.navigate('Book', { books: languageBooks, source: 'Home' });

  const toggleSubscriptionBook = bookId => {
    setSubscriptionBookError('');
    setSubscriptionBookIds(current => {
      if (current.includes(bookId)) return current.filter(id => id !== bookId);
      if (current.length >= subscriptionBookLimit) return current;
      return [...current, bookId];
    });
  };

  const saveSubscriptionBooks = async () => {
    if (!subscriptionBookIds.length || subscriptionBookIds.length > subscriptionBookLimit || savingSubscriptionBooks) return;
    setSavingSubscriptionBooks(true);
    setSubscriptionBookError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      const response = await updateCustomerSubscriptionBooks(token, subscriptionBookIds);
      setCustomerSubscription(response?.data || { ...customerSubscription, bookIds: subscriptionBookIds });
      setSubscriptionBookPickerOpen(false);
    } catch (error) {
      setSubscriptionBookError(error.message || 'Unable to save your books. Please try again.');
    } finally {
      setSavingSubscriptionBooks(false);
    }
  };

  const navigateTab = tabName => {
    setActiveTab(tabName);
    if (tabName !== 'Home') {
      navigation.navigate(tabName);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <SubscriptionModal visible={isSubscriptionOpen} onClose={() => setIsSubscriptionOpen(false)} navigation={navigation} />
      <Modal visible={subscriptionBookPickerOpen} transparent animationType="slide" onRequestClose={() => setSubscriptionBookPickerOpen(false)}>
        <View style={styles.bookPickerBackdrop}>
          <View style={styles.bookPickerSheet}>
            <View style={styles.bookPickerHeader}>
              <View style={styles.bookPickerTitleBlock}>
                <Text style={styles.bookPickerTitle}>Choose your books</Text>
                <Text style={styles.bookPickerCount}>{subscriptionBookIds.length} / {subscriptionBookLimit}</Text>
              </View>
              <TouchableOpacity onPress={() => setSubscriptionBookPickerOpen(false)} style={styles.bookPickerClose} accessibilityLabel="Close book selection">
                <Text style={styles.bookPickerCloseText}>×</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.bookPickerHint}>Choose up to {subscriptionBookLimit} books for your active plan.</Text>
            {booksLoading ? (
              <Text style={styles.bookPickerEmpty}>Loading books...</Text>
            ) : allBooks.length === 0 ? (
              <Text style={styles.bookPickerEmpty}>No books are available to select yet.</Text>
            ) : (
              <ScrollView style={styles.bookPickerScroll} contentContainerStyle={styles.bookPickerGrid} showsVerticalScrollIndicator={false}>
                {allBooks.map((book, index) => {
                  const selected = subscriptionBookIds.includes(book.id);
                  return (
                    <TouchableOpacity
                      key={book.id}
                      style={[styles.bookPickerItem, selected && styles.bookPickerItemSelected]}
                      onPress={() => toggleSubscriptionBook(book.id)}
                      activeOpacity={0.85}>
                      <Image source={resolveBookImage(book, index)} style={styles.bookPickerImage} resizeMode="cover" />
                      <Text variant="bookTitle" style={styles.bookPickerBookTitle} numberOfLines={2}>{book.title || 'Untitled book'}</Text>
                      <Text style={styles.bookPickerAuthor} numberOfLines={1}>{book.author || 'Unknown author'}</Text>
                      {selected ? <Text style={styles.bookPickerSelectedMark}>Selected</Text> : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
            {subscriptionBookError ? <Text style={styles.bookPickerError}>{subscriptionBookError}</Text> : null}
            <TouchableOpacity
              style={[styles.bookPickerSave, (!subscriptionBookIds.length || savingSubscriptionBooks) && styles.bookPickerSaveDisabled]}
              onPress={saveSubscriptionBooks}
              disabled={!subscriptionBookIds.length || savingSubscriptionBooks}
              activeOpacity={0.85}>
              <Text style={styles.bookPickerSaveText}>{savingSubscriptionBooks ? 'Saving...' : 'Save selected books'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Sidebar Drawer Component */}
      <Sidebar
        visible={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        navigation={navigation}
        userDetails={userDetails}
      />

      {/* Notification Dropdown Modal Popup */}
      <Modal
        visible={isNotificationOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsNotificationOpen(false)}>
        <TouchableOpacity
          style={styles.notificationBackdrop}
          activeOpacity={1}
          onPress={() => setIsNotificationOpen(false)}>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.notificationDropdownCard}
            onPress={e => e.stopPropagation()}>
            {/* Popup Header */}
            <View style={styles.notificationPopupHeader}>
              <View style={styles.notificationTitleRow}>
                <Text style={styles.notificationPopupTitle}>Notifications</Text>
                {notifications.filter(n => n.unread).length > 0 && (
                  <View style={styles.unreadCountBadge}>
                    <Text style={styles.unreadCountText}>
                      {notifications.filter(n => n.unread).length} New
                    </Text>
                  </View>
                )}
              </View>
              <TouchableOpacity onPress={() => setIsNotificationOpen(false)}>
                <Text style={styles.markReadText}>Close</Text>
              </TouchableOpacity>
            </View>

            {/* Notification Items List */}
            {notifications.length === 0 ? (
              <View style={styles.emptyNotificationsBox}>
                <Text style={styles.emptyNotificationsText}>No notifications left</Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                {notifications.map(item => (
                  <View
                    key={item.id}
                    style={[
                      styles.notificationItem,
                      item.unread && styles.unreadNotificationItem,
                    ]}>
                    <View style={styles.notificationIconBox}>
                      <Text style={{ fontSize: 16 }}>{item.icon}</Text>
                    </View>
                    <View style={styles.notificationContent}>
                      <Text style={styles.notificationItemTitle}>{item.title}</Text>
                      <Text style={styles.notificationItemDesc} numberOfLines={2}>
                        {item.desc}
                      </Text>
                      <Text style={styles.notificationTime}>{item.time}</Text>
                    </View>
                    <View style={styles.rightActionGroup}>
                      {item.unread && <View style={styles.unreadDot} />}
                      <TouchableOpacity
                        style={styles.clearItemButton}
                        onPress={() => clearNotification(item.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                          <Path
                            d="M18 6L6 18M6 6l12 12"
                            stroke="#94A3B8"
                            strokeWidth={2}
                            strokeLinecap="round"
                          />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {isLanguageOpen && (
        <Pressable
          style={styles.languageOverlay}
          onPress={() => setIsLanguageOpen(false)}
          accessibilityLabel="Close language menu"
        />
      )}

      {/* Top Header Bar */}
      <View style={[styles.topHeader, isLanguageOpen && styles.topHeaderOpen]}>
        <View style={styles.headerLeftGroup}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => setIsSidebarOpen(true)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.7}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path
                d="M4 6h16M4 12h16M4 18h16"
                stroke="#0F172A"
                strokeWidth={2}
                strokeLinecap="round"
              />
            </Svg>
          </TouchableOpacity>

          {/* Logo Image next to 3 lines menu icon */}
          <Image
            source={require('../../../assets/BookBazar.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.rightIconsRow}>
          <View style={styles.languageWrapper}>
            <TouchableOpacity
              style={styles.languageButton}
              onPress={() => setIsLanguageOpen(open => !open)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Select language">
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.2 2.4 3.3 5.4 3.3 9s-1.1 6.6-3.3 9c-2.2-2.4-3.3-5.4-3.3-9S9.8 5.4 12 3z"
                  stroke="#0F172A"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text style={styles.languageCode}>{selectedLanguage.slice(0, 2).toUpperCase()}</Text>
            </TouchableOpacity>
            {isLanguageOpen && (
              <View style={styles.languageDropdown}>
                <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
                  {BOOK_LANGUAGES.map(language => {
                    const isSelected = selectedLanguage === language;
                    return (
                      <TouchableOpacity
                        key={language}
                        style={styles.languageOption}
                        onPress={() => {
                          setSelectedLanguage(language);
                          setActiveNewArrivalIndex(0);
                          setIsLanguageOpen(false);
                        }}
                        activeOpacity={0.75}>
                        <Text style={[styles.languageOptionText, isSelected && styles.languageOptionSelected]}>
                          {language}
                        </Text>
                        {isSelected && <Text style={styles.languageCheck}>✓</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => navigation.navigate('Notification')}>
            <View style={styles.notificationWrapper}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
                  stroke="#0F172A"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <View style={styles.greenBadgeDot} />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#54AE44']}
            tintColor="#54AE44"
          />
        }>

        {/* User Greeting */}
        <View style={styles.greetingSection}>
          <ScreenHeaderTitle style={styles.mainHeading}>
            {userDetails?.name ? `Welcome Back, ${userDetails.name.split(' ')[0]}!` : 'Your next great read awaits'}
          </ScreenHeaderTitle>
        </View>

        {/* Discount Banner Slider */}
        {bannerSlides.length > 0 && (
          <BannerCarousel
            data={bannerSlides}
            height={BANNER_CARD_HEIGHT}
            style={styles.bannerSliderContainer}
            renderCard={(slide, index, coverStyle) => {
              const slideIndex = index % bannerSlides.length;
              const slideImage = resolveBannerImage(slide.image);
              const bannerPalette = DISCOUNT_BANNER_PALETTES[slideIndex % DISCOUNT_BANNER_PALETTES.length];
              const targetBook = slide.targetBook ? {
                ...slide.targetBook,
                image: resolveBannerImage(slide.targetBook.image || slide.image),
              } : null;

              return (
                <TouchableOpacity
                  style={[
                    styles.bannerCard,
                    { backgroundColor: bannerPalette.start },
                  ]}
                  activeOpacity={0.92}
                  onPress={() => {
                    if (targetBook) {
                      navigation.navigate('ViewBook', { book: targetBook });
                    }
                  }}>
                  <LinearGradient
                    colors={[bannerPalette.start, bannerPalette.end]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.bannerGradient}
                    pointerEvents="none"
                  />

                  <View style={styles.bannerLeft}>
                    <View style={styles.limitedBadgeContainer}>
                      <Text style={styles.limitedBadgeText}>{slide.badge}</Text>
                    </View>
                    <Text style={styles.bannerTitle}>{slide.title}</Text>
                    <View style={styles.orderNowButton}>
                      <Text style={[styles.orderNowText, { color: bannerPalette.start }]}>
                        {slide.buttonText || 'Order Now'} →
                      </Text>
                    </View>
                  </View>
                  <Animated.View style={[styles.bannerRight, coverStyle]}>
                    <View style={styles.bannerImageFrame}>
                      <Image
                        source={slideImage}
                        style={styles.bannerImage}
                        resizeMode="cover"
                      />
                    </View>
                  </Animated.View>
                </TouchableOpacity>
              );
            }}
          />
        )}

        {/* Continue Reading Section */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionTitle}>Continue Reading</Text>
            <View style={styles.activeDotIndicator} />
          </View>
        </View>

        {continueReadingBook ? (
          <TouchableOpacity
            style={styles.continueCard}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`Continue reading ${continueReadingBook.title}, ${continueReadingBook.progressPercent}% complete`}
            onPress={() => navigation.navigate('ViewBook', { book: continueReadingBook })}>
            <Image
              source={resolveBookImage(continueReadingBook)}
              style={styles.continueBookCover}
              resizeMode="cover"
            />
            <View style={styles.continueInfo}>
              <Text style={styles.continueTitle} numberOfLines={1}>
                {continueReadingBook.title || 'Untitled book'}
              </Text>
              <Text style={styles.continueAuthor} numberOfLines={1}>
                {continueReadingBook.author || 'Unknown author'}
              </Text>
              <Text style={styles.continuePosition} numberOfLines={1}>
                {continueReadingBook.progress.totalPages
                  ? `Page ${continueReadingBook.progress.page || 1} of ${continueReadingBook.progress.totalPages}`
                  : continueReadingBook.progress.chapter
                    ? `Section ${continueReadingBook.progress.chapter}${continueReadingBook.progress.sectionCount
                      ? ` of ${continueReadingBook.progress.sectionCount}`
                      : ''}`
                    : 'Just started'}
              </Text>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${continueReadingBook.progressPercent}%` }]} />
              </View>
              <Text style={styles.progressPercent}>
                {continueReadingBook.progress.completed
                  ? 'COMPLETED'
                  : `${continueReadingBook.progressPercent}% COMPLETED`}
              </Text>
            </View>
            <View style={styles.playCircleButton}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill={PRIMARY_GREEN}>
                <Path d="M8 5v14l11-7z" />
              </Svg>
            </View>
          </TouchableOpacity>
        ) : (
          <Text style={styles.homeBookStatus}>
            {booksLoading ? 'Loading your reading progress...' : 'Start reading a book to see it here.'}
          </Text>
        )}



        {/* Top of the Week */}
        <View style={styles.sectionHeaderBetween}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionTitle}>Top of the Week</Text>
          </View>
          <TouchableOpacity onPress={openAllBooks}>
            <Text style={styles.seeAllLink}>See all</Text>
          </TouchableOpacity>
        </View>

        {booksLoading ? (
          <View style={{ paddingHorizontal: 20, paddingVertical: 10 }}>
            <Text style={{ color: '#94A3B8', fontSize: 13 }}>Loading books...</Text>
          </View>
        ) : topOfTheWeekBooks.length === 0 ? (
          <Text style={styles.homeBookStatus}>No {selectedLanguage} books available yet.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalBooksRow}>
            {topOfTheWeekBooks.map((item, index) => {
              const inCart = isBookInCart(item.id || item._id) || isBookInCart(item.title);
              const bookImage = resolveBookImage(item, index);
              const bookForNav = {
                ...item,
                id: item.id || item._id,
                image: item.image,
                price: item.rupeesPrice || (item.price ? `₹${Number(item.price).toFixed(2)}` : 'N/A'),
              };
              return (
                <TouchableOpacity
                  key={item.id || item._id || index.toString()}
                  style={styles.topBookCard}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('ViewBook', { book: bookForNav })}>
                  <View style={styles.topBookImageWrapper}>
                    <Image source={bookImage} style={styles.topBookImage} resizeMode="cover" />
                    {inCart && (
                      <View style={styles.inCartBadge}>
                        <MiniCartIcon />
                        <Text style={styles.inCartBadgeText}>In Cart</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.topBookTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.topBookPrice}>
                    {item.rupeesPrice || (item.price ? `₹${Number(item.price).toFixed(2)}` : '')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}



        {/* Publishers */}
        <View style={styles.sectionHeaderBetween}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionTitle}>Publishers</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Vendors')}>
            <Text style={styles.seeAllLink}>See all</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.vendorsRow}>
          {vendorsList.map(v => (
            <TouchableOpacity
              key={v.id}
              style={styles.vendorItem}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('PublisherAuthors', { publisher: v })}>
              <Image source={v.image} style={styles.vendorAvatar} resizeMode="cover" />
              <View style={styles.ratingBadge}>
                <Text style={styles.ratingText}>★ {v.rating}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Authors */}
        <View style={styles.sectionHeaderBetween}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionTitle}>Authors</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Authors')}>
            <Text style={styles.seeAllLink}>See all</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.authorsRow}>
          {authorsList.map(a => (
            <TouchableOpacity
              key={a.id}
              style={styles.authorItem}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('AuthorDetails', { author: a })}>
              <Image source={a.image} style={styles.authorAvatar} resizeMode="cover" />
              <Text style={styles.authorName} numberOfLines={1}>{a.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* New Arrivals */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionTitle}>New Arrivals</Text>
          </View>
        </View>

        {booksLoading ? (
          <Text style={styles.homeBookStatus}>Loading books...</Text>
        ) : newArrivalBooks.length === 0 ? (
          <Text style={styles.homeBookStatus}>No new arrivals yet.</Text>
        ) : (
          <View style={styles.newArrivalsSliderContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              onScroll={handleNewArrivalsScroll}
              scrollEventThrottle={16}
              decelerationRate="fast"
              snapToInterval={CARD_WIDTH + 12}
              snapToAlignment="start"
              contentContainerStyle={{ paddingHorizontal: 20 }}>
              {newArrivalBooks.map((item, index) => (
                <View
                  key={item.id}
                  style={[styles.newArrivalCard, { width: CARD_WIDTH, marginRight: index < newArrivalBooks.length - 1 ? 12 : 0 }]}>
                  <Image source={resolveBookImage(item, index)} style={styles.newArrivalImage} resizeMode="cover" />
                  <View style={styles.newArrivalInfo}>
                    <Text style={styles.justInBadge}>NEW ARRIVAL</Text>
                    <Text style={styles.newArrivalTitle} numberOfLines={1}>{item.title || 'Untitled book'}</Text>
                    <Text style={styles.newArrivalDesc} numberOfLines={1}>{item.author || 'Unknown author'}</Text>
                    <TouchableOpacity
                      style={styles.viewDetailsButton}
                      onPress={() => navigation.navigate('ViewBook', { book: { ...item, image: item.image } })}>
                      <Text style={styles.viewDetailsText}>View Details</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
            <View style={styles.paginationDotsRow}>
              {newArrivalBooks.map((item, index) => (
                <View key={item.id} style={[styles.dot, activeNewArrivalIndex === index ? styles.activeDot : styles.inactiveDot]} />
              ))}
            </View>
          </View>
        )}

        {/* Recommended for You */}
        <View style={styles.sectionHeaderBetween}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionTitle}>Recommended for You</Text>
          </View>
          <TouchableOpacity onPress={openAllBooks}>
            <Text style={styles.seeAllLink}>See all</Text>
          </TouchableOpacity>
        </View>

        {booksLoading ? (
          <Text style={styles.homeBookStatus}>Loading books...</Text>
        ) : recommendedBooks.length === 0 ? (
          <Text style={styles.homeBookStatus}>No recommendations yet.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalBooksRow}>
            {recommendedBooks.map((item, index) => {
              const inCart = isBookInCart(item.id || item._id) || isBookInCart(item.title);
              const bookImage = resolveBookImage(item, index);
              const bookForNav = {
                ...item,
                id: item.id || item._id,
                image: item.image,
                price: item.rupeesPrice || (item.price ? `₹${Number(item.price).toFixed(2)}` : 'N/A'),
              };
              return (
                <TouchableOpacity
                  key={item.id || item._id || index.toString()}
                  style={styles.topBookCard}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('ViewBook', { book: bookForNav })}>
                  <View style={styles.topBookImageWrapper}>
                    <Image source={bookImage} style={styles.topBookImage} resizeMode="cover" />
                    {inCart && (
                      <View style={styles.inCartBadge}>
                        <MiniCartIcon />
                        <Text style={styles.inCartBadgeText}>In Cart</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.topBookTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.recommendedAuthor}>{item.author}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <LinearGradient colors={[PRIMARY_GREEN, PRIMARY_GREEN]} style={styles.brandFooter}>
          <View style={styles.brandFooterBottom}>
            <Text style={styles.brandFooterCopyright}>© 2026 BookBazar.in</Text>
            <TouchableOpacity
              style={styles.brandFooterLink}
              onPress={() => Linking.openURL('https://bookbazar.in').catch(() => {})}
              accessibilityRole="link"
              accessibilityLabel="Visit BookBazar.in">
              <Text style={styles.brandFooterLinkText}>Visit our website</Text>
              <Text style={styles.brandFooterArrow}>↗</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

      </ScrollView>

      {/* Bottom Navigation Bar */}
      <BottomTabBar activeTab="Home" navigation={navigation} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  notificationBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 56,
    paddingRight: 16,
  },
  notificationDropdownCard: {
    width: 310,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    elevation: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
  },
  notificationPopupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 8,
  },
  notificationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationPopupTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  unreadCountBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  unreadCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  markReadText: {
    fontSize: 13,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  rightActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 6,
  },
  clearItemButton: {
    padding: 4,
  },
  emptyNotificationsBox: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyNotificationsText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 4,
  },
  unreadNotificationItem: {
    backgroundColor: '#F8FAFC',
  },
  notificationIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  notificationContent: {
    flex: 1,
  },
  notificationItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  notificationItemDesc: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 15,
    marginBottom: 2,
  },
  notificationTime: {
    fontSize: 10,
    fontWeight: '500',
    color: '#94A3B8',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: PRIMARY_GREEN,
    marginLeft: 6,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  topHeaderOpen: {
    zIndex: 20,
    elevation: 20,
  },
  languageOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconButton: {
    padding: 6,
  },
  headerLogo: {
    width: 120,
    height: 42,
  },
  rightIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageWrapper: {
    position: 'relative',
    zIndex: 21,
  },
  languageButton: {
    minWidth: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 6,
  },
  languageCode: {
    color: '#0F172A',
    fontSize: 11,
    fontWeight: '800',
  },
  languageDropdown: {
    position: 'absolute',
    top: 38,
    right: 0,
    width: 132,
    maxHeight: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 8,
  },
  languageOption: {
    minHeight: 38,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  languageOptionText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  languageOptionSelected: {
    color: PRIMARY_GREEN,
    fontWeight: '800',
  },
  languageCheck: {
    color: PRIMARY_GREEN,
    fontSize: 16,
    fontWeight: '800',
  },
  notificationWrapper: {
    position: 'relative',
  },
  greenBadgeDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: PRIMARY_GREEN,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 90,
  },
  greetingSection: {
    marginTop: 8,
    marginBottom: 16,
  },
  mainHeading: {
    flexShrink: 1,
  },
  bannerSliderContainer: {
    marginHorizontal: -20,
    marginBottom: 16,
    overflow: 'visible',
  },
  bannerCard: {
    width: '100%',
    height: '100%',
    flex: 1,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    minHeight: BANNER_CARD_HEIGHT,
  },
  bannerGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 24,
  },
  bannerLeft: {
    flex: 1,
    paddingRight: 10,
    zIndex: 2,
  },
  limitedBadgeContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  limitedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 23,
    marginBottom: 12,
  },
  orderNowButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'flex-start',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  orderNowText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  bannerRight: {
    width: 105,
    height: 135,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  bannerImageFrame: {
    width: 88,
    height: 124,
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    transform: [{ rotate: '-3deg' }],
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  chipButton: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },
  chipActive: {
    backgroundColor: PRIMARY_GREEN,
  },
  chipInactive: {
    backgroundColor: '#F1F5F9',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  chipTextInactive: {
    color: '#64748B',
  },
  sectionHeader: {
    marginBottom: 14,
  },
  sectionHeaderBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 8,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  verticalGreenLine: {
    width: 3.5,
    height: 18,
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  sectionTitleWithDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeDotIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PRIMARY_GREEN,
  },
  seeAllLink: {
    fontSize: 13,
    fontWeight: '600',
    color: PRIMARY_GREEN,
  },
  continueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  continueBookCover: {
    width: 58,
    height: 74,
    borderRadius: 8,
    marginRight: 14,
  },
  continueInfo: {
    flex: 1,
  },
  continueTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  continueAuthor: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
    marginBottom: 2,
  },
  continuePosition: {
    fontSize: 10,
    color: '#64748B',
    marginBottom: 4,
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    width: '90%',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 2,
  },
  progressPercent: {
    fontSize: 10,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  playCircleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  horizontalBooksRow: {
    gap: 14,
    paddingBottom: 24,
  },
  homeBookStatus: { color: '#94A3B8', fontSize: 13, paddingHorizontal: 20, paddingVertical: 10 },
  topBookCard: {
    width: 120,
  },
  topBookImageWrapper: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 8,
  },
  topBookImage: {
    width: 120,
    height: 160,
    borderRadius: 12,
  },
  inCartBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: PRIMARY_GREEN,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  inCartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  topBookTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  topBookPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  recommendedAuthor: {
    fontSize: 12,
    color: '#94A3B8',
  },

  vendorsRow: {
    gap: 14,
    paddingBottom: 24,
  },
  vendorItem: {
    position: 'relative',
    alignItems: 'center',
  },
  vendorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  ratingBadge: {
    position: 'absolute',
    bottom: -6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  ratingText: {
    fontSize: 10,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  authorsRow: {
    gap: 16,
    paddingBottom: 24,
  },
  authorItem: {
    alignItems: 'center',
    width: 68,
  },
  authorAvatar: {
    width: 58,
    height: 58,
    borderRadius: 6,
    marginBottom: 6,
  },
  authorName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'center',
  },
  newArrivalsSliderContainer: {
    marginHorizontal: -20,
    marginBottom: 24,
  },
  bookPickerBackdrop: { flex: 1, backgroundColor: 'rgba(10, 25, 18, 0.55)', justifyContent: 'flex-end' },
  bookPickerSheet: { height: '88%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 22 },
  bookPickerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bookPickerTitleBlock: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 10 },
  bookPickerTitle: { color: '#172019', fontSize: 20, fontWeight: '800' },
  bookPickerCount: { color: PRIMARY_GREEN, fontSize: 14, fontWeight: '800' },
  bookPickerClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  bookPickerCloseText: { color: '#52634F', fontSize: 28, lineHeight: 30, fontWeight: '300' },
  bookPickerHint: { color: '#7F8B82', fontSize: 13, marginTop: 7, marginBottom: 12 },
  bookPickerScroll: { flex: 1 },
  bookPickerGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingBottom: 12 },
  bookPickerItem: { width: '48%', marginBottom: 12, padding: 8, borderWidth: 1, borderColor: '#E3EAE2', borderRadius: 12, backgroundColor: '#FFFFFF' },
  bookPickerItemSelected: { borderColor: PRIMARY_GREEN, backgroundColor: '#F4FAF2' },
  bookPickerImage: { width: '100%', height: 128, borderRadius: 7, backgroundColor: '#EEF2EF' },
  bookPickerBookTitle: { color: '#172019', fontSize: 13, fontWeight: '700', marginTop: 8 },
  bookPickerAuthor: { color: '#7F8B82', fontSize: 11, marginTop: 3 },
  bookPickerSelectedMark: { color: PRIMARY_GREEN, fontSize: 11, fontWeight: '800', marginTop: 6 },
  bookPickerEmpty: { color: '#7F8B82', fontSize: 13, textAlign: 'center', paddingVertical: 32 },
  bookPickerError: { color: '#B42318', fontSize: 12, marginBottom: 8 },
  bookPickerSave: { minHeight: 50, borderRadius: 14, backgroundColor: PRIMARY_GREEN, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  bookPickerSaveDisabled: { opacity: 0.45 },
  bookPickerSaveText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  newArrivalCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  paginationDotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  activeDot: {
    width: 22,
    backgroundColor: PRIMARY_GREEN,
  },
  inactiveDot: {
    width: 8,
    backgroundColor: '#CBD5E1',
  },
  newArrivalImage: {
    width: 70,
    height: 84,
    borderRadius: 12,
    marginRight: 16,
  },
  newArrivalInfo: {
    flex: 1,
  },
  justInBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: PRIMARY_GREEN,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  newArrivalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  newArrivalDesc: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
    marginBottom: 10,
  },
  viewDetailsButton: {
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bottomTabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  tabItem: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  tabIconWrapper: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tabIconWrapperActive: {
    backgroundColor: '#F0FDF4',
  },
  tabLabelText: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  tabLabelActive: {
    color: PRIMARY_GREEN,
  },
  tabLabelInactive: {
    color: '#94A3B8',
  },
  brandFooter: { marginHorizontal: 4, marginTop: 8, marginBottom: 12, paddingHorizontal: 16, paddingVertical: 15, borderRadius: 14, borderWidth: 1, borderColor: PRIMARY_GREEN },
  brandFooterBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 8 },
  brandFooterCopyright: { color: '#C4D1C9', fontSize: 10, fontWeight: '600' },
  brandFooterLink: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  brandFooterLinkText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  brandFooterArrow: { color: '#FFFFFF', fontSize: 14, marginLeft: 5 },
});

export default HomeScreen;
