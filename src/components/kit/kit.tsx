import { Check, ChevronRight, Info, ShieldAlert, TriangleAlert } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { X } from 'lucide-react-native';
import type { IconType } from '../../types';
import { GlassSurface } from '../glass/GlassSurface';
import { Breathe, Sheen } from '../home/PouchCard';
import { getErrorMessage } from '../../redux/config/errors';
import { Doodle, type DoodleName } from './Doodle';

export const tabular = { fontVariant: ['tabular-nums' as const] };

/** Surface used for grouped content inside the white sheet. */
export function Card({ children, className = '', padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
  return <View className={`overflow-hidden rounded-[24px] border border-[#E9EEF6] bg-[#F6F8FC] ${padded ? 'p-4' : ''} ${className}`}>{children}</View>;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-[18px] font-bold tracking-tight text-night-950">{title}</Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10} className="flex-row items-center gap-0.5 active:opacity-60">
          <Text className="text-[14px] font-semibold text-[#0866CE]">{action}</Text>
          <ChevronRight size={16} color="#0866CE" />
        </Pressable>
      ) : null}
    </View>
  );
}

export type Tone = 'success' | 'warn' | 'danger' | 'info' | 'neutral';
const TONES: Record<Tone, { bg: string; fg: string }> = {
  success: { bg: '#E3F6F1', fg: '#0B8574' },
  warn: { bg: '#FFF2DC', fg: '#A5620A' },
  danger: { bg: '#FFE9EA', fg: '#C93A3F' },
  info: { bg: '#E4EEFF', fg: '#0866CE' },
  neutral: { bg: '#EEF1F6', fg: '#4B5567' },
};

