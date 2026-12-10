import React, { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import BookBazarLogo from '../../../assets/BookBazar.svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import { getSubscriptionPlans } from '../../services/api';

const PRIMARY_GREEN = '#54AE44';

const plans = [
  { id: 'month', title: '1 Month', price: '₹149', suffix: '₹149/mo', bookLimit: 3, detail: 'Read up to 3 books during your subscription.' },
  { id: 'six', title: '6 Months', price: '₹599', suffix: '₹99.83/mo', bookLimit: 8, detail: 'Read up to 8 books during your subscription.', discount: 'Save 33%', popular: true },
  { id: 'year', title: '1 Year', price: '₹1,199', suffix: '₹99.92/mo', bookLimit: 16, detail: 'Read up to 16 books during your subscription.', discount: 'Save 33%' },
];

export const SubscriptionContent = ({ onClose, fullScreen = false, navigation }) => {
  const [selectedPlan, setSelectedPlan] = useState('six');
  const [checkingPlans, setCheckingPlans] = useState(true);
  const [planConfigError, setPlanConfigError] = useState('');
  const selectedPlanDetails = plans.find(item => item.id === selectedPlan) || plans[1];

  const checkPlanConfiguration = useCallback(async () => {
    setCheckingPlans(true);
    setPlanConfigError('');
    try {
      const response = await getSubscriptionPlans();
      const backendPlans = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.plans)
          ? response.data.plans
          : [];
      const plansMatch = plans.every(plan => {
        const backendPlan = backendPlans.find(item => item.id === plan.id);
        const expectedPrice = Number(plan.price.replace(/[^\d.]/g, ''));
        return backendPlan &&
          Number(backendPlan.price) === expectedPrice &&
          Number(backendPlan.bookLimit) === plan.bookLimit;
      });
      if (!plansMatch) {
        throw new Error('Subscription service is being updated. No payment will be taken until the plan details are synchronized.');
      }
    } catch (error) {
      setPlanConfigError(error?.message || 'Unable to verify subscription plans. Please try again.');
    } finally {
      setCheckingPlans(false);
    }
  }, []);

  useEffect(() => {
    checkPlanConfiguration();
  }, [checkPlanConfiguration]);

  const handleSubscribePress = () => {
    if (checkingPlans) return;
    if (!navigation || !navigation.navigate) return;

    if (onClose) onClose();
    navigation.navigate('ConfirmOrder', {
      isSubscription: true,
      subscriptionPlan: selectedPlanDetails,
      address: {
        title: 'VIP Subscription Membership',
        detail: `${selectedPlanDetails.title} Access`,
      },
    });
  };

  return (
    <SafeAreaView style={[styles.screen, !fullScreen && styles.modalScreen]}>
      <View style={styles.header}>
        <BookBazarLogo width={100} height={40} style={styles.logo} />
        <TouchableOpacity style={styles.closeButton} onPress={onClose} accessibilityLabel="Close subscription">
          <Text style={styles.closeText}>×</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.heroKicker}>YOUR READING, YOUR PICKS</Text>
          <Text variant="h1" style={styles.heroTitle}>Choose your plan</Text>
          <Text style={styles.heroText}>Your plan includes titles you can manage from Home after checkout.</Text>
        </View>
        {plans.map(planOption => {
          const selected = selectedPlan === planOption.id;
          return (
            <TouchableOpacity key={planOption.id} style={[styles.plan, planOption.discount && styles.planWithBadge, selected && styles.selectedPlan]} onPress={() => setSelectedPlan(planOption.id)} activeOpacity={0.85}>
              {planOption.popular && <View style={styles.popularBadge}><Text style={styles.badgeText}>★ Most Popular</Text></View>}
              {planOption.discount && <View style={[styles.discountBadge, planOption.popular && styles.popularDiscount]}><Text style={styles.discountText}>{planOption.discount}</Text></View>}
              <View style={[styles.radio, selected && styles.radioSelected]}>{selected && <View style={styles.radioDot} />}</View>
              <View style={styles.planBody}>
                <View style={styles.planTitleRow}><Text style={styles.planTitle}>{planOption.title}</Text>{planOption.discount && planOption.popular && <Text style={styles.saveBadge}>{planOption.discount}</Text>}</View>
                <Text style={styles.planDetail}>{planOption.detail}</Text>
              </View>
              <View style={styles.price}><Text style={styles.priceText}>{planOption.price}</Text><Text style={styles.priceSuffix}>{planOption.suffix}</Text></View>
            </TouchableOpacity>
          );
        })}
        {planConfigError ? (
          <View style={styles.bookLoadError}>
            <Text style={styles.bookLoadErrorText}>{planConfigError}</Text>
            <TouchableOpacity onPress={checkPlanConfiguration} style={styles.retryButton}>
              <Text style={styles.retryText}>Check again</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.footerActions}>
        <TouchableOpacity
          style={styles.subscribeButton}
          onPress={handleSubscribePress}
          activeOpacity={0.85}>
          <Text style={styles.subscribeText}>Subscribe Now</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.skipButton} onPress={onClose} activeOpacity={0.85}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const SubscriptionScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#FFFFFF');
  useEffect(() => {
    AsyncStorage.setItem('hasSeenSubscription', 'true').catch(() => {
      // Persistence can be unavailable until the native app is rebuilt.
    });
  }, []);

  return <SubscriptionContent fullScreen navigation={navigation} onClose={() => navigation.replace('Home')} />;
};

