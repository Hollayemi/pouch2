import { useEffect, type ReactNode } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LogoMark } from '../glass/Buttons';
import { GlassSurface } from '../glass/GlassSurface';
import { Gradient } from '../glass/Gradient';

const tabular = { fontVariant: ['tabular-nums' as const] };

/** A soft highlight that sweeps across glass every few seconds, like light catching its edge. */
export function Sheen({ width, delay = 0 }: { width: number; delay?: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      delay,
      withRepeat(withSequence(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.quad) }), withDelay(4600, withTiming(0, { duration: 0 }))), -1),
    );
  }, [delay, t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(t.value, [0, 1], [-width * 0.5, width * 1.3]) }, { rotate: '16deg' }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -60, bottom: -60, width: width * 0.3 }, style]}>
      <Gradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
    </Animated.View>
  );
}

/** Idle breathing: gentle rise and fall, a hair of rotation and scale. Desync cards with `delay`. */
export function Breathe({ children, delay = 0, amplitude = 7, tilt = 1.2, style }: { children: ReactNode; delay?: number; amplitude?: number; tilt?: number; style?: StyleProp<ViewStyle> }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [delay, t]);
  const anim = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(t.value, [0, 1], [-amplitude, amplitude]) },
      { rotate: `${interpolate(t.value, [0, 1], [-tilt, tilt])}deg` },
      { scale: interpolate(t.value, [0, 1], [0.99, 1.015]) },
    ],
  }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

type PouchCardProps = {
  width?: number;
  height?: number;
  label: string;
  amount: string;
  caption?: string;
  chip?: string;
  badge?: ReactNode;
  sheenDelay?: number;
  /** Hide the logo row on the smaller, background cards. */
  plain?: boolean;
};

/** A pocket drawn as a liquid glass card. Native Liquid Glass on iOS 26, frosted fallback elsewhere. */
export function PouchCard({ width = 280, height = 176, label, amount, caption, chip, badge, sheenDelay = 1500, plain }: PouchCardProps) {
  return (
    <GlassSurface radius={28} scheme="light" style={{ width, height }} className="justify-between p-5">
      <Sheen width={width} delay={sheenDelay} />
      <View className="flex-row items-center justify-between">
        {plain ? <View /> : <LogoMark size="sm" />}
        {badge}
      </View>
      <View>
        <Text className="text-[11px] font-semibold uppercase tracking-[1.4px] text-white/75">{label}</Text>
        <Text className="mt-1 text-[30px] font-bold leading-[36px] tracking-tight text-white" style={tabular}>
          {amount}
        </Text>
        {(caption || chip) && (
          <View className="mt-2 flex-row items-center justify-between">
            <Text className="text-[12px] text-white/80">{caption}</Text>
            {chip ? (
              <View className="rounded-full bg-white/25 px-2.5 py-1">
                <Text className="text-[11px] font-semibold text-white">{chip}</Text>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </GlassSurface>
  );
}
