import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { fonts } from '../../theme/typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import RazorpayCheckout from 'react-native-razorpay';
import { useCart, parsePrice } from '../../context/CartContext';
import { useStatusBar } from '../../hooks/useStatusBar';
import { createOrder } from '../../services/api';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
} from '../../services/api';

const GREEN = '#54AE44';
const LIGHT_GREEN = '#EEF8EC';
const DARK = '#111827';
const MUTED = '#94A3B8';
const BORDER = '#E5E7EB';

const RAZORPAY_KEY = 'rzp_test_TchDKZ9V6TqmUS';
const PENDING_SUBSCRIPTION_PAYMENT_KEY = '@bookbazar/pending-subscription-payment';

const FONT_REGULAR = fonts.inter.regular;
const FONT_BOLD = fonts.inter.bold;
const FONT_SEMIBOLD = fonts.inter.semiBold;

const Icon = ({ type, color = GREEN, size = 20 }) => (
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
    {type === 'pin' && (
      <>
        <Path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="12" cy="10" r="2.5" stroke={color} strokeWidth={2} />
      </>
    )}
    {type === 'calendar' && (
      <>
        <Rect x="3" y="4" width="18" height="17" rx="3" stroke={color} strokeWidth={2} />
        <Path d="M8 2v4m8-4v4M3 9h18" stroke={color} strokeWidth={2} strokeLinecap="round" />
      </>
    )}
    {type === 'close' && (
      <Path d="m6 6 12 12M18 6 6 18" stroke={MUTED} strokeWidth={2} strokeLinecap="round" />
    )}
  </Svg>
);

const Sheet = ({ visible, onClose, title, children }) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable style={styles.sheetBackdrop} onPress={onClose}>
      <Pressable style={styles.sheet} onPress={event => event.stopPropagation()}>
        <View style={styles.handle} />
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Icon type="close" size={18} />
          </TouchableOpacity>
        </View>
        {children}
      </Pressable>
    </Pressable>
  </Modal>
);

