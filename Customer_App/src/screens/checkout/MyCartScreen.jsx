import React, { useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  Image,
  ScrollView,
  Modal
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { fonts } from '../../theme/typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useCart, parsePrice } from '../../context/CartContext';
import BottomTabBar from '../../components/BottomTabBar';
import { useStatusBar } from '../../hooks/useStatusBar';

const GREEN = '#54AE44';
const DARK = '#111827';
const MUTED = '#94A3B8';
const BORDER = '#E5E7EB';

const FONT_REGULAR = fonts.inter.regular;
const FONT_BOLD = fonts.inter.bold;
const FONT_SEMIBOLD = fonts.inter.semiBold;

const Icon = ({ type, size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {type === 'back' && (
      <Path d="M15 18l-6-6 6-6" stroke={DARK} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    )}
    {type === 'bag' && (
      <>
        <Path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" stroke={DARK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="18" cy="6" r="3" fill={GREEN} />
      </>
    )}
  </Svg>
);

// Large Empty Cart Illustration (matching Screen 8 in reference)
const EmptyCartIllustration = () => (
  <Svg width={110} height={110} viewBox="0 0 100 100" fill="none">
    <Rect x="20" y="32" width="60" height="40" rx="14" fill="#E2E8F0" />
    <Path d="M32 32 V20 C32 15 38 12 50 12 C62 12 68 15 68 20 V32" stroke="#E2E8F0" strokeWidth="8" strokeLinecap="round" />
    <Circle cx="35" cy="80" r="7" fill="#CBD5E1" />
    <Circle cx="65" cy="80" r="7" fill="#CBD5E1" />
  </Svg>
);

const MyCartScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [activeView, setActiveView] = useState('items');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const { cartItems, totalPrice, updateQuantity, orders, addToCart } = useCart();

  const renderEmpty = (title, action) => (
    <View style={styles.emptyContainer}>
      <EmptyCartIllustration />
      <Text style={styles.emptyTitle}>{title}</Text>
      {action && (
        <TouchableOpacity style={styles.browseButton} onPress={action} activeOpacity={0.88}>
          <Text style={styles.browseText}>Browse books</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderItems = () =>
    cartItems.length === 0 ? (
      renderEmpty('Your cart is empty here.', () => navigation.navigate('Home'))
    ) : (
      <>
        <Text variant="h3" style={styles.sectionTitle}>Items added in cart</Text>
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

        <TouchableOpacity style={styles.checkoutButton} onPress={() => navigation.navigate('ConfirmOrder')} activeOpacity={0.9}>
          <Text style={styles.checkoutText}>Checkout</Text>
        </TouchableOpacity>
      </>
    );

  const renderOrders = () =>
    orders.length === 0 ? (
      renderEmpty('There is no orders', () => navigation.navigate('Home'))
    ) : (
      orders.map(order => (
        <TouchableOpacity
          key={order.id}
          style={styles.orderCard}
          onPress={() => setSelectedOrder(order)}
          activeOpacity={0.88}>
          <View style={styles.orderHeader}>
            <Text style={styles.orderId}>{order.id}</Text>
            <View style={styles.orderStatusContainer}>
              <Text style={styles.orderStatus}>{order.status || 'Confirmed'}</Text>
              <View style={styles.viewDetailsBadge}>
                <Text style={styles.viewDetailsBadgeText}>View Details →</Text>
              </View>
            </View>
          </View>
          <Text style={styles.orderDate}>
            {order.date} • {order.time}
          </Text>
          {order.items.map(item => (
            <Text key={item.book.id || item.book.title} style={styles.orderItem}>
              • <Text variant="bookTitle" style={styles.orderItem}>{item.book.title}</Text> x{item.quantity}
            </Text>
          ))}
          <View style={[styles.row, { marginTop: 10, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
            <Text style={styles.summaryLabel}>Total Paid</Text>
            <Text style={styles.totalValue}>₹{order.total ? order.total.toFixed(2) : '1030.49'}</Text>
          </View>
        </TouchableOpacity>
      ))
    );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Icon type="back" size={20} />
        </TouchableOpacity>
        <Text variant="h2" style={styles.headerTitle}>My Cart</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.navigate('Cart')}>
          <Icon type="bag" size={22} />
        </TouchableOpacity>
      </View>

      {/* View Toggle Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tabItem, activeView === 'items' && styles.activeTabItem]}
          onPress={() => setActiveView('items')}>
          <Text style={[styles.tabText, activeView === 'items' && styles.activeTabText]}>Items Added</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabItem, activeView === 'orders' && styles.activeTabItem]}
          onPress={() => setActiveView('orders')}>
          <Text style={[styles.tabText, activeView === 'orders' && styles.activeTabText]}>My Orders</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {activeView === 'items' ? renderItems() : renderOrders()}
      </ScrollView>

      {/* Order Details Bottom Sheet Modal */}
      <Modal
        visible={Boolean(selectedOrder)}
        transparent
        hardwareAccelerated={true}
        statusBarTranslucent={true}
        animationType="slide"
        onRequestClose={() => setSelectedOrder(null)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedOrder(null)}>
          <TouchableOpacity
            activeOpacity={1}
            style={styles.modalSheet}
            onPress={e => e.stopPropagation()}>
            <View style={styles.modalDragHandle} />

            {selectedOrder && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                {/* Header */}
                <View style={styles.modalHeaderRow}>
                  <View>
                    <View style={styles.orderIdBadge}>
                      <Text style={styles.orderIdBadgeText}>{selectedOrder.id}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setSelectedOrder(null)}>
                    <Text style={styles.modalCloseText}>✕</Text>
                  </TouchableOpacity>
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
                <View style={styles.summaryCard}>
                  <View style={styles.row}>
                    <Text style={styles.summaryLabel}>Subtotal</Text>
                    <Text style={styles.summaryValue}>
                      ₹{(selectedOrder.total - 10 > 0 ? selectedOrder.total - 10 : selectedOrder.total).toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.summaryLabel}>Delivery Fee</Text>
                    <Text style={styles.summaryValue}>₹10.00</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.row}>
                    <Text style={styles.totalLabel}>Total Paid</Text>
                    <Text style={styles.totalValue}>₹{selectedOrder.total.toFixed(2)}</Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <TouchableOpacity
                  style={styles.reorderBtn}
                  onPress={() => {
                    selectedOrder.items?.forEach(item => addToCart(item.book));
                    setSelectedOrder(null);
                    setActiveView('items');
                  }}>
                  <Text style={styles.reorderBtnText}>Reorder Items →</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.closeDetailBtn}
                  onPress={() => setSelectedOrder(null)}>
                  <Text style={styles.closeDetailBtnText}>Close</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Floating Bottom Tab Bar */}
      <BottomTabBar activeTab="Cart" navigation={navigation} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FONT_BOLD,
    fontSize: 16,
    color: DARK,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 9,
  },
  activeTabItem: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  tabText: {
    color: MUTED,
    fontSize: 12,
    fontFamily: FONT_SEMIBOLD,
  },
  activeTabText: {
    color: GREEN,
    fontFamily: FONT_BOLD,
  },
  content: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 110,
  },
  emptyContainer: {
    flex: 1,
    minHeight: 380,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    marginTop: 18,
    color: '#64748B',
    fontSize: 13,
    fontFamily: FONT_BOLD,
  },
  browseButton: {
    marginTop: 20,
    backgroundColor: GREEN,
    paddingHorizontal: 26,
    paddingVertical: 12,
    borderRadius: 24,
  },
  browseText: {
    color: '#FFFFFF',
    fontFamily: FONT_BOLD,
    fontSize: 13,
  },
  sectionTitle: {
    color: DARK,
    fontSize: 14,
    fontFamily: FONT_BOLD,
    marginBottom: 12,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  coverImage: {
    width: 60,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    color: DARK,
    fontSize: 13,
    fontFamily: FONT_BOLD,
  },
  authorText: {
    color: MUTED,
    fontSize: 11,
    fontFamily: FONT_REGULAR,
    marginTop: 3,
  },
  priceText: {
    color: GREEN,
    fontSize: 13,
    fontFamily: FONT_BOLD,
    marginTop: 6,
  },
  quantityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  qtyBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    color: GREEN,
    fontSize: 18,
    fontFamily: FONT_BOLD,
  },
  qtyNumber: {
    color: DARK,
    fontFamily: FONT_BOLD,
    fontSize: 13,
  },
  summaryCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
    backgroundColor: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  summaryLabel: {
    color: '#475569',
    fontSize: 12,
    fontFamily: FONT_REGULAR,
  },
  summaryValue: {
    color: DARK,
    fontSize: 12,
    fontFamily: FONT_SEMIBOLD,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 8,
  },
  totalLabel: {
    fontFamily: FONT_BOLD,
    color: DARK,
    fontSize: 13,
  },
  totalValue: {
    fontFamily: FONT_BOLD,
    color: DARK,
    fontSize: 13,
  },
  checkoutButton: {
    backgroundColor: GREEN,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  checkoutText: {
    color: '#FFFFFF',
    fontFamily: FONT_BOLD,
    fontSize: 14,
  },
  orderCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
    color: DARK,
    fontFamily: FONT_BOLD,
    fontSize: 13,
  },
  orderStatus: {
    color: GREEN,
    fontFamily: FONT_BOLD,
    fontSize: 11,
  },
  orderDate: {
    color: MUTED,
    fontSize: 11,
    fontFamily: FONT_REGULAR,
    marginTop: 4,
    marginBottom: 8,
  },
  orderItem: {
    color: '#475569',
    fontSize: 12,
    fontFamily: FONT_REGULAR,
    paddingVertical: 2,
  },
  orderStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    color: GREEN,
    fontSize: 10,
    fontFamily: FONT_BOLD,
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
    color: DARK,
    fontFamily: FONT_BOLD,
    fontSize: 14,
  },
  modalSubdate: {
    color: MUTED,
    fontSize: 12,
    fontFamily: FONT_REGULAR,
    marginTop: 4,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
    borderColor: BORDER,
    marginBottom: 14,
  },
  statusPillRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  statusLabel: {
    color: DARK,
    fontFamily: FONT_BOLD,
    fontSize: 13,
  },
  statusGreenBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusGreenText: {
    color: GREEN,
    fontSize: 11,
    fontFamily: FONT_BOLD,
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
    backgroundColor: GREEN,
  },
  trackerCheck: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  trackerText: {
    color: '#64748B',
    fontSize: 10,
    fontFamily: FONT_SEMIBOLD,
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
    backgroundColor: GREEN,
  },
  detailSectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 14,
  },
  sectionHeadingText: {
    fontSize: 13,
    fontFamily: FONT_BOLD,
    color: DARK,
    marginBottom: 10,
  },
  addressBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
  },
  addressTagRow: {
    marginBottom: 4,
  },
  addressTagName: {
    fontSize: 12,
    fontFamily: FONT_BOLD,
    color: GREEN,
  },
  addressDetailText: {
    fontSize: 12,
    fontFamily: FONT_REGULAR,
    color: DARK,
  },
  addressCityText: {
    fontSize: 11,
    color: MUTED,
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
    fontFamily: FONT_BOLD,
    color: DARK,
  },
  paymentStatusBadge: {
    fontSize: 11,
    fontFamily: FONT_SEMIBOLD,
    color: GREEN,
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
    fontFamily: FONT_BOLD,
    color: DARK,
  },
  orderedBookAuthor: {
    fontSize: 11,
    color: MUTED,
  },
  orderedBookPrice: {
    fontSize: 12,
    fontFamily: FONT_BOLD,
    color: GREEN,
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
    fontFamily: FONT_BOLD,
    color: DARK,
  },
  reorderBtn: {
    backgroundColor: GREEN,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  reorderBtnText: {
    color: '#FFFFFF',
    fontFamily: FONT_BOLD,
    fontSize: 14,
  },
  closeDetailBtn: {
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeDetailBtnText: {
    color: MUTED,
    fontFamily: FONT_SEMIBOLD,
    fontSize: 13,
  },
});

export default MyCartScreen;
