import { ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import type { PouchBalances, PouchBalanceState } from '../../domain/types';
import { BALANCE_STATE, categoryIcon } from '../../lib/labels';
import { formatNaira } from '../../utils/money';
import { StatusPill, tabular } from './kit';

/** Where a pocket's money sits: unscheduled, committed to schedules, or already released. */
export function BalanceBar({ balances }: { balances: PouchBalances }) {
  const committed = balances.reservedKobo + balances.pendingPayoutKobo;
  const total = balances.unscheduledKobo + committed + balances.releasedKobo;
  const part = (value: number) => (total > 0 ? value / total : 0);
  return (
    <View className="h-2 flex-row gap-[3px] overflow-hidden rounded-full bg-[#E3EAF6]">
      {part(balances.unscheduledKobo) > 0 ? <View style={{ flex: part(balances.unscheduledKobo), backgroundColor: '#0866CE', borderRadius: 4 }} /> : null}
      {part(committed) > 0 ? <View style={{ flex: part(committed), backgroundColor: '#12A594', borderRadius: 4 }} /> : null}
      {part(balances.releasedKobo) > 0 ? <View style={{ flex: part(balances.releasedKobo), backgroundColor: '#B8C2D3', borderRadius: 4 }} /> : null}
    </View>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-1.5">
        <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
        <Text className="text-[11.5px] text-[#667085]">{label}</Text>
      </View>
      <Text className="mt-0.5 text-[13.5px] font-semibold text-night-950" style={tabular}>
        {value}
      </Text>
    </View>
  );
}

export function PouchSummaryCard({ name, category, balances, balanceState, onPress }: { name: string; category: string; balances: PouchBalances; balanceState: PouchBalanceState; onPress: () => void }) {
  const Icon = categoryIcon(category);
  const meta = BALANCE_STATE[balanceState];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} pocket`}
      onPress={onPress}
      className="gap-4 rounded-[26px] border border-[#E9EEF6] bg-[#F6F8FC] p-4 active:bg-[#EEF2F8]"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white">
          <Icon size={22} color="#0866CE" />
        </View>
        <View className="flex-1">
          <Text className="text-[17px] font-semibold tracking-tight text-night-950" numberOfLines={1}>
            {name}
          </Text>
          <View className="mt-1 flex-row items-center gap-2">
            <Text className="text-[12.5px] text-[#8793A8]">{category}</Text>
            <StatusPill label={meta.label} tone={meta.tone} />
          </View>
        </View>
        <ChevronRight size={18} color="#9AA4B5" />
      </View>
      <View>
        <Text className="text-[26px] font-bold tracking-tight text-night-950" style={tabular}>
          {formatNaira(balances.confirmedHeldKobo)}
        </Text>
        <Text className="text-[12.5px] text-[#667085]">In this pocket</Text>
      </View>
      <BalanceBar balances={balances} />
      <View className="flex-row gap-3">
        <Legend color="#0866CE" label="Unscheduled" value={formatNaira(balances.unscheduledKobo)} />
        <Legend color="#12A594" label="Reserved" value={formatNaira(balances.reservedKobo + balances.pendingPayoutKobo)} />
        <Legend color="#B8C2D3" label="Released" value={formatNaira(balances.releasedKobo)} />
      </View>
    </Pressable>
  );
}
