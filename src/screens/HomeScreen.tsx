import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowUpRight, Building2, CalendarClock, Clock3, Lock, RotateCcw, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePouchStore } from '../context/PouchStore';
import { totalBalances } from '../domain/ledger';
import { formatLagosDateTime } from '../domain/lagos';
import { allocationProgress, history, nextRelease, setupSteps, unreadCount } from '../domain/selectors';
import { CollapsingHero, heroMetrics } from '../components/home/CollapsingHero';
import { ListCard, NextReleaseCard, PouchesRow, ScheduleCard, SetupCard, Tile } from '../components/home/parts';
import { HistoryRow } from '../components/kit/HistoryRow';
import { SectionTitle } from '../components/kit/kit';
import { useScreenFocus } from '../components/kit/useScreenFocus';
import { useFlows } from '../lib/flows';
import { PAYOUT_STATUS } from '../lib/labels';
import { formatNaira } from '../utils/money';

const enter = (index: number) => FadeInDown.delay(60 + index * 70).duration(520);

/** The dashboard. Every figure comes from the ledger, so nothing here can disagree with the transaction history. */
export function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  const focused = useScreenFocus();
  const { state, now } = usePouchStore();
  const { startDeposit, startAllocation } = useFlows();
  const [hidden, setHidden] = useState(false);

  const totals = totalBalances(state);
  const steps = setupSteps(state);
  const doneCount = steps.filter((step) => step.done).length;
  const nextStep = steps.find((step) => !step.done);
  const upcoming = nextRelease(state);
  const upcomingAllocation = upcoming && state.allocations.find((a) => a.id === upcoming.allocationId);
  const pouchName = (id: string) => state.pouches.find((p) => p.id === id)?.name ?? 'Pouch';
  const activeSchedules = state.allocations.filter((a) => a.status === 'ACTIVE' || a.status === 'EXCEPTION').slice(0, 3);
  const recent = history(state).slice(0, 4);

  const circleActions = [
    { label: 'Schedule', icon: CalendarClock, onPress: () => startAllocation() },
    { label: 'Bank', icon: Building2, onPress: () => router.push('/bank') },
    { label: 'Refunds', icon: RotateCcw, onPress: () => router.push('/refunds') },
  ];
  const metrics = heroMetrics(insets.top);

  const initials = (state.user?.fullName ?? 'P').split(' ').map((part) => part[0]).slice(0, 2).join('');

  const runStep = () => {
    if (!nextStep) return;
    if (nextStep.key === 'deposit') startDeposit();
    else if (nextStep.key === 'schedule') startAllocation();
    else router.push(nextStep.route as never);
  };

  return (
    <View className="flex-1 bg-white">
      {focused && <StatusBar style="light" />}
      <CollapsingHero
        scrollY={scrollY}
        topInset={insets.top}
        initials={initials}
        balance={formatNaira(totals.confirmedHeldKobo)}
        caption={`${formatNaira(totals.unscheduledKobo)} unscheduled`}
        hidden={hidden}
        hasUnread={unreadCount(state) > 0}
        onToggleHidden={() => setHidden((current) => !current)}
        onProfile={() => router.navigate('/(tabs)/profile')}
        onNotifications={() => router.push('/notifications')}
        onAddMoney={() => startDeposit()}
        circleActions={circleActions}
      />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={{ paddingTop: metrics.expanded + 20, paddingBottom: 28, paddingHorizontal: 18, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={enter(0)} style={{ gap: 12 }}>
          <SectionTitle title="Pouches" action="See all" onAction={() => router.navigate('/(tabs)/pouches')} />
          <PouchesRow pouches={state.pouches} onNew={() => router.push('/pouches/create')} onOpen={(id) => router.push({ pathname: '/pouches/[id]', params: { id } })} />
        </Animated.View>

        <Animated.View entering={enter(1)} style={{ gap: 12 }}>
          <View className="flex-row gap-3">
            <Tile icon={Wallet} iconColor="#0866CE" label="Unscheduled" value={formatNaira(totals.unscheduledKobo)} hint="Ready to allocate" hidden={hidden} onPress={() => router.navigate('/(tabs)/pouches')} />
            <Tile icon={Lock} iconColor="#12A594" label="Reserved" value={formatNaira(totals.reservedKobo)} hint="For active schedules" hidden={hidden} onPress={() => router.navigate('/(tabs)/pouches')} />
          </View>
          <View className="flex-row gap-3">
            <Tile icon={Clock3} iconColor="#A5620A" label="Pending payout" value={formatNaira(totals.pendingPayoutKobo)} hint="Awaiting bank" hidden={hidden} onPress={() => router.navigate('/(tabs)/activity')} />
            <Tile icon={ArrowUpRight} iconColor="#5B6CFF" label="Released" value={formatNaira(totals.releasedKobo)} hint="Sent to your bank" hidden={hidden} onPress={() => router.navigate('/(tabs)/activity')} />
          </View>
        </Animated.View>

        {nextStep ? (
          <Animated.View entering={enter(2)}>
            <SetupCard done={doneCount} total={steps.length} nextTitle={nextStep.title} nextHint={nextStep.hint} onPress={runStep} />
          </Animated.View>
        ) : null}

        <Animated.View entering={enter(3)}>
          <NextReleaseCard
            amount={upcoming ? formatNaira(upcoming.amountKobo) : undefined}
            title={upcoming ? pouchName(upcoming.pouchId) : undefined}
            detail={upcoming ? formatLagosDateTime(Date.parse(upcoming.scheduledAt), now) : undefined}
            status={upcoming && upcoming.status !== 'SCHEDULED' ? PAYOUT_STATUS[upcoming.status] : undefined}
            onPress={upcomingAllocation ? () => router.push({ pathname: '/allocations/[id]', params: { id: upcomingAllocation.id } }) : undefined}
          />
        </Animated.View>

        {activeSchedules.length > 0 ? (
          <Animated.View entering={enter(4)} style={{ gap: 12, marginTop: 6 }}>
            <SectionTitle title="Active schedules" action="Pouches" onAction={() => router.navigate('/(tabs)/pouches')} />
            {activeSchedules.map((allocation) => {
              const progress = allocationProgress(state, allocation.id);
              return (
                <ScheduleCard
                  key={allocation.id}
                  title={pouchName(allocation.pouchId)}
                  amount={formatNaira(allocation.allocatedAmountKobo)}
                  progress={progress.totalKobo ? progress.sentKobo / progress.totalKobo : 0}
                  summary={`${progress.sentCount} of ${allocation.releaseCount} sent`}
                  detail={progress.next ? `Next ${formatLagosDateTime(Date.parse(progress.next.scheduledAt), now)}` : 'Finishing up'}
                  onPress={() => router.push({ pathname: '/allocations/[id]', params: { id: allocation.id } })}
                />
              );
            })}
          </Animated.View>
        ) : null}

        <Animated.View entering={enter(5)} style={{ gap: 12, marginTop: 6 }}>
          <SectionTitle title="Recent transactions" action="View all" onAction={() => router.navigate('/(tabs)/activity')} />
          {recent.length ? (
            <ListCard>
              {recent.map((item, index) => (
                <HistoryRow key={item.ref} item={item} now={now} last={index === recent.length - 1} onPress={() => router.push({ pathname: '/transactions/[ref]', params: { ref: item.ref } })} />
              ))}
            </ListCard>
          ) : (
            <Text className="rounded-[26px] border border-[#EDF0F6] bg-white p-5 text-[14px] leading-5 text-[#667085]">Deposits, releases and fees will appear here, each with its own reference.</Text>
          )}
        </Animated.View>
      </Animated.ScrollView>
    </View>
  );
}