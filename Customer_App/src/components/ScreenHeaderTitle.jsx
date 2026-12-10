import React from 'react';
import { StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';

const ScreenHeaderTitle = ({ children, style, ...props }) => (
  <Text
    {...props}
    variant="h2"
    style={[styles.title, style]}>
    {children}
  </Text>
);

const styles = StyleSheet.create({
  title: {
    color: '#0F172A',
    fontSize: 22,
    lineHeight: 30,
    flexShrink: 1,
  },
});

export default ScreenHeaderTitle;
