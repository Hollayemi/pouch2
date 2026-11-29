import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Activity, House, User, WalletCards } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconType } from '../types';
import { tap } from './glass/Buttons';
import { GlassSurface } from './glass/GlassSurface';

const ICONS: Record<string, IconType> = {
  index: House,
  pockets: WalletCards,
  activity: Activity,
  profile: User,
};

const PAD = 6;
const ITEM_H = 56;

/**
 * Floating liquid glass tab bar. A near-black square slides under the active icon,
 * so switching tabs feels like one object moving rather than icons swapping colour.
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
    <View style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 22, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }}>
      <View
        style={{
          borderRadius: 34,
          shadowColor: '#0A1A40',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.14,
          shadowRadius: 22,
          elevation: 10,
        }}
      >
        <GlassSurface radius={34} scheme="light" tint="rgba(238,241,248,0.86)" onLayout={onLayout} style={{ padding: PAD, flexDirection: 'row' }}>
          {slot > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[{ position: 'absolute', left: PAD, top: PAD, width: slot, height: ITEM_H, borderRadius: 26, backgroundColor: '#080D1C' }, indicator]}
            />
          )}
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const Icon = ICONS[route.name] ?? House;
            const label = descriptors[route.key]?.options.title ?? route.name;
            const onPress = () => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                tap();
                navigateToTab(route.key);
              }
            };
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: focused }}
                onPress={onPress}
                style={{ flex: 1, height: ITEM_H, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon size={24} color={focused ? '#FFFFFF' : '#4B5567'} strokeWidth={focused ? 2.3 : 2} />
              </Pressable>
            );
          })}
        </GlassSurface>
      </View>
    </View>
  );
}
