import { BellRing, BusFront, Check, GraduationCap, House, Lock, Utensils } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { gradients, night } from '../../theme/colors';
import { Gradient } from '../glass/Gradient';
import { GlassSurface } from '../glass/GlassSurface';
import { Breathe, PouchCard, Sheen } from '@/components/home/PouchCard';

export const VISUAL_W = 360;
export const VISUAL_H = 340;

const tabular = { fontVariant: ['tabular-nums' as const] };

type PagerProps = { scrollX: SharedValue<number>; pageWidth: number; index: number };

/** Scales the fixed composition down to the space the screen leaves. Never clips sideways, so cards can bleed off the edge. */
export function FitVisual({ children }: { children: ReactNode }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const scale = box.w && box.h ? Math.min(1.12, (box.h - 12) / VISUAL_H, box.w / VISUAL_W) : 0;
  return (
    <View className="flex-1 items-center justify-center" onLayout={onLayout}>
      <View style={{ width: VISUAL_W, height: VISUAL_H, opacity: scale ? 1 : 0, transform: [{ scale }] }}>{children}</View>
    </View>
  );
}

/**
 * Scroll-linked entrance: cards rise and fade in as their page arrives, staggered by `order`.
 * The first page has nothing to scroll from, so it plays a short entrance on mount.
 */
function Reveal({ scrollX, pageWidth, index, order = 0, rotate = 0, children, style }: PagerProps & { order?: number; rotate?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const anim = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, scrollX.value / pageWidth - (index - 1)));
    const local = Math.min(1, Math.max(0, (t - order * 0.08) / 0.6));
    return { opacity: local, transform: [{ translateY: (1 - local) * 34 }, { scale: 0.92 + 0.08 * local }] };
  });
  return (
    <Animated.View entering={index === 0 ? FadeInDown.delay(150 + order * 140).duration(700) : undefined} style={[{ position: 'absolute', transform: [{ rotate: `${rotate}deg` }] }, style]}>
      <Animated.View style={anim}>{children}</Animated.View>
    </Animated.View>
  );
}

const Badge = ({ children }: { children: ReactNode }) => (
  <View className="h-8 w-8 items-center justify-center rounded-full bg-white/25">{children}</View>
);

/* 1. Vault ---------------------------------------------------------------- */

export function VaultVisual(p: PagerProps) {
  return (
    <View style={{ width: VISUAL_W, height: VISUAL_H }}>
      <Reveal {...p} order={0} rotate={-11} style={{ left: -22, top: 190 }}>
        <Breathe delay={800} amplitude={6}>
          <PouchCard width={236} height={150} plain label="School feeding" amount="₦20,000" caption="Releases daily" sheenDelay={3600} />
        </Breathe>
      </Reveal>
      <Reveal {...p} order={1} rotate={8} style={{ left: 96, top: 28 }}>
        <Breathe>
          <PouchCard
            width={282}
            height={178}
            label="Work transport"
            amount="₦45,000"
            caption="Locked until Mon, 7:00 AM"
            badge={
              <Badge>
                <Lock size={15} color="#FFFFFF" strokeWidth={2.6} />
              </Badge>
            }
          />
        </Breathe>
      </Reveal>
    </View>
  );
}

/* 2. Schedule ------------------------------------------------------------- */

const DAYS = [
  { day: 'Monday', status: 'done' },
  { day: 'Tuesday', status: 'done' },
  { day: 'Wednesday', status: 'today' },
] as const;

