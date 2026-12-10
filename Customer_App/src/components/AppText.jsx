import React from 'react';
import { StyleSheet, Text as NativeText } from 'react-native';
import { fonts, textStyles } from '../theme/typography';

const fontForWeight = weight => {
  if (weight === '500') return fonts.inter.medium;
  if (weight === '600') return fonts.inter.semiBold;
  if (weight === '700' || weight === '800' || weight === '900' || weight === 'bold') {
    return fonts.inter.bold;
  }
  return fonts.inter.regular;
};

const AppText = ({ variant, style, ...props }) => {
  const baseStyle = variant ? textStyles[variant] || textStyles.body : null;
  const localStyle = StyleSheet.flatten(style) || {};
  const fontWeight = localStyle.fontWeight;
  const preservedStyle = { ...localStyle };
  delete preservedStyle.fontWeight;
  delete preservedStyle.fontFamily;
  const resolvedFont = variant
    ? baseStyle.fontFamily
    : localStyle.fontFamily || fontForWeight(fontWeight);

  return (
    <NativeText
      {...props}
      style={[baseStyle, preservedStyle, { fontFamily: resolvedFont }]}
    />
  );
};

export { AppText };
export default AppText;
