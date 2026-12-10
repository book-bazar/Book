import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  StatusBar
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';

const PRIMARY_GREEN = '#54AE44';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_ITEM_WIDTH = (SCREEN_WIDTH - 40 - 24) / 3;

const vendor1 = require('../../../assets/Vendors/Vendor1.jpg');
const vendor2 = require('../../../assets/Vendors/Vendor2.jpg');
const vendor3 = require('../../../assets/Vendors/Vendor3.jpg');
const vendor4 = require('../../../assets/Vendors/Vendor4.jpg');
const vendor5 = require('../../../assets/Vendors/Vendor5.jpg');
const vendor6 = require('../../../assets/Vendors/Vendor6.jpg');
const vendor7 = require('../../../assets/Vendors/Vendor7.jpg');
const vendor8 = require('../../../assets/Vendors/Vendor8.jpg');
const vendor9 = require('../../../assets/Vendors/Vendor9.jpg');
const vendor10 = require('../../../assets/Vendors/Vendor10.jpg');

const categories = ['All', 'Books', 'Poems', 'Special for you', 'Stationery'];

const vendorsData = [
  { id: '1', name: 'Wattpad', image: vendor1, rating: 5 },
  { id: '2', name: 'Kuromi', image: vendor2, rating: 5 },
  { id: '3', name: 'Crane & Co', image: vendor3, rating: 5 },
  { id: '4', name: 'GooDay', image: vendor4, rating: 5 },
  { id: '5', name: 'Warehouse', image: vendor5, rating: 5 },
  { id: '6', name: 'Peppa Pig', image: vendor6, rating: 5 },
  { id: '7', name: 'Jstor', image: vendor7, rating: 5 },
  { id: '8', name: 'Peloton', image: vendor8, rating: 5 },
  { id: '9', name: 'Haymarket', image: vendor9, rating: 5 },
  { id: '10', name: 'Oxford', image: vendor10, rating: 5 },
];

const VendorsScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [selectedCategory, setSelectedCategory] = useState('All');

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

        <ScreenHeaderTitle style={styles.headerTitle}>Vendors</ScreenHeaderTitle>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => navigation.navigate('Search')}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path
              d="M21 21l-4.35-4.35M19 11a8 8 0 11-16 0 8 8 0 0116 0z"
              stroke="#0F172A"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Title Group */}
        <View style={styles.titleSection}>
          <Text style={styles.subHeading}>Our Vendors</Text>
          <Text variant="h1" style={styles.mainTitle}>Vendors</Text>
        </View>

        {/* Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}>
          {categories.map(cat => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={styles.tabItem}>
                <Text
                  style={[
                    styles.tabText,
                    isSelected && styles.activeTabText,
                  ]}>
                  {cat}
                </Text>
                {isSelected && <View style={styles.activeTabIndicator} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Vendors 3-Column Grid */}
        <View style={styles.vendorsGrid}>
          {vendorsData.map(vendor => (
            <TouchableOpacity
              key={vendor.id}
              style={styles.vendorCardItem}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('PublisherAuthors', { publisher: vendor })}>
              <View style={styles.vendorLogoBox}>
                <Image
                  source={vendor.image}
                  style={styles.vendorLogo}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.vendorName} numberOfLines={1}>
                {vendor.name}
              </Text>
              {/* Star Rating Row */}
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map(star => (
                  <Svg key={star} width={12} height={12} viewBox="0 0 24 24" fill="#000000">
                    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </Svg>
                ))}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  titleSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  subHeading: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 4,
  },
  mainTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: PRIMARY_GREEN,
  },
  tabsContainer: {
    flexDirection: 'row',
    gap: 24,
    paddingBottom: 16,
    marginBottom: 16,
  },
  tabItem: {
    position: 'relative',
    paddingBottom: 6,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#94A3B8',
  },
  activeTabText: {
    color: '#0F172A',
    fontWeight: '700',
  },
  activeTabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 2,
  },
  vendorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  vendorCardItem: {
    width: GRID_ITEM_WIDTH,
    marginBottom: 16,
  },
  vendorLogoBox: {
    width: GRID_ITEM_WIDTH,
    height: GRID_ITEM_WIDTH,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
  },
  vendorLogo: {
    width: '80%',
    height: '80%',
  },
  vendorName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
  },
});

export default VendorsScreen;
