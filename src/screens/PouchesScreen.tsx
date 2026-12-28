import { useRouter } from 'expo-router';
import { ArrowRightLeft, Plus } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { POLL_MS } from '../redux/hooks';
import { useGetOverviewQuery } from '../redux/slices/overviewApi';
import { useListPocketsQuery } from '../redux/slices/pocketsApi';
import { BlackButton } from '../components/glass/Buttons';
import { EmptyState, GlassHero, HeroActions, QueryGate, SectionTitle, tabular } from '../components/kit/kit';
import { PouchSummaryCard } from '../components/kit/PouchSummaryCard';
import { ScreenShell } from '../components/kit/ScreenShell';
import { useFlows } from '../lib/flows';
import { formatNaira } from '../utils/money';

/** The Pouch and its pockets. Money goes in the Pouch first, then out to a pocket. */
export function PouchesScreen() {
  const router = useRouter();
  const { startDeposit, startFunding } = useFlows();
  const overviewQuery = useGetOverviewQuery(undefined, { pollingInterval: POLL_MS });
  const pocketsQuery = useListPocketsQuery(undefined, { pollingInterval: POLL_MS });
  const overview = overviewQuery.data?.data;
  const list = pocketsQuery.data?.data.pockets;

  if (!overview || !list) {
    const failed = overviewQuery.error ?? pocketsQuery.error;
    return (
      <ScreenShell title="Your Pouch" subtitle="Add money here, then allocate it to pockets.">
        <QueryGate loading={overviewQuery.isLoading || pocketsQuery.isLoading} error={failed} onRetry={() => { overviewQuery.refetch(); pocketsQuery.refetch(); }} />
      </ScreenShell>
    );
  }

  const { pouch, pockets } = overview;
  const activeSchedules = overview.activeScheduleCount;

  return (
    <ScreenShell
      title="Your Pouch"
      subtitle="Add money here, then allocate it to pockets."
      hero={
        <GlassHero>
          <Text className="text-[14px] font-medium text-white/75">Available to allocate</Text>
          <Text className="mt-1 text-[38px] font-bold leading-[44px] tracking-tight text-white" style={tabular}>
            {formatNaira(pouch.unscheduledKobo)}
          </Text>
          <Text className="mt-1 text-[13px] text-white/85">
            {formatNaira(pockets.confirmedHeldKobo)} in {list.length} {list.length === 1 ? 'pocket' : 'pockets'} · {activeSchedules} active {activeSchedules === 1 ? 'schedule' : 'schedules'}
          </Text>
          <HeroActions
            actions={[
              { label: 'Add money', icon: Plus, primary: true, onPress: () => startDeposit() },
              { label: 'Allocate', icon: ArrowRightLeft, onPress: () => startFunding() },
            ]}
          />
        </GlassHero>
      }
    >
      <SectionTitle title="Pockets" />
      {list.length === 0 ? (
        <EmptyState
          doodle="moneyBag"
          title="Create your first pocket"
          body="A pocket is a purpose, like Feeding or Wifi. Add money to your Pouch, then allocate it to a pocket."
          action={<View className="w-full pt-1"><BlackButton label="Create a pocket" onPress={() => router.push('/pouches/create')} /></View>}
        />
      ) : (
        <>
          {list.map(({ pocket, balances, state }) => (
            <PouchSummaryCard
              key={pocket.id}
              name={pocket.name}
              category={pocket.category}
              balances={balances}
              balanceState={state}
              onPress={() => router.push({ pathname: '/pouches/[id]', params: { id: pocket.id } })}
            />
          ))}
          <Pressable accessibilityRole="button" onPress={() => router.push('/pouches/create')} className="h-[84px] flex-row items-center justify-center gap-3 rounded-[26px] border border-dashed border-[#C5CCD9] active:bg-[#F6F8FC]">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-[#E4EEFF]">
              <Plus size={19} color="#0866CE" strokeWidth={2.6} />
            </View>
            <Text className="text-[15px] font-semibold text-night-950">Create a pocket</Text>
          </Pressable>
        </>
      )}
    </ScreenShell>
  );
}
