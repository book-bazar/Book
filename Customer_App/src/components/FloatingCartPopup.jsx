import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Image,
  Animated
} from 'react-native';
import { AppText as Text } from './AppText';
import Svg, { Path } from 'react-native-svg';
import { useCart, parsePrice } from '../context/CartContext';
import { navigationRef } from '../navigation/AppNavigator';
import { NativeModules } from 'react-native';

const PRIMARY_GREEN = '#54AE44';

const CartIcon = ({ color = '#FFFFFF', size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H19M17 21a2 2 0 100-4 2 2 0 000 4zm-10 0a2 2 0 100-4 2 2 0 000 4z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CloseIcon = ({ color = '#64748B', size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 6L6 18M6 6l12 12"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const TrashIcon = ({ color = '#EF4444', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ArrowRightIcon = ({ color = '#FFFFFF', size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 12h14M12 5l7 7-7 7"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CheckCircleIcon = ({ color = PRIMARY_GREEN, size = 64 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 11.08V12a10 10 0 11-5.93-9.14"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M22 4L12 14.01l-3-3"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const FloatingCartPopup = () => {
  const [currentRoute, setCurrentRoute] = useState(null);
  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    isCartVisible,
    setIsCartVisible,
    removeFromCart,
    updateQuantity,
    clearCart,
    totalCount,
    totalPrice,
    orders,
    addToCart,
  } = useCart();

  const [activeTab, setActiveTab] = useState('items');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderSuccessModal, setOrderSuccessModal] = useState(false);

  useEffect(() => {
    const updateRoute = () => {
      if (navigationRef.isReady()) {
        const route = navigationRef.getCurrentRoute();
        setCurrentRoute(route?.name);
      }
    };

    updateRoute();
    const unsubscribe = navigationRef.addListener('state', updateRoute);
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const tabBarRoutes = ['Home', 'Book', 'Community', 'Library', 'MyShopping', 'Saved', 'Authors'];
  const hasBottomTabBar = tabBarRoutes.includes(currentRoute);
  const hasBookPurchaseBar = currentRoute === 'ViewBook';

  const hiddenRoutes = [
    'Splash',
    'Tutorial',
    'Login',
    'Signup',
    'EmailVerification',
    'RegistrationPhone',
    'PhoneVerification',
    'RegistrationSuccess',
    'ResetPassword',
    'ResetEmail',
    'ResetPhone',
    'ResetEmailCode',
    'ResetPhoneCode',
    'NewPassword',
    'PasswordChanged',
    'Otp',
    'Subscription',
    'Cart',
    'ConfirmOrder',
    'BookReader',
  ];

  if (cartItems.length === 0 || !isCartVisible || !currentRoute || hiddenRoutes.includes(currentRoute)) {
    return null;
  }

  const handleCheckout = () => {
    setIsCartOpen(false);
    if (navigationRef.isReady()) {
      navigationRef.navigate('ConfirmOrder');
    }
  };

  const handleOpenFullCart = () => {
    setIsCartOpen(false);
    if (navigationRef.isReady()) {
      navigationRef.navigate('Cart');
    }
  };

  const handleFinishOrder = () => {
    setOrderSuccessModal(false);
    clearCart();
  };

  const defaultCover = require('../../assets/Books/Book1.jpg');

  return (
    <>
      {/* Collapsed Floating Cart Bar */}
      {!isCartOpen && (
        <View
          style={[
            styles.floatingContainer,
            { bottom: hasBookPurchaseBar || hasBottomTabBar ? 85 : 20 },
          ]}>
          <TouchableOpacity
            style={styles.floatingBar}
            activeOpacity={0.9}
            onPress={() => setIsCartOpen(true)}>
            {/* Left side: Icon & badge */}
            <View style={styles.leftSection}>
              <View style={styles.iconCircle}>
                <CartIcon color="#FFFFFF" size={20} />
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{totalCount}</Text>
                </View>
              </View>
              <View style={styles.textColumn}>
                <Text style={styles.cartTitle}>
                  {totalCount} {totalCount === 1 ? 'Book' : 'Books'} in Cart
                </Text>
                <Text style={styles.cartPrice}>₹{totalPrice.toFixed(2)}</Text>
              </View>
            </View>

            {/* Right side: View Cart Button */}
            <View style={styles.rightSection}>
              <TouchableOpacity
                style={styles.clearCartIconBtn}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Delete all books from cart"
                onPress={clearCart}>
                <TrashIcon color="#EF4444" size={18} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.viewCartBtn}
                activeOpacity={0.8}
                onPress={() => setIsCartOpen(true)}>
                <Text style={styles.viewCartBtnText}>View Cart</Text>
                <ArrowRightIcon color="#FFFFFF" size={14} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Expanded Modal Bottom Sheet */}
      <Modal
        visible={isCartOpen}
        transparent
        hardwareAccelerated={true}
        statusBarTranslucent={true}
        animationType="slide"
        onRequestClose={() => setIsCartOpen(false)}>
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setIsCartOpen(false)}>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.sheetContainer}
            onPress={e => e.stopPropagation()}>
            {/* Drag handle */}
            <View style={styles.dragHandle} />

            {/* Sheet Content: Order Details or Cart/Orders Tabs */}
            {selectedOrder ? (
              <>
                {/* Order Details Sub-Header */}
                <View style={styles.sheetHeader}>
                  <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                    onPress={() => setSelectedOrder(null)}>
                    <Text style={{ fontSize: 16, color: PRIMARY_GREEN, fontWeight: '800' }}>‹</Text>
                    <Text style={{ fontSize: 13, color: PRIMARY_GREEN, fontWeight: '800' }}>Back to Orders</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.closeSheetBtn}
                    onPress={() => setSelectedOrder(null)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <CloseIcon color="#64748B" size={18} />
                  </TouchableOpacity>
                </View>

                {/* Order Details Body */}
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 }}>
                  {/* Order ID & Subdate Header */}
                  <View style={styles.modalHeaderRow}>
                    <View>
                      <View style={styles.orderIdBadge}>
                        <Text style={styles.orderIdBadgeText}>{selectedOrder.id}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Payment Method Card */}
                  <View style={styles.detailSectionCard}>
                    <Text variant="h3" style={styles.sectionHeadingText}>💳 Payment Method</Text>
                    <View style={styles.paymentBoxRow}>
                      <Text style={styles.paymentMethodName}>
                        {selectedOrder.payment || 'Cash on Delivery'}
                      </Text>
                      <Text style={styles.paymentStatusBadge}>
                        {selectedOrder.payment === 'Cash on Delivery' ? 'Pay on Delivery' : 'Paid'}
                      </Text>
                    </View>
                  </View>

                  {/* Ordered Books Items List */}
                  <View style={styles.detailSectionCard}>
                    <Text variant="h3" style={styles.sectionHeadingText}>📚 Ordered Items ({selectedOrder.items?.length || 0})</Text>
                    {selectedOrder.items?.map((item, index) => {
                      const bookTitle = item.book?.title || 'Book Title';
                      const bookAuthor = item.book?.author || 'Book Author';
                      const bookImage = item.book?.image;
                      const rawPrice = parsePrice(item.book?.rupeesPrice || item.book?.price);
                      const bookPrice = `₹${rawPrice.toFixed(2)}`;

                      return (
                        <View key={index} style={styles.orderedItemRow}>
                          {bookImage && (
                            <Image source={typeof bookImage === 'string' ? { uri: bookImage } : bookImage} style={styles.orderedBookThumb} resizeMode="cover" />
                          )}
                          <View style={styles.orderedItemInfo}>
                            <Text variant="bookTitle" style={styles.orderedBookTitle}>{bookTitle}</Text>
                            <Text style={styles.orderedBookAuthor}>{bookAuthor}</Text>
                            <Text style={styles.orderedBookPrice}>{bookPrice}</Text>
                          </View>
                          <View style={styles.qtyBadge}>
                            <Text style={styles.qtyBadgeText}>x{item.quantity}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>

                  {/* Total Payment Summary */}
                  <View style={styles.summaryCardDetail}>
                    <View style={styles.summaryDetailRow}>
                      <Text style={styles.summaryDetailLabel}>Subtotal</Text>
                      <Text style={styles.summaryDetailValue}>
                        ₹{(selectedOrder.total - 10 > 0 ? selectedOrder.total - 10 : selectedOrder.total).toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.summaryDetailRow}>
                      <Text style={styles.summaryDetailLabel}>Delivery Fee</Text>
                      <Text style={styles.summaryDetailValue}>₹10.00</Text>
                    </View>
                    <View style={styles.detailDivider} />
                    <View style={styles.summaryDetailRow}>
                      <Text style={styles.totalDetailLabel}>Total Paid</Text>
                      <Text style={styles.totalDetailValue}>₹{selectedOrder.total ? selectedOrder.total.toFixed(2) : '1030.49'}</Text>
                    </View>
                  </View>

                  {/* Action Buttons */}
                  <TouchableOpacity
                    style={styles.reorderBtn}
                    onPress={() => {
                      selectedOrder.items?.forEach(item => addToCart(item.book));
                      setSelectedOrder(null);
                      setActiveTab('items');
                    }}>
                    <Text style={styles.reorderBtnText}>Reorder Items →</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.closeDetailBtn}
                    onPress={() => setSelectedOrder(null)}>
                    <Text style={styles.closeDetailBtnText}>Back to Orders</Text>
                  </TouchableOpacity>
                </ScrollView>
              </>
            ) : (
              <>
                {/* Sheet Header */}
                <View style={styles.sheetHeader}>
                  <View style={styles.sheetHeaderLeft}>
                    <View style={styles.sheetCartIconBg}>
                      <CartIcon color={PRIMARY_GREEN} size={20} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sheetTitle} numberOfLines={1}>Your Cart</Text>
                      <Text style={styles.sheetSubtitle}>{totalCount} items added</Text>
                    </View>
                  </View>

                  <View style={styles.sheetHeaderRight}>
                    <TouchableOpacity style={styles.fullCartBtn} onPress={handleOpenFullCart}>
                      <Text style={styles.fullCartBtnText}>Full Cart</Text>
                    </TouchableOpacity>
                    {cartItems.length > 0 && (
                      <TouchableOpacity style={styles.clearBtn} onPress={clearCart}>
                        <Text style={styles.clearBtnText}>Clear All</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.closeSheetBtn}
                      onPress={() => {
                        setIsCartOpen(false);
                        setSelectedOrder(null);
                      }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <CloseIcon color="#64748B" size={18} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Sheet Tabs */}
                <View style={styles.sheetTabsRow}>
                  <TouchableOpacity
                    style={[styles.sheetTabItem, activeTab === 'items' && styles.sheetTabItemActive]}
                    onPress={() => setActiveTab('items')}>
                    <Text style={[styles.sheetTabText, activeTab === 'items' && styles.sheetTabTextActive]}>Items Added</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.sheetTabItem, activeTab === 'orders' && styles.sheetTabItemActive]}
                    onPress={() => setActiveTab('orders')}>
                    <Text style={[styles.sheetTabText, activeTab === 'orders' && styles.sheetTabTextActive]}>
                      My Orders ({orders.length})
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Body Content */}
                {activeTab === 'items' ? (
                  <>
                    <ScrollView
                      style={styles.itemsScrollView}
                      contentContainerStyle={styles.itemsListContent}
                      showsVerticalScrollIndicator={false}>
                      {cartItems.map(item => {
                        const bookId = item.book.id || item.book.title;
                        const bookPrice = parsePrice(item.book.rupeesPrice || item.book.price);
                        const bookCover = item.book.image || defaultCover;

                        return (
                          <View key={bookId} style={styles.cartItemRow}>
                            <Image
                              source={typeof bookCover === 'string' ? { uri: bookCover } : bookCover}
                              style={styles.bookThumbnail}
                              resizeMode="cover"
                            />

                            <View style={styles.itemDetails}>
                              <Text variant="bookTitle" style={styles.itemTitle} numberOfLines={1}>
                                {item.book.title}
                              </Text>
                              <Text style={styles.itemAuthor} numberOfLines={1}>
                                by {item.book.author || 'Author'}
                              </Text>
                              <Text style={styles.itemPrice}>
                                ₹{(bookPrice * item.quantity).toFixed(2)}
                              </Text>
                            </View>

                            {/* Quantity Controls & Remove */}
                            <View style={styles.itemActions}>
                              <TouchableOpacity
                                style={styles.trashBtn}
                                onPress={() => removeFromCart(bookId)}>
                                <TrashIcon color="#EF4444" size={16} />
                              </TouchableOpacity>

                              <View style={styles.qtyControlRow}>
                                <TouchableOpacity
                                  style={styles.qtyBtn}
                                  onPress={() => updateQuantity(bookId, -1)}>
                                  <Text style={styles.qtyBtnText}>-</Text>
                                </TouchableOpacity>
                                <Text style={styles.qtyValue}>{item.quantity}</Text>
                                <TouchableOpacity
                                  style={styles.qtyBtn}
                                  onPress={() => updateQuantity(bookId, 1)}>
                                  <Text style={styles.qtyBtnText}>+</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </ScrollView>

                    {/* Bottom Summary & Checkout */}
                    <View style={styles.sheetFooter}>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Total Amount</Text>
                        <Text style={styles.summaryValue}>
                          ₹{totalPrice.toFixed(2)}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={styles.checkoutBtn}
                        activeOpacity={0.85}
                        onPress={handleCheckout}>
                        <Text style={styles.checkoutBtnText}>Checkout Now</Text>
                        <ArrowRightIcon color="#FFFFFF" size={18} />
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <ScrollView
                    style={styles.itemsScrollView}
                    contentContainerStyle={styles.itemsListContent}
                    showsVerticalScrollIndicator={false}>
                    {orders.length === 0 ? (
                      <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                        <Text style={{ fontSize: 13, color: '#94A3B8' }}>No past orders found</Text>
                      </View>
                    ) : (
                      orders.map(order => (
                        <TouchableOpacity
                          key={order.id}
                          style={styles.floatingOrderCard}
                          onPress={() => setSelectedOrder(order)}
                          activeOpacity={0.88}>
                          <View style={styles.floatingOrderHeader}>
                            <Text style={styles.floatingOrderId}>{order.id}</Text>
                            <View style={styles.statusGreenBadge}>
                              <Text style={styles.statusGreenText}>{order.status || 'Confirmed'}</Text>
                            </View>
                          </View>
                          <Text style={styles.floatingOrderDate}>{order.date} • {order.time}</Text>
                          {order.items.map(item => (
                            <Text key={item.book.id || item.book.title} style={styles.floatingOrderItem}>
                              • <Text variant="bookTitle" style={styles.floatingOrderItem}>{item.book.title}</Text> x{item.quantity}
                            </Text>
                          ))}
                          <View style={styles.floatingOrderFooter}>
                            <Text style={styles.floatingTotalLabel}>Total Paid</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={styles.floatingTotalValue}>₹{order.total ? order.total.toFixed(2) : '1030.49'}</Text>
                              <View style={styles.viewDetailsBadge}>
                                <Text style={styles.viewDetailsBadgeText}>View Details →</Text>
                              </View>
                            </View>
                          </View>
                        </TouchableOpacity>
                      ))
                    )}
                  </ScrollView>
                )}
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Order Success Celebration Modal */}
      <Modal
        visible={orderSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={handleFinishOrder}>
        <View style={styles.successBackdrop}>
          <View style={styles.successCard}>
            <CheckCircleIcon size={60} color={PRIMARY_GREEN} />
            <Text style={styles.successTitle}>Order Placed!</Text>
            <Text style={styles.successSub}>
              Your order for {totalCount} {totalCount === 1 ? 'book' : 'books'} totaling ₹
              {totalPrice.toFixed(2)} has been placed successfully.
            </Text>
            <TouchableOpacity
              style={styles.successDoneBtn}
              activeOpacity={0.85}
              onPress={handleFinishOrder}>
              <Text style={styles.successDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: 85,
    left: 16,
    right: 16,
    zIndex: 999,
    elevation: 12,
  },
  floatingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PRIMARY_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  textColumn: {
    gap: 2,
  },
  cartTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cartPrice: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '800',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearCartIconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  viewCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY_GREEN,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 6,
  },
  viewCartBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '80%',
    paddingBottom: 24,
    elevation: 20,
  },
  dragHandle: {
    width: 38,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 6,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetTabsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
  },
  sheetTabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 12,
  },
  sheetTabItemActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  sheetTabText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  sheetTabTextActive: {
    color: PRIMARY_GREEN,
    fontWeight: '800',
  },
  floatingOrderCard: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  floatingOrderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  floatingOrderId: {
    color: '#111827',
    fontWeight: '800',
    fontSize: 13,
  },
  floatingOrderDate: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 3,
    marginBottom: 6,
  },
  floatingOrderItem: {
    color: '#475569',
    fontSize: 12,
    paddingVertical: 1,
  },
  floatingOrderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  floatingTotalLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },
  floatingTotalValue: {
    color: '#111827',
    fontWeight: '800',
    fontSize: 13,
  },
  viewDetailsBadge: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  viewDetailsBadgeText: {
    color: PRIMARY_GREEN,
    fontSize: 10,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '85%',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  modalDragHandle: {
    width: 38,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  orderIdBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  orderIdBadgeText: {
    color: '#111827',
    fontWeight: '800',
    fontSize: 14,
  },
  modalSubdate: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
  },
  timelineCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 14,
  },
  statusPillRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  statusLabel: {
    color: '#111827',
    fontWeight: '800',
    fontSize: 13,
  },
  statusGreenBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusGreenText: {
    color: PRIMARY_GREEN,
    fontSize: 11,
    fontWeight: '800',
  },
  progressTrackerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackerStep: {
    alignItems: 'center',
  },
  trackerDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackerDotActive: {
    backgroundColor: PRIMARY_GREEN,
  },
  trackerCheck: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  trackerText: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
  trackerLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 4,
    marginTop: -14,
  },
  trackerLineActive: {
    backgroundColor: PRIMARY_GREEN,
  },
  detailSectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 14,
  },
  sectionHeadingText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 10,
  },
  addressBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
  },
  addressTagName: {
    fontSize: 12,
    fontWeight: '800',
    color: PRIMARY_GREEN,
    marginBottom: 2,
  },
  addressDetailText: {
    fontSize: 12,
    color: '#111827',
  },
  addressCityText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  paymentBoxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
  },
  paymentMethodName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
  },
  paymentStatusBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: PRIMARY_GREEN,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  orderedItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  orderedBookThumb: {
    width: 38,
    height: 48,
    borderRadius: 6,
  },
  orderedItemInfo: {
    flex: 1,
  },
  orderedBookTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111827',
  },
  orderedBookAuthor: {
    fontSize: 11,
    color: '#94A3B8',
  },
  orderedBookPrice: {
    fontSize: 12,
    fontWeight: '800',
    color: PRIMARY_GREEN,
    marginTop: 2,
  },
  qtyBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  qtyBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111827',
  },
  summaryCardDetail: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 14,
  },
  summaryDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  summaryDetailLabel: {
    fontSize: 12,
    color: '#94A3B8',
  },
  summaryDetailValue: {
    fontSize: 12,
    color: '#111827',
    fontWeight: '700',
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 8,
  },
  totalDetailLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  totalDetailValue: {
    fontSize: 14,
    fontWeight: '800',
    color: PRIMARY_GREEN,
  },
  reorderBtn: {
    backgroundColor: PRIMARY_GREEN,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  reorderBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  closeDetailBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeDetailBtnText: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 13,
  },
  sheetHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 4,
  },
  sheetCartIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  sheetSubtitle: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  sheetHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  fullCartBtn: {
    backgroundColor: '#F0FDF4',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  fullCartBtnText: {
    color: PRIMARY_GREEN,
    fontSize: 11,
    fontWeight: '700',
  },
  clearBtn: {
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderRadius: 12,
  },
  clearBtnText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
  },
  closeSheetBtn: {
    width: 30,
    height: 30,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemsScrollView: {
    maxHeight: 320,
  },
  itemsListContent: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 14,
  },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  bookThumbnail: {
    width: 52,
    height: 72,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  itemDetails: {
    flex: 1,
    gap: 4,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  itemAuthor: {
    fontSize: 12,
    color: '#64748B',
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: PRIMARY_GREEN,
  },
  itemActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 68,
  },
  trashBtn: {
    padding: 4,
    borderRadius: 12,
  },
  qtyControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 8,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  qtyValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    minWidth: 16,
    textAlign: 'center',
  },
  sheetFooter: {
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 14,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748B',
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 12,
    height: 52,
    gap: 10,
    elevation: 4,
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  checkoutBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  successBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  successCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    width: '100%',
    elevation: 10,
    gap: 12,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
  },
  successSub: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  successDoneBtn: {
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 12,
    width: '100%',
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  successDoneText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default FloatingCartPopup;
