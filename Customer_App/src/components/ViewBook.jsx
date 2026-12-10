import React, { useState, useEffect, useRef, useCallback, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
  View,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Modal
} from 'react-native';
import { AppTextInput as TextInput } from './AppTextInput';
import { AppText as Text } from './AppText';
import { showAppAlert } from './AppAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../hooks/useStatusBar';
import { useSaved } from '../context/SavedContext';
import { useCart } from '../context/CartContext';
import {
  getAuthorById,
  getAuthorByName,
  getBookById,
  getBookReadUrl,
  getBookReviews,
  getCustomerSubscription,
  recordBookView,
  submitBookReview,
} from '../services/api';
import {
  getReadingStatusSnapshot,
  loadReadingProgress,
  saveReadingProgress,
  subscribeReadingProgress,
} from '../utils/readingProgress';

const PRIMARY_GREEN = '#54AE44';

const COLORS = {
  background: '#f7f9ff',
  surface: '#f7f9ff',
  surfaceContainerLow: '#edf4ff',
  surfaceContainer: '#e8eef9',
  surfaceContainerHighest: '#dce3ee',
  primary: '#041627',
  onPrimary: '#ffffff',
  primaryContainer: '#1a2b3c',
  libraryIvy: PRIMARY_GREEN,
  onSurface: '#151c24',
  onSurfaceVariant: '#44474c',
  outlineVariant: '#c4c6cd',
  starRating: PRIMARY_GREEN,
  badgeBg: '#d2e4fb',
};

const BackArrowIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={COLORS.primary}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const BookmarkIcon = ({ filled }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill={filled ? PRIMARY_GREEN : "none"}>
    <Path
      d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
      stroke={filled ? PRIMARY_GREEN : COLORS.primary}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const StarIcon = ({ filled }) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill={filled ? PRIMARY_GREEN : "none"}>
    <Path
      d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
      stroke={PRIMARY_GREEN}
      strokeWidth={filled ? 0 : 1.5}
    />
  </Svg>
);

const GlobeIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
      stroke="#64748B"
      strokeWidth={1.8}
    />
    <Path
      d="M2 12H22M12 2C14.5013 4.73835 15.9228 8.29203 15.9228 12C15.9228 15.708 14.5013 19.2616 12 22C9.49872 19.2616 8.0772 15.708 8.0772 12C8.0772 8.29203 9.49872 4.73835 12 2Z"
      stroke="#64748B"
      strokeWidth={1.8}
    />
  </Svg>
);

const PagesIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
      stroke="#64748B"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const GenreShapeIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path d="M12 3L4 17h16L12 3z" stroke="#64748B" strokeWidth={1.8} strokeLinejoin="round" />
    <Path d="M4 19h5v4H4z" stroke="#64748B" strokeWidth={1.8} />
    <Path d="M15 19a2 2 0 100 4 2 2 0 000-4z" stroke="#64748B" strokeWidth={1.8} />
  </Svg>
);

const BookOpenIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
      stroke={COLORS.onPrimary}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ShareIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
      stroke={COLORS.primary}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const EyeIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z"
      stroke={PRIMARY_GREEN}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const resolveBookCover = image => {
  if (typeof image === 'number') return image;
  if (image && typeof image === 'object' && image.uri) return image;
  if (typeof image === 'string' && image.trim()) return { uri: image };
  return null;
};

