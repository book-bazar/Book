import { useCallback } from 'react';
import { StatusBar } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

export const useStatusBar = (style = 'dark-content', backgroundColor = '#F5F7F2') => {
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle(style, true);
      if (StatusBar.setTranslucent) {
        StatusBar.setTranslucent(false);
      }
      if (StatusBar.setBackgroundColor) {
        StatusBar.setBackgroundColor(backgroundColor, true);
      }
    }, [style, backgroundColor])
  );
};

export default useStatusBar;
