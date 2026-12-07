import { ChevronRight, Plus } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import type { IconType } from '../../types';
import { tap, usePressScale } from '../glass/Buttons';
import { ProgressBar, StatusPill, tabular, type Tone } from '../kit/kit';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const MASK = '₦ ••••••';

/** White surface used by every card on the dashboard. The hairline and soft shadow keep it readable over the white fade. */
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

/* --------------------------------- Tiles --------------------------------- */

export function Tile({ icon: Icon, label, value, hint, iconColor = '#080D1C', onPress, hidden }: { icon: IconType; label: string; value: string; hint?: string; iconColor?: string; onPress?: () => void; hidden?: boolean }) {
  const press = usePressScale(0.97);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      onPress={() => {
        tap();
        onPress?.();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[press.style, card, { flex: 1, minHeight: 120, borderRadius: 26, padding: 16, justifyContent: 'space-between' }]}
    >
      <View className="flex-row items-center justify-between">
        <View style={{ width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: `${iconColor}1A` }}>
          <Icon size={20} color={iconColor} strokeWidth={2.2} />
        </View>
      </View>
      <View>
        <Text className="text-[13px] font-medium text-[#667085]">{label}</Text>
        <Text className="mt-0.5 text-[20px] font-bold tracking-tight text-night-950" style={tabular}>
          {hidden ? MASK : value}
        </Text>
        {hint ? <Text className="mt-0.5 text-[11.5px] text-[#8793A8]">{hint}</Text> : null}
      </View>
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
      <AnimatedCircle cx={RING / 2} cy={RING / 2} r={RADIUS} stroke="#0866CE" strokeWidth={STROKE} strokeLinecap="round" fill="none" strokeDasharray={CIRC} animatedProps={animatedProps} />
    </Svg>
  );
}

export function SetupCard({ done, total, nextTitle, nextHint, onPress }: { done: number; total: number; nextTitle: string; nextHint: string; onPress: () => void }) {
  const press = usePressScale(0.98);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`Get set up, ${done} of ${total} complete. Next: ${nextTitle}`}
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[press.style, card, { borderRadius: 26, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }]}
    >
      <ProgressRing progress={total ? done / total : 0} />
      <View className="flex-1">
        <Text className="text-[12px] font-semibold uppercase tracking-[1.2px] text-[#8793A8]">
          Get set up · {done} of {total}
        </Text>
        <Text className="mt-0.5 text-[16px] font-semibold tracking-tight text-night-950">{nextTitle}</Text>
        <Text className="text-[13px] text-[#667085]">{nextHint}</Text>
      </View>
      <ChevronRight size={20} color="#080D1C" />
    </AnimatedPressable>
  );
}

/* ----------------------------- Next release ------------------------------ */

export function NextReleaseCard({ amount, title, detail, status, onPress }: { amount?: string; title?: string; detail?: string; status?: { label: string; tone: Tone }; onPress?: () => void }) {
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
      style={[press.style, card, { borderRadius: 26, padding: 20, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }]}
    >
      {amount ? (
        <>
          <View>
            <Text className="text-[28px] font-bold tracking-tight text-night-950" style={tabular}>
              {amount}
            </Text>
            <Text className="mt-0.5 text-[14px] text-[#667085]">Next release</Text>
          </View>
          <View className="items-end gap-1.5 pt-1">
            <Text className="text-[15px] font-semibold text-night-950">{title}</Text>
            <Text className="text-right text-[13px] leading-[18px] text-[#667085]">{detail}</Text>
            {status ? <StatusPill label={status.label} tone={status.tone} /> : null}
          </View>
        </>
      ) : (
        <>
          <View>
            <Text className="text-[22px] font-bold tracking-tight text-night-950">No releases yet</Text>
            <Text className="mt-0.5 text-[14px] text-[#667085]">Nothing scheduled</Text>
          </View>
          <Text className="max-w-[150px] pt-1 text-right text-[13px] leading-[18px] text-[#667085]">Your next release will be shown here</Text>
        </>
      )}
    </AnimatedPressable>
  );
}

/* ----------------------------- Schedule card ----------------------------- */

export function ScheduleCard({ title, amount, progress, summary, detail, onPress }: { title: string; amount: string; progress: number; summary: string; detail: string; onPress: () => void }) {
  const press = usePressScale(0.985);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${title} schedule`}
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      style={[press.style, card, { borderRadius: 26, padding: 16, gap: 12 }]}
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-[16px] font-semibold tracking-tight text-night-950">{title}</Text>
        <Text className="text-[16px] font-bold text-night-950" style={tabular}>
          {amount}
        </Text>
      </View>
      <ProgressBar progress={progress} tone="success" />
      <View className="flex-row items-center justify-between">
        <Text className="text-[12.5px] text-[#667085]">{summary}</Text>
        <Text className="text-[12.5px] text-[#667085]">{detail}</Text>
      </View>
    </AnimatedPressable>
  );
}

export function ListCard({ children }: { children: React.ReactNode }) {
  return <View style={[card, { borderRadius: 26, overflow: 'hidden' }]}>{children}</View>;
}

/* ----------------------------- Pouches row ------------------------------- */

const POUCH_TINTS = [
  { bg: '#DCE9FF', fg: '#0866CE' },
  { bg: '#E6FAF2', fg: '#009668' },
  { bg: '#ECE9FF', fg: '#5B3FD1' },
  { bg: '#FFF4E5', fg: '#B54708' },
] as const;

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'P';

function PouchBubble({ label, onPress, children, bg }: { label: string; onPress: () => void; children: React.ReactNode; bg: string }) {
  const press = usePressScale(0.94);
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
      style={[press.style, { width: 72, alignItems: 'center', gap: 8 }]}
    >
      <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>{children}</View>
      <Text className="text-[12.5px] font-medium text-night-950" numberOfLines={1}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

/** A row of round bubbles, one per Pouch, with a "New" bubble first. Mirrors the quick-transfer row in the design reference. */
export function PouchesRow({ pouches, onNew, onOpen }: { pouches: Array<{ id: string; name: string }>; onNew: () => void; onOpen: (id: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}>
      <PouchBubble label="New" onPress={onNew} bg="#EEF1F6">
        <Plus size={26} color="#080D1C" strokeWidth={1.8} />
      </PouchBubble>
      {pouches.map((pouch, index) => {
        const tint = POUCH_TINTS[index % POUCH_TINTS.length];
        return (
          <PouchBubble key={pouch.id} label={pouch.name} onPress={() => onOpen(pouch.id)} bg={tint.bg}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: tint.fg }}>{initialsOf(pouch.name)}</Text>
          </PouchBubble>
        );
      })}
    </ScrollView>
  );
}