const ConfirmOrderScreen = ({ navigation, route }) => {
  useStatusBar('dark-content');
  const { cartItems, addOrder, refreshCart, totalPrice: cartTotalPrice } = useCart();

  const isSubscription = route?.params?.isSubscription || false;
  const subscriptionPlan = route?.params?.subscriptionPlan || route?.params?.plan || null;

  const payment = 'Razorpay';
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [pendingSubscriptionPayment, setPendingSubscriptionPayment] = useState(null);
  const [pendingPaymentLoaded, setPendingPaymentLoaded] = useState(!isSubscription);
  const [pendingPaymentRestoreFailed, setPendingPaymentRestoreFailed] = useState(false);

  useEffect(() => {
    if (!isSubscription) return undefined;

    let isMounted = true;
    const restorePendingPayment = async () => {
      try {
        const savedPayment = await AsyncStorage.getItem(PENDING_SUBSCRIPTION_PAYMENT_KEY);
        if (!savedPayment) return;

        const pending = JSON.parse(savedPayment);
        if (
          !pending?.payment?.razorpay_order_id ||
          !pending?.payment?.razorpay_payment_id ||
          !pending?.payment?.razorpay_signature ||
          !pending?.subscription?.planId ||
          !Array.isArray(pending?.subscription?.bookIds)
        ) {
          throw new Error('Saved payment details are incomplete.');
        }
        if (isMounted) setPendingSubscriptionPayment(pending);
      } catch (error) {
        console.error('[ConfirmOrderScreen] Could not restore pending subscription payment:', error);
        if (isMounted) {
          setPendingPaymentRestoreFailed(true);
          setOrderError('Could not check a previous payment. Do not pay again; please contact support before continuing.');
        }
      } finally {
        if (isMounted) setPendingPaymentLoaded(true);
      }
    };

    restorePendingPayment();
    return () => {
      isMounted = false;
    };
  }, [isSubscription]);

  const cartSubtotal = cartItems.reduce((sum, item) => {
    const bookPrice = parsePrice(item?.book?.rupeesPrice || item?.book?.price);
    return sum + bookPrice * (item.quantity || 1);
  }, 0);

  const subtotal = isSubscription
    ? parsePrice(subscriptionPlan?.price || 499)
    : (cartSubtotal > 0 ? cartSubtotal : cartTotalPrice || 0);

  const shipping = isSubscription ? 0 : (subtotal > 0 ? 10 : 0);
  const total = subtotal + shipping;

  const handleConfirmOrder = async () => {
    setOrderError('');
    setPlacingOrder(true);
    let pendingActivation = pendingSubscriptionPayment;
    let completedPayment = pendingActivation?.payment || null;
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) {
        throw new Error('You must be logged in to place an order.');
      }

      if (!completedPayment) {
        // Step 1: Create Razorpay order on backend
        const orderResponse = await createRazorpayOrder(token, total);
        const { orderId, amount, currency, key } = orderResponse?.data || orderResponse;

        if (!orderId) {
          throw new Error('Failed to create payment order. Please try again.');
        }

        // Step 2: Open Razorpay payment sheet
        const razorpayOptions = {
          description: isSubscription
            ? `BookBazar ${subscriptionPlan?.title || 'Subscription'}`
            : 'BookBazar Book Purchase',
          image: 'https://i.imgur.com/3g7nmJC.png',
          currency: currency || 'INR',
          key: key || RAZORPAY_KEY,
          amount: String(amount),
          name: 'BookBazar',
          order_id: orderId,
          prefill: {
            email: '',
            contact: '',
            name: '',
          },
          theme: { color: GREEN },
        };

        try {
          completedPayment = await RazorpayCheckout.open(razorpayOptions);
        } catch (razorpayError) {
          const code = razorpayError?.code;
          if (code === 0 || String(razorpayError?.description || '').toLowerCase().includes('cancel')) {
            setOrderError('Payment was cancelled.');
            return;
          }
          throw new Error(razorpayError?.description || 'Payment failed. Please try again.');
        }

        if (isSubscription) {
          pendingActivation = {
            payment: completedPayment,
            subscription: {
              planId: subscriptionPlan?.id,
              bookIds: route?.params?.selectedBookIds || [],
            },
          };
          setPendingSubscriptionPayment(pendingActivation);
          await AsyncStorage.setItem(
            PENDING_SUBSCRIPTION_PAYMENT_KEY,
            JSON.stringify(pendingActivation)
          );
        }
      }

      // Step 3: Verify payment on backend
      const verifyResponse = await verifyRazorpayPayment(token, {
        razorpay_order_id: completedPayment.razorpay_order_id,
        razorpay_payment_id: completedPayment.razorpay_payment_id,
        razorpay_signature: completedPayment.razorpay_signature,
        ...(isSubscription ? { subscription: pendingActivation.subscription } : {}),
      });

      if (!verifyResponse?.data?.status && verifyResponse?.success !== true) {
        throw new Error('Payment verification failed. Contact support.');
      }
      if (isSubscription && !verifyResponse?.data?.subscription) {
        throw new Error('Payment completed, but the server did not activate your subscription. Do not pay again. Update the API on Render, then tap Retry Activation.');
      }
      if (isSubscription) {
        setPendingSubscriptionPayment(null);
        AsyncStorage.removeItem(PENDING_SUBSCRIPTION_PAYMENT_KEY).catch(error => {
          console.error('[ConfirmOrderScreen] Could not clear activated subscription payment:', error);
        });
      }

      // Step 4: Create order in our DB
      if (!isSubscription) {
        const response = await createOrder(token, {
          items: cartItems,
          total,
          payment,
          razorpayOrderId: completedPayment.razorpay_order_id,
          razorpayPaymentId: completedPayment.razorpay_payment_id,
        });
        if (!response || response.success === false) {
          throw new Error(response?.message || 'Failed to save order.');
        }
        const createdOrder = response?.data || response?.order || {
          items: cartItems,
          total,
          payment,
          id: `BK-${Date.now()}`,
        };
        addOrder(createdOrder);
        await refreshCart();
      }

      setSuccessOpen(true);
    } catch (error) {
      const msg = error?.message || 'Failed to place order. Please try again.';
      console.log('[ConfirmOrderScreen] Order creation failed:', msg);
      const safeMessage = msg.startsWith('[') ? msg.replace(/^\[[^\]]+\]\s*/, '') : msg;
      setOrderError(
        isSubscription && completedPayment
          ? safeMessage.includes('Do not pay again')
            ? safeMessage
            : `Payment may already be complete. Do not pay again. Tap Retry Activation to verify it: ${safeMessage}`
          : safeMessage
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Icon type="back" size={20} />
        </TouchableOpacity>
        <Text variant="h2" style={styles.headerTitle}>{isSubscription ? 'Subscription Payment' : 'Confirm Order'}</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.navigate('Cart')}>
          <Icon type="bag" size={22} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Summary Section */}
        <Text style={styles.sectionLabel}>Summary</Text>
        <View style={styles.cardCol}>
          <View style={styles.row}>
            <Text style={styles.bodyText}>{isSubscription ? `${subscriptionPlan?.title || 'Subscription'} Price` : 'Price'}</Text>
            <Text style={styles.priceText}>₹{subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bodyText}>Delivery</Text>
            <Text style={styles.priceText}>{isSubscription ? 'FREE (Digital)' : `₹${shipping.toFixed(2)}`}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.totalLabel}>Total Payment</Text>
            <Text style={styles.totalValue}>₹{total.toFixed(2)}</Text>
          </View>
          <TouchableOpacity onPress={() => setDetailsOpen(true)} activeOpacity={0.7}>
            <Text style={styles.greenLink}>See details  ›</Text>
          </TouchableOpacity>
        </View>

        {orderError ? (
          <View style={{ marginTop: 16, padding: 12, backgroundColor: '#FEE2E2', borderRadius: 8, borderWidth: 1, borderColor: '#FCA5A5' }}>
            <Text style={{ color: '#991B1B', fontSize: 13, fontFamily: FONT_SEMIBOLD, textAlign: 'center' }}>
              {orderError}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Sticky Action Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.primaryButton, placingOrder && { opacity: 0.7 }]}
          onPress={handleConfirmOrder}
          disabled={placingOrder || !pendingPaymentLoaded || pendingPaymentRestoreFailed}
          activeOpacity={0.9}>
          <Text style={styles.primaryButtonText}>
            {placingOrder
              ? 'Processing...'
              : isSubscription
                ? !pendingPaymentLoaded
                  ? 'Checking Payment...'
                  : pendingSubscriptionPayment
                    ? 'Retry Activation'
                    : 'Pay & Subscribe'
                : 'Pay Now'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Order Placed Success Modal */}
      <Modal visible={successOpen} transparent animationType="fade" onRequestClose={() => setSuccessOpen(false)}>
        <View style={[styles.sheetBackdrop, styles.modalCenterWrap]}>
          <View style={styles.modalCard}>
            <View style={[styles.iconCircle, styles.modalIconCircle]}>
              <Icon type="pin" size={28} />
            </View>
            <Text style={styles.modalTitle}>{isSubscription ? 'Subscription Activated!' : 'Order Placed!'}</Text>
            <Text style={styles.modalSub}>
              {isSubscription
                ? 'Your subscription is active. Choose your books from Home to start reading.'
                : 'Payment successful! Your order has been placed. Thank you for shopping with BookBazar!'}
            </Text>
            <TouchableOpacity
              style={[styles.primaryButton, styles.modalButton]}
              onPress={() => {
                setSuccessOpen(false);
                navigation.navigate('Home', { openSubscriptionBookPicker: isSubscription });
              }}>
              <Text style={styles.primaryButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Payment Details Sheet */}
      <Sheet visible={detailsOpen} onClose={() => setDetailsOpen(false)} title="Payment Details">
        <View style={styles.sheetContent}>
          <View style={styles.row}>
            <Text style={styles.bodyText}>Price (Items)</Text>
            <Text style={styles.priceText}>₹{subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bodyText}>Less Service & Tax Discount</Text>
            <Text style={[styles.priceText, { color: GREEN }]}>-₹2.00</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bodyText}>Less Promotional Coupon</Text>
            <Text style={[styles.priceText, { color: GREEN }]}>-₹5.00</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bodyText}>Subtotal</Text>
            <Text style={styles.priceText}>₹{(subtotal - 7).toFixed(2)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bodyText}>Delivery</Text>
            <Text style={styles.priceText}>₹{shipping.toFixed(2)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.totalLabel}>Total Payment</Text>
            <Text style={styles.totalValue}>₹{(subtotal - 7 + shipping).toFixed(2)}</Text>
          </View>
        </View>
      </Sheet>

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
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 110,
  },
  sectionLabel: {
    fontFamily: FONT_BOLD,
    fontSize: 14,
    color: DARK,
    marginTop: 16,
    marginBottom: 8,
  },
  cardCol: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#FFFFFF',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: LIGHT_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  greenLink: {
    fontFamily: FONT_BOLD,
    fontSize: 11,
    color: GREEN,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  bodyText: {
    fontFamily: FONT_REGULAR,
    fontSize: 12,
    color: DARK,
  },
  priceText: {
    fontFamily: FONT_SEMIBOLD,
    fontSize: 12,
    color: DARK,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 8,
  },
  totalLabel: {
    fontFamily: FONT_BOLD,
    fontSize: 13,
    color: DARK,
  },
  totalValue: {
    fontFamily: FONT_BOLD,
    fontSize: 13,
    color: DARK,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  primaryButton: {
    height: 48,
    backgroundColor: GREEN,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: FONT_BOLD,
    color: '#FFFFFF',
    fontSize: 14,
  },
  modalCenterWrap: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginBottom: 16,
  },
  modalButton: {
    width: '100%',
    marginTop: 20,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 28,
    paddingTop: 12,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetTitle: {
    fontFamily: FONT_BOLD,
    fontSize: 16,
    color: DARK,
  },
  sheetContent: {
    paddingBottom: 10,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: FONT_BOLD,
    fontSize: 18,
    color: DARK,
    marginBottom: 6,
  },
  modalSub: {
    fontFamily: FONT_REGULAR,
    fontSize: 12,
    color: MUTED,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default ConfirmOrderScreen;
