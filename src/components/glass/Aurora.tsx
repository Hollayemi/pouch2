import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useEffect } from 'react';
import { gradients, night } from '../../theme/colors';
import { Gradient } from './Gradient';

export function Orb({ id, size, color, opacity }: { id: string; size: number; color: string; opacity: number }) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
          <Stop offset="50%" stopColor={color} stopOpacity={opacity * 0.32} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

type AuroraProps = {
  /** 'vivid' for hero moments (welcome slides). 'subtle' keeps the gradient barely visible for app screens. */
  intensity?: 'vivid' | 'subtle';
  /** Horizontal scroll offset of a pager. Moves the glows so the page feels like one space. */
  scrollX?: SharedValue<number>;
  /** Width of one page, used to normalise scrollX. */
  pageWidth?: number;
};

/**
 * Full-bleed backdrop: a deep navy diagonal gradient with three soft radial glows
 * (brand blue, mint, indigo) that breathe slowly and drift with the pager.
 */
export function Aurora({ scrollX, pageWidth = 1, intensity = 'vivid' }: AuroraProps) {
  const subtle = intensity === 'subtle';
  const { width, height } = useWindowDimensions();
  const local = useSharedValue(0);
  const x = scrollX ?? local;
  const breathe = useSharedValue(0);

  useEffect(() => {
    breathe.value = withRepeat(withTiming(1, { duration: 7000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [breathe]);

  const blue = useAnimatedStyle(() => {
    const p = x.value / pageWidth;
    return {
      transform: [
        { translateX: interpolate(p, [0, 1, 2], [0, -width * 0.35, -width * 0.6], 'clamp') },
        { translateY: interpolate(p, [0, 1, 2], [0, height * 0.08, height * 0.02], 'clamp') },
        { scale: interpolate(breathe.value, [0, 1], [1, 1.08]) },
      ],
    };
  });

  const mint = useAnimatedStyle(() => {
    const p = x.value / pageWidth;
    return {
      opacity: interpolate(p, [0, 1, 2], [0.55, 1, 0.8], 'clamp'),
      transform: [
        { translateX: interpolate(p, [0, 1, 2], [0, width * 0.3, width * 0.5], 'clamp') },
        { translateY: interpolate(p, [0, 1, 2], [0, -height * 0.12, -height * 0.05], 'clamp') },
        { scale: interpolate(breathe.value, [0, 1], [1.06, 0.96]) },
      ],
    };
  });

  const indigo = useAnimatedStyle(() => {
    const p = x.value / pageWidth;
    return {
      transform: [
        { translateX: interpolate(p, [0, 2], [0, -width * 0.2], 'clamp') },
        { scale: interpolate(breathe.value, [0, 1], [0.96, 1.06]) },
      ],
    };
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Gradient
        colors={subtle ? gradients.backgroundSubtle : gradients.background}
        locations={[0, 0.35, 0.7, 1]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[{ position: 'absolute', top: -height * 0.12, right: -width * 0.55 }, blue]}>
        <Orb id="orb-blue" size={width * 1.5} color={night.glow} opacity={subtle ? 0.17 : 0.55} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', bottom: -height * 0.16, left: -width * 0.5 }, mint]}>
        <Orb id="orb-mint" size={width * 1.3} color={night.mint} opacity={subtle ? 0.06 : 0.26} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', top: height * 0.34, left: -width * 0.3 }, indigo]}>
        <Orb id="orb-indigo" size={width * 1.0} color="#5B6CFF" opacity={subtle ? 0.07 : 0.22} />
      </Animated.View>
      {/* Settles the lower third so text and buttons keep their contrast. */}
      <Gradient
        colors={['rgba(5,10,28,0)', 'rgba(5,10,28,0.72)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.4 }}
      />
    </View>
  );
}
