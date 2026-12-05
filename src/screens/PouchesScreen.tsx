import { useRouter } from 'expo-router';
import { Plus, WalletCards } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { usePouchStore } from '../context/PouchStore';
import { pouchBalances, totalBalances } from '../domain/ledger';
import { pouchBalanceState } from '../domain/selectors';
import { EmptyState, GlassHero, tabular } from '../components/kit/kit';
import { PouchSummaryCard } from '../components/kit/PouchSummaryCard';
import { ScreenShell } from '../components/kit/ScreenShell';
import { BlackButton } from '../components/glass/Buttons';
import { formatNaira } from '../utils/money';

export function PouchesScreen() {
  const router = useRouter();
  const { state } = usePouchStore();
  const totals = totalBalances(state);
  const activeSchedules = state.allocations.filter((a) => a.status === 'ACTIVE' || a.status === 'EXCEPTION').length;

  return (
    <ScreenShell
      title="Your Pouches"
      subtitle="Deposit any time. Money is released on your schedules."
      hero={
        <GlassHero>
          <Text className="text-[14px] font-medium text-white/75">Held across all Pouches</Text>
          <Text className="mt-1 text-[38px] font-bold leading-[44px] tracking-tight text-white" style={tabular}>
            {formatNaira(totals.confirmedHeldKobo)}
          </Text>
          <Text className="mt-1 text-[13px] text-white/85">
            {state.pouches.length} {state.pouches.length === 1 ? 'Pouch' : 'Pouches'} · {activeSchedules} active {activeSchedules === 1 ? 'schedule' : 'schedules'}
          </Text>
        </GlassHero>
      }
    >
      {state.pouches.length === 0 ? (
        <EmptyState icon={WalletCards} title="Create your first Pouch" body="A Pouch is where money waits until you schedule it. You can deposit and schedule whenever you are ready." action={<View className="w-full pt-1"><BlackButton label="Create a Pouch" onPress={() => router.push('/pouches/create')} /></View>} />
      ) : (
        <>
          {state.pouches.map((pouch) => (
            <PouchSummaryCard
              key={pouch.id}
              name={pouch.name}
              category={pouch.category}
              balances={pouchBalances(state, pouch.id)}
              balanceState={pouchBalanceState(state, pouch.id)}
              onPress={() => router.push({ pathname: '/pouches/[id]', params: { id: pouch.id } })}
            />
          ))}
          <Pressable accessibilityRole="button" onPress={() => router.push('/pouches/create')} className="h-[84px] flex-row items-center justify-center gap-3 rounded-[26px] border border-dashed border-[#C5CCD9] active:bg-[#F6F8FC]">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-[#E4EEFF]">
              <Plus size={19} color="#0866CE" strokeWidth={2.6} />
            </View>
            <Text className="text-[15px] font-semibold text-night-950">Create a Pouch</Text>
          </Pressable>
        </>
      )}
    </ScreenShell>
  );
}
