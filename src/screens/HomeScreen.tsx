import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Bell, Clock3, Lock, Wallet, ArrowUpRight } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePouchStore } from '../context/PouchStore';
import { totalBalances } from '../domain/ledger';
import { formatLagosDateTime } from '../domain/lagos';
import { allocationProgress, history, nextRelease, setupSteps, unreadCount } from '../domain/selectors';
import { GlassIconButton } from '../components/glass/Buttons';
import { Gradient } from '../components/glass/Gradient';
import { HeroGradient } from '../components/home/HeroGradient';
import { HeroBalanceCard, ListCard, NextReleaseCard, ScheduleCard, SetupCard, Tile } from '../components/home/parts';
import { HistoryRow } from '../components/kit/HistoryRow';
import { SectionTitle } from '../components/kit/kit';
import { useScreenFocus } from '../components/kit/useScreenFocus';
import { useFlows } from '../lib/flows';
import { PAYOUT_STATUS } from '../lib/labels';
import { gradients } from '../theme/colors';
import { formatNaira } from '../utils/money';

function greeting(now: number) {
  const hour = new Date(now + 3_600_000).getUTCHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const enter = (index: number) => FadeInDown.delay(60 + index * 70).duration(520);

/** The dashboard. Every figure comes from the ledger, so nothing here can disagree with the transaction history. */
export function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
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

  const [firstName] = (state.user?.fullName ?? 'there').split(' ');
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
      <ScrollView bounces={false} overScrollMode="never" contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 28, paddingHorizontal: 18, gap: 14 }} showsVerticalScrollIndicator={false}>
        {/* The gradient is part of the page, so it scrolls away with it and text never ends up on blue. */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: height * 0.78, overflow: 'hidden' }}>
          <HeroGradient />
          <Gradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.7)', '#FFFFFF']} locations={[0, 0.5, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: height * 0.5, height: height * 0.28 }} />
        </View>

        <Animated.View entering={enter(0)} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2 }}>
          <Gradient colors={gradients.mint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="h-12 w-12 items-center justify-center rounded-full border-2 border-white/80">
            <Text className="text-[16px] font-extrabold text-night-950">{initials}</Text>
          </Gradient>
          <View className="ml-3 flex-1">
            <Text className="text-[13px] text-white/70">{greeting(now)},</Text>
            <Text className="text-[22px] font-bold leading-[27px] tracking-tight text-white">{firstName}</Text>
          </View>
          <View>
            <GlassIconButton icon={Bell} label="Notifications" onPress={() => router.push('/notifications')} />
            {unreadCount(state) > 0 ? <View className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#FF6B6B]" /> : null}
          </View>
        </Animated.View>

        <Animated.View entering={enter(1)}>
          <HeroBalanceCard
            balance={formatNaira(totals.confirmedHeldKobo)}
            caption={`${formatNaira(totals.unscheduledKobo)} unscheduled`}
            hidden={hidden}
            onToggleHidden={() => setHidden((current) => !current)}
            onAddMoney={() => startDeposit()}
          />
        </Animated.View>

        <Animated.View entering={enter(2)} style={{ gap: 12 }}>
          <View className="flex-row gap-3">
            <Tile icon={Wallet} iconColor="#0866CE" label="Unscheduled" value={formatNaira(totals.unscheduledKobo)} hint="Ready to allocate" hidden={hidden} onPress={() => router.navigate('/(tabs)/pouches')} />
            <Tile icon={Lock} iconColor="#12A594" label="Reserved" value={formatNaira(totals.reservedKobo)} hint="For active schedules" hidden={hidden} onPress={() => router.navigate('/(tabs)/pouches')} />
          </View>
          <View className="flex-row gap-3">
            <Tile icon={Clock3} iconColor="#A5620A" label="Pending payout" value={formatNaira(totals.pendingPayoutKobo)} hint="Awaiting bank" hidden={hidden} onPress={() => router.navigate('/(tabs)/activity')} />
            <Tile icon={ArrowUpRight} label="Released" value={formatNaira(totals.releasedKobo)} hint="Sent to your bank" hidden={hidden} onPress={() => router.navigate('/(tabs)/activity')} />
          </View>
        </Animated.View>

        {nextStep ? (
          <Animated.View entering={enter(3)}>
            <SetupCard done={doneCount} total={steps.length} nextTitle={nextStep.title} nextHint={nextStep.hint} onPress={runStep} />
          </Animated.View>
        ) : null}

        <Animated.View entering={enter(4)}>
          <NextReleaseCard
            amount={upcoming ? formatNaira(upcoming.amountKobo) : undefined}
            title={upcoming ? pouchName(upcoming.pouchId) : undefined}
            detail={upcoming ? formatLagosDateTime(Date.parse(upcoming.scheduledAt), now) : undefined}
            status={upcoming && upcoming.status !== 'SCHEDULED' ? PAYOUT_STATUS[upcoming.status] : undefined}
            onPress={upcomingAllocation ? () => router.push({ pathname: '/allocations/[id]', params: { id: upcomingAllocation.id } }) : undefined}
          />
        </Animated.View>

        {activeSchedules.length > 0 ? (
          <Animated.View entering={enter(5)} style={{ gap: 12, marginTop: 6 }}>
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

        <Animated.View entering={enter(6)} style={{ gap: 12, marginTop: 6 }}>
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
      </ScrollView>
    </View>
  );
}
