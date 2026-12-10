import React from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  StatusBar
} from 'react-native';
import { AppText as Text } from './AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../hooks/useStatusBar';

const PRIMARY_GREEN = '#54AE44';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_ITEM_WIDTH = (SCREEN_WIDTH - 40 - 16) / 2;

const bookCover1 = require('../../assets/Books/Book1.jpg');
const bookCover2 = require('../../assets/Books/Book2.jpg');
const bookCover3 = require('../../assets/Books/Book3.jpg');
const bookCover4 = require('../../assets/Books/Book4.jpg');

const AuthorDetails = ({ route, navigation }) => {
  useStatusBar('dark-content');
  const passedAuthor = route?.params?.author;

  const author = {
    name: passedAuthor?.name || 'Tess Gunty',
    role: passedAuthor?.role || 'Novelist',
    rating: passedAuthor?.rating || '4.0',
    about:
      passedAuthor?.desc ||
      passedAuthor?.about ||
      'Gunty was born and raised in South Bend, Indiana. She graduated from the University of Notre Dame with a Bachelor of Arts in English and from New York University.',
    image: passedAuthor?.image || require('../../assets/Authors/Person4.jpg'),
    books: [
      { id: '1', title: 'The Da vinci Code', price: '₹19.99', image: bookCover1 },
      { id: '2', title: 'Carrie Fisher', price: '₹27.12', image: bookCover2 },
      { id: '3', title: 'The Good Sister', price: '₹27.12', image: bookCover3 },
      { id: '4', title: 'The Waiting', price: '₹27.12', image: bookCover4 },
    ],
  };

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
        <Text variant="h2" style={styles.headerTitle}>Authors</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        
        {/* Author Avatar & Header Info */}
        <View style={styles.profileSection}>
          <Image source={author.image} style={styles.profileAvatar} resizeMode="cover" />
          <Text style={styles.roleText}>{author.role}</Text>
          <Text style={styles.authorName}>{author.name}</Text>

          {/* Rating Row */}
          <View style={styles.ratingRow}>
            {[1, 2, 3, 4].map(star => (
              <Svg key={star} width={20} height={20} viewBox="0 0 24 24" fill="#F59E0B">
                <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </Svg>
            ))}
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="#1E293B">
              <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </Svg>
            <Text style={styles.ratingValue}>({author.rating})</Text>
          </View>
        </View>

        {/* About Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionHeading}>About</Text>
          </View>
          <Text style={styles.aboutText}>{author.about}</Text>
        </View>

        {/* Products Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.verticalGreenLine} />
            <Text variant="h3" style={styles.sectionHeading}>Products</Text>
          </View>

          <View style={styles.productsGrid}>
            {author.books.map(book => (
              <TouchableOpacity
                key={book.id}
                style={styles.productCard}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('ViewBook', { book })}>
                <Image source={book.image} style={styles.productImage} resizeMode="cover" />
                <Text variant="bookTitle" style={styles.productTitle} numberOfLines={1}>
                  {book.title}
                </Text>
                <Text style={styles.productPrice}>{book.price}</Text>
              </TouchableOpacity>
            ))}
          </View>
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
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  profileSection: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 24,
  },
  profileAvatar: {
    width: 130,
    height: 130,
    borderRadius: 65,
    marginBottom: 12,
  },
  roleText: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
  },
  authorName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginLeft: 6,
  },
  sectionBlock: {
    marginBottom: 24,
  },
  verticalGreenLine: {
    width: 3.5,
    height: 18,
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 2,
    marginRight: 8,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  aboutText: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 22,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 6,
  },
  productCard: {
    width: GRID_ITEM_WIDTH,
    marginBottom: 8,
  },
  productImage: {
    width: GRID_ITEM_WIDTH,
    height: GRID_ITEM_WIDTH * 1.15,
    borderRadius: 14,
    marginBottom: 8,
  },
  productTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
});

export default AuthorDetails;
