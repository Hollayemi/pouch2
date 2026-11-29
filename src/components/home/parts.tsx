import { Check, ChevronRight, Eye, EyeOff, Lock, Plus } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { night } from '../../theme/colors';
import type { IconType } from '../../types';
import { tap, usePressScale } from '../glass/Buttons';
import { GlassSurface } from '../glass/GlassSurface';
import { Gradient } from '../glass/Gradient';
import { Breathe, Sheen } from '@/components/home/PouchCard';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const tabular = { fontVariant: ['tabular-nums' as const] };
const MASK = '₦ ••••••';

/** White surface used by every card on the page. The hairline and soft shadow keep it readable over the white fade. */
export const card = {
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#EDF0F6',
  shadowColor: '#0A1A40',
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.07,
  shadowRadius: 18,
  elevation: 3,
} as const;

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View className="mt-1 flex-row items-center justify-between">
      <Text className="text-[19px] font-bold tracking-tight text-night-950">{title}</Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10} className="flex-row items-center gap-0.5 active:opacity-60">
          <Text className="text-[14px] font-semibold text-[#0866CE]">{action}</Text>
          <ChevronRight size={16} color="#0866CE" />
        </Pressable>
      ) : null}
    </View>
  );
}

/* ------------------------------ Balance hero ----------------------------- */

type HeroBalanceCardProps = {
  balance: string;
  protectedAmount: string;
  hidden: boolean;
  onToggleHidden: () => void;
  onAddMoney: () => void;
};

/** The one glass card on the page: soft diagonal bloom, a slow sheen, and a gentle breathing float. */
export function HeroBalanceCard({ balance, protectedAmount, hidden, onToggleHidden, onAddMoney }: HeroBalanceCardProps) {
  const press = usePressScale(0.96);
  return (
    <Breathe amplitude={3} tilt={0}>
      <GlassSurface radius={32} scheme="light" tint="rgba(255,255,255,0.10)" className="h-[196px] justify-between p-5">
        <Gradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.36)', 'rgba(255,255,255,0)']}
          locations={[0.1, 0.5, 0.95]}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
        />
        <Sheen width={360} delay={1400} />

        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Text className="text-[17px] font-medium text-white/75">Your balance</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
              onPress={onToggleHidden}
              hitSlop={10}
              className="active:opacity-60"
            >
              {hidden ? <EyeOff size={18} color="rgba(255,255,255,0.8)" /> : <Eye size={18} color="rgba(255,255,255,0.8)" />}
            </Pressable>
          </View>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel="Add money"
            onPress={() => {
              tap();
              onAddMoney();
            }}
            onPressIn={press.onPressIn}
            onPressOut={press.onPressOut}
            style={press.style}
          >
            <GlassSurface radius={20} scheme="light" variant="clear" className="h-10 flex-row items-center gap-1.5 px-3.5">
              <Plus size={16} color="#FFFFFF" strokeWidth={2.6} />
              <Text className="text-[14px] font-semibold text-white">Add money</Text>
            </GlassSurface>
          </AnimatedPressable>
        </View>

        <View>
          <Text className="text-[40px] font-bold leading-[46px] tracking-tight text-white" style={tabular}>
            {hidden ? MASK : balance}
          </Text>
          <View className="mt-1 flex-row items-center gap-1.5">
            <Lock size={13} color="rgba(255,255,255,0.85)" strokeWidth={2.6} />
            <Text className="text-[13px] font-medium text-white/85" style={tabular}>
              {hidden ? MASK : protectedAmount} protected
            </Text>
          </View>
        </View>
      </GlassSurface>
    </Breathe>
  );
}

/* --------------------------------- Tiles --------------------------------- */

type TileProps = {
  icon: IconType;
  label: string;
  /** With a value the tile shows a figure. Without one it is an action tile with the label at the bottom. */
  value?: string;
  iconColor?: string;
  onPress?: () => void;
};

export function Tile({ icon: Icon, label, value, iconColor = '#080D1C', onPress }: TileProps) {
  const press = usePressScale(0.97);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={() => {
        tap();
        onPress?.();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[press.style, card, { flex: 1, height: 112, borderRadius: 26, padding: 16, justifyContent: 'space-between' }]}
    >
      <Icon size={24} color={iconColor} strokeWidth={2} />
      {value ? (
        <View>
          <Text className="text-[13px] text-[#667085]">{label}</Text>
          <Text className="mt-0.5 text-[20px] font-bold tracking-tight text-night-950" style={tabular}>
            {value}
          </Text>
        </View>
      ) : (
        <Text className="text-[17px] font-semibold tracking-tight text-night-950">{label}</Text>
      )}
    </AnimatedPressable>
  );
}

