import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  StatusBar
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import BottomTabBar from '../../components/BottomTabBar';

const PRIMARY_GREEN = '#54AE44';

const person1 = require('../../../assets/Authors/Person1.jpg');
const person2 = require('../../../assets/Authors/Person2.jpg');
const person3 = require('../../../assets/Authors/Person3.jpg');
const person4 = require('../../../assets/Authors/Person4.jpg');
const person5 = require('../../../assets/Authors/Person5.jpg');

const categories = ['All', 'Poets', 'Playwrights', 'Novelists', 'Journalists'];

const authorsData = [
  {
    id: '1',
    name: 'John Freeman',
    desc: 'American writer he was the editor of the Freeman magazine.',
    image: person1,
  },
  {
    id: '2',
    name: 'Adam Dalva',
    desc: 'He is the senior fiction editor of guernica magazine.',
    image: person2,
  },
  {
    id: '3',
    name: 'Abraham verghese',
    desc: 'He is the professor and Linda R. Meier and chair at Stanford.',
    image: person3,
  },
  {
    id: '4',
    name: 'Tess Gunty',
    desc: 'Gunty was born and raised in south bend,indiana.',
    image: person4,
  },
  {
    id: '5',
    name: 'Ann Napolitano',
    desc: 'She is the author of the novels A Good Hard Look and Dear Edward.',
    image: person5,
  },
  {
    id: '6',
    name: 'Hernan Diaz',
    desc: 'Author of In the Distance and Trust, Pulitzer Prize winner.',
    image: person1,
  },
  {
    id: '7',
    name: 'Elena Gilbert',
    desc: 'Bestselling author of contemporary fiction and romance novels.',
    image: person2,
  },
  {
    id: '8',
    name: 'Marcus Thorne',
    desc: 'Renowned novelist and essayist specializing in modern fiction.',
    image: person3,
  },
];

const AuthorsScreen = ({ navigation }) => {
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

        <ScreenHeaderTitle style={styles.headerTitle}>Authors</ScreenHeaderTitle>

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
          <Text style={styles.subHeading}>Check the authors</Text>
          <Text variant="h1" style={styles.mainTitle}>Authors</Text>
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

        {/* Authors List */}
        <View style={styles.authorsListContainer}>
          {authorsData.map(author => (
            <TouchableOpacity
              key={author.id}
              style={styles.authorCard}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('AuthorDetails', { author })}>
              <Image source={author.image} style={styles.authorAvatar} resizeMode="cover" />
              <View style={styles.authorInfo}>
                <Text style={styles.authorName}>{author.name}</Text>
                <Text style={styles.authorDesc} numberOfLines={2}>
                  {author.desc}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
      <BottomTabBar activeTab="" navigation={navigation} />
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
    paddingBottom: 110,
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
    marginBottom: 10,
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
  authorsListContainer: {
    gap: 20,
    marginTop: 6,
  },
  authorCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authorAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 16,
  },
  authorInfo: {
    flex: 1,
  },
  authorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  authorDesc: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
});

export default AuthorsScreen;
