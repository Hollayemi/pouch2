import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { BlackButton, LogoMark } from '../components/glass/Buttons';
import { Gradient } from '../components/glass/Gradient';
import { FitVisual, ScheduleVisual, UseCasesVisual, VaultVisual } from '../components/onboarding/visuals';
import { HeroGradient } from '@/components/home/HeroGradient';

const MAX_WIDTH = 480;

type OnboardingScreenProps = {
  onLogin: () => void;
  onSignUp: () => void;
};

type Slide = { title: string; body: string; Visual: typeof VaultVisual };

const SLIDES: Slide[] = [
  {
    title: 'Money that waits until you need it',
    body: 'Send your money to Pouch once. We keep it locked and safe, so it cannot be spent before its day.',
    Visual: VaultVisual,
  },
  {
    title: 'Paid out exactly when you choose',
    body: 'Pick the days, the time and the amount. Pouch sends each release to your bank account on schedule.',
    Visual: ScheduleVisual,
  },
  {
    title: 'One Pouch for\nevery need',
    body: 'Daily transport, school feeding, rent or any occasion. Deposit when you can, then plan your releases.',
    Visual: UseCasesVisual,
  },
];

function Dot({ index, scrollX, pageWidth }: { index: number; scrollX: SharedValue<number>; pageWidth: number }) {
  const style = useAnimatedStyle(() => {
    const p = scrollX.value / pageWidth;
    const range = [index - 1, index, index + 1];
    return {
      width: interpolate(p, range, [8, 26, 8], 'clamp'),
      backgroundColor: interpolateColor(p, range, ['rgba(8,13,28,0.16)', '#080D1C', 'rgba(8,13,28,0.16)']),
    };
  });
  return <Animated.View style={[{ height: 8, borderRadius: 4 }, style]} />;
}

/** Copy sits stacked in one fixed box and cross-fades with the swipe, lagging a little behind it. */
function SlideCopy({ slide, index, scrollX, pageWidth, compact }: { slide: Slide; index: number; scrollX: SharedValue<number>; pageWidth: number; compact: boolean }) {
  const style = useAnimatedStyle(() => {
    const p = scrollX.value / pageWidth - index;
    return {
      opacity: interpolate(p, [-1, -0.5, 0, 0.5, 1], [0, 0, 1, 0, 0], 'clamp'),
      transform: [{ translateX: p * -pageWidth * 0.18 }],
    };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Text className={`font-bold tracking-tight text-night-950 ${compact ? 'text-[29px] leading-[34px]' : 'text-[34px] leading-[40px]'}`}>{slide.title}</Text>
      <Text className={`mt-3 text-[#4B5567] ${compact ? 'text-[15px] leading-[22px]' : 'text-base leading-6'}`}>{slide.body}</Text>
    </Animated.View>
  );
}

export function OnboardingScreen({ onLogin, onSignUp }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const pageWidth = Math.min(width, MAX_WIDTH);
  const compact = height < 700;

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
  });
  useAnimatedReaction(
    () => Math.round(scrollX.value / pageWidth),
    (next, prev) => {
      if (next !== prev) scheduleOnRN(setIndex, Math.max(0, Math.min(next, SLIDES.length - 1)));
    },
    [pageWidth],
  );
  const goTo = (i: number) => scrollRef.current?.scrollTo({ x: i * pageWidth, animated: true });

  // Bottom block has a known height, so the white fade can be placed exactly above it on any screen.
  const copyHeight = compact ? 152 : 180;
  const bottomPad = Math.max(insets.bottom, 16) + 8;
  const bottomHeight = copyHeight + 24 + 8 + 22 + 58 + 14 + 24 + bottomPad;
  const whiteFrom = height - bottomHeight;

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="light" />
      <HeroGradient scrollX={scrollX} pageWidth={pageWidth} />
      {/* Melts the gradient into the white sheet that holds the copy. */}
      <Gradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', '#FFFFFF']}
        locations={[0, 0.55, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', left: 0, right: 0, top: whiteFrom - 150, height: 154 }}
      />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: whiteFrom + 4, bottom: 0, backgroundColor: '#FFFFFF' }} />

      <View className="flex-1 self-center" style={{ width: pageWidth, paddingTop: insets.top }}>
        <View className="h-14 justify-center px-7">
          <LogoMark />
        </View>

        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          bounces={false}
          decelerationRate="fast"
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          style={{ flex: 1 }}
        >
          {SLIDES.map((slide, i) => (
            <View key={slide.title} style={{ width: pageWidth }}>
              <FitVisual>
                <slide.Visual scrollX={scrollX} pageWidth={pageWidth} index={i} />
              </FitVisual>
            </View>
          ))}
        </Animated.ScrollView>

        <View className="px-7" style={{ paddingBottom: bottomPad }}>
          <View style={{ height: copyHeight }}>
            {SLIDES.map((slide, i) => (
              <SlideCopy key={slide.title} slide={slide} index={i} scrollX={scrollX} pageWidth={pageWidth} compact={compact} />
            ))}
          </View>

          <View className="mb-[22px] mt-6 flex-row items-center gap-2">
            {SLIDES.map((slide, i) => (
              <Dot key={slide.title} index={i} scrollX={scrollX} pageWidth={pageWidth} />
            ))}
          </View>

          <BlackButton label={isLast ? 'Create account' : 'Continue'} onPress={isLast ? onSignUp : () => goTo(index + 1)} />

          <View className="mt-3.5 h-6 flex-row items-center justify-center">
            <Text className="text-[15px] text-[#4B5567]">Already signed up? </Text>
            <Pressable accessibilityRole="button" onPress={onLogin} hitSlop={10} className="active:opacity-60">
              <Text className="text-[15px] font-bold text-night-950">Log in</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}
