import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  StatusBar,
  PanResponder
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStatusBar } from '../../hooks/useStatusBar';
import BookBazarLogo from '../../../assets/BookBazar.svg';

const { width } = Dimensions.get('window');
const PRIMARY_GREEN = '#54AE44';
const LOGIN_BACKGROUND = '#F5F7F2';

// ---- Animation config ----
const SLOW_MO = 1; // set to 4 to inspect the page turn in slow motion
const TURN_DURATION = 750 * SLOW_MO;
const EASING = Easing.bezier(0.45, 0, 0.15, 1);
const MAX_ANGLE = 70;
const PERSPECTIVE = 1200;

const SHADOW_STRIPS = Array.from({ length: 16 }, (_, i) =>
  0.18 * Math.pow(i / 15, 1.6)
);

const slides = [
  {
    id: '1',
    image: require('../../../assets/Slide1.png'),
    title: 'Now reading books\nwill be easier',
    subtitle:
      'Discover new worlds, join a vibrant\nreading community. Start your reading\nadventure effortlessly with us.',
  },
  {
    id: '2',
    image: require('../../../assets/Slide2.png'),
    title: 'Your Bookish Soulmate\nAwaits',
    subtitle:
      'Let us be your guide to the perfect read.\nDiscover books tailored to your tastes\nfor a truly rewarding experience.',
  },
  {
    id: '3',
    image: require('../../../assets/Slide3.png'),
    title: 'Start Your Adventure',
    subtitle:
      "Ready to embark on a quest for\ninspiration and knowledge? Your\nadventure begins now. Let's go!",
  },
];

const LAST_INDEX = slides.length - 1;

// ---------------------------------------------------------------
// ONE PAGE. All pages are stacked in the same spot. `pos` (0..3*width)
// is the only value that drives everything.
//   o = -1 waiting underneath, 0 shown, +1 turned away
// ---------------------------------------------------------------
function Page({ item, index, pos, H }) {
  const pageStyle = useAnimatedStyle(() => {
    const o = (pos.value - index * width) / width;
    const c = Math.max(-1, Math.min(1, o));
    const away = Math.abs(o) >= 0.995;
    return {
      opacity: interpolate(o, [0.92, 1], [1, 0], Extrapolation.CLAMP),
      zIndex: away ? 0 : o >= 0 ? 2 : 1, // leaving/current above entering
      transform: [
        { perspective: PERSPECTIVE },
        { translateX: -width / 2 }, // hinge on the LEFT edge
        {
          rotateY: `${interpolate(c, [-1, 0, 1], [0, 0, -MAX_ANGLE], Extrapolation.CLAMP)}deg`,
        },
        { translateX: width / 2 },
        { scale: interpolate(c, [-1, 0, 1], [0.95, 1, 0.98], Extrapolation.CLAMP) },
      ],
    };
  });

  const imageStyle = useAnimatedStyle(() => {
    const o = (pos.value - index * width) / width;
    const c = Math.max(-1, Math.min(1, o));
    return { transform: [{ translateX: -c * width * 0.12 }] };
  });
  const titleStyle = useAnimatedStyle(() => {
    const o = (pos.value - index * width) / width;
    const c = Math.max(-1, Math.min(1, o));
    return { transform: [{ translateX: c * width * 0.06 }] };
  });
  const descStyle = useAnimatedStyle(() => {
    const o = (pos.value - index * width) / width;
    const c = Math.max(-1, Math.min(1, o));
    return { transform: [{ translateX: c * width * 0.12 }] };
  });

  const shadowStyle = useAnimatedStyle(() => {
    const o = (pos.value - index * width) / width;
    const c = Math.max(-1, Math.min(1, o));
    return {
      opacity: interpolate(c, [-1, 0, 0.4, 1], [0, 0, 0.35, 1], Extrapolation.CLAMP),
    };
  });
  const edgeStyle = useAnimatedStyle(() => {
    const o = (pos.value - index * width) / width;
    const c = Math.max(-1, Math.min(1, o));
    return { opacity: interpolate(c, [0, 0.06, 1], [0, 1, 1], Extrapolation.CLAMP) };
  });

  return (
    <Animated.View style={[styles.page, { width, height: H }, pageStyle]}>
      <Animated.View style={[styles.imageWrapper, imageStyle]}>
        <Image
          source={item.image}
          style={styles.slideImage}
          resizeMode="contain"
          fadeDuration={0}
        />
      </Animated.View>

      <View style={styles.textContainer}>
        <Animated.View style={titleStyle}>
          <Text variant="h2" style={styles.titleText}>{item.title}</Text>
        </Animated.View>
        <Animated.View style={descStyle}>
          <Text style={styles.subtitleText}>{item.subtitle}</Text>
        </Animated.View>
      </View>

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.shadowRow, shadowStyle]}>
        {SHADOW_STRIPS.map((alpha, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: `rgba(0,0,0,${alpha.toFixed(3)})` }} />
        ))}
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.edge, edgeStyle]} />
    </Animated.View>
  );
}

