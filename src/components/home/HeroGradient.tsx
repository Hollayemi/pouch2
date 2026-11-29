import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { gradients } from '../../theme/colors';
import { Orb } from '../glass/Aurora';
import { Gradient } from '../glass/Gradient';

type HeroGradientProps = {
  /** Pager offset. The glows drift with it so swiping feels like moving through one space. */
  scrollX?: SharedValue<number>;
  pageWidth?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Saturated brand gradient with three breathing glows: a pale one behind the cards
 * (what makes the glass read as glass), a sky one top right, and a mint one low left.
 */
export function HeroGradient({ scrollX, pageWidth = 1, style }: HeroGradientProps) {
  const { width } = useWindowDimensions();
  const local = useSharedValue(0);
  const x = scrollX ?? local;
  const breathe = useSharedValue(0);

  useEffect(() => {
    breathe.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [breathe]);

  const pale = useAnimatedStyle(() => {
    const p = x.value / pageWidth;
    return {
      opacity: interpolate(breathe.value, [0, 1], [0.7, 1]),
      transform: [
        { translateX: interpolate(p, [0, 1, 2], [0, -width * 0.18, -width * 0.3], 'clamp') },
        { scale: interpolate(breathe.value, [0, 1], [0.92, 1.1]) },
      ],
    };
  });
  const sky = useAnimatedStyle(() => {
    const p = x.value / pageWidth;
    return {
      transform: [
        { translateX: interpolate(p, [0, 1, 2], [0, -width * 0.3, -width * 0.5], 'clamp') },
        { scale: interpolate(breathe.value, [0, 1], [1.08, 0.94]) },
      ],
    };
  });
  const mint = useAnimatedStyle(() => {
    const p = x.value / pageWidth;
    return {
      opacity: interpolate(p, [0, 1, 2], [0.55, 0.9, 1], 'clamp'),
      transform: [
        { translateX: interpolate(p, [0, 1, 2], [0, width * 0.25, width * 0.45], 'clamp') },
        { scale: interpolate(breathe.value, [0, 1], [0.95, 1.12]) },
      ],
    };
  });

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, style]}>
      <Gradient colors={gradients.hero} locations={[0, 0.3, 0.62, 1]} start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }} style={StyleSheet.absoluteFill} />
      <Animated.View style={[{ position: 'absolute', top: -width * 0.25, right: -width * 0.45 }, sky]}>
        <Orb id="hero-sky" size={width * 1.3} color="#6FA8FF" opacity={0.5} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', top: '12%', left: width * 0.05 }, pale]}>
        <Orb id="hero-pale" size={width * 1.0} color="#FFFFFF" opacity={0.3} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', bottom: -width * 0.35, left: -width * 0.3 }, mint]}>
        <Orb id="hero-mint" size={width * 1.0} color="#6FFBBE" opacity={0.3} />
      </Animated.View>
    </View>
  );
}
