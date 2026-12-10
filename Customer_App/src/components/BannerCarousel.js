import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { AppText as Text } from './AppText';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  runOnJS,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const SLOW_MO = 1;
const TURN_DURATION = 750 * SLOW_MO;
const EASING = Easing.bezier(0.45, 0, 0.15, 1);
const AUTO_INTERVAL = 4000;
const MAX_ANGLE = 75;
const PERSPECTIVE = 1200;
const SIDE_MARGIN = 20;

function Page({ index, scrollX, width, height, active, children }) {
  const pageStyle = useAnimatedStyle(() => {
    const offset = (scrollX.value - index * width) / width;
    const clampedOffset = Math.max(-1, Math.min(1, offset));
    const hidden = Math.abs(offset) >= 1;

    return {
      opacity: hidden ? 0 : 1,
      zIndex: hidden ? 0 : clampedOffset > 0 ? 2 : 1,
      transform: [
        { translateX: clampedOffset * width },
        { perspective: PERSPECTIVE },
        { translateX: -width / 2 },
        {
          rotateY: `${interpolate(
            clampedOffset,
            [-1, 0, 1],
            [0, 0, -MAX_ANGLE],
            Extrapolation.CLAMP
          )}deg`,
        },
        { translateX: width / 2 },
        {
          scale: interpolate(
            clampedOffset,
            [-1, 0, 1],
            [0.95, 1, 0.98],
            Extrapolation.CLAMP
          ),
        },
      ],
    };
  });

  const shadowStyle = useAnimatedStyle(() => {
    const offset = (scrollX.value - index * width) / width;
    return {
      opacity: interpolate(offset, [0, 1], [0, 0.3], Extrapolation.CLAMP),
    };
  });
  const coverStyle = useAnimatedStyle(() => {
    const offset = (scrollX.value - index * width) / width;
    return {
      transform: [{
        translateX: interpolate(
          offset,
          [0, 1],
          [0, -width * 0.12],
          Extrapolation.CLAMP
        ),
      }],
    };
  });

  return (
    <Animated.View
      pointerEvents={active ? 'auto' : 'none'}
      style={[styles.page, { width, height }, pageStyle]}>
      {children(coverStyle)}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.shadow, shadowStyle]}
      />
    </Animated.View>
  );
}

