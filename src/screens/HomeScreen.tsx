import { useRouter } from 'expo-router';
import { ArrowUpRight, Bell, Clock3, Lock, WalletCards } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { usePouchStore } from '../context/PouchStore';
import { mainBalances, totalBalances } from '../domain/ledger';
import { formatLagosDateTime } from '../domain/lagos';
import { allocationProgress, history, holderName, nextRelease, setupSteps, unreadCount } from '../domain/selectors';
import { GlassIconButton } from '../components/glass/Buttons';
import { Gradient } from '../components/glass/Gradient';
import { HeroBalanceCard, ListCard, NextReleaseCard, PouchNudgeCard, ScheduleCard, SetupCard, Tile } from '../components/home/parts';
import { HistoryRow } from '../components/kit/HistoryRow';
import { EmptyState, SectionTitle } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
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

/**
 * The dashboard. The greeting and the Pouch balance card are pinned; everything below them scrolls.
 * Every figure comes from the ledger, so nothing here can disagree with the transaction history.
 */
export function HomeScreen() {
  const router = useRouter();
  const { state, now } = usePouchStore();
  const { startDeposit, startFunding, startSchedule } = useFlows();
  const [hidden, setHidden] = useState(false);

  const pouch = mainBalances(state);
  const pockets = totalBalances(state);
  const steps = setupSteps(state);
  const doneCount = steps.filter((step) => step.done).length;
  const nextStep = steps.find((step) => !step.done);
  const upcoming = nextRelease(state);
  const upcomingAllocation = upcoming && state.allocations.find((a) => a.id === upcoming.allocationId);
  const activeSchedules = state.allocations.filter((a) => a.status === 'ACTIVE' || a.status === 'EXCEPTION').slice(0, 3);
  const recent = history(state).slice(0, 4);
  const waiting = pouch.unscheduledKobo > 0 && state.pouches.length > 0 && nextStep?.key !== 'allocate';

  const [firstName] = (state.user?.fullName ?? 'there').split(' ');
  const initials = (state.user?.fullName ?? 'P').split(' ').map((part) => part[0]).slice(0, 2).join('');

  const runStep = () => {
    if (!nextStep) return;
    if (nextStep.key === 'deposit') startDeposit();
    else if (nextStep.key === 'allocate') startFunding();
    else if (nextStep.key === 'schedule') startSchedule();
    else router.push(nextStep.route as never);
  };

  return (
    <ScreenShell
      header={
        <Animated.View entering={enter(0)} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22 }}>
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
      }
      hero={
        <Animated.View entering={enter(1)}>
          <HeroBalanceCard
            balance={formatNaira(pouch.unscheduledKobo)}
            caption={`${formatNaira(pockets.confirmedHeldKobo)} in pockets`}
            hidden={hidden}
            onToggleHidden={() => setHidden((current) => !current)}
            onAddMoney={() => startDeposit()}
            onAllocate={() => startFunding()}
          />
        </Animated.View>
      }
    >
      <Animated.View entering={enter(2)} style={{ gap: 12 }}>
        <View className="flex-row gap-3">
          <Tile icon={WalletCards} iconColor="#0866CE" label="In pockets" value={formatNaira(pockets.unscheduledKobo)} hint="Ready to schedule" hidden={hidden} onPress={() => router.navigate('/(tabs)/pouches')} />
          <Tile icon={Lock} iconColor="#12A594" label="Reserved" value={formatNaira(pockets.reservedKobo)} hint="For active schedules" hidden={hidden} onPress={() => router.navigate('/(tabs)/pouches')} />
        </View>
        <View className="flex-row gap-3">
          <Tile icon={Clock3} iconColor="#A5620A" label="Pending payout" value={formatNaira(pockets.pendingPayoutKobo)} hint="Awaiting bank" hidden={hidden} onPress={() => router.navigate('/(tabs)/activity')} />
          <Tile icon={ArrowUpRight} label="Released" value={formatNaira(pockets.releasedKobo)} hint="Sent to your bank" hidden={hidden} onPress={() => router.navigate('/(tabs)/activity')} />
        </View>
      </Animated.View>

      {nextStep ? (
        <Animated.View entering={enter(3)}>
          <SetupCard done={doneCount} total={steps.length} nextTitle={nextStep.title} nextHint={nextStep.hint} onPress={runStep} />
        </Animated.View>
      ) : null}

      {waiting ? (
        <Animated.View entering={enter(3)}>
          <PouchNudgeCard amount={formatNaira(pouch.unscheduledKobo)} onPress={() => startFunding()} />
        </Animated.View>
      ) : null}

      <Animated.View entering={enter(4)}>
        <NextReleaseCard
          amount={upcoming ? formatNaira(upcoming.amountKobo) : undefined}
          title={upcoming ? holderName(state, upcoming.pouchId) : undefined}
          detail={upcoming ? formatLagosDateTime(Date.parse(upcoming.scheduledAt), now) : undefined}
          status={upcoming && upcoming.status !== 'SCHEDULED' ? PAYOUT_STATUS[upcoming.status] : undefined}
          onPress={upcomingAllocation ? () => router.push({ pathname: '/allocations/[id]', params: { id: upcomingAllocation.id } }) : undefined}
        />
      </Animated.View>

      {activeSchedules.length > 0 ? (
        <Animated.View entering={enter(5)} style={{ gap: 12 }}>
          <SectionTitle title="Active schedules" action="Pockets" onAction={() => router.navigate('/(tabs)/pouches')} />
          {activeSchedules.map((allocation) => {
            const progress = allocationProgress(state, allocation.id);
            return (
              <ScheduleCard
                key={allocation.id}
                title={holderName(state, allocation.pouchId)}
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

      <Animated.View entering={enter(6)} style={{ gap: 12 }}>
        <SectionTitle title="Recent transactions" action="View all" onAction={() => router.navigate('/(tabs)/activity')} />
        {recent.length ? (
          <ListCard>
            {recent.map((item, index) => (
              <HistoryRow key={item.ref} item={item} now={now} last={index === recent.length - 1} onPress={() => router.push({ pathname: '/transactions/[ref]', params: { ref: item.ref } })} />
            ))}
          </ListCard>
        ) : (
          <EmptyState doodle="receipt" title="Nothing yet" body="Deposits, allocations, releases and fees will appear here, each with its own reference." />
        )}
      </Animated.View>
    </ScreenShell>
  );
}
