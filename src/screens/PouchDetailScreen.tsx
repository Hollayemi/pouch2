import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { ACTIVATION_FEE_KOBO } from '../domain/config';
import { formatLagosDateTime } from '../domain/lagos';
import { POLL_MS, useNow } from '../redux/hooks';
import { useGetOverviewQuery } from '../redux/slices/overviewApi';
import { useGetPocketQuery } from '../redux/slices/pocketsApi';
import { BlackButton, OutlineButton } from '../components/glass/Buttons';
import { ScheduleCard } from '../components/home/parts';
import { HistoryRow } from '../components/kit/HistoryRow';
import { BalanceBar } from '../components/kit/PouchSummaryCard';
import { Card, GlassHero, InfoNote, QueryGate, SectionTitle, StatusPill, tabular } from '../components/kit/kit';
import { Doodle } from '../components/kit/Doodle';
import { ScreenShell } from '../components/kit/ScreenShell';
import { useFlows } from '../lib/flows';
import { BALANCE_STATE, categoryIcon } from '../lib/labels';
import { formatNaira } from '../utils/money';

function BalanceTile({ label, value, hint, dot }: { label: string; value: string; hint: string; dot: string }) {
  return (
    <View className="min-h-[96px] flex-1 justify-between rounded-[22px] border border-[#E9EEF6] bg-[#F6F8FC] p-4">
      <View className="flex-row items-center gap-1.5">
        <View className="h-2 w-2 rounded-full" style={{ backgroundColor: dot }} />
        <Text className="text-[12.5px] font-medium text-[#667085]">{label}</Text>
      </View>
      <View>
        <Text className="text-[19px] font-bold tracking-tight text-night-950" style={tabular}>
          {value}
        </Text>
        <Text className="mt-0.5 text-[11.5px] text-[#8793A8]">{hint}</Text>
      </View>
    </View>
  );
}