function Dot({ index, count, scrollX, width }) {
  const dotStyle = useAnimatedStyle(() => {
    const page = scrollX.value / width;
    const distance = Math.min(
      Math.abs(page - index),
      Math.abs(page - (index + count)),
      Math.abs(page - (index - count))
    );
    const closeness = Math.max(0, 1 - distance);

    return {
      transform: [{ scaleX: (8 + 12 * closeness) / 22 }],
      backgroundColor: interpolateColor(
        closeness,
        [0, 1],
        ['#CBD5E1', '#4B5563']
      ),
    };
  });

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

function DefaultCard({ item }) {
  return (
    <View style={[styles.defaultCard, { backgroundColor: item.color || '#D9480F' }]}>
      <Text style={styles.defaultText}>{item.title || 'Discount'}</Text>
    </View>
  );
}

export default function BannerCarousel({
  data = [],
  renderCard,
  height = 171,
  interval = AUTO_INTERVAL,
  autoPlay = true,
  style,
}) {
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.max(0, screenWidth - SIDE_MARGIN * 2);
  const count = data.length;
  const pages = count > 1 ? [...data, data[0]] : data;
  const listRef = useAnimatedRef();
  const scrollX = useSharedValue(0);
  const animX = useSharedValue(0);
  const resetPosition = useSharedValue(-1);
  const auto = useSharedValue(false);
  const timerRef = useRef(null);
  const draggingRef = useRef(false);
  const touchingRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const advanceRef = useRef(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const schedule = useCallback(() => {
    clearTimer();
    if (!autoPlay || count < 2 || draggingRef.current || touchingRef.current) return;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      advanceRef.current?.();
    }, interval);
  }, [autoPlay, clearTimer, count, interval]);

  const onTouchStart = useCallback(() => {
    touchingRef.current = true;
    clearTimer();
  }, [clearTimer]);

  const onTouchEnd = useCallback(() => {
    touchingRef.current = false;
    schedule();
  }, [schedule]);

  const onUserDragStart = useCallback(() => {
    draggingRef.current = true;
    clearTimer();
  }, [clearTimer]);

  const onUserScrollSettled = useCallback((index) => {
    draggingRef.current = false;
    setActiveIndex(index);
    schedule();
  }, [schedule]);

  const onScroll = useAnimatedScrollHandler(
    {
      onScroll: event => {
        scrollX.value = event.contentOffset.x;
      },
      onBeginDrag: () => {
        if (auto.value) {
          cancelAnimation(animX);
          auto.value = false;
        }
        runOnJS(onUserDragStart)();
      },
      onMomentumEnd: event => {
        const pageIndex = Math.round(event.contentOffset.x / width);
        if (count > 1 && pageIndex >= count) {
          scrollTo(listRef, 0, 0, false);
          scrollX.value = 0;
          runOnJS(onUserScrollSettled)(0);
          return;
        }

        const settledIndex = Math.max(0, Math.min(count - 1, pageIndex));
        runOnJS(onUserScrollSettled)(settledIndex);
      },
    },
    [count, width, onUserDragStart, onUserScrollSettled]
  );

  useDerivedValue(() => {
    if (resetPosition.value >= 0) {
      scrollTo(listRef, resetPosition.value, 0, false);
      scrollX.value = resetPosition.value;
      resetPosition.value = -1;
    }
    if (auto.value) {
      scrollTo(listRef, animX.value, 0, false);
    }
  });

  advanceRef.current = () => {
    if (draggingRef.current || touchingRef.current || auto.value || count < 2) {
      schedule();
      return;
    }

    const fromIndex = Math.max(0, Math.min(count - 1, activeIndex));
    const targetIndex = fromIndex + 1;
    const target = targetIndex * width;
    console.log('BANNER TURN', fromIndex, targetIndex === count ? 0 : targetIndex, Date.now());

    auto.value = true;
    animX.value = scrollX.value;
    animX.value = withTiming(
      target,
      { duration: TURN_DURATION, easing: EASING },
      finished => {
        if (!finished) return;

        const wrapped = targetIndex >= count;
        if (wrapped) {
          scrollTo(listRef, 0, 0, false);
          scrollX.value = 0;
        }
        auto.value = false;
        runOnJS(setActiveIndex)(wrapped ? 0 : targetIndex);
        runOnJS(schedule)();
      }
    );
  };

  useEffect(() => {
    const settledIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;
    if (settledIndex !== activeIndex) setActiveIndex(settledIndex);
    resetPosition.value = settledIndex * width;
  }, [activeIndex, count, resetPosition, width]);

  useEffect(() => {
    schedule();
    return clearTimer;
  }, [clearTimer, schedule]);

  useEffect(() => () => {
    clearTimer();
    cancelAnimation(animX);
    auto.value = false;
  }, [animX, auto, clearTimer]);

  return (
    <View style={style}>
      <View
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        style={[styles.clipBox, { width, height }]}>
        <Animated.ScrollView
          ref={listRef}
          horizontal
          pagingEnabled
          bounces={false}
          overScrollMode="never"
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          style={{ width, height }}>
          {pages.map((item, index) => (
            <Page
              key={`${item.id ?? index}-${index}`}
              index={index}
              scrollX={scrollX}
              width={width}
              height={height}
              active={index === activeIndex || (index === count && activeIndex === 0)}>
              {coverStyle => (
                <View style={styles.cardContent}>
                  {renderCard
                    ? renderCard(item, index, coverStyle)
                    : <DefaultCard item={item} />}
                </View>
              )}
            </Page>
          ))}
        </Animated.ScrollView>
      </View>

      {count > 1 && (
        <View style={styles.dots}>
          {data.map((item, index) => (
            <Dot
              key={`${item.id ?? index}-dot`}
              index={index}
              count={count}
              scrollX={scrollX}
              width={width}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clipBox: {
    marginHorizontal: SIDE_MARGIN,
    borderRadius: 24,
    overflow: 'hidden',
  },
  page: {
    overflow: 'hidden',
    borderRadius: 24,
    backfaceVisibility: 'hidden',
  },
  cardContent: {
    flex: 1,
  },
  shadow: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 24,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },
  dot: {
    height: 6,
    width: 22,
    borderRadius: 3,
  },
  defaultCard: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },
  defaultText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
});
