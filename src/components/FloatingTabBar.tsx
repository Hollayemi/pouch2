import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Activity, House, User, WalletCards } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconType } from '../types';
import { tap } from './glass/Buttons';
import { GlassSurface } from './glass/GlassSurface';
import { Gradient } from './glass/Gradient';

const ICONS: Record<string, IconType> = {
  index: House,
  pouches: WalletCards,
  activity: Activity,
  profile: User,
};

const PAD = 6;
const ITEM_H = 58;
const INDICATOR_INSET = 3;
const RADIUS = 26;

type TabItemProps = {
  icon: IconType;
  label: string;
  focused: boolean;
  onPress: () => void;
};

/** Icon over a small label. The active one lifts slightly and turns white on the sliding pill. */
function TabItem({ icon: Icon, label, focused, onPress }: TabItemProps) {
  const lift = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    lift.value = withSpring(focused ? 1 : 0, { damping: 14, stiffness: 240 });
  }, [focused, lift]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -1.5 * lift.value }, { scale: 1 + 0.08 * lift.value }],
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      style={{ flex: 1, height: ITEM_H, alignItems: 'center', justifyContent: 'center', gap: 3 }}
    >
      <Animated.View style={iconStyle}>
        <Icon size={22} color={focused ? '#FFFFFF' : '#5B667A'} strokeWidth={focused ? 2.3 : 2} />
      </Animated.View>
      <Text style={{ fontSize: 10.5, lineHeight: 13, fontWeight: focused ? '700' : '600', letterSpacing: 0.2, color: focused ? '#FFFFFF' : '#667085' }}>{label}</Text>
    </Pressable>
  );
}

/**
 * Floating liquid glass tab bar. A navy pill with a mint notch slides under the active tab, so switching
 * tabs reads as one object moving rather than icons swapping colour.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const slot = state.routes.length ? Math.max(0, width - PAD * 2) / state.routes.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(state.index * slot, { damping: 17, stiffness: 210, mass: 0.9 });
  }, [state.index, slot, x]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }}>
      <View
        style={{
          borderRadius: 34,
          shadowColor: '#0A1A40',
          shadowOffset: { width: 0, height: 12 },
          shadowOpacity: 0.16,
          shadowRadius: 24,
          elevation: 12,
        }}
      >
        <GlassSurface radius={34} scheme="light" tint="rgba(238,241,248,0.88)" onLayout={onLayout} style={{ padding: PAD, flexDirection: 'row' }}>
          {slot > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  left: PAD + INDICATOR_INSET,
                  top: PAD,
                  width: Math.max(0, slot - INDICATOR_INSET * 2),
                  height: ITEM_H,
                  borderRadius: RADIUS,
                  shadowColor: '#3B97FF',
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.34,
                  shadowRadius: 12,
                  elevation: 6,
                },
                indicator,
              ]}
            >
              <Gradient colors={['#16275A', '#080D1C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: RADIUS, overflow: 'hidden', alignItems: 'center' }}>
                <Gradient pointerEvents="none" colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 26 }} />
                <View pointerEvents="none" style={{ marginTop: 5, width: 16, height: 3, borderRadius: 2, backgroundColor: '#6FFBBE', opacity: 0.95 }} />
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: RADIUS, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }]} />
              </Gradient>
            </Animated.View>
          )}
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const label = descriptors[route.key]?.options.title ?? route.name;
            const onPress = () => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                tap();
                navigateToTab(route.key);
              }
            };
            return <TabItem key={route.key} icon={ICONS[route.name] ?? House} label={label} focused={focused} onPress={onPress} />;
          })}
        </GlassSurface>
      </View>
    </View>
  );
}