export function StatusPill({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const t = TONES[tone];
  return (
    <View className="self-start rounded-full px-2.5 py-1" style={{ backgroundColor: t.bg }}>
      <Text className="text-[11px] font-bold tracking-wide" style={{ color: t.fg }}>
        {label}
      </Text>
    </View>
  );
}

export function InfoNote({ tone = 'info', children, icon }: { tone?: Tone; children: ReactNode; icon?: IconType }) {
  const t = TONES[tone];
  const Icon = icon ?? (tone === 'danger' ? ShieldAlert : tone === 'warn' ? TriangleAlert : tone === 'success' ? Check : Info);
  return (
    <View className="flex-row gap-3 rounded-2xl p-3.5" style={{ backgroundColor: t.bg }}>
      <Icon size={19} color={t.fg} />
      <Text className="flex-1 text-[13.5px] leading-5 text-[#2C3A52]">{children}</Text>
    </View>
  );
}

export function KeyValue({ label, value, strong, last }: { label: string; value: ReactNode; strong?: boolean; last?: boolean }) {
  return (
    <View className={`flex-row items-start justify-between gap-4 py-3 ${last ? '' : 'border-b border-[#E9EEF6]'}`}>
      <Text className="text-[14px] text-[#667085]">{label}</Text>
      {typeof value === 'string' ? (
        <Text className={`max-w-[62%] text-right text-[14px] ${strong ? 'font-bold' : 'font-semibold'} text-night-950`} style={tabular}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: Array<{ value: T; label: string }>; value: T; onChange: (value: T) => void }) {
  return (
    <View className="flex-row rounded-2xl bg-[#EAEFF7] p-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`h-11 flex-1 items-center justify-center rounded-xl ${selected ? 'bg-white' : ''}`}
            style={selected ? { shadowColor: '#0A1A40', shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 } : undefined}
          >
            <Text className={`text-[14px] ${selected ? 'font-bold text-night-950' : 'font-medium text-[#667085]'}`}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function OptionCard({ title, description, selected, onPress, icon: Icon }: { title: string; description?: string; selected: boolean; onPress: () => void; icon?: IconType }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`flex-row items-center gap-3.5 rounded-[22px] border p-4 ${selected ? 'border-night-950 bg-white' : 'border-[#E3E8F1] bg-[#F6F8FC]'}`}
    >
      {Icon ? (
        <View className={`h-11 w-11 items-center justify-center rounded-2xl ${selected ? 'bg-night-950' : 'bg-white'}`}>
          <Icon size={21} color={selected ? '#FFFFFF' : '#0866CE'} />
        </View>
      ) : null}
      <View className="flex-1">
        <Text className="text-[16px] font-semibold tracking-tight text-night-950">{title}</Text>
        {description ? <Text className="mt-0.5 text-[13px] leading-[18px] text-[#667085]">{description}</Text> : null}
      </View>
      <View className={`h-6 w-6 items-center justify-center rounded-full border-2 ${selected ? 'border-night-950 bg-night-950' : 'border-[#C5CCD9]'}`}>
        {selected ? <Check size={14} color="#FFFFFF" strokeWidth={3.4} /> : null}
      </View>
    </Pressable>
  );
}

export function ListRow({ icon: Icon, title, subtitle, right, onPress, last, danger }: { icon: IconType; title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; last?: boolean; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className={`min-h-[68px] flex-row items-center gap-3.5 px-4 py-3 active:bg-[#EEF2F8] ${last ? '' : 'border-b border-[#E9EEF6]'}`}
    >
      <View className={`h-11 w-11 items-center justify-center rounded-full ${danger ? 'bg-[#FFE9EA]' : 'bg-white'}`}>
        <Icon size={20} color={danger ? '#C93A3F' : '#0866CE'} />
      </View>
      <View className="flex-1">
        <Text className={`text-[15px] font-semibold ${danger ? 'text-[#C93A3F]' : 'text-night-950'}`}>{title}</Text>
        {subtitle ? <Text className="mt-0.5 text-[13px] leading-[18px] text-[#667085]">{subtitle}</Text> : null}
      </View>
      {right}
      {onPress ? <ChevronRight size={19} color="#9AA4B5" /> : null}
    </Pressable>
  );
}

export function ProgressBar({ progress, tone = 'info' }: { progress: number; tone?: 'info' | 'success' }) {
  return (
    <View className="h-2 overflow-hidden rounded-full bg-[#E3EAF6]">
      <View className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%`, backgroundColor: tone === 'success' ? '#12A594' : '#0866CE' }} />
    </View>
  );
}

/** An empty list or screen. Give it a `doodle` for the hand-drawn look, or an `icon` for a plain glyph. */
export function EmptyState({ icon: Icon, doodle, title, body, action }: { icon?: IconType; doodle?: DoodleName; title: string; body: string; action?: ReactNode }) {
  return (
    <View className="items-center gap-2 rounded-[24px] border border-dashed border-[#D5DCE8] px-6 py-9">
      {doodle ? (
        <View className="mb-1 h-[92px] w-[92px] items-center justify-center rounded-full bg-[#EEF3FB]">
          <Doodle name={doodle} size={62} color="#0B2A5B" />
        </View>
      ) : Icon ? (
        <View className="mb-1 h-14 w-14 items-center justify-center rounded-full bg-[#EEF3FB]">
          <Icon size={26} color="#0866CE" />
        </View>
      ) : null}
      <Text className="text-center text-[17px] font-bold text-night-950">{title}</Text>
      <Text className="mb-2 max-w-[300px] text-center text-[14px] leading-5 text-[#667085]">{body}</Text>
      {action}
    </View>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <View className="items-center gap-3 py-6">
      <ActivityIndicator color="#0866CE" />
      {label ? <Text className="text-[14px] text-[#667085]">{label}</Text> : null}
    </View>
  );
}

/**
 * What a screen shows while its data is loading, or when the request failed.
 * Pass the query's `isLoading` and `error`; `onRetry` is usually the query's `refetch`.
 */
export function QueryGate({ loading, error, onRetry, label = 'Loading…' }: { loading: boolean; error?: unknown; onRetry?: () => void; label?: string }) {
  if (loading || !error) return <Spinner label={label} />;
  return (
    <EmptyState
      icon={TriangleAlert}
      title="Couldn't load this"
      body={getErrorMessage(error)}
      action={onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} className="rounded-full bg-night-950 px-5 py-2.5 active:opacity-80">
          <Text className="text-[14px] font-semibold text-white">Try again</Text>
        </Pressable>
      ) : undefined}
    />
  );
}

/** Large naira entry used for deposits, allocations and refunds. Whole naira only. */
export function MoneyInput({ value, onChangeText, error, autoFocus }: { value: string; onChangeText: (digits: string) => void; error?: string; autoFocus?: boolean }) {
  const display = value ? Number(value).toLocaleString('en-NG') : '';
  return (
    <View>
      <View className={`h-[84px] flex-row items-center rounded-[22px] border px-5 ${error ? 'border-[#E5484D] bg-white' : 'border-[#E3E8F1] bg-[#F3F6FB]'}`}>
        <Text className="text-[34px] font-bold text-[#8793A8]">₦</Text>
        <TextInput
          value={display}
          onChangeText={(text) => onChangeText(text.replace(/[^0-9]/g, '').replace(/^0+/, '').slice(0, 10))}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor="#B6BECC"
          autoFocus={autoFocus}
          selectionColor="#0866CE"
          className="ml-2 h-full flex-1 text-[34px] font-bold text-night-950"
          style={[tabular, { minWidth: 0 }]}
          accessibilityLabel="Amount in naira"
        />
      </View>
      {error ? <Text className="ml-1 mt-1.5 text-[13px] text-[#E5484D]">{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, onPress, selected }: { label: string; onPress: () => void; selected?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`h-10 items-center justify-center rounded-full border px-4 ${selected ? 'border-night-950 bg-night-950' : 'border-[#DDE3EC] bg-white'}`}
    >
      <Text className={`text-[13.5px] font-semibold ${selected ? 'text-white' : 'text-night-950'}`}>{label}</Text>
    </Pressable>
  );
}

export function StepIndicator({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <View className="mb-3 gap-2 px-1">
      <View className="flex-row items-center justify-between">
        <Text className="text-[12px] font-bold uppercase tracking-[1.4px] text-white/70">
          Step {step} of {total}
        </Text>
        <Text className="text-[12px] font-semibold text-white/90">{label}</Text>
      </View>
      <View className="flex-row gap-1.5">
        {Array.from({ length: total }, (_, index) => (
          <View key={index} className={`h-1.5 flex-1 rounded-full ${index < step ? 'bg-white' : 'bg-white/25'}`} />
        ))}
      </View>
    </View>
  );
}

/** Glass card for the hero slot. Native Liquid Glass on iOS 26, frosted elsewhere, with a slow sheen and breathing. */
export function GlassHero({ children, height }: { children: ReactNode; height?: number }) {
  return (
    <Breathe amplitude={2.5} tilt={0}>
      <GlassSurface radius={30} scheme="light" tint="rgba(255,255,255,0.10)" style={height ? { minHeight: height } : undefined} className="p-5">
        <Sheen width={380} delay={1200} />
        {children}
      </GlassSurface>
    </Breathe>
  );
}

/** Compact action pills that sit inside a hero card. The first is solid white, the others translucent. */
export function HeroActions({ actions }: { actions: Array<{ label: string; icon: IconType; onPress: () => void; primary?: boolean }> }) {
  return (
    <View className="mt-4 flex-row gap-2.5">
      {actions.map(({ label, icon: Icon, onPress, primary }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={onPress}
          className={`h-11 flex-1 flex-row items-center justify-center gap-2 rounded-2xl ${primary ? 'bg-white active:bg-white/85' : 'bg-white/20 active:bg-white/30'}`}
        >
          <Icon size={17} color={primary ? '#080D1C' : '#FFFFFF'} strokeWidth={2.4} />
          <Text className={`text-[14.5px] font-semibold ${primary ? 'text-night-950' : 'text-white'}`}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** White bottom sheet for pickers. */
export function SheetModal({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <Pressable accessibilityLabel="Close" onPress={onClose} className="absolute inset-0" />
        <View className="max-h-[86%] rounded-t-[32px] bg-white px-5 pb-8 pt-3">
          <View className="mb-4 h-1.5 w-12 self-center rounded-full bg-[#DDE3EC]" />
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-[22px] font-bold tracking-tight text-night-950">{title}</Text>
            <Pressable accessibilityLabel="Close" onPress={onClose} className="h-10 w-10 items-center justify-center rounded-full bg-[#F0F3F8] active:opacity-60">
              <X size={20} color="#080D1C" />
            </Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}