export function PouchDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const { startFunding, startSchedule } = useFlows();
  const query = useGetPocketQuery(id, { pollingInterval: POLL_MS });
  const isKycVerified = useGetOverviewQuery().data?.data.user.kycStatus === 'verified';
  const detail = query.data?.data;

  // A pocket that doesn't exist (a stale link) goes back to the list.
  if (!detail && (query.error as { status?: number } | undefined)?.status === 404) return <Redirect href="/(tabs)/pouches" />;
  if (!detail) {
    return (
      <ScreenShell title="Pocket" onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/pouches'))}>
        <QueryGate loading={query.isLoading} error={query.error} onRetry={query.refetch} />
      </ScreenShell>
    );
  }

  const { pocket: pouch, balances, schedules, recent } = detail;
  const meta = BALANCE_STATE[detail.state];
  const Icon = categoryIcon(pouch.category);
  const canSchedule = balances.unscheduledKobo > ACTIVATION_FEE_KOBO;
  const inPouch = detail.pouchAvailableKobo;

  return (
    <ScreenShell
      title={pouch.name}
      subtitle={pouch.category}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/pouches'))}
      hero={
        <GlassHero>
          <View className="flex-row items-center justify-between">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white/25">
              <Icon size={21} color="#FFFFFF" />
            </View>
            <StatusPill label={meta.label} tone={meta.tone} />
          </View>
          <Text className="mt-4 text-[14px] font-medium text-white/75">In this pocket</Text>
          <Text className="mt-0.5 text-[38px] font-bold leading-[44px] tracking-tight text-white" style={tabular}>
            {formatNaira(balances.confirmedHeldKobo)}
          </Text>
          <View className="mt-3">
            <BalanceBar balances={balances} />
          </View>
        </GlassHero>
      }
    >
      <View className="flex-row gap-3">
        <View className="flex-1">
          <BlackButton label="Allocate" chevron={false} onPress={() => startFunding(pouch.id)} />
        </View>
        <View className="flex-1">
          <OutlineButton label="Schedule" disabled={isKycVerified && !canSchedule} onPress={() => startSchedule(pouch.id)} />
        </View>
      </View>

      {!isKycVerified ? <InfoNote tone="warn">Verify your identity before you add money. It takes about a minute.</InfoNote> : null}
      {isKycVerified && balances.totalDepositedKobo === 0 ? (
        <Card>
          <View className="flex-row items-center gap-4">
            <Doodle name="coinJar" size={64} />
            <View className="flex-1">
              <Text className="text-[15px] font-semibold text-night-950">This pocket is empty</Text>
              <Text className="mt-0.5 text-[13.5px] leading-5 text-[#4B5567]">
                {inPouch > 0 ? `Allocate money to it from your Pouch (${formatNaira(inPouch)} available).` : 'Add money to your Pouch, then allocate some of it here.'} Pockets are never deposited into directly.
              </Text>
            </View>
          </View>
        </Card>
      ) : null}
      {isKycVerified && balances.unscheduledKobo > 0 && !canSchedule ? <InfoNote>This pocket holds too little to schedule once the activation fee is included. Allocate a little more to it.</InfoNote> : null}

      <View className="gap-3">
        <SectionTitle title="Balances" />
        <View className="flex-row gap-3">
          <BalanceTile label="Unscheduled" value={formatNaira(balances.unscheduledKobo)} hint="Ready to schedule" dot="#0866CE" />
          <BalanceTile label="Reserved" value={formatNaira(balances.reservedKobo)} hint="For active schedules" dot="#12A594" />
        </View>
        <View className="flex-row gap-3">
          <BalanceTile label="Pending payout" value={formatNaira(balances.pendingPayoutKobo)} hint="Awaiting your bank" dot="#E0A100" />
          <BalanceTile label="Released" value={formatNaira(balances.releasedKobo)} hint="Sent to your bank" dot="#B8C2D3" />
        </View>
        {balances.refundedKobo > 0 || balances.feesKobo > 0 ? (
          <Text className="px-1 text-[12.5px] leading-[18px] text-[#8793A8]">
            {balances.refundedKobo > 0 ? `Refunded ${formatNaira(balances.refundedKobo)}. ` : ''}
            {balances.feesKobo > 0 ? `Fees paid ${formatNaira(balances.feesKobo)}, kept separate from your money.` : ''}
          </Text>
        ) : null}
      </View>

      <View className="gap-3">
        <SectionTitle title="Schedules" />
        {schedules.length === 0 ? (
          <Card>
            <View className="flex-row items-center gap-4">
              <Doodle name="calendar" size={56} />
              <Text className="flex-1 text-[14px] leading-5 text-[#667085]">No schedules yet. Money in this pocket stays unscheduled until you schedule it, and you can schedule part or all of it.</Text>
            </View>
          </Card>
        ) : (
          schedules.map(({ allocation, progress }) => {
            return (
              <ScheduleCard
                key={allocation.id}
                title={`${formatNaira(allocation.allocatedAmountKobo)} over ${allocation.releaseCount} releases`}
                amount={allocation.status === 'ACTIVE' ? '' : allocation.status.charAt(0) + allocation.status.slice(1).toLowerCase()}
                progress={progress.totalKobo ? progress.sentKobo / progress.totalKobo : 0}
                summary={`${progress.sentCount} of ${allocation.releaseCount} sent`}
                detail={progress.next ? `Next ${formatLagosDateTime(Date.parse(progress.next.scheduledAt), now)}` : 'Done'}
                onPress={() => router.push({ pathname: '/allocations/[id]', params: { id: allocation.id } })}
              />
            );
          })
        )}
      </View>

      {recent.length > 0 ? (
        <View className="gap-3">
          <SectionTitle title="Recent activity" />
          <Card padded={false}>
            {recent.map((item, index) => (
              <HistoryRow key={item.ref} item={item} now={now} last={index === recent.length - 1} onPress={() => router.push({ pathname: '/transactions/[ref]', params: { ref: item.ref } })} />
            ))}
          </Card>
        </View>
      ) : null}

      <View className="flex-row items-start gap-3 rounded-2xl bg-[#F1F4FA] p-4">
        <Lock size={18} color="#4B5567" />
        <View className="flex-1">
          <Text className="text-[13.5px] leading-5 text-[#4B5567]">Money in your Pouch and pockets cannot be withdrawn on demand. A pocket releases on the schedules you set.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/refunds/new', params: { pouchId: pouch.id } })} hitSlop={8} className="mt-2 active:opacity-60">
            <Text className="text-[13.5px] font-semibold text-[#0866CE]">Request an exceptional refund</Text>
          </Pressable>
        </View>
      </View>
    </ScreenShell>
  );
}
