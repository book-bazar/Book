import React, { useEffect } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { useStatusBar } from '../../hooks/useStatusBar';

const SplashScreen = ({ navigation }) => {
  useStatusBar('dark-content');

  useEffect(() => {
    const timer = setTimeout(() => navigation.replace('Tutorial'), 1600);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Image
        source={require('../../../assets/SplashScreen.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 200,
    height: 200,
  },
});

export default SplashScreen;