export const SubscriptionModal = ({ visible, onClose, navigation }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View style={styles.modalCard}><SubscriptionContent navigation={navigation} onClose={onClose} /></View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  modalScreen: { borderRadius: 22, overflow: 'hidden' },
  header: { height: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#EEF2EF' },
  logo: { width: 100, height: 40 },
  closeButton: { width: 42, height: 42, borderRadius: 0, backgroundColor: '#FFFFFF', borderWidth: 0, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#263C30', fontSize: 30, lineHeight: 30, fontWeight: '300' },
  content: { padding: 20, paddingBottom: 16 },
  hero: { backgroundColor: 'rgba(183, 183, 183, 0.05)', borderColor: '#BDE8D5', borderWidth: 1, borderRadius: 13, padding: 16, marginBottom: 20 },
  heroKicker: { color: PRIMARY_GREEN, fontSize: 14, textAlign: 'center', letterSpacing: 0.4 },
  heroTitle: { color: '#10251D', fontSize: 18, fontWeight: '800', marginTop: 10 },
  heroText: { color: '#40564C', fontSize: 14, lineHeight: 20, marginTop: 5 },
  plan: { minHeight: 82, borderWidth: 1, borderColor: '#E0E5E2', borderRadius: 13, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 12, position: 'relative' },
  planWithBadge: { paddingTop: 30 },
  selectedPlan: { borderColor: PRIMARY_GREEN, borderWidth: 2, backgroundColor: '#FFFFFF' },
  radio: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: '#A8B3AD', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  radioSelected: { borderColor: '#A8B3AD', backgroundColor: '#FFFFFF' },
  radioDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#A8B3AD' },
  planBody: { flex: 1 },
  planTitleRow: { flexDirection: 'row', alignItems: 'center' },
  planTitle: { color: '#12241C', fontSize: 16, fontWeight: '700' },
  planDetail: { color: '#506059', fontSize: 13, lineHeight: 18, marginTop: 5, paddingRight: 4 },
  saveBadge: { color: PRIMARY_GREEN, backgroundColor: '#dddada', borderRadius: 14, paddingHorizontal: 8, paddingVertical: 4, marginLeft: 8, fontSize: 13 },
  price: { alignItems: 'flex-end', alignSelf: 'flex-start' },
  priceText: { color: '#12241C', fontSize: 17, fontWeight: '800' },
  priceSuffix: { color: '#506059', fontSize: 13, marginTop: 2 },
  popularBadge: { position: 'absolute', right: 10, top: 8, backgroundColor: PRIMARY_GREEN, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4, zIndex: 1 },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  discountBadge: { position: 'absolute', right: 10, top: 8, backgroundColor: '#EAF8ED', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4, zIndex: 1 },
  popularDiscount: { display: 'none' },
  discountText: { color: '#32812A', fontSize: 11, fontWeight: '700' },
  subscribeButton: {
    height: 56,
    borderRadius: 16,
    backgroundColor: '#54AE44',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscribeButtonDisabled: { opacity: 0.45 },
  subscribeText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  footerActions: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16, gap: 10, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  skipButton: { height: 50, borderRadius: 12, borderWidth: 1.5, borderColor: PRIMARY_GREEN, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent' },
  skipText: { color: PRIMARY_GREEN, fontSize: 15, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 25, 18, 0.55)', justifyContent: 'center', padding: 16 },
  modalCard: { maxHeight: '92%', borderRadius: 22, overflow: 'hidden', backgroundColor: '#FFFFFF' },
});

export default SubscriptionScreen;
