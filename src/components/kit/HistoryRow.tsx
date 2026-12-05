import { Pressable, Text, View } from 'react-native';
import { formatLagosDateTime } from '../../domain/lagos';
import type { HistoryItem } from '../../domain/selectors';
import { HISTORY_ICON, HISTORY_STATUS } from '../../lib/labels';
import { formatNaira } from '../../utils/money';
import { StatusPill, tabular } from './kit';

export function HistoryRow({ item, now, onPress, last, showDate = true }: { item: HistoryItem; now: number; onPress?: () => void; last?: boolean; showDate?: boolean }) {
  const Icon = HISTORY_ICON[item.kind];
  const status = HISTORY_STATUS[item.status];
  const sign = item.direction === 'in' ? '+ ' : item.direction === 'out' ? '- ' : '';
  const color = item.status === 'failed' ? 'text-[#8793A8]' : item.direction === 'in' ? 'text-[#0B8574]' : 'text-night-950';
  const at = Date.parse(item.at);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-[76px] flex-row items-center gap-3 px-4 py-3 active:bg-[#EEF2F8] ${last ? '' : 'border-b border-[#E9EEF6]'}`}
    >
      <View className={`h-11 w-11 items-center justify-center rounded-full ${item.direction === 'in' ? 'bg-[#E3F6F1]' : 'bg-white'}`}>
        <Icon size={20} color={item.direction === 'in' ? '#0B8574' : '#080D1C'} strokeWidth={2.1} />
      </View>
      <View className="flex-1">
        <Text className="text-[15px] font-semibold text-night-950" numberOfLines={1}>
          {item.title}
        </Text>
        <Text className="mt-0.5 text-[12.5px] text-[#8793A8]" numberOfLines={1}>
          {item.subtitle}
          {showDate ? ` · ${formatLagosDateTime(at, now)}` : ''}
        </Text>
      </View>
      <View className="items-end gap-1">
        <Text className={`text-[15px] font-bold ${color} ${item.status === 'failed' ? 'line-through' : ''}`} style={tabular}>
          {sign}
          {formatNaira(item.amountKobo)}
        </Text>
        {status ? <StatusPill label={status.label} tone={status.tone} /> : null}
      </View>
    </Pressable>
  );
}
