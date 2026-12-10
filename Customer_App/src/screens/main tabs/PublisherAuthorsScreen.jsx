import React, { useMemo, useState } from 'react';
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

const PRIMARY_GREEN = '#54AE44';

const person1 = require('../../../assets/Authors/Person1.jpg');
const person2 = require('../../../assets/Authors/Person2.jpg');
const person3 = require('../../../assets/Authors/Person3.jpg');
const person4 = require('../../../assets/Authors/Person4.jpg');
const person5 = require('../../../assets/Authors/Person5.jpg');

const categories = ['All', 'Poets', 'Playwrights', 'Novelists', 'Journalists', 'Other'];

const publisherAuthorMap = {
  Wattpad: [
    { id: 'w1', name: 'John Freeman', role: 'Novelist', desc: 'American writer he was the editor of the Freeman magazine.', image: person1 },
    { id: 'w2', name: 'Adam Dalva', role: 'Editor', desc: 'He is the senior fiction editor of guernica magazine.', image: person2 },
    { id: 'w3', name: 'Tess Gunty', role: 'Novelist', desc: 'Gunty was born and raised in South Bend, Indiana.', image: person4 },
  ],
  Kuromi: [
    { id: 'k1', name: 'Abraham Verghese', role: 'Novelist', desc: 'He is the professor and Linda R. Meier and chair at Stanford.', image: person3 },
    { id: 'k2', name: 'Ann Napolitano', role: 'Author', desc: 'She is the author of the novels A Good Hard Look and Dear Edward.', image: person5 },
    { id: 'k3', name: 'Hernan Diaz', role: 'Writer', desc: 'Author of In the Distance and Trust, Pulitzer Prize winner.', image: person1 },
  ],
  'Crane & Co': [
    { id: 'c1', name: 'Marcus Thorne', role: 'Novelist', desc: 'Renowned novelist and essayist specializing in modern fiction.', image: person2 },
    { id: 'c2', name: 'Elena Gilbert', role: 'Poet', desc: 'Bestselling author of contemporary fiction and romance novels.', image: person3 },
    { id: 'c3', name: 'Tess Gunty', role: 'Novelist', desc: 'Gunty was born and raised in South Bend, Indiana.', image: person4 },
  ],
  GooDay: [
    { id: 'g1', name: 'Ann Napolitano', role: 'Author', desc: 'She is the author of the novels A Good Hard Look and Dear Edward.', image: person5 },
    { id: 'g2', name: 'John Freeman', role: 'Novelist', desc: 'American writer he was the editor of the Freeman magazine.', image: person1 },
  ],
  Warehouse: [
    { id: 'h1', name: 'Adam Dalva', role: 'Editor', desc: 'He is the senior fiction editor of guernica magazine.', image: person2 },
    { id: 'h2', name: 'Hernan Diaz', role: 'Writer', desc: 'Author of In the Distance and Trust, Pulitzer Prize winner.', image: person1 },
  ],
  'Peppa Pig': [
    { id: 'p1', name: 'Abraham Verghese', role: 'Novelist', desc: 'He is the professor and Linda R. Meier and chair at Stanford.', image: person3 },
    { id: 'p2', name: 'Elena Gilbert', role: 'Poet', desc: 'Bestselling author of contemporary fiction and romance novels.', image: person3 },
  ],
  Jstor: [
    { id: 'j1', name: 'Marcus Thorne', role: 'Novelist', desc: 'Renowned novelist and essayist specializing in modern fiction.', image: person2 },
    { id: 'j2', name: 'John Freeman', role: 'Novelist', desc: 'American writer he was the editor of the Freeman magazine.', image: person1 },
  ],
  Peloton: [
    { id: 'pe1', name: 'Tess Gunty', role: 'Novelist', desc: 'Gunty was born and raised in South Bend, Indiana.', image: person4 },
    { id: 'pe2', name: 'Ann Napolitano', role: 'Author', desc: 'She is the author of the novels A Good Hard Look and Dear Edward.', image: person5 },
  ],
  Haymarket: [
    { id: 'ha1', name: 'Hernan Diaz', role: 'Writer', desc: 'Author of In the Distance and Trust, Pulitzer Prize winner.', image: person1 },
    { id: 'ha2', name: 'Abraham Verghese', role: 'Novelist', desc: 'He is the professor and Linda R. Meier and chair at Stanford.', image: person3 },
  ],
};

const PublisherAuthorsScreen = ({ route, navigation }) => {
  useStatusBar('dark-content');
  const publisher = route?.params?.publisher || { name: 'Wattpad' };
  const [selectedCategory, setSelectedCategory] = useState('All');

  const authors = useMemo(() => {
    const source = publisherAuthorMap[publisher.name] || publisherAuthorMap.Wattpad;
    if (selectedCategory === 'All') return source;
    if (selectedCategory === 'Other') return [];
    return source.filter(author => author.role && author.role.toLowerCase().includes(selectedCategory.toLowerCase().slice(0, -1)) || author.name.toLowerCase().includes(selectedCategory.toLowerCase().slice(0, -1)));
  }, [publisher.name, selectedCategory]);

  const handleOtherPress = () => navigation.navigate('Authors');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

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

        <ScreenHeaderTitle style={styles.headerTitle}>{publisher.name}</ScreenHeaderTitle>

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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.titleSection}>
          <Text style={styles.subHeading}>Check the authors</Text>
          <Text variant="h1" style={styles.mainTitle}>{publisher.name}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContainer}>
          {categories.map(cat => {
            const isSelected = selectedCategory === cat;
            const isOther = cat === 'Other';

            return (
              <TouchableOpacity
                key={cat}
                onPress={() => (isOther ? handleOtherPress() : setSelectedCategory(cat))}
                style={styles.tabItem}>
                <Text style={[styles.tabText, isSelected && styles.activeTabText]}>{cat}</Text>
                {isSelected && !isOther && <View style={styles.activeTabIndicator} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.authorsListContainer}>
          {authors.length > 0 ? authors.map(author => (
            <TouchableOpacity
              key={author.id}
              style={styles.authorCard}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('AuthorDetails', { author })}>
              <Image source={author.image} style={styles.authorAvatar} resizeMode="cover" />
              <View style={styles.authorInfo}>
                <Text style={styles.authorName}>{author.name}</Text>
                <Text style={styles.authorDesc} numberOfLines={2}>{author.desc}</Text>
              </View>
            </TouchableOpacity>
          )) : (
            <TouchableOpacity onPress={handleOtherPress} style={styles.otherCard}>
              <Text style={styles.otherText}>Open all authors</Text>
            </TouchableOpacity>
          )}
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
    paddingBottom: 110,
  },
  titleSection: {
    marginTop: 10,
    marginBottom: 16,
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
    gap: 22,
    paddingBottom: 16,
    marginBottom: 6,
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
    marginTop: 8,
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
  otherCard: {
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  otherText: {
    color: PRIMARY_GREEN,
    fontSize: 15,
    fontWeight: '700',
  },
});

export default PublisherAuthorsScreen;