function Dot({ index, pos }) {
  const style = useAnimatedStyle(() => {
    const input = [(index - 1) * width, index * width, (index + 1) * width];
    return {
      width: interpolate(pos.value, input, [8, 20, 8], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(pos.value, input, ['#E2E8F0', PRIMARY_GREEN, '#E2E8F0']),
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

function LoginPreview({ pos }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(pos.value, [2 * width, 2.12 * width], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.loginPreview, style]}>
      <View style={styles.loginPreviewTopRow}>
        <View style={styles.loginPreviewWelcome}>
          <Text variant="h2" style={styles.loginPreviewHeading}>Welcome Back!</Text>
          <Text style={styles.loginPreviewSubheading}>Pick up where your next story begins.</Text>
        </View>
        <View style={styles.loginPreviewBrand}>
          <BookBazarLogo width={130} height={52} />
          <Text style={styles.loginPreviewEyebrow}>BOOKBAZAR</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const TutorialScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewH, setViewH] = useState(0);
  const [isLoginTransitioning, setIsLoginTransitioning] = useState(false);

  // THE single animation value: 0 .. (slides.length) * width
  const pos = useSharedValue(0);

  const isLastSlide = currentIndex >= LAST_INDEX;

  // JS-side bookkeeping
  const pageRef = useRef(0); // page we are on / turning to
  const turningRef = useRef(false); // true while a turn is animating
  const startPosRef = useRef(0); // pos when a finger drag began
  const lastPosRef = useRef(0); // latest pos during a finger drag
  const safetyTimer = useRef(null);

  useEffect(() => () => clearTimeout(safetyTimer.current), []);

  // button label follows the position
  const onIndexChange = useCallback(i => setCurrentIndex(Math.min(LAST_INDEX, i)), []);
  useAnimatedReaction(
    () => Math.round(pos.value / width),
    (cur, prev) => {
      if (cur !== prev) runOnJS(onIndexChange)(cur);
    }
  );

  const finishTurn = useCallback(() => {
    turningRef.current = false;
    clearTimeout(safetyTimer.current);
  }, []);

  const markTutorialSeen = useCallback(async () => {
    try {
      await AsyncStorage.setItem('@bookbazar/hasSeenTutorial', 'true');
    } catch (error) {
      console.warn('Unable to save tutorial state', error);
    }
  }, []);

  const finishLoginFlip = useCallback(async () => {
    clearTimeout(safetyTimer.current);
    await markTutorialSeen();
    navigation.replace('Login', { animation: 'none' });
  }, [markTutorialSeen, navigation]);

  // ONE function used by Next, swipes, everything.
  const goTo = useCallback(
    (target, fromPos, onComplete) => {
      const to = target * width;
      const dist = Math.abs(to - fromPos) / width; // 0..1+ pages
      const duration = Math.max(220, TURN_DURATION * Math.min(1, dist));

      turningRef.current = true;
      pageRef.current = target;
      clearTimeout(safetyTimer.current);
      safetyTimer.current = setTimeout(finishTurn, duration + 400); // never stay locked

      pos.value = withTiming(to, { duration, easing: EASING }, finished => {
        if (!finished) {
          runOnJS(finishTurn)();
          return;
        }
        if (onComplete) {
          runOnJS(onComplete)();
        } else {
          runOnJS(finishTurn)();
        }
      });
    },
    [pos, finishTurn]
  );

  const beginLoginFlip = useCallback(
    fromPos => {
      setIsLoginTransitioning(true);
      goTo(LAST_INDEX + 1, fromPos, finishLoginFlip);
    },
    [finishLoginFlip, goTo]
  );

  // finger swipes drive the SAME pos value
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        !turningRef.current &&
        Math.abs(g.dx) > 8 &&
        Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderGrant: () => {
        startPosRef.current = pageRef.current * width;
        lastPosRef.current = startPosRef.current;
      },
      onPanResponderMove: (_, g) => {
        const maxPos = (LAST_INDEX + (pageRef.current === LAST_INDEX ? 1 : 0)) * width;
        const next = Math.max(0, Math.min(maxPos, startPosRef.current - g.dx));
        lastPosRef.current = next;
        pos.value = next;
      },
      onPanResponderRelease: (_, g) => {
        const delta = -g.dx; // positive = dragged toward next page
        let target = pageRef.current;
        if (delta > width * 0.2 || g.vx < -0.5) target += 1;
        else if (delta < -width * 0.2 || g.vx > 0.5) target -= 1;
        target = Math.max(0, Math.min(LAST_INDEX + 1, target));
        if (target === LAST_INDEX + 1) {
          beginLoginFlip(lastPosRef.current);
        } else {
          goTo(target, lastPosRef.current);
        }
      },
      onPanResponderTerminate: () => {
        goTo(pageRef.current, lastPosRef.current);
      },
    })
  ).current;

  const handleNext = async () => {
    if (turningRef.current) return; // ignore taps while a turn is running
    if (pageRef.current < LAST_INDEX) {
      goTo(pageRef.current + 1, pageRef.current * width);
      return;
    }
    beginLoginFlip(pageRef.current * width);
  };

  const handleSkip = async () => {
    if (turningRef.current) return;
    turningRef.current = true;
    await markTutorialSeen();
    navigation.replace('Login');
  };

  const chromeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pos.value, [2 * width, 2.12 * width], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <SafeAreaView style={styles.container}>
      <LoginPreview pos={pos} />
      <StatusBar
        barStyle="dark-content"
        backgroundColor={isLoginTransitioning ? LOGIN_BACKGROUND : '#FFFFFF'}
      />

      <Animated.View style={[styles.header, chromeStyle]}>
        <TouchableOpacity onPress={handleSkip} activeOpacity={0.7} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </Animated.View>

      <View
        style={styles.slidesViewport}
        onLayout={e => setViewH(e.nativeEvent.layout.height)}>
        {viewH > 0 && (
          <>
            {slides.map((item, index) => (
              <Page key={item.id} item={item} index={index} pos={pos} H={viewH} />
            ))}
            {/* transparent layer that catches swipes */}
            <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers} />
          </>
        )}
      </View>

      <Animated.View style={[styles.dotsRow, chromeStyle]}>
        {slides.map((s, index) => (
          <Dot key={s.id} index={index} pos={pos} />
        ))}
      </Animated.View>

      <Animated.View style={[styles.bottomContainer, chromeStyle]}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleNext}
          activeOpacity={0.85}>
          <Text style={styles.actionButtonText}>
            {isLastSlide ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loginPreview: {
    flex: 1,
    backgroundColor: LOGIN_BACKGROUND,
    paddingHorizontal: 16,
    paddingTop: 26,
  },
  loginPreviewTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  loginPreviewWelcome: {
    paddingTop: 2,
  },
  loginPreviewHeading: {
    color: '#172019',
    fontWeight: '700',
  },
  loginPreviewSubheading: {
    color: '#7F8B82',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
    maxWidth: 225,
  },
  loginPreviewBrand: {
    alignItems: 'center',
  },
  loginPreviewEyebrow: {
    color: PRIMARY_GREEN,
    marginTop: 4,
    fontSize: 10,
    letterSpacing: 2,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    alignItems: 'flex-start',
  },
  skipButton: {
    paddingVertical: 6,
    paddingRight: 16,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
    color: PRIMARY_GREEN,
  },
  slidesViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  page: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 28,
    backfaceVisibility: 'hidden',
  },
  shadowRow: {
    flexDirection: 'row',
  },
  edge: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 2,
    backgroundColor: 'rgba(0,0,0,0.10)',
  },
  imageWrapper: {
    width: width * 0.8,
    height: width * 0.75,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slideImage: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
    minHeight: 158,
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: 12,
  },
  subtitleText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 22,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 18,
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  bottomContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 8,
  },
  actionButton: {
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 8,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});

export default TutorialScreen;