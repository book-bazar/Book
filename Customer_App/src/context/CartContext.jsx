import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCart, addCartItem, updateCartItemQuantity, removeCartItem, clearCart as clearCartServer, getOrders as getOrdersServer } from '../services/api';

const CART_STORAGE_KEY = '@bookbazar/cart';
const CartContext = createContext();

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

export const parsePrice = (priceVal) => {
  if (priceVal === undefined || priceVal === null) return 499;
  if (typeof priceVal === 'number') return priceVal;
  const cleaned = String(priceVal).replace(/[^0-9.]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) || parsed === 0 ? 499 : parsed;
};

const normalizeCartResponse = (items = []) => {
  return items.map(item => {
    const book = item.book || item;
    const bookId = String(book.bookId || book.id || book._id || item.bookId || item.id || item.title || 'default_book');
    const amount = parsePrice(book.rupeesPrice || book.price || item.price || item.rupeesPrice || '₹499');

    return {
      id: item._id || item.id || bookId,
      book: {
        ...book,
        id: bookId,
        bookId: bookId,
        title: book.title || item.title || 'Book',
        author: book.author || item.author || '',
        image: book.image || item.image || '',
        rupeesPrice: book.rupeesPrice || item.rupeesPrice || `₹${amount.toFixed(2)}`,
        price: `₹${amount.toFixed(2)}`,
        purchaseType: book.purchaseType || item.purchaseType || 'ebook',
        deliveryType: book.deliveryType || item.deliveryType || 'digital',
      },
      quantity: Number(item.quantity || 1),
    };
  });
};

const normalizeOrdersResponse = (orderList = []) => {
  return orderList.map(ord => {
    const rawItems = ord.items || [];
    const formattedItems = rawItems.map(item => {
      const book = item.book || item;
      const amount = parsePrice(book.rupeesPrice || book.price || item.price || '₹499');
      return {
        book: {
          id: String(book.bookId || book.id || book._id || item.bookId || item.id || 'book'),
          title: book.title || item.title || 'Book',
          author: book.author || item.author || 'Author',
          price: `₹${amount.toFixed(2)}`,
          rupeesPrice: `₹${amount.toFixed(2)}`,
          image: book.image || item.image || null,
        },
        quantity: Number(item.quantity || 1),
      };
    });

    return {
      id: ord.id || ord.orderId || ord._id || `BK-${Date.now()}`,
      orderId: ord.orderId || ord.id || `BK-${Date.now()}`,
      date: ord.date || 'Today',
      time: ord.time || 'Digital delivery',
      status: ord.status || 'Confirmed',
      payment: ord.payment || 'UPI',
      total: Number(ord.total || 0),
      items: formattedItems,
    };
  });
};

const persistCartItems = async (items) => {
  try {
    const serialized = JSON.stringify(items);
    const storageKey = await getUserStorageKey(CART_STORAGE_KEY);
    await AsyncStorage.setItem(storageKey, serialized);
  } catch (error) {
    console.log('[CartContext] Failed to persist cart to storage', error?.message || error);
  }
};

