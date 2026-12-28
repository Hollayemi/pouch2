import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Landmark, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { dateKeyParts, formatKeyLong, formatTimeKey12, isWeekendKey, weekdayOfKey } from '../../domain/lagos';
import type { Bank } from '../../domain/providers';
import { useListBanksQuery } from '../../redux/slices/bankApi';
import { SheetModal } from './kit';

const pad = (value: number) => String(value).padStart(2, '0');
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function FieldShell({ label, icon: Icon, value, hint, onPress, error }: { label: string; icon: typeof CalendarDays; value: string; hint?: string; onPress: () => void; error?: boolean }) {
  return (
    <View className="gap-2">
      <Text className="ml-1 text-[13px] font-semibold text-[#4B5567]">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value}`}
        onPress={onPress}
        className={`h-14 flex-row items-center gap-3 rounded-2xl border bg-[#F3F6FB] px-4 active:bg-white ${error ? 'border-[#E5484D]' : 'border-[#E3E8F1]'}`}
      >
        <Icon size={19} color="#0866CE" />
        <Text className="flex-1 text-[16px] text-night-950">{value}</Text>
        <ChevronRight size={18} color="#9AA4B5" />
      </Pressable>
      {hint ? <Text className="ml-1 text-[12.5px] leading-[18px] text-[#667085]">{hint}</Text> : null}
    </View>
  );
}

