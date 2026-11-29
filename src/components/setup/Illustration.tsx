import { BellRing, CalendarDays, Check, Clock3, Lock, Sparkles } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { night } from '../../theme/colors';
import type { IconType } from '../../types';
import { Gradient } from '../glass/Gradient';
import { GlassSurface } from '../glass/GlassSurface';
import { Breathe, Sheen } from '../home/PouchCard';

export const ILLUSTRATION_W = 340;
export const ILLUSTRATION_H = 330;

type Variant = { top: IconType; bottom: IconType; amount: string; label: string };

/** One set of glyphs per step. The shapes stay put so the page feels like the same object changing meaning. */
export const VARIANTS: Variant[] = [
  { top: Clock3, bottom: BellRing, amount: '₦2,500', label: 'Every weekday' },
  { top: Sparkles, bottom: Lock, amount: '₦45,000', label: 'Work transport' },
  { top: CalendarDays, bottom: Check, amount: '₦750', label: 'Next release' },
];

/**
 * Flat colour discs behind a tilted glass card, after the reference.
 * Everything breathes on its own rhythm; the glass catches a sweep of light now and then.
 */
export function Illustration({ variant }: { variant: number }) {
  const v = VARIANTS[variant % VARIANTS.length];
  const Top = v.top;
  const Bottom = v.bottom;

  return (
    <View style={{ width: ILLUSTRATION_W, height: ILLUSTRATION_H }}>
      <Breathe amplitude={4} tilt={0} style={{ position: 'absolute', left: 20, top: 18 }}>
        <Gradient colors={['#2F6BFF', '#0A3AD2']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} className="h-[232px] w-[232px] items-center rounded-full">
          <View style={{ marginTop: 54, width: 96, height: 96, borderRadius: 48, borderWidth: 17, borderColor: '#FFFFFF' }} />
        </Gradient>
      </Breathe>

      <Breathe delay={700} amplitude={5} tilt={0} style={{ position: 'absolute', left: 204, top: 34 }}>
        <View className="h-[116px] w-[116px] items-center justify-center rounded-full bg-[#4A2EF0]">
          <Top size={52} color="#FFFFFF" strokeWidth={2.4} />
        </View>
      </Breathe>

      <Breathe delay={1300} amplitude={5} tilt={0} style={{ position: 'absolute', left: 186, top: 150 }}>
        <View className="h-[150px] w-[150px] items-center justify-center rounded-full bg-[#0E1B4F]">
          <Gradient colors={['#6FFBBE', '#2ED3A0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="h-[68px] w-[68px] items-center justify-center rounded-full">
            <Bottom size={32} color={night[950]} strokeWidth={2.6} />
          </Gradient>
        </View>
      </Breathe>

      <View style={{ position: 'absolute', left: 8, top: 136, transform: [{ rotate: '13deg' }] }}>
        <Breathe delay={300} amplitude={6} tilt={1.4}>
          <GlassSurface radius={32} scheme="light" tint="rgba(255,255,255,0.10)" style={{ width: 236, height: 156 }} className="justify-end p-5">
            <Gradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']}
              locations={[0.05, 0.5, 0.95]}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 0 }}
              style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
            />
            <Sheen width={236} delay={1800} />
            <View className="absolute right-6 top-[54px] h-[26px] w-[26px] rounded-full bg-white" />
            <Text className="text-[12px] font-semibold uppercase tracking-[1.3px] text-white/80">{v.label}</Text>
            <Text className="mt-0.5 text-[28px] font-bold leading-[34px] tracking-tight text-white" style={{ fontVariant: ['tabular-nums'] }}>
              {v.amount}
            </Text>
          </GlassSurface>
        </Breathe>
      </View>
    </View>
  );
}
