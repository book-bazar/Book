import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import BottomTabBar from '../../components/BottomTabBar';
import { useCart, parsePrice } from '../../context/CartContext';
import { useSaved } from '../../context/SavedContext';
import { useStatusBar } from '../../hooks/useStatusBar';
import { ALL_BOOKS_DATA } from './BookScreen';

const PRIMARY_GREEN = '#54AE44';

const CartIcon = ({ color = '#64748B', size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 4h2l2 11h10l3-8H6M9 20a1.5 1.5 0 1 0 0 .01M18 20a1.5 1.5 0 1 0 0 .01"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ShoppingBagIcon = ({ color = '#64748B', size = 22, strokeWidth = 1.8 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 9.5V7.5A5 5 0 0 1 12 2.5A5 5 0 0 1 17 7.5V9.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M5.5 9.5H18.5L17.3 20.5H6.7L5.5 9.5Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const BookmarkIcon = ({ filled = false, color = '#64748B', size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? PRIMARY_GREEN : 'none'}>
    <Path
      d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
      stroke={filled ? PRIMARY_GREEN : color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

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

const MyShoppingScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [activeSection, setActiveSection] = useState('cart');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const { cartItems, totalPrice, updateQuantity, orders } = useCart();
  const { savedBooksObjects, toggleSaveBook, isBookSaved } = useSaved();

  const savedBooks = useMemo(() => {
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
    return allSavedPool;
  }, [savedBooksObjects, isBookSaved]);

  const filteredSavedBooks = useMemo(
    () =>
      savedBooks.filter(
        book =>
          (book.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (book.author || '').toLowerCase().includes(searchQuery.toLowerCase())
      ),
    [savedBooks, searchQuery]
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeLabel}>YOUR BOOK JOURNEY</Text>
          <ScreenHeaderTitle style={styles.headerTitle}>My Shelf</ScreenHeaderTitle>
        </View>
      </View>

      <View style={styles.sectionSwitcher}>
        <TouchableOpacity
          style={[styles.switchOption, activeSection === 'cart' && styles.switchOptionActive]}
          onPress={() => setActiveSection('cart')}
          activeOpacity={0.85}>
          <CartIcon color={activeSection === 'cart' ? PRIMARY_GREEN : '#64748B'} size={16} />
          <Text style={[styles.switchOptionText, activeSection === 'cart' && styles.switchOptionTextActive]}>Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switchOption, activeSection === 'saved' && styles.switchOptionActive]}
          onPress={() => setActiveSection('saved')}
          activeOpacity={0.85}>
          <BookmarkIcon filled={activeSection === 'saved'} color={activeSection === 'saved' ? PRIMARY_GREEN : '#64748B'} size={16} />
          <Text style={[styles.switchOptionText, activeSection === 'saved' && styles.switchOptionTextActive]}>Saved</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {activeSection === 'cart' ? (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleContainer}>
                <View style={styles.verticalGreenLine} />
                <Text variant="h3" style={styles.homeSectionTitle}>My Items</Text>
              </View>
            </View>

            {cartItems.length === 0 ? (
              <View style={styles.emptyContainerCentered}>
                <Text style={styles.emptyTitle}>Your cart is empty.</Text>
                <TouchableOpacity style={styles.emptyActionButton} onPress={() => navigation.navigate('Home')} activeOpacity={0.9}>
                  <Text style={styles.emptyActionText}>Browse books</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {cartItems.map(item => {
                  const id = item.book.id || item.book.title;
                  const price = parsePrice(item.book.rupeesPrice || item.book.price);

                  return (
                    <View key={id} style={styles.itemCard}>
                      <Image source={item.book.image} style={styles.coverImage} />
                      <View style={styles.itemInfo}>
                        <Text variant="bookTitle" style={styles.itemTitle}>{item.book.title}</Text>
                        <Text style={styles.authorText}>{item.book.author || 'Book Bazar'}</Text>
                        <Text style={styles.priceText}>₹{price.toFixed(2)}</Text>
                      </View>
                      <View style={styles.quantityPill}>
                        <TouchableOpacity onPress={() => updateQuantity(id, -1)} style={styles.qtyBtn}>
                          <Text style={styles.qtyBtnText}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.qtyNumber}>{item.quantity}</Text>
                        <TouchableOpacity onPress={() => updateQuantity(id, 1)} style={styles.qtyBtn}>
                          <Text style={styles.qtyBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}

                <View style={styles.summaryCard}>
                  <View style={styles.row}>
                    <Text style={styles.summaryLabel}>Subtotal</Text>
                    <Text style={styles.summaryValue}>₹{totalPrice.toFixed(2)}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.summaryLabel}>Delivery</Text>
                    <Text style={styles.summaryValue}>₹10.00</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.row}>
                    <Text style={styles.totalLabel}>Total Payment</Text>
                    <Text style={styles.totalValue}>₹{(totalPrice + 10).toFixed(2)}</Text>
                  </View>
                </View>

                <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('ConfirmOrder')} activeOpacity={0.9}>
                  <Text style={styles.primaryButtonText}>Checkout</Text>
                </TouchableOpacity>
              </>
            )}

            <View style={[styles.sectionHeader, styles.secondarySectionHeader]}>
              <View style={styles.sectionTitleContainer}>
                <View style={styles.verticalGreenLine} />
                <Text variant="h3" style={styles.homeSectionTitle}>My Orders</Text>
              </View>
            </View>

            {orders.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>There are no orders yet.</Text>
                <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('Home')} activeOpacity={0.9}>
                  <Text style={styles.primaryButtonText}>Browse books</Text>
                </TouchableOpacity>
              </View>
            ) : (
              orders.map(order => (
                <TouchableOpacity
                  key={order.id}
                  style={styles.orderCard}
                  onPress={() => setSelectedOrder(order)}
                  activeOpacity={0.85}>
                  <View style={styles.orderHeader}>
                    <Text style={styles.orderId}>{order.id}</Text>
                    <View style={styles.orderStatusPill}>
                      <Text style={styles.orderStatusText}>{order.status || 'Confirmed'}</Text>
                    </View>
                  </View>

                  {order.items.map(item => (
                    <View key={`${order.id}-${item.book.id || item.book.title}`} style={styles.orderLineItem}>
                      <Text style={styles.orderItemText}>• <Text variant="bookTitle" style={styles.orderItemText}>{item.book.title}</Text> x{item.quantity}</Text>
                      <Text style={styles.orderPriceText}>₹{parsePrice(item.book.rupeesPrice || item.book.price).toFixed(2)}</Text>
                    </View>
                  ))}

                  <View style={styles.orderFooter}>
                    <Text style={styles.summaryLabel}>Total Paid</Text>
                    <Text style={styles.totalValue}>₹{(order.total || 0).toFixed(2)}</Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleContainer}>
                <View style={styles.verticalGreenLine} />
                <Text variant="h3" style={styles.homeSectionTitle}>Saved</Text>
              </View>
            </View>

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
                <TouchableOpacity style={styles.clearBtn} onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                  <ClearIcon />
                </TouchableOpacity>
              )}
            </View>

            {savedBooks.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconBg}>
                  <BookmarkIcon filled color={PRIMARY_GREEN} size={26} />
                </View>
                <Text style={styles.emptyTitle}>No Saved Books Yet</Text>
                <Text style={styles.emptySub}>Tap the bookmark icon on any book to save it here.</Text>
                <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('Home')} activeOpacity={0.9}>
                  <Text style={styles.primaryButtonText}>Explore Books</Text>
                </TouchableOpacity>
              </View>
            ) : filteredSavedBooks.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>No books match your search.</Text>
              </View>
            ) : (
              <View style={styles.gridContainer}>
                {filteredSavedBooks.map(book => (
                  <TouchableOpacity
                    key={book.id}
                    style={styles.bookCard}
                    onPress={() => navigation.navigate('ViewBook', { book })}
                    activeOpacity={0.85}>
                    <View style={styles.imageWrapper}>
                      <Image source={book.image} style={styles.bookCover} resizeMode="cover" />
                      <TouchableOpacity style={styles.bookmarkBtn} onPress={() => toggleSaveBook(book)} activeOpacity={0.8}>
                        <BookmarkIcon filled color={PRIMARY_GREEN} size={16} />
                      </TouchableOpacity>
                    </View>
                    <Text variant="bookTitle" style={styles.bookTitle} numberOfLines={1}>{book.title}</Text>
                    <Text style={styles.bookAuthor} numberOfLines={1}>{book.author}</Text>
                    <View style={styles.ratingRow}>
                      <StarIcon />
                      <Text style={styles.ratingText}>{book.rating}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {selectedOrder && (
        <View style={styles.overlay}>
          <View style={styles.detailsSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Order Details</Text>
              <TouchableOpacity onPress={() => setSelectedOrder(null)} style={styles.closeBtn} activeOpacity={0.8}>
                <Text style={styles.closeBtnText}>×</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.sheetScroll}
              contentContainerStyle={styles.sheetContent}
              showsVerticalScrollIndicator={false}
              bounces={false}>
              <Text style={styles.modalOrderId}>{selectedOrder.id}</Text>
              <Text style={styles.modalMeta}>{selectedOrder.date || 'Today'} • {selectedOrder.time || 'Digital delivery'}</Text>

              <View style={styles.detailGrid}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <Text style={styles.detailValueGreen}>{selectedOrder.status || 'Confirmed'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Payment</Text>
                  <Text style={styles.detailValue}>{selectedOrder.payment || 'UPI'}</Text>
                </View>
              </View>

              <Text variant="h3" style={styles.sectionHeading}>Items</Text>
              {selectedOrder.items.map(item => (
                <View key={`${selectedOrder.id}-${item.book.id || item.book.title}`} style={styles.detailItemRow}>
                  <View style={styles.detailItemTextWrap}>
                    <Text variant="bookTitle" style={styles.detailItemTitle}>{item.book.title}</Text>
                    <Text style={styles.detailItemMeta}>Qty: {item.quantity}</Text>
                  </View>
                  <Text style={styles.detailItemPrice}>₹{parsePrice(item.book.rupeesPrice || item.book.price).toFixed(2)}</Text>
                </View>
              ))}

              <View style={styles.detailSummaryBox}>
                <View style={styles.row}>
                  <Text style={styles.summaryLabel}>Subtotal</Text>
                  <Text style={styles.summaryValue}>₹{(selectedOrder.total || 0).toFixed(2)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.summaryLabel}>Delivery</Text>
                  <Text style={styles.summaryValue}>₹0.00</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.row}>
                  <Text style={styles.totalLabel}>Total Paid</Text>
                  <Text style={styles.totalValue}>₹{(selectedOrder.total || 0).toFixed(2)}</Text>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity style={styles.primaryButton} onPress={() => setSelectedOrder(null)} activeOpacity={0.9}>
              <Text style={styles.primaryButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <BottomTabBar activeTab="MyShopping" navigation={navigation} />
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
  headerTitle: { flexShrink: 1 },
  welcomeLabel: {
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: '700',
    color: PRIMARY_GREEN,
    marginBottom: 3,
  },
  sectionSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#F6F9F4',
    marginHorizontal: 20,
    marginTop: 8,
    borderRadius: 18,
    padding: 6,
    borderWidth: 1,
    borderColor: '#E7F0E3',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  switchOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 7,
    backgroundColor: 'transparent',
  },
  switchOptionActive: {
    backgroundColor: '#E3F5DE',
    borderWidth: 1,
    borderColor: '#CFECC8',
    shadowColor: '#54AE44',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  switchOptionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#64748B',
  },
  switchOptionTextActive: {
    color: PRIMARY_GREEN,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 100,
  },
  sectionHeader: {
    marginBottom: 14,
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
  homeSectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  secondarySectionHeader: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 14,
    letterSpacing: -0.4,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  coverImage: {
    width: 68,
    height: 92,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  authorText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '700',
    color: PRIMARY_GREEN,
    marginTop: 8,
  },
  quantityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 8,
  },
  qtyBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  qtyBtnText: {
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '700',
  },
  qtyNumber: {
    minWidth: 18,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'flex-end',
    zIndex: 20,
  },
  detailsSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
    maxHeight: '80%',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 10,
  },
  sheetScroll: {
    flexGrow: 0,
    maxHeight: '100%',
  },
  sheetContent: {
    paddingBottom: 12,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#D9E0EA',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: '#F8FAFC',
  },
  closeBtnText: {
    fontSize: 22,
    lineHeight: 22,
    color: '#334155',
    fontWeight: '700',
  },
  modalOrderId: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  modalMeta: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
  },
  detailGrid: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 18,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  detailLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  detailValueGreen: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
  },
  detailItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
  },
  detailItemTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  detailItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  detailItemMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  detailItemPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  detailSummaryBox: {
    marginTop: 16,
    backgroundColor: '#F7FFF7',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D9F3DA',
    padding: 14,
    marginBottom: 18,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  orderId: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  orderStatusPill: {
    backgroundColor: '#E7F7E6',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  orderStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  orderLineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  orderItemText: {
    fontSize: 12,
    color: '#334155',
    flex: 1,
  },
  orderPriceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  summaryCard: {
    backgroundColor: '#F7FFF7',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D9F3DA',
    marginTop: 12,
    marginBottom: 18,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
  primaryButton: {
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#54AE44',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyActionButton: {
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 12,
    minWidth: 150,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    shadowColor: '#54AE44',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 34,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  emptyContainerCentered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
    minHeight: 200,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 18,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 18,
  },
  emptyIconBg: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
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
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 14,
  },
  bookCard: {
    width: '47.5%',
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 10,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  imageWrapper: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
  },
  bookCover: {
    width: '100%',
    height: 210,
    borderRadius: 16,
  },
  bookmarkBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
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
    marginTop: 6,
    gap: 5,
  },
  ratingText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default MyShoppingScreen;