const readPersistedCart = async () => {
  try {
    const storageKey = await getUserStorageKey(CART_STORAGE_KEY);
    const savedCart = await AsyncStorage.getItem(storageKey);
    if (!savedCart) return [];
    const parsed = JSON.parse(savedCart);
    return Array.isArray(parsed) ? normalizeCartResponse(parsed) : [];
  } catch (error) {
    console.log('[CartContext] Failed to read persisted cart', error?.message || error);
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCartVisible, setIsCartVisible] = useState(false);

  const refreshOrders = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token').catch(() => null);
      if (!token) {
        setOrders([]);
        return;
      }
      const response = await getOrdersServer(token);
      const serverOrders = response?.data || response?.orders || [];
      if (!Array.isArray(serverOrders)) {
        throw new Error('The server returned an invalid orders response.');
      }
      setOrders(normalizeOrdersResponse(serverOrders));
    } catch (error) {
      console.log('[CartContext] Failed to load orders from server', error?.message || error);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token').catch(() => null);
      if (!token) {
        const savedItems = await readPersistedCart();
        setCartItems(savedItems);
        setIsCartVisible(savedItems.length > 0);
        return;
      }

      const response = await getCart(token);
      const savedItems = response?.data?.items || response?.items || [];
      const normalized = normalizeCartResponse(savedItems);
      setCartItems(normalized);
      setIsCartVisible(normalized.length > 0);
      await persistCartItems(normalized);
      await refreshOrders();
    } catch (error) {
      console.log('[CartContext] Failed to load cart from server', error?.message || error);
      const savedItems = await readPersistedCart();
      setCartItems(savedItems);
      setIsCartVisible(savedItems.length > 0);
    }
  }, [refreshOrders]);

  const resetLocalCart = async () => {
    setCartItems([]);
    setOrders([]);
    setIsCartOpen(false);
    setIsCartVisible(false);
    await persistCartItems([]);
  };

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (book) => {
    if (!book) return;

    const digitalBook = {
      ...book,
      id: book.id || book.bookId || book._id || book.title,
      purchaseType: 'ebook',
      deliveryType: 'digital',
      rupeesPrice: book.rupeesPrice || book.price || '₹499',
      price: book.price || book.rupeesPrice || '₹499',
    };

    setCartItems(prevItems => {
      const bookId = String(digitalBook.id || digitalBook.bookId || digitalBook.title || 'default_book');
      const existingIndex = prevItems.findIndex(
        item => String(item.book.id || item.book.bookId || item.book.title) === bookId
      );

      let nextItems;
      if (existingIndex > -1) {
        const updated = [...prevItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        nextItems = updated;
      } else {
        nextItems = [...prevItems, { book: digitalBook, quantity: 1 }];
      }

      persistCartItems(nextItems);
      return nextItems;
    });

    setIsCartVisible(true);

    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token').catch(() => null);
      if (!token) return;

      const bookId = digitalBook.id || digitalBook.bookId || digitalBook._id || digitalBook.title;
      const title = digitalBook.title || digitalBook.name;
      if (!bookId || !title) {
        throw new Error('Book id and title are required to sync the cart');
      }

      const payload = {
        bookId: String(bookId),
        title: String(title),
        author: String(digitalBook.author || ''),
        quantity: 1,
        price: parsePrice(digitalBook.rupeesPrice || digitalBook.price),
        rupeesPrice: String(digitalBook.rupeesPrice || digitalBook.price || '₹499'),
        image: digitalBook.image,
        purchaseType: 'ebook',
        deliveryType: 'digital',
      };

      const response = await addCartItem(token, payload);
      const savedItems = response?.data?.items || response?.items || [];
      const normalized = normalizeCartResponse(savedItems);
      setCartItems(normalized);
      await persistCartItems(normalized);
    } catch (error) {
      console.log('[CartContext] Add to cart sync failed', error?.message || error);
    }
  };

  const removeFromCart = async (targetBookId) => {
    const bookIdStr = String(targetBookId);
    const nextItems = cartItems.filter(
      item => String(item.book.id || item.book.bookId || item.book.title) !== bookIdStr && String(item.id) !== bookIdStr
    );
    setCartItems(nextItems);
    setIsCartVisible(nextItems.length > 0);
    await persistCartItems(nextItems);

    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token').catch(() => null);
      if (!token) return;

      const itemToRemove = cartItems.find(
        item => String(item.book.id || item.book.bookId || item.book._id || item.book.title) === bookIdStr || String(item.id) === bookIdStr
      );
      const itemIdToSend = itemToRemove?.id || itemToRemove?.book?.id || itemToRemove?.book?._id || bookIdStr;

      const response = await removeCartItem(token, itemIdToSend);
      const savedItems = response?.data?.items || response?.items || [];
      const normalized = normalizeCartResponse(savedItems);
      setCartItems(normalized);
      await persistCartItems(normalized);
    } catch (error) {
      console.log('[CartContext] Remove cart item sync failed', error?.message || error);
    }
  };

  const updateQuantity = async (targetBookId, delta) => {
    const bookIdStr = String(targetBookId);
    const nextItems = cartItems
      .map(item => {
        const currentId = String(item.book.id || item.book.bookId || item.book._id || item.book.title);
        const cartId = String(item.id);
        if (currentId === bookIdStr || cartId === bookIdStr) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      })
      .filter(Boolean);

    setCartItems(nextItems);
    setIsCartVisible(nextItems.length > 0);
    await persistCartItems(nextItems);

    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token').catch(() => null);
      if (!token) return;

      const item = cartItems.find(
        entry => String(entry.book.id || entry.book.bookId || entry.book._id || entry.book.title) === bookIdStr || String(entry.id) === bookIdStr
      );
      if (!item) return;

      const itemIdToSend = item.id || item.book?.id || item.book?._id || bookIdStr;
      const nextQuantity = Math.max(0, Number(item.quantity || 1) + Number(delta || 0));

      if (nextQuantity <= 0) {
        const response = await removeCartItem(token, itemIdToSend);
        const savedItems = response?.data?.items || response?.items || [];
        const normalized = normalizeCartResponse(savedItems);
        setCartItems(normalized);
        await persistCartItems(normalized);
        return;
      }

      const response = await updateCartItemQuantity(token, itemIdToSend, nextQuantity);
      const savedItems = response?.data?.items || response?.items || [];
      const normalized = normalizeCartResponse(savedItems);
      setCartItems(normalized);
      await persistCartItems(normalized);
    } catch (error) {
      console.log('[CartContext] Update quantity sync failed', error?.message || error);
    }
  };

  const clearCart = async () => {
    setCartItems([]);
    setIsCartOpen(false);
    setIsCartVisible(false);
    await persistCartItems([]);

    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token').catch(() => null);
      if (!token) return;
      await clearCartServer(token);
    } catch (error) {
      console.log('[CartContext] Clear cart sync failed', error?.message || error);
    }
  };

  const addOrder = order => {
    const formatted = normalizeOrdersResponse([order])[0] || { ...order, id: `BK-${Date.now()}` };
    setOrders(prevOrders => [formatted, ...prevOrders]);
  };

  const isBookInCart = (bookId) => {
    const bIdStr = String(bookId);
    return cartItems.some(
      item => String(item.book.id || item.book.bookId || item.book.title) === bIdStr || String(item.id) === bIdStr
    );
  };

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const totalPrice = cartItems.reduce((sum, item) => {
    const p = parsePrice(item.book.rupeesPrice || item.book.price);
    return sum + p * item.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        orders,
        isCartOpen,
        setIsCartOpen,
        isCartVisible,
        setIsCartVisible,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        refreshCart,
        refreshOrders,
        resetLocalCart,
        addOrder,
        isBookInCart,
        totalCount,
        totalPrice,
      }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
