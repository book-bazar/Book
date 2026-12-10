import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getWishlist, addToWishlist, removeFromWishlist } from '../services/api';

const SAVED_STORAGE_KEY = '@bookbazar/saved_book_ids';
const SAVED_OBJECTS_STORAGE_KEY = '@bookbazar/saved_book_objects';
const SavedContext = createContext();

const getUserStorageKey = async baseKey => {
  try {
    const rawUser = await AsyncStorage.getItem('@bookbazar/user');
    const user = rawUser ? JSON.parse(rawUser) : null;
    const userId = user?.id || user?._id || user?.email;
    return `${baseKey}:${userId || 'guest'}`;
  } catch (_) {
    return `${baseKey}:guest`;
  }
};

export const SavedProvider = ({ children }) => {
  const [savedBookIds, setSavedBookIds] = useState([]);
  const [savedBooksObjects, setSavedBooksObjects] = useState([]);

  const persistSavedData = async (ids, books) => {
    try {
      const idsStorageKey = await getUserStorageKey(SAVED_STORAGE_KEY);
      const booksStorageKey = await getUserStorageKey(SAVED_OBJECTS_STORAGE_KEY);
      await AsyncStorage.setItem(idsStorageKey, JSON.stringify(ids));
      if (books) {
        await AsyncStorage.setItem(booksStorageKey, JSON.stringify(books));
      }
    } catch (err) {
      console.log('[SavedContext] Failed to persist saved data', err?.message || err);
    }
  };

  const syncWithServer = useCallback(async () => {
    setSavedBookIds([]);
    setSavedBooksObjects([]);
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token').catch(() => null);
      if (!token) return;

      const response = await getWishlist(token);
      const serverBookIds = response?.data?.bookIds || response?.bookIds || [];
      const serverBooks = response?.data?.books || response?.books || [];

      if (Array.isArray(serverBookIds)) {
        const cleanIds = serverBookIds.map(String);
        setSavedBookIds(cleanIds);
        if (Array.isArray(serverBooks)) {
          setSavedBooksObjects(serverBooks);
          await persistSavedData(cleanIds, serverBooks);
        } else {
          await persistSavedData(cleanIds, null);
        }
      }
    } catch (err) {
      console.log('[SavedContext] Failed to sync saved books with server', err?.message || err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadLocal = async () => {
      try {
        const idsStorageKey = await getUserStorageKey(SAVED_STORAGE_KEY);
        const booksStorageKey = await getUserStorageKey(SAVED_OBJECTS_STORAGE_KEY);
        const storedIds = await AsyncStorage.getItem(idsStorageKey);
        const storedBooks = await AsyncStorage.getItem(booksStorageKey);

        if (storedIds && isMounted) {
          const parsedIds = JSON.parse(storedIds);
          if (Array.isArray(parsedIds)) {
            setSavedBookIds(parsedIds.map(String));
          }
        }

        if (storedBooks && isMounted) {
          const parsedBooks = JSON.parse(storedBooks);
          if (Array.isArray(parsedBooks)) {
            setSavedBooksObjects(parsedBooks);
          }
        }
      } catch (_) {}

      if (isMounted) {
        await syncWithServer();
      }
    };

    loadLocal();
    return () => { isMounted = false; };
  }, [syncWithServer]);

  const toggleSaveBook = async (bookInput, bookDetails = null) => {
    if (!bookInput) return;

    const targetBook = typeof bookInput === 'object' ? bookInput : (bookDetails || {});
    const bookId = String(
      (typeof bookInput === 'string' ? bookInput : null) ||
      targetBook._id ||
      targetBook.id ||
      targetBook.bookId ||
      targetBook.title ||
      bookInput
    ).trim();

    if (!bookId) return;

    const isCurrentlySaved = savedBookIds.includes(bookId);
    const nextSavedIds = isCurrentlySaved
      ? savedBookIds.filter(id => id !== bookId)
      : [...savedBookIds, bookId];

    let nextSavedObjects = [...savedBooksObjects];
    if (isCurrentlySaved) {
      nextSavedObjects = nextSavedObjects.filter(b => String(b._id || b.id || b.bookId || b.title) !== bookId);
    } else {
      const exists = nextSavedObjects.some(b => String(b._id || b.id || b.bookId || b.title) === bookId);
      if (!exists) {
        nextSavedObjects.push({
          ...targetBook,
          id: bookId,
          bookId: bookId,
          title: String(targetBook.title || targetBook.name || 'Book'),
          author: String(targetBook.author || ''),
          rating: String(targetBook.rating || '4.8'),
          price: targetBook.price || targetBook.rupeesPrice || '₹499',
          rupeesPrice: String(targetBook.rupeesPrice || targetBook.price || '₹499'),
          image: targetBook.image || '',
        });
      }
    }

    setSavedBookIds(nextSavedIds);
    setSavedBooksObjects(nextSavedObjects);
    await persistSavedData(nextSavedIds, nextSavedObjects);

    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token').catch(() => null);
      if (!token) return;

      let response;
      if (isCurrentlySaved) {
        response = await removeFromWishlist(token, bookId);
      } else {
        const payload = {
          id: bookId,
          bookId,
          title: String(targetBook.title || targetBook.name || 'Book'),
          author: String(targetBook.author || ''),
          rating: String(targetBook.rating || '4.8'),
          price: targetBook.price || targetBook.rupeesPrice || '₹499',
          rupeesPrice: String(targetBook.rupeesPrice || targetBook.price || '₹499'),
          image: targetBook.image || '',
          category: String(targetBook.category || 'General'),
        };
        response = await addToWishlist(token, bookId, payload);
      }

      const serverBookIds = response?.data?.bookIds || response?.bookIds;
      const serverBooks = response?.data?.books || response?.books;
      const cleanIds = Array.isArray(serverBookIds) ? serverBookIds.map(String) : nextSavedIds;

      setSavedBookIds(cleanIds);
      if (Array.isArray(serverBooks)) {
        setSavedBooksObjects(serverBooks);
      }
      await persistSavedData(cleanIds, Array.isArray(serverBooks) ? serverBooks : nextSavedObjects);
    } catch (err) {
      console.log('[SavedContext] Server save toggle failed', err?.message || err);
    }
  };

  const isBookSaved = (bookInput) => {
    if (!bookInput) return false;
    if (typeof bookInput === 'object') {
      const altId = String(bookInput._id || bookInput.id || bookInput.bookId || bookInput.title || '').trim();
      return Boolean(altId && savedBookIds.includes(altId));
    }
    const str = String(bookInput).trim();
    return savedBookIds.includes(str);
  };

  return (
    <SavedContext.Provider
      value={{
        savedBookIds,
        savedBooksObjects,
        toggleSaveBook,
        isBookSaved,
        syncWithServer,
      }}>
      {children}
    </SavedContext.Provider>
  );
};

export const useSaved = () => useContext(SavedContext);