/* ------------------------------- Setup card ------------------------------ */

const RING = 56;
const STROKE = 6;
const RADIUS = (RING - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;

function ProgressRing({ progress }: { progress: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(progress, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [progress, t]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: CIRC * (1 - t.value) }));
  return (
    <Svg width={RING} height={RING} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={RING / 2} cy={RING / 2} r={RADIUS} stroke="#E8EEF9" strokeWidth={STROKE} fill="none" />
      <AnimatedCircle
        cx={RING / 2}
        cy={RING / 2}
        r={RADIUS}
        stroke="#0866CE"
        strokeWidth={STROKE}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={CIRC}
        animatedProps={animatedProps}
      />
    </Svg>
  );
}

export function SetupCard({ done, total, onPress }: { done: number; total: number; onPress: () => void }) {
  const press = usePressScale(0.98);
  const finished = done >= total;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`Get set up, ${done} of ${total} complete`}
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[press.style, card, { borderRadius: 26, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }]}
    >
      <View className="items-center justify-center">
        <ProgressRing progress={total ? done / total : 0} />
        {finished ? (
          <View className="absolute">
            <Check size={20} color="#0866CE" strokeWidth={3} />
          </View>
        ) : null}
      </View>
      <View className="flex-1">
        <Text className="text-[17px] font-semibold tracking-tight text-night-950">{finished ? 'You are all set' : 'Get set up'}</Text>
        <Text className="mt-0.5 text-[14px] text-[#667085]">
          {done} of {total} complete
        </Text>
      </View>
      <ChevronRight size={20} color="#080D1C" />
    </AnimatedPressable>
  );
}

/* ----------------------------- Next release ------------------------------ */

export function NextReleaseCard({ amount, title, detail, onPress }: { amount?: string; title?: string; detail?: string; onPress?: () => void }) {
  const press = usePressScale(0.985);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel="Next release"
      disabled={!onPress}
      onPress={() => {
        tap();
        onPress?.();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[press.style, card, { borderRadius: 26, padding: 20, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }]}
    >
      {amount ? (
        <>
          <View>
            <Text className="text-[28px] font-bold tracking-tight text-night-950" style={tabular}>
              {amount}
            </Text>
            <Text className="mt-0.5 text-[14px] text-[#667085]">Next release</Text>
          </View>
          <View className="items-end pt-1">
            <Text className="text-[15px] font-semibold text-night-950">{title}</Text>
            <Text className="mt-0.5 text-right text-[13px] leading-[18px] text-[#667085]">{detail}</Text>
          </View>
        </>
      ) : (
        <>
          <View>
            <Text className="text-[22px] font-bold tracking-tight text-night-950">No releases yet</Text>
            <Text className="mt-0.5 text-[14px] text-[#667085]">Since you joined</Text>
          </View>
          <Text className="max-w-[150px] pt-1 text-right text-[13px] leading-[18px] text-[#667085]">Your next release will be shown here</Text>
        </>
      )}
    </AnimatedPressable>
  );
}

/* ------------------------------ Activity list ---------------------------- */

export function ActivityList({ children }: { children: ReactNode }) {
  return <View style={[card, { borderRadius: 26, overflow: 'hidden' }]}>{children}</View>;
}

export function ActivityItem({ icon: Icon, title, time, amount, category, positive, last }: { icon: IconType; title: string; time: string; amount: string; category: string; positive?: boolean; last?: boolean }) {
  return (
    <View className={`min-h-[76px] flex-row items-center px-4 py-3 ${last ? '' : 'border-b border-[#EDF0F6]'}`}>
      <View className="h-11 w-11 items-center justify-center rounded-full bg-[#F1F4FA]">
        <Icon size={20} color={positive ? '#12A594' : night[950]} strokeWidth={2.1} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-[15px] font-semibold text-night-950" numberOfLines={1}>
          {title}
        </Text>
        <Text className="mt-0.5 text-[12px] text-[#8793A8]">{time}</Text>
      </View>
      <View className="items-end">
        <Text className={`text-[15px] font-semibold ${positive ? 'text-[#12A594]' : 'text-night-950'}`} style={tabular}>
          {amount}
        </Text>
        <Text className="mt-0.5 text-[12px] text-[#8793A8]">{category}</Text>
      </View>
    </View>
  );
}
