import { Bell, ChevronRight, Eye, EyeOff, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import type { IconType } from '../../types';
import { tap, usePressScale } from '../glass/Buttons';
import { GlassSurface } from '../glass/GlassSurface';
import { Gradient } from '../glass/Gradient';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const ROW = 44;
const NUMBER_H = 62;
const COLLAPSED_SCALE = 0.56;
const tabular = { fontVariant: ['tabular-nums' as const] };

/** Heights of the hero in both states. The screen pads its content by `expanded`, and scrolls `expanded - collapsed` before the hero pins. */
export function heroMetrics(topInset: number) {
  const top = topInset + 8;
  const numberExpanded = top + ROW + 50;
  const numberCollapsed = top + ROW + 10;
  const actionsTop = numberExpanded + NUMBER_H + 2 + 24;
  const expanded = actionsTop + 84 + 22;
  const collapsed = numberCollapsed + NUMBER_H * COLLAPSED_SCALE + 14;
  return { top, numberExpanded, numberCollapsed, actionsTop, expanded, collapsed, range: expanded - collapsed };
}

type HeroAction = { label: string; icon: IconType; onPress: () => void };

type CollapsingHeroProps = {
  scrollY: SharedValue<number>;
  topInset: number;
  initials: string;
  /** Formatted amount including the currency sign, e.g. "₦120,000". */
  balance: string;
  caption: string;
  hidden: boolean;
  hasUnread: boolean;
  onToggleHidden: () => void;
  onProfile: () => void;
  onNotifications: () => void;
  onAddMoney: () => void;
  circleActions: HeroAction[];
};

function GlassCircle({ icon: Icon, label, onPress, size = 44, dot }: { icon: IconType; label: string; onPress: () => void; size?: number; dot?: boolean }) {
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
      <GlassSurface radius={size / 2} scheme="dark" tint="rgba(255,255,255,0.07)" highlight={false} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={size > 50 ? 24 : 20} color="#FFFFFF" strokeWidth={1.8} />
      </GlassSurface>
      {dot ? <View style={{ position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF6B6B' }} /> : null}
    </AnimatedPressable>
  );
}

/**
 * The balance card. Dark gradient with a warm corner, a profile pill, two round glass buttons and a row of actions.
 * As the page scrolls it shortens: the actions and caption fade out, the amount shrinks up under the top row,
 * and once the range is used up it stays pinned there while the content slides beneath it.
 */
export function CollapsingHero({ scrollY, topInset, initials, balance, caption, hidden, hasUnread, onToggleHidden, onProfile, onNotifications, onAddMoney, circleActions }: CollapsingHeroProps) {
  const { width } = useWindowDimensions();
  const m = heroMetrics(topInset);
  const clamp = Extrapolation.CLAMP;
  const pillPress = usePressScale(0.97);
  const addPress = usePressScale(0.97);

  const shell = useAnimatedStyle(() => ({
    height: interpolate(scrollY.value, [0, m.range], [m.expanded, m.collapsed], clamp),
    borderBottomLeftRadius: interpolate(scrollY.value, [0, m.range], [20, 28], clamp),
    borderBottomRightRadius: interpolate(scrollY.value, [0, m.range], [20, 28], clamp),
    shadowOpacity: interpolate(scrollY.value, [0, m.range], [0.0, 0.3], clamp),
    elevation: interpolate(scrollY.value, [0, m.range], [0, 14], clamp),
  }));

  const clip = useAnimatedStyle(() => ({
    borderBottomLeftRadius: interpolate(scrollY.value, [0, m.range], [20, 28], clamp),
    borderBottomRightRadius: interpolate(scrollY.value, [0, m.range], [20, 28], clamp),
  }));

  const amount = useAnimatedStyle(() => ({
    top: interpolate(scrollY.value, [0, m.range], [m.numberExpanded, m.numberCollapsed], clamp),
    transform: [{ scale: interpolate(scrollY.value, [0, m.range], [1, COLLAPSED_SCALE], clamp) }],
    transformOrigin: '0% 0%',
  }));

  const fadeEarly = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.value, [0, m.range * 0.4], [1, 0], clamp) }));
  const actions = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, m.range * 0.55], [1, 0], clamp),
    transform: [{ translateY: interpolate(scrollY.value, [0, m.range], [0, 18], clamp) }],
  }));

  const actionsProps = useAnimatedProps(() => ({ pointerEvents: scrollY.value > m.range * 0.5 ? ('none' as const) : ('auto' as const) }));

  const symbol = balance.charAt(0);

  const digits = balance.slice(1);

  return (
    <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, backgroundColor: '#0A1128', shadowColor: '#05060B', shadowOffset: { width: 0, height: 10 }, shadowRadius: 20 }, shell]}>
      <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, clip]}>
        {/* Fixed height, so the warm corner slides out of view as the card shortens instead of squashing. */}
        <Gradient
          colors={['#06070C', '#0A1128', '#15245A', '#4A4261', '#7B606A']}
          locations={[0, 0.26, 0.54, 0.8, 1]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.95, y: 1 }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: m.expanded }}
        />
      </Animated.View>

      <View style={{ position: 'absolute', top: m.top, left: 20, right: 20, height: ROW, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel="Profile"
          onPress={() => { tap(); onProfile();}}
          onPressIn={pillPress.onPressIn}
          onPressOut={pillPress.onPressOut}
          style={pillPress.style}
        >
          <GlassSurface radius={22} scheme="dark" tint="rgba(255,255,255,0.07)" highlight={false} style={{ height: ROW, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 7, paddingRight: 12 }}>
            <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>{initials}</Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: '500', color: '#FFFFFF' }}>Profile</Text>
            <ChevronRight size={16} color="rgba(255,255,255,0.7)" />
          </GlassSurface>
        </AnimatedPressable>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <GlassCircle icon={hidden ? EyeOff : Eye} label={hidden ? 'Show balance' : 'Hide balance'} onPress={onToggleHidden} />
          <GlassCircle icon={Bell} label="Notifications" onPress={onNotifications} dot={hasUnread} />
        </View>
 
      </View>

      <Animated.Text style={[{ position: 'absolute', left: 20, top: m.top + ROW + 24, fontSize: 13, fontWeight: '500', letterSpacing: 1.2, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }, fadeEarly]}>Held in Pouches</Animated.Text>

      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 20, width: width - 40, height: NUMBER_H }, amount]}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[tabular, { fontSize: 56, lineHeight: NUMBER_H, fontWeight: '600', letterSpacing: -1.5, color: '#FFFFFF' }]}>
          <Text style={{ color: 'rgba(255,255,255,0.4)' }}>{hidden ? '₦' : symbol}</Text>
          {hidden ? '••••••' : digits}
        </Text>
      </Animated.View>

      <Animated.Text style={[tabular, { position: 'absolute', left: 21, top: m.numberExpanded + NUMBER_H + 2, fontSize: 14, color: 'rgba(255,255,255,0.7)' }, fadeEarly]}>{hidden ? '₦ ••••••' : caption}</Animated.Text>

      <Animated.View animatedProps={actionsProps} style={[{ position: 'absolute', left: 20, right: 20, top: m.actionsTop, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }, actions]}>
        {circleActions.map((action) => (
          <View key={action.label} style={{ alignItems: 'center', gap: 6 }}>
            <GlassCircle icon={action.icon} label={action.label} onPress={action.onPress} size={64} />
            <Text style={{ fontSize: 11.5, fontWeight: '500', color: 'rgba(255,255,255,0.7)' }}>{action.label}</Text>
          </View>
        ))}
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel="Add money"
          onPress={() => {
            tap();
            onAddMoney();
          }}
          onPressIn={addPress.onPressIn}
          onPressOut={addPress.onPressOut}
          style={[addPress.style, { flex: 1 }]}
        >
          <GlassSurface radius={32} scheme="dark" tint="rgba(255,255,255,0.16)" highlight={false} style={{ height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Plus size={22} color="#FFFFFF" strokeWidth={2} />
            {/* <Text style={{ fontSize: 16, fontWeight: '600', color: '#FFFFFF' }}>Add money</Text> */}
          </GlassSurface>
        </AnimatedPressable>
      </Animated.View>
    </Animated.View>
  );
}