import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';

const PRIMARY_GREEN = '#54AE44';

const SuccessMark = () => (
  <View style={styles.markWrap}>
    <View style={styles.markBox}>
      <Svg width={42} height={42} viewBox="0 0 42 42" fill="none">
        <Path
          d="m10 22 8 8 15-17"
          stroke="#FFFFFF"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
    <Text style={[styles.sparkle, styles.topSparkle]}>✦</Text>
    <Text style={[styles.sparkle, styles.leftSparkle]}>✦</Text>
    <Text style={[styles.sparkle, styles.bottomSparkle]}>✦</Text>
  </View>
);

const CommunitySuccessScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#FFFFFF');

  useEffect(() => {
    const timer = setTimeout(() => navigation.replace('Community'), 4000);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.replace('Community')}
          accessibilityRole="button"
          accessibilityLabel="Back to communities"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path d="M15 18l-6-6 6-6" stroke="#17231B" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
      </View>
      <View style={styles.content}>
        <SuccessMark />
        <Text variant="h2" style={styles.title}>Request submitted</Text>
        <Text style={styles.description}>
          Your community is waiting for admin approval.{'\n'}
          Its chat will be available once approved.
        </Text>
      </View>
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
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F1F5F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 42,
  },
  markWrap: {
    width: 120,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 24,
  },
  markBox: {
    width: 80,
    height: 80,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PRIMARY_GREEN,
  },
  sparkle: {
    position: 'absolute',
    fontSize: 18,
    color: '#F4D967',
  },
  topSparkle: {
    top: 0,
    right: 8,
  },
  leftSparkle: {
    left: 2,
    bottom: 18,
    color: '#F3B83F',
    fontSize: 13,
  },
  bottomSparkle: {
    left: 20,
    bottom: 2,
    fontSize: 15,
  },
  title: {
    color: PRIMARY_GREEN,
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 14,
  },
  description: {
    color: '#111111',
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default CommunitySuccessScreen;
