import React from 'react';
import { StyleSheet, TextInput as NativeTextInput } from 'react-native';
import { fonts } from '../theme/typography';

const fontForWeight = weight => {
  if (weight === '500') return fonts.inter.medium;
  if (weight === '600') return fonts.inter.semiBold;
  if (weight === '700' || weight === '800' || weight === '900' || weight === 'bold') {
    return fonts.inter.bold;
  }
  return fonts.inter.regular;
};

const AppTextInput = React.forwardRef(({ style, ...props }, ref) => {
  const localStyle = StyleSheet.flatten(style) || {};
  const fontWeight = localStyle.fontWeight;
  const preservedStyle = { ...localStyle };
  delete preservedStyle.fontWeight;
  delete preservedStyle.fontFamily;

  return (
    <NativeTextInput
      ref={ref}
      {...props}
      style={[preservedStyle, { fontFamily: fontForWeight(fontWeight) }]}
    />
  );
});

AppTextInput.displayName = 'AppTextInput';

export { AppTextInput };
export default AppTextInput;