/** Calendar over Lagos date keys, so the result never depends on the phone's own timezone. */
export function DateField({ label, value, onChange, minKey, disableWeekends, hint, error }: { label: string; value: string; onChange: (key: string) => void; minKey: string; disableWeekends?: boolean; hint?: string; error?: boolean }) {
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(value);
  const initial = dateKeyParts(value);
  const [cursor, setCursor] = useState({ year: initial.year, month: initial.month });
  const min = dateKeyParts(minKey);

  const cells = useMemo(() => {
    const first = weekdayOfKey(`${cursor.year}-${pad(cursor.month)}-01`);
    const days = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate();
    return Array.from({ length: 42 }, (_, index) => {
      const day = index - first + 1;
      return day >= 1 && day <= days ? day : null;
    });
  }, [cursor]);

  const canGoBack = cursor.year * 12 + cursor.month > min.year * 12 + min.month;
  const shift = (amount: number) =>
    setCursor((current) => {
      const index = current.year * 12 + (current.month - 1) + amount;
      return { year: Math.floor(index / 12), month: (index % 12) + 1 };
    });

  const open = () => {
    const parts = dateKeyParts(value);
    setPending(value);
    setCursor({ year: parts.year, month: parts.month });
    setVisible(true);
  };

  return (
    <>
      <FieldShell label={label} icon={CalendarDays} value={formatKeyLong(value)} hint={hint} onPress={open} error={error} />
      <SheetModal visible={visible} onClose={() => setVisible(false)} title={label}>
        <View className="mb-2 flex-row items-center justify-between">
          <Pressable accessibilityLabel="Previous month" disabled={!canGoBack} onPress={() => shift(-1)} className={`h-10 w-10 items-center justify-center rounded-full bg-[#F0F3F8] ${canGoBack ? '' : 'opacity-30'}`}>
            <ChevronLeft size={20} color="#080D1C" />
          </Pressable>
          <Text className="text-[16px] font-bold text-night-950">
            {MONTHS[cursor.month - 1]} {cursor.year}
          </Text>
          <Pressable accessibilityLabel="Next month" onPress={() => shift(1)} className="h-10 w-10 items-center justify-center rounded-full bg-[#F0F3F8]">
            <ChevronRight size={20} color="#080D1C" />
          </Pressable>
        </View>
        <View className="flex-row flex-wrap">
          {WEEKDAYS.map((day, index) => (
            <View key={`h${index}`} className="h-9 w-[14.285%] items-center justify-center">
              <Text className="text-[11px] font-bold text-[#9AA4B5]">{day}</Text>
            </View>
          ))}
          {cells.map((day, index) => {
            if (!day) return <View key={`e${index}`} className="h-11 w-[14.285%]" />;
            const key = `${cursor.year}-${pad(cursor.month)}-${pad(day)}`;
            const disabled = key < minKey || (!!disableWeekends && isWeekendKey(key));
            const selected = key === pending;
            return (
              <View key={key} className="h-11 w-[14.285%] items-center justify-center">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={formatKeyLong(key)}
                  disabled={disabled}
                  onPress={() => setPending(key)}
                  className={`h-10 w-10 items-center justify-center rounded-full ${selected ? 'bg-night-950' : ''}`}
                >
                  <Text className={`text-[14px] ${selected ? 'font-bold text-white' : disabled ? 'text-[#C5CCD9]' : 'font-medium text-night-950'}`}>{day}</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
        {disableWeekends ? <Text className="mt-2 text-center text-[12.5px] text-[#667085]">Weekends are unavailable for weekdays-only schedules.</Text> : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onChange(pending);
            setVisible(false);
          }}
          className="mt-4 h-[54px] items-center justify-center rounded-2xl bg-night-950 active:opacity-85"
        >
          <Text className="text-[16px] font-semibold text-white">Use this date</Text>
        </Pressable>
      </SheetModal>
    </>
  );
}

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = ['00', '15', '30', '45'];

function parts(time: string) {
  const [h, m] = time.split(':').map(Number);
  return { hour: h % 12 || 12, minute: pad(m), period: h >= 12 ? 'PM' : 'AM' } as const;
}

const toTime = (hour: number, minute: string, period: 'AM' | 'PM') => `${pad(period === 'AM' ? hour % 12 : (hour % 12) + 12)}:${minute}`;

export function TimeField({ label, value, onChange, hint, error }: { label: string; value: string; onChange: (time: string) => void; hint?: string; error?: boolean }) {
  const [visible, setVisible] = useState(false);
  const current = parts(value);
  const [hour, setHour] = useState<number>(current.hour);
  const [minute, setMinute] = useState<string>(current.minute);
  const [period, setPeriod] = useState<'AM' | 'PM'>(current.period);

  const open = () => {
    const p = parts(value);
    setHour(p.hour);
    setMinute(p.minute);
    setPeriod(p.period);
    setVisible(true);
  };

  return (
    <>
      <FieldShell label={label} icon={Clock3} value={`${formatTimeKey12(value)} (Lagos time)`} hint={hint} onPress={open} error={error} />
      <SheetModal visible={visible} onClose={() => setVisible(false)} title={label}>
        <Text className="mb-5 text-center text-[34px] font-bold tracking-tight text-night-950" style={{ fontVariant: ['tabular-nums'] }}>
          {formatTimeKey12(toTime(hour, minute, period))}
        </Text>
        <Text className="mb-2 text-[12px] font-bold uppercase tracking-[1.2px] text-[#8793A8]">Hour</Text>
        <View className="mb-4 flex-row flex-wrap gap-2">
          {HOURS.map((option) => (
            <Pressable key={option} accessibilityRole="button" onPress={() => setHour(option)} className={`h-11 w-[22.5%] items-center justify-center rounded-xl border ${hour === option ? 'border-night-950 bg-night-950' : 'border-[#DDE3EC] bg-white'}`}>
              <Text className={`text-[15px] font-semibold ${hour === option ? 'text-white' : 'text-night-950'}`}>{option}</Text>
            </Pressable>
          ))}
        </View>
        <Text className="mb-2 text-[12px] font-bold uppercase tracking-[1.2px] text-[#8793A8]">Minute</Text>
        <View className="mb-4 flex-row gap-2">
          {MINUTES.map((option) => (
            <Pressable key={option} accessibilityRole="button" onPress={() => setMinute(option)} className={`h-11 flex-1 items-center justify-center rounded-xl border ${minute === option ? 'border-night-950 bg-night-950' : 'border-[#DDE3EC] bg-white'}`}>
              <Text className={`text-[15px] font-semibold ${minute === option ? 'text-white' : 'text-night-950'}`}>:{option}</Text>
            </Pressable>
          ))}
        </View>
        <View className="mb-5 flex-row gap-2">
          {(['AM', 'PM'] as const).map((option) => (
            <Pressable key={option} accessibilityRole="button" onPress={() => setPeriod(option)} className={`h-11 flex-1 items-center justify-center rounded-xl border ${period === option ? 'border-night-950 bg-night-950' : 'border-[#DDE3EC] bg-white'}`}>
              <Text className={`text-[15px] font-semibold ${period === option ? 'text-white' : 'text-night-950'}`}>{option}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onChange(toTime(hour, minute, period));
            setVisible(false);
          }}
          className="h-[54px] flex-row items-center justify-center gap-2 rounded-2xl bg-night-950 active:opacity-85"
        >
          <Check size={18} color="#FFFFFF" />
          <Text className="text-[16px] font-semibold text-white">Use this time</Text>
        </Pressable>
      </SheetModal>
    </>
  );
}

export function BankField({ label, value, onChange }: { label: string; value: Bank | null; onChange: (bank: Bank) => void }) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const { data } = useListBanksQuery();
  const list = (data?.data.banks ?? []).filter((bank) => bank.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <FieldShell label={label} icon={Landmark} value={value?.name ?? 'Choose a bank'} onPress={() => setVisible(true)} />
      <SheetModal visible={visible} onClose={() => setVisible(false)} title={label}>
        <View className="mb-3 h-12 flex-row items-center gap-2.5 rounded-2xl border border-[#E3E8F1] bg-[#F3F6FB] px-4">
          <Search size={18} color="#8793A8" />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search banks" placeholderTextColor="#9AA4B5" selectionColor="#0866CE" className="h-full flex-1 text-[16px] text-night-950" style={{ minWidth: 0 }} />
        </View>
        <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
          {list.map((bank) => (
            <Pressable
              key={bank.code}
              accessibilityRole="button"
              onPress={() => {
                onChange(bank);
                setVisible(false);
                setQuery('');
              }}
              className="h-14 flex-row items-center justify-between border-b border-[#EDF0F6] active:bg-[#F6F8FC]"
            >
              <Text className="text-[16px] font-medium text-night-950">{bank.name}</Text>
              {value?.code === bank.code ? <Check size={18} color="#0866CE" strokeWidth={3} /> : null}
            </Pressable>
          ))}
          {!list.length ? <Text className="py-6 text-center text-[14px] text-[#667085]">No bank matches that search.</Text> : null}
        </ScrollView>
      </SheetModal>
    </>
  );
}