const ViewBook = ({ route, navigation }) => {
  useStatusBar('dark-content');
  const { toggleSaveBook, isBookSaved } = useSaved();
  const { cartItems, addToCart, updateQuantity, orders, refreshOrders } = useCart();

  const routeBook = route?.params?.book || {};
  const bookId = routeBook.id || routeBook.bookId || routeBook._id || routeBook.title;
  const [book, setBook] = useState({});
  const [bookLoading, setBookLoading] = useState(true);
  const [bookLoadError, setBookLoadError] = useState('');
  const [authorDetails, setAuthorDetails] = useState(null);
  const readingStatusSnapshot = useSyncExternalStore(
    subscribeReadingProgress,
    () => getReadingStatusSnapshot(bookId),
    () => getReadingStatusSnapshot(bookId)
  );
  const readingHistory = readingStatusSnapshot.progress;
  const cartItem = cartItems.find(item => (item.book.id || item.book.title) === bookId);
  const cartQuantity = cartItem ? cartItem.quantity : 0;
  const isPurchased = orders.some(order =>
    String(order.status || '').toLowerCase() === 'confirmed' &&
    (order.items || []).some(item => {
      const purchasedBook = item.book || item;
      const purchasedBookId = String(
        purchasedBook.id ||
        purchasedBook.bookId ||
        purchasedBook._id ||
        purchasedBook.title ||
        ''
      );
      return purchasedBookId === String(bookId);
    })
  );
  const [hasSubscriptionReviewAccess, setHasSubscriptionReviewAccess] = useState(false);
  const [reviewAccessStatus, setReviewAccessStatus] = useState('checking');
  const hasReviewAccess = isPurchased || hasSubscriptionReviewAccess;
  const isSaved = isBookSaved(bookId);

  useFocusEffect(
    useCallback(() => {
      refreshOrders();
      let active = true;
      const checkSubscriptionReviewAccess = async () => {
        setReviewAccessStatus('checking');
        try {
          const token = await AsyncStorage.getItem('@bookbazar/auth-token');
          if (!token) {
            if (active) {
              setHasSubscriptionReviewAccess(false);
              setReviewAccessStatus('unavailable');
            }
            return;
          }
          const response = await getCustomerSubscription(token);
          const subscription = response?.data || response?.subscription || null;
          const expiresAt = subscription?.expiresAt ? new Date(subscription.expiresAt).getTime() : 0;
          const isActiveAndCurrent =
            String(subscription?.status || '').toLowerCase() === 'active' &&
            expiresAt > Date.now();
          if (active) {
            setHasSubscriptionReviewAccess(
              isActiveAndCurrent &&
              (Array.isArray(subscription?.bookIds) ? subscription.bookIds : [])
                .map(String)
                .includes(String(bookId))
            );
            setReviewAccessStatus('ready');
          }
        } catch (error) {
          console.warn('[ViewBook] Failed to check subscription review access.', error);
          if (active) {
            setHasSubscriptionReviewAccess(false);
            setReviewAccessStatus('unavailable');
          }
        }
      };
      checkSubscriptionReviewAccess();
      loadReadingProgress().catch(error => {
        console.warn('[ViewBook] Failed to load reading history.', error);
      });
      return () => {
        active = false;
      };
    }, [bookId, refreshOrders])
  );

  const [reviewsList, setReviewsList] = useState([]);
  const [isAllReviewsLoaded, setIsAllReviewsLoaded] = useState(false);
  const [isReviewModalVisible, setIsReviewModalVisible] = useState(false);
  const [newRating, setNewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewLoadError, setReviewLoadError] = useState('');
  const averageReviewRating = reviewsList.length
    ? reviewsList.reduce((total, review) => total + (Number(review.rating) || 0), 0) / reviewsList.length
    : Number(book.rating) || 0;

  useEffect(() => {
    let active = true;
    const loadBookReviews = async () => {
      setReviewLoadError('');
      try {
        const response = await getBookReviews(bookId);
        const receivedReviews = response?.data;
        if (!Array.isArray(receivedReviews)) {
          throw new Error('The server returned an invalid reviews response.');
        }
        const formattedReviews = receivedReviews.map(review => {
          const name = review.userName || 'BookBazar Reader';
          return {
            ...review,
            id: String(review.id || review._id),
            name,
            initials: name.split(/\s+/).map(part => part.charAt(0)).join('').toUpperCase().slice(0, 2) || 'BR',
            rating: Number(review.rating),
            comment: review.comment || '',
          };
        });
        if (active) setReviewsList(formattedReviews);
      } catch (error) {
        console.warn('[ViewBook] Failed to load book reviews.', error);
        if (active) setReviewLoadError('Reviews are temporarily unavailable. Please try again later.');
      }
    };
    loadBookReviews();
    return () => {
      active = false;
    };
  }, [bookId]);

  const handleToggleLoadReviews = () => {
    setIsAllReviewsLoaded(previous => !previous);
  };

  const handleSubmitReview = async () => {
    if (!hasReviewAccess || !newRating || !reviewComment.trim() || isSubmittingReview) return;
    setIsSubmittingReview(true);
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) {
        showAppAlert('Sign in required', 'Sign in with the account that purchased or subscribed to this book to leave a review.');
        return;
      }
      const response = await submitBookReview(token, {
        bookId: String(bookId),
        rating: newRating,
        comment: reviewComment.trim(),
      });
      const review = response?.data;
      if (!review?.id && !review?._id) {
        throw new Error('The server did not return the saved review.');
      }
      const name = review.userName || 'BookBazar Reader';
      const savedReview = {
        ...review,
        id: String(review.id || review._id),
        name,
        initials: name.split(/\s+/).map(part => part.charAt(0)).join('').toUpperCase().slice(0, 2) || 'BR',
        rating: Number(review.rating),
        comment: review.comment || '',
      };
      setReviewsList(previous => [
        savedReview,
        ...previous.filter(item => String(item.userId) !== String(savedReview.userId)),
      ]);
      setReviewComment('');
      setNewRating(0);
      setIsReviewModalVisible(false);
      showAppAlert('Review saved', 'Thank you for sharing your thoughts with other readers.');
    } catch (error) {
      showAppAlert('Unable to submit review', error.message || 'Please try again in a moment.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const getPriceDetails = rawPrice => {
    if (rawPrice === undefined || rawPrice === null || rawPrice === '') {
      return { rupeesPrice: null, originalPrice: null };
    }

    const str = String(rawPrice).trim();
    const num = parseFloat(str.replace(/[^0-9.]/g, ''));

    if (Number.isNaN(num)) {
      return { rupeesPrice: null, originalPrice: null };
    }

    return {
      rupeesPrice: `₹${Number.isInteger(num) ? num : num.toFixed(2)}`,
      originalPrice: book?.originalPrice || null,
    };
  };

  const { rupeesPrice, originalPrice } = getPriceDetails(book?.rupeesPrice || book?.price);
  const [viewCount, setViewCount] = useState(0);
  const [readingRequest, setReadingRequest] = useState(false);
  const readingRequestRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    setBookLoading(true);
    setBookLoadError('');
    setBook({});
    setAuthorDetails(null);

    const loadBookDetails = async () => {
      try {
        if (!bookId) {
          throw new Error('Book information is unavailable.');
        }

        const response = await getBookById(bookId);
        const bookDetails = response?.data;
        if (!bookDetails || bookDetails.approved !== true) {
          throw new Error('This book is not available.');
        }
        if (!isMounted) return;

        const normalizedBook = {
          ...bookDetails,
          id: String(bookDetails.id || bookDetails._id || bookId),
        };
        setBook(normalizedBook);
        setViewCount(Number(bookDetails.viewCount) || 0);
        setBookLoading(false);
        setAuthorDetails(null);

        if (bookDetails.authorId || bookDetails.author) {
          try {
            const authorResponse = bookDetails.authorId
              ? await getAuthorById(bookDetails.authorId).catch(() => getAuthorByName(bookDetails.author))
              : await getAuthorByName(bookDetails.author);
            if (isMounted) setAuthorDetails(authorResponse?.data || null);
          } catch (authorError) {
            console.warn('[ViewBook] Failed to load author details.', authorError);
          }
        }
      } catch (error) {
        console.warn('[ViewBook] Failed to load book details.', error);
        if (isMounted) setBookLoadError(error.message || 'Unable to load this book.');
      } finally {
        if (isMounted) setBookLoading(false);
      }
    };

    loadBookDetails();
    return () => { isMounted = false; };
  }, [bookId]);

  const handleStartReading = async () => {
    if (readingRequestRef.current) return;
    readingRequestRef.current = true;
    setReadingRequest(true);

    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) {
        showAppAlert('Sign in required', 'Please sign in to read this book.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign in', onPress: () => navigation.navigate('Login') },
        ]);
        return;
      }

      const { url, fileType, bookId: canonicalBookId } = await getBookReadUrl(bookId, token);
      if (!url) {
        throw new Error('The server did not return a temporary reading URL.');
      }
      const resolvedBookId = String(canonicalBookId || bookId);
      const progressBook = { ...book, id: resolvedBookId };
      try {
        await saveReadingProgress(progressBook, {
          progress: Number(readingHistory?.progress) || 0,
          ...(readingHistory?.page ? { page: readingHistory.page } : {}),
          ...(readingHistory?.totalPages ? { totalPages: readingHistory.totalPages } : {}),
          ...(readingHistory?.cfi ? { cfi: readingHistory.cfi } : {}),
          ...(readingHistory?.chapter ? { chapter: readingHistory.chapter } : {}),
          ...(readingHistory?.sectionCount ? { sectionCount: readingHistory.sectionCount } : {}),
          completed: Boolean(readingHistory?.completed),
        }, token);
      } catch (progressError) {
        console.warn('[ViewBook] Unable to synchronize reading history.', progressError);
      }

      recordBookView(bookId, token)
        .then(response => {
          const nextCount = Number(response?.viewCount ?? response?.data?.viewCount ?? viewCount ?? 0);
          if (!Number.isNaN(nextCount)) setViewCount(nextCount);
        })
        .catch(() => {});

      navigation.navigate('BookReader', { book: progressBook, signedUrl: url, fileType, bookId: resolvedBookId });
    } catch (error) {
      const status = error?.status || error?.response?.status;
      if (status === 401) {
        showAppAlert('Sign in required', 'Your session has expired. Please sign in again.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign in', onPress: () => navigation.navigate('Login') },
        ]);
      } else if (status === 403) {
        showAppAlert('Reading access required', "You don't have access to this book. Purchase the book or activate a subscription to start reading.");
      } else if (status === 404) {
        showAppAlert('Book unavailable', 'This book or its reading file could not be found.');
      } else {
        showAppAlert('Unable to start reading', error?.message || 'Please check your connection and try again.');
      }
    } finally {
      readingRequestRef.current = false;
      setReadingRequest(false);
    }
  };

  if (bookLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.detailsStateContainer]}>
        <ActivityIndicator size="large" color={PRIMARY_GREEN} />
        <Text style={styles.detailsStateText}>Loading book details...</Text>
      </SafeAreaView>
    );
  }

  if (bookLoadError) {
    return (
      <SafeAreaView style={[styles.container, styles.detailsStateContainer]}>
        <Text style={styles.detailsStateText}>{bookLoadError}</Text>
        <TouchableOpacity style={styles.viewProfileBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.viewProfileBtnText}>GO BACK</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}>
          <BackArrowIcon />
        </TouchableOpacity>
        <Text variant="bookTitle" style={styles.headerTitle} numberOfLines={1}>
          {book.title}
        </Text>
        <View style={styles.headerRightGroup}>
          <TouchableOpacity style={styles.headerBtn} activeOpacity={0.7}>
            <ShareIcon />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>

        {/* Hero Book Cover Display Container */}
        <View style={styles.heroShelfContainer}>
          <View style={styles.coverShadowWrapper}>
            {resolveBookCover(book.image) ? (
              <Image
                source={resolveBookCover(book.image)}
                style={styles.heroCoverImage}
                resizeMode="cover"
              />
            ) : null}
          </View>
          <View style={styles.viewCountBadge}>
            <EyeIcon />
            <Text style={styles.viewCountBadgeText}>{viewCount}</Text>
          </View>
        </View>

        {/* Title Section */}
        <View style={styles.titleSection}>
          <Text variant="bookTitle" style={styles.bookTitle}>{book.title}</Text>
          {book.author ? (
            <Text style={styles.bookAuthorUpper}>BY {book.author.toUpperCase()}</Text>
          ) : null}

          {/* 5-Star Rating Line */}
          <View style={styles.starRatingRow}>
            <View style={styles.starsGroup}>
              {[1, 2, 3, 4, 5].map(star => (
                <StarIcon key={star} filled={star <= Math.round(averageReviewRating)} />
              ))}
            </View>
            <Text style={styles.ratingReviewText}>
              {reviewsList.length
                ? `${averageReviewRating.toFixed(1)} (${reviewsList.length} ${reviewsList.length === 1 ? 'Review' : 'Reviews'})`
                : 'No reviews yet'}
            </Text>
          </View>
        </View>

        {/* 2 Compact Box Cards Side-by-Side (Pages & Language) */}
        <View style={styles.twoBoxesRow}>
          <View style={styles.infoBoxCard}>
            <PagesIcon />
            <Text style={styles.boxLabel}>Pages</Text>
            <Text style={styles.boxValueSerif}>{book.pages || '—'}</Text>
          </View>

          <View style={styles.infoBoxCard}>
            <GlobeIcon />
            <Text style={styles.boxLabel}>Language</Text>
            <Text style={styles.boxValueSerif}>{book.language || '—'}</Text>
          </View>
        </View>

        {/* Wide Full Width Genre & Badge Card */}
        <View style={styles.genreWideCard}>
          <View style={styles.genreLeftGroup}>
            <GenreShapeIcon />
            <View style={styles.genreTextWrapper}>
              <Text style={styles.genreSmallLabel}>Genre</Text>
              <Text style={styles.genreMainValue}>{book.genre || book.category || '—'}</Text>
            </View>
          </View>
        </View>

        {/* Primary Action Buttons */}
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            style={[styles.primaryReadBtn, readingRequest && styles.primaryReadBtnLoading]}
            activeOpacity={0.85}
            onPress={handleStartReading}
            disabled={readingRequest || readingStatusSnapshot.status === 'loading'}>
            {readingRequest || readingStatusSnapshot.status === 'loading'
              ? <ActivityIndicator size="small" color={COLORS.onPrimary} />
              : <BookOpenIcon />}
            <Text style={styles.primaryReadBtnText}>
              {readingRequest
                ? 'Loading...'
                : readingStatusSnapshot.status === 'loading'
                  ? 'Checking...'
                  : readingStatusSnapshot.status === 'completed'
                  ? 'Completed'
                  : readingStatusSnapshot.status === 'started'
                    ? 'Continue Reading'
                    : 'Start Reading'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondarySaveBtn, isSaved && styles.secondarySaveBtnActive]}
            onPress={() => toggleSaveBook(book)}
            activeOpacity={0.85}>
            <BookmarkIcon filled={isSaved} />
            <Text style={[styles.secondarySaveBtnText, isSaved && styles.secondarySaveBtnTextActive]}>
              {isSaved ? 'Saved' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Overview Description Section */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionTitle}>Overview</Text>
          </View>
          <Text style={styles.descriptionText}>
            {book.detailedDescription || book.description || book.shortDescription || 'No overview is available.'}
          </Text>
        </View>

        {/* Dark About the Author Card (Matching Design Image) */}
        <View style={styles.darkAuthorCard}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.darkAuthorCardTitle}>About the Author</Text>
          </View>
          
          <View style={styles.authorTopRow}>
            <View style={styles.authorAvatarCircle}>
              <Text style={styles.authorAvatarInitial}>
                {(authorDetails?.penName || book.author || '?').charAt(0)}
              </Text>
            </View>
            <View style={styles.authorMetaGroup}>
              <Text style={styles.darkAuthorName}>{authorDetails?.penName || authorDetails?.name || book.author}</Text>
              {authorDetails?.genre ? (
                <Text style={styles.darkAuthorSubtitle}>{authorDetails.genre.toUpperCase()}</Text>
              ) : null}
            </View>
          </View>

          {authorDetails?.bio ? (
            <Text style={styles.darkAuthorBioText}>{authorDetails.bio}</Text>
          ) : null}

          {authorDetails ? (
            <TouchableOpacity
              style={styles.viewProfileBtn}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('AuthorDetails', { author: authorDetails })}>
              <Text style={styles.viewProfileBtnText}>VIEW AUTHOR PROFILE</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Reader Reviews Section with App Green Accent */}
        <View style={styles.reviewsSectionContainer}>
          <View style={styles.reviewsHeaderRow}>
            <View style={styles.sectionTitleContainer}>
              <View style={styles.verticalGreenLine} />
              <Text variant="h3" style={styles.sectionTitle}>Reader Reviews</Text>
            </View>
            {hasReviewAccess && (
              <TouchableOpacity
                style={styles.writeReviewButton}
                activeOpacity={0.8}
                onPress={() => setIsReviewModalVisible(true)}>
                <Text style={styles.writeReviewText}>Rate this book</Text>
              </TouchableOpacity>
            )}
          </View>

          {!hasReviewAccess && (
            <View style={styles.reviewAccessCard}>
              <View style={styles.reviewAccessIcon}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M7 10V7a5 5 0 0110 0v3m-12 0h14v11H5V10zm7 4v3"
                    stroke={PRIMARY_GREEN}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
              <View style={styles.reviewAccessCopy}>
                <Text style={styles.reviewAccessTitle}>
                  {reviewAccessStatus === 'checking' ? 'Checking review access' : 'Verified readers only'}
                </Text>
                <Text style={styles.reviewAccessDescription}>
                  {reviewAccessStatus === 'checking'
                    ? 'Please wait while we check your book access.'
                    : 'Purchase this book or include it in your active subscription to rate and review it.'}
                </Text>
              </View>
            </View>
          )}

          {reviewLoadError ? (
            <Text style={styles.reviewLoadError}>{reviewLoadError}</Text>
          ) : null}

          {reviewsList.length === 0 && !reviewLoadError ? (
            <View style={styles.emptyReviewsCard}>
              <Text style={styles.emptyReviewsTitle}>Be the first to review this book</Text>
              <Text style={styles.emptyReviewsDescription}>
                Share your thoughts and help other readers find their next favorite.
              </Text>
            </View>
          ) : null}

          {(isAllReviewsLoaded ? reviewsList : reviewsList.slice(0, 2)).map((rev, index, shownReviews) => (
            <React.Fragment key={rev.id}>
              <View style={styles.reviewItemCard}>
                <View style={styles.reviewUserHeader}>
                  <View style={styles.reviewAvatarBadge}>
                    <Text style={styles.reviewAvatarText}>{rev.initials}</Text>
                  </View>
                  <Text style={styles.reviewUserName}>{rev.name}</Text>
                  <View style={styles.reviewStarsGroup}>
                    {[1, 2, 3, 4, 5].map(s => (
                      <StarIcon key={s} filled={s <= rev.rating} />
                    ))}
                  </View>
                </View>
                <Text style={styles.reviewCommentText}>{rev.comment}</Text>
              </View>
              {index < shownReviews.length - 1 && <View style={styles.reviewDivider} />}
            </React.Fragment>
          ))}

          {reviewsList.length > 2 && (
            <TouchableOpacity
              style={styles.loadAllReviewsBtn}
              activeOpacity={0.85}
              onPress={handleToggleLoadReviews}>
              <Text style={styles.loadAllReviewsBtnText}>
                {isAllReviewsLoaded ? 'SHOW LESS REVIEWS' : 'LOAD ALL REVIEWS'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

      </ScrollView>

      {/* Fixed Bottom Action Bar */}
      <View style={styles.fixedBottomBar}>
        <View style={styles.priceContainer}>
          <Text style={styles.currentPriceLabel}>CURRENT PRICE</Text>
          <View style={styles.priceRow}>
            <Text style={styles.currentPriceText}>{rupeesPrice || '—'}</Text>
            {originalPrice && (
              <Text style={styles.originalPriceText}>{originalPrice}</Text>
            )}
          </View>
        </View>

        {isPurchased ? (
          <View style={[styles.buyNowBtn, styles.purchasedBtn]}>
            <Text style={[styles.buyNowBtnText, styles.purchasedBtnText]}>Purchased</Text>
          </View>
        ) : cartQuantity > 0 ? (
          <View style={styles.quantityBtnContainer}>
            <TouchableOpacity
              style={styles.qtyActionBtn}
              activeOpacity={0.7}
              onPress={() => updateQuantity(bookId, -1)}>
              <Text style={styles.qtyActionBtnText}>-</Text>
            </TouchableOpacity>

            <Text style={styles.qtyNumberText}>{cartQuantity}</Text>

            <TouchableOpacity
              style={styles.qtyActionBtn}
              activeOpacity={0.7}
              onPress={() => updateQuantity(bookId, 1)}>
              <Text style={styles.qtyActionBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        ) : rupeesPrice ? (
          <TouchableOpacity
            style={styles.buyNowBtn}
            activeOpacity={0.85}
            onPress={() =>
              addToCart({ ...book, rupeesPrice })
            }>
            <Text style={styles.buyNowBtnText}>Buy Now</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Verified reader review form */}
      <Modal
        visible={isReviewModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsReviewModalVisible(false)}>
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setIsReviewModalVisible(false)}>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.reviewModalCard}
            onPress={e => e.stopPropagation()}>
            {/* Header */}
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalTitle}>Rate this book</Text>
                <Text style={styles.reviewModalSubtitle}>Your review helps fellow readers</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsReviewModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M18 6L6 18M6 6l12 12"
                    stroke={PRIMARY_GREEN}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </Svg>
              </TouchableOpacity>
            </View>

            {/* Rating Stars Picker */}
            <Text style={styles.inputLabel}>YOUR RATING</Text>
            <View style={styles.starPickerRow}>
              {[1, 2, 3, 4, 5].map(starIndex => (
                <TouchableOpacity
                  key={starIndex}
                  onPress={() => setNewRating(starIndex)}
                  activeOpacity={0.7}
                  style={styles.starPickerBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`${starIndex} star${starIndex === 1 ? '' : 's'}`}
                  accessibilityState={{ selected: newRating === starIndex }}>
                  <Svg
                    width={34}
                    height={34}
                    viewBox="0 0 24 24"
                    fill={starIndex <= newRating ? '#F5AE35' : 'none'}>
                    <Path
                      d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                      stroke={starIndex <= newRating ? '#F5AE35' : '#CBD5E1'}
                      strokeWidth={1.2}
                    />
                  </Svg>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.ratingPrompt}>
              {newRating ? ['','Poor','Fair','Good','Very good','Excellent'][newRating] : 'Tap a star to rate'}
            </Text>

            <View style={styles.verifiedReviewerBadge}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  stroke={PRIMARY_GREEN}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text style={styles.verifiedReviewerText}>Verified reader review</Text>
            </View>

            {/* Review Comment Input */}
            <Text style={styles.inputLabel}>YOUR REVIEW</Text>
            <TextInput
              style={[styles.textInputStyle, styles.multilineInput]}
              placeholder="What did you enjoy about this book?"
              placeholderTextColor="#94A3B8"
              value={reviewComment}
              onChangeText={setReviewComment}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            {/* Submit Button */}
            <TouchableOpacity
              style={[
                styles.submitReviewBtn,
                (!newRating || !reviewComment.trim() || isSubmittingReview) &&
                  styles.disabledSubmitBtn,
              ]}
              onPress={handleSubmitReview}
              disabled={!newRating || !reviewComment.trim() || isSubmittingReview}
              activeOpacity={0.85}>
              {isSubmittingReview
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.submitReviewBtnText}>Submit review</Text>}
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  detailsStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  detailsStateText: {
    color: COLORS.onSurface,
    fontSize: 15,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  reviewModalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    elevation: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  reviewModalSubtitle: {
    color: '#829085',
    fontSize: 11,
    marginTop: 4,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    marginTop: 4,
  },
  starPickerRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 3,
  },
  starPickerBtn: {
    padding: 1,
  },
  ratingPrompt: {
    color: '#7B897F',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 14,
  },
  verifiedReviewerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    marginBottom: 12,
  },
  verifiedReviewerText: {
    color: '#438D4A',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 6,
  },
  textInputStyle: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 14,
  },
  multilineInput: {
    height: 90,
    paddingTop: 10,
  },
  submitReviewBtn: {
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  disabledSubmitBtn: {
    opacity: 0.5,
  },
  submitReviewBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  fixedBottomBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  priceContainer: {
    justifyContent: 'center',
  },
  currentPriceLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  currentPriceText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  originalPriceText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  bottomButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  buyNowBtn: {
    backgroundColor: COLORS.libraryIvy,
    paddingHorizontal: 26,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: COLORS.libraryIvy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  buyNowBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  purchasedBtn: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#B7DDB4',
    elevation: 0,
    shadowOpacity: 0,
  },
  purchasedBtnText: {
    color: PRIMARY_GREEN,
  },
  quantityBtnContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    height: 44,
    minWidth: 120,
    justifyContent: 'space-between',
    elevation: 3,
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  qtyActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyActionBtnText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  qtyNumberText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    paddingHorizontal: 10,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceContainerHighest,
  },
  headerBtn: {
    padding: 4,
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: PRIMARY_GREEN,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
  },
  heroShelfContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 14,
    paddingVertical: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
  },
  coverShadowWrapper: {
    borderRadius: 6,
    elevation: 6,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  viewCountBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#DDE7D9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
  },
  viewCountBadgeText: {
    color: PRIMARY_GREEN,
    fontSize: 12,
    fontWeight: '800',
  },
  heroCoverImage: {
    width: 125,
    height: 185,
    borderRadius: 6,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  bookTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 4,
  },
  bookAuthorUpper: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  starRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  starsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingReviewText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  twoBoxesRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  infoBoxCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 2,
    fontWeight: '500',
  },
  boxValueSerif: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  genreWideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  genreLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  genreTextWrapper: {
    gap: 1,
  },
  genreSmallLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  genreMainValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  bestsellerBadge: {
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  bestsellerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  primaryReadBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.libraryIvy,
    height: 44,
    borderRadius: 10,
    elevation: 2,
  },
  primaryReadBtnLoading: {
    opacity: 0.7,
  },
  primaryReadBtnText: {
    color: COLORS.onPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  secondarySaveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  secondarySaveBtnActive: {
    backgroundColor: '#F0FDF4',
    borderColor: COLORS.libraryIvy,
  },
  secondarySaveBtnText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  secondarySaveBtnTextActive: {
    color: COLORS.libraryIvy,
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#041627',
  },
  sectionContainer: {
    marginBottom: 18,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.onSurface,
  },
  darkAuthorCard: {
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
  },
  darkAuthorCardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#041627',
  },
  authorTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  authorAvatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#DCE7F7',
    borderWidth: 2,
    borderColor: PRIMARY_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorAvatarInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: '#041627',
  },
  authorMetaGroup: {
    flex: 1,
    gap: 2,
  },
  darkAuthorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#041627',
  },
  darkAuthorSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: PRIMARY_GREEN,
    letterSpacing: 1,
  },
  darkAuthorBioText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#475569',
    marginBottom: 16,
  },
  viewProfileBtn: {
    borderWidth: 1.5,
    borderColor: PRIMARY_GREEN,
    borderRadius: 10,
    height: 40,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewProfileBtnText: {
    color: PRIMARY_GREEN,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  reviewsSectionContainer: {
    marginBottom: 24,
  },
  reviewsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  reviewsTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#041627',
  },
  writeReviewText: {
    fontSize: 13,
    fontWeight: '600',
    color: PRIMARY_GREEN,
  },
  writeReviewButton: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#EAF6EB',
    borderWidth: 1,
    borderColor: '#D8EED9',
  },
  reviewAccessCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  reviewAccessIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
    marginRight: 12,
  },
  reviewAccessCopy: {
    flex: 1,
  },
  reviewAccessTitle: {
    color: '#263128',
    fontSize: 13,
    fontWeight: '700',
  },
  reviewAccessDescription: {
    color: '#7F8B82',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  reviewLoadError: {
    color: '#B42318',
    fontSize: 12,
    lineHeight: 18,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEF3F2',
    marginBottom: 12,
  },
  emptyReviewsCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyReviewsTitle: {
    color: '#263128',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyReviewsDescription: {
    color: '#7F8B82',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 5,
  },
  reviewItemCard: {
    marginBottom: 12,
  },
  reviewUserHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  reviewAvatarBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewAvatarText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  reviewUserName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#041627',
    flex: 1,
  },
  reviewStarsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  reviewCommentText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#334155',
  },
  reviewDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 12,
  },
  loadAllReviewsBtn: {
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 10,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    elevation: 2,
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  loadAllReviewsBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
});

export default ViewBook;
