import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { gradients, night } from '../../theme/colors';
import type { IconType } from '../../types';
import { Gradient } from './Gradient';
import { GlassSurface } from './GlassSurface';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function usePressScale(to = 0.97) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return {
    style,
    onPressIn: () => {
      scale.value = withSpring(to, { damping: 18, stiffness: 320 });
    },
    onPressOut: () => {
      scale.value = withSpring(1, { damping: 14, stiffness: 260 });
    },
  };
}

export const tap = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IconType;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** Primary call to action: blue gradient, top sheen, soft blue glow. */
export function GradientButton({ label, onPress, icon: Icon, disabled, accessibilityLabel }: ButtonProps) {
  const press = usePressScale();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[
        press.style,
        {
          borderRadius: 20,
          shadowColor: night.glow,
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: disabled ? 0 : 0.42,
          shadowRadius: 22,
          elevation: disabled ? 0 : 10,
        },
      ]}
    >
      <Gradient
        colors={disabled ? gradients.actionDisabled : gradients.action}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className="h-[58px] flex-row items-center justify-center gap-2.5 overflow-hidden rounded-[20px] px-6"
      >
        <Gradient
          pointerEvents="none"
          colors={gradients.sheen}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 30, opacity: disabled ? 0.25 : 1 }}
        />
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }]}
        />
        <Text className={`text-[17px] font-semibold tracking-tight ${disabled ? 'text-white/50' : 'text-white'}`}>
          {label}
        </Text>
        {Icon && <Icon size={20} color={disabled ? 'rgba(255,255,255,0.5)' : '#FFFFFF'} strokeWidth={2.4} />}
      </Gradient>
    </AnimatedPressable>
  );
}

/** Secondary action on a glass pill. */
export function GlassButton({ label, onPress, icon: Icon, accessibilityLabel }: ButtonProps) {
  const press = usePressScale(0.98);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={press.style}
    >
      <GlassSurface radius={20} className="h-[54px] flex-row items-center justify-center gap-2.5 px-6">
        {Icon && <Icon size={20} color="#FFFFFF" strokeWidth={2.2} />}
        <Text className="text-base font-semibold tracking-tight text-white">{label}</Text>
      </GlassSurface>
    </AnimatedPressable>
  );
}

/** Low-emphasis text action. */
export function TextAction({ label, onPress, align = 'center' }: { label: string; onPress: () => void; align?: 'center' | 'right' }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={10}
      className={`h-[54px] justify-center active:opacity-60 ${align === 'right' ? 'items-end' : 'items-center'}`}
    >
      <Text className="text-[15px] font-medium text-white/70">{label}</Text>
    </Pressable>
  );
}

/** Round glass icon button, 44pt target. */
export function GlassIconButton({ icon: Icon, onPress, label }: { icon: IconType; onPress: () => void; label: string }) {
  const press = usePressScale(0.92);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={press.style}
    >
      <GlassSurface radius={22} variant="clear" scheme="light" className="h-11 w-11 items-center justify-center">
        <Icon size={21} color="#FFFFFF" strokeWidth={2.2} />
      </GlassSurface>
    </AnimatedPressable>
  );
}

/** Pouch mark: mint to blue gradient tile with a bold P. Swap for the real logo when ready. */
export function LogoMark({ withWord = true, size = 'md', tone = 'light' }: { withWord?: boolean; size?: 'sm' | 'md'; tone?: 'light' | 'dark' }): ReactNode {
  const small = size === 'sm';
  return (
    <View className={`flex-row items-center ${small ? 'gap-2' : 'gap-2.5'}`}>
      <Gradient
        colors={gradients.mint}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        className={`items-center justify-center ${small ? 'h-[26px] w-[26px] rounded-[9px]' : 'h-9 w-9 rounded-[12px]'}`}
      >
        <Text className={`font-extrabold text-night-950 ${small ? 'text-[15px]' : 'text-[20px]'}`}>P</Text>
      </Gradient>
      {withWord && (
        <Text className={`font-bold tracking-tight ${small ? 'text-[15px]' : 'text-[20px]'} ${tone === 'light' ? 'text-white' : 'text-night-950'}`}>Pouch</Text>
      )}
    </View>
  );
}

/** Primary action on light surfaces: near-black pill with a chevron, as in the welcome flow. */
export function BlackButton({ label, onPress, disabled, chevron = true, accessibilityLabel }: { label: string; onPress: () => void; disabled?: boolean; chevron?: boolean; accessibilityLabel?: string }) {
  const press = usePressScale();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[
        press.style,
        {
          height: 58,
          borderRadius: 20,
          backgroundColor: disabled ? '#C5CCD9' : '#080D1C',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          shadowColor: '#080D1C',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: disabled ? 0 : 0.22,
          shadowRadius: 18,
          elevation: disabled ? 0 : 6,
        },
      ]}
    >
      <Text className="text-[17px] font-semibold tracking-tight text-white">{label}</Text>
      {chevron && <ChevronRight size={20} color="#FFFFFF" strokeWidth={2.4} />}
    </AnimatedPressable>
  );
}

/** Secondary action on light surfaces. */
export function OutlineButton({ label, onPress, icon: Icon, disabled }: { label: string; onPress: () => void; icon?: IconType; disabled?: boolean }) {
  const press = usePressScale(0.98);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[press.style, { height: 54, borderRadius: 20, borderWidth: 1, borderColor: '#DDE3EC', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: disabled ? 0.45 : 1 }]}
    >
      {Icon && <Icon size={20} color="#080D1C" strokeWidth={2.2} />}
      <Text className="text-base font-semibold tracking-tight text-night-950">{label}</Text>
    </AnimatedPressable>
  );
}
