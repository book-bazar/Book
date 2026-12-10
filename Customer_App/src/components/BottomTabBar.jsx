import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';
import Svg, { Path } from 'react-native-svg';

const PRIMARY_GREEN = '#54AE44';

const tabs = [
  { key: 'Home', label: 'Home', screen: 'Home', icon: 'home' },
  { key: 'Book', label: 'Books', screen: 'Book', icon: 'books' },
  { key: 'Community', label: 'Community', screen: 'Community', icon: 'community' },
  { key: 'Library', label: 'My Library', screen: 'Library', icon: 'library' },
  { key: 'MyShopping', label: 'My Shelf', screen: 'MyShopping', icon: 'myshopping' },
];

const BottomTabBar = ({ activeTab, navigation }) => {
  return (
    <View style={styles.floatingContainer}>
      <View style={styles.floatingPill}>
        {tabs.map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
              onPress={() => {
                if (!isActive) {
                  navigation.navigate(tab.screen);
                }
              }}
              activeOpacity={0.85}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                {tab.icon === 'home' && (
                  <>
                    <Path
                      d="M12 3.5L4.5 9.2A3 3 0 003 11.6v6.9a3 3 0 003 3h12a3 3 0 003-3v-6.9a3 3 0 00-1.5-2.4L12 3.5z"
                      stroke={isActive ? PRIMARY_GREEN : '#64748B'}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M9.5 16c1.5 1.2 3.5 1.2 5 0"
                      stroke={isActive ? PRIMARY_GREEN : '#64748B'}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                    />
                  </>
                )}
                {tab.icon === 'books' && (
                  <Path
                    d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 006.5 22H20V3H6.5A2.5 2.5 0 004 5.5v14z"
                    stroke={isActive ? PRIMARY_GREEN : '#64748B'}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {tab.icon === 'community' && (
                  <Path
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    stroke={isActive ? PRIMARY_GREEN : '#64748B'}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {tab.icon === 'library' && (
                  <Path
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    stroke={isActive ? PRIMARY_GREEN : '#64748B'}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {tab.icon === 'myshopping' && (
                  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M7 9.5V7.5A5 5 0 0 1 12 2.5A5 5 0 0 1 17 7.5V9.5"
                      stroke={isActive ? PRIMARY_GREEN : '#64748B'}
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M5.5 9.5H18.5L17.3 20.5H6.7L5.5 9.5Z"
                      stroke={isActive ? PRIMARY_GREEN : '#64748B'}
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                )}
              </Svg>
              {isActive && <Text variant="tabLabel" style={styles.activeLabelText}>{tab.label}</Text>}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingPill: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 35,
    height: 58,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    elevation: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.7)',
  },
  tabItem: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {
    flexDirection: 'row',
    backgroundColor: '#F0FDF4',
    borderRadius: 24,
    height: 44,
    width: 'auto',
    paddingHorizontal: 16,
    gap: 8,
  },
  activeLabelText: {
    fontSize: 14,
    fontWeight: '700',
    color: PRIMARY_GREEN,
  },
});

export default BottomTabBar;