export function ScheduleVisual(p: PagerProps) {
  return (
    <View style={{ width: VISUAL_W, height: VISUAL_H }}>
      <Reveal {...p} order={0} rotate={9} style={{ left: 112, top: 214 }}>
        <Breathe delay={900} amplitude={5}>
          <PouchCard width={226} height={122} plain label="Next release" amount="₦2,500" caption="Thursday, 7:00 AM" sheenDelay={3000} />
        </Breathe>
      </Reveal>

      <Reveal {...p} order={1} rotate={-7} style={{ left: 22, top: 58 }}>
        <Breathe>
          <GlassSurface radius={28} scheme="light" style={{ width: 272 }} className="p-5">
            <Sheen width={272} delay={1200} />
            <View className="flex-row items-center justify-between">
              <Text className="text-[15px] font-semibold text-white">Work transport</Text>
              <View className="rounded-full bg-white/25 px-2.5 py-1">
                <Text className="text-[11px] font-semibold text-white" style={tabular}>
                  ₦2,500/day
                </Text>
              </View>
            </View>
            <View className="mt-3 gap-2.5">
              {DAYS.map(({ day, status }) => (
                <View key={day} className="flex-row items-center gap-3">
                  {status === 'done' ? (
                    <View className="h-6 w-6 items-center justify-center rounded-full bg-white">
                      <Check size={14} color="#0A2A78" strokeWidth={3.4} />
                    </View>
                  ) : (
                    <View className="h-6 w-6 items-center justify-center rounded-full border-2 border-white">
                      <View className="h-2 w-2 rounded-full bg-white" />
                    </View>
                  )}
                  <Text className={`flex-1 text-[14px] ${status === 'today' ? 'font-bold text-white' : 'font-medium text-white/85'}`}>{day}</Text>
                  <Text className="text-[13px] text-white/80" style={tabular}>
                    {status === 'today' ? 'Today, 7:00 AM' : '₦2,500'}
                  </Text>
                </View>
              ))}
            </View>
          </GlassSurface>
        </Breathe>
      </Reveal>

      <Reveal {...p} order={2} rotate={5} style={{ left: 150, top: -2 }}>
        <Breathe delay={400} amplitude={5} tilt={1.6}>
          <GlassSurface radius={20} scheme="light" variant="clear" className="flex-row items-center gap-2.5 py-2.5 pl-3 pr-4">
            <Gradient colors={gradients.mint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="h-8 w-8 items-center justify-center rounded-full">
              <BellRing size={16} color={night[950]} strokeWidth={2.6} />
            </Gradient>
            <View>
              <Text className="text-[13px] font-semibold text-white" style={tabular}>
                +₦2,500 credited
              </Text>
              <Text className="text-[11px] text-white/80">Right on time</Text>
            </View>
          </GlassSurface>
        </Breathe>
      </Reveal>
    </View>
  );
}

/* 3. Use cases ------------------------------------------------------------ */

type UseCase = { label: string; amount: string; caption: string; Icon: typeof House; colors: readonly [string, string]; ink: string };

const CASES: UseCase[] = [
  { label: 'Transport', amount: '₦2,500', caption: 'Every weekday', Icon: BusFront, colors: ['#4AA3FF', '#0866CE'], ink: '#FFFFFF' },
  { label: 'Feeding', amount: '₦1,500', caption: 'Daily lunch', Icon: Utensils, colors: ['#6FFBBE', '#1CC98F'], ink: night[950] },
  { label: 'School fees', amount: '₦90,000', caption: 'Each term', Icon: GraduationCap, colors: ['#FFD28A', '#FF9F5A'], ink: night[950] },
];

function CaseCard({ item, delay }: { item: UseCase; delay: number }) {
  return (
    <GlassSurface radius={28} scheme="light" style={{ width: 236, height: 120 }} className="justify-between p-4">
      <Sheen width={236} delay={delay} />
      <Gradient colors={item.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="h-10 w-10 items-center justify-center rounded-2xl">
        <item.Icon size={20} color={item.ink} strokeWidth={2.4} />
      </Gradient>
      <View>
        <Text className="text-[13px] font-semibold text-white/85">
          {item.label} <Text className="font-normal text-white/70">· {item.caption}</Text>
        </Text>
        <Text className="text-[26px] font-bold leading-[32px] tracking-tight text-white" style={tabular}>
          {item.amount}
        </Text>
      </View>
    </GlassSurface>
  );
}

export function UseCasesVisual(p: PagerProps) {
  return (
    <View style={{ width: VISUAL_W, height: VISUAL_H }}>
      <Reveal {...p} order={0} rotate={-11} style={{ left: -10, top: 212 }}>
        <Breathe delay={1200} amplitude={5}>
          <CaseCard item={CASES[0]} delay={4200} />
        </Breathe>
      </Reveal>
      <Reveal {...p} order={1} rotate={-2} style={{ left: 52, top: 114 }}>
        <Breathe delay={600} amplitude={6}>
          <CaseCard item={CASES[1]} delay={2800} />
        </Breathe>
      </Reveal>
      <Reveal {...p} order={2} rotate={9} style={{ left: 118, top: 18 }}>
        <Breathe>
          <CaseCard item={CASES[2]} delay={1400} />
        </Breathe>
      </Reveal>
    </View>
  );
}
