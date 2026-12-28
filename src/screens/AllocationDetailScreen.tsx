import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { formatKeyShort, formatLagosDateTime, formatLagosTime, formatTimeKey12 } from '../domain/lagos';
import { POLL_MS, useNow } from '../redux/hooks';
import { useGetScheduleQuery } from '../redux/slices/schedulesApi';
import { Card, GlassHero, InfoNote, KeyValue, ProgressBar, QueryGate, SectionTitle, StatusPill, tabular } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { PAYOUT_STATUS, SCHEDULE_STATUS, frequencyLabel } from '../lib/labels';
import { formatNaira } from '../utils/money';

/** FR-011: the schedule as it was activated. Every locked term is shown, and every release carries its own state. */
export function AllocationDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const query = useGetScheduleQuery(id, { pollingInterval: POLL_MS });
  const detail = query.data?.data;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  if (!detail && (query.error as { status?: number } | undefined)?.status === 404) return <Redirect href="/(tabs)" />;
  if (!detail) {
    return (
      <ScreenShell title="Schedule" onBack={back}>
        <QueryGate loading={query.isLoading} error={query.error} onRetry={query.refetch} />
      </ScreenShell>
    );
  }

  const { allocation, progress, destination: bank, pocketName } = detail;
  const meta = SCHEDULE_STATUS[allocation.status];

  return (
    <ScreenShell
      title={pocketName}
      subtitle="Schedule"
      onBack={back}
      hero={
        <GlassHero>
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] font-medium text-white/75">Scheduled</Text>
            <StatusPill label={meta.label} tone={meta.tone} />
          </View>
          <Text className="mt-1 text-[36px] font-bold leading-[42px] tracking-tight text-white" style={tabular}>{formatNaira(allocation.allocatedAmountKobo)}</Text>
          <View className="mt-3 h-2 overflow-hidden rounded-full bg-white/25">
            <View className="h-full rounded-full bg-white" style={{ width: `${progress.totalKobo ? (progress.sentKobo / progress.totalKobo) * 100 : 0}%` }} />
          </View>
          <Text className="mt-2 text-[12.5px] text-white/85">{progress.sentCount} of {allocation.releaseCount} sent · {formatNaira(progress.sentKobo)} released</Text>
        </GlassHero>
      }
    >
      <View className="gap-2.5">
        <View className="flex-row items-center gap-2">
          <Lock size={16} color="#4B5567" />
          <SectionTitle title="Fixed terms" />
        </View>
        <Card padded={false}>
          <View className="px-4 pt-1">
            <KeyValue label="Schedule" value={frequencyLabel(allocation.frequency, allocation.pattern)} />
            <KeyValue label="Dates" value={`${formatKeyShort(allocation.startDate)} to ${formatKeyShort(allocation.endDate)}`} />
            <KeyValue label="Time" value={`${formatTimeKey12(allocation.releaseTime)} (Lagos)`} />
            <KeyValue label="Send to" value={bank ? `${bank.bankName} •••• ${bank.accountNumber.slice(-4)}` : ''} />
            <KeyValue label="Activation fee" value={formatNaira(allocation.feeKobo)} last />
          </View>
        </Card>
        <Text className="px-1 text-[12.5px] leading-[18px] text-[#8793A8]">These terms were confirmed at activation and cannot be edited.</Text>
      </View>

      <View className="gap-2.5">
        <SectionTitle title="Releases" />
        <Card padded={false}>
          {progress.releases.map((release, index) => {
            const status = PAYOUT_STATUS[release.status];
            const detail =
              release.status === 'SUCCESSFUL' ? `Initiated ${formatLagosTime(Date.parse(release.submittedAt ?? release.scheduledAt))} · Settled ${formatLagosTime(Date.parse(release.settledAt ?? release.scheduledAt))}${release.attemptCount > 1 ? ` · attempt ${release.attemptCount}` : ''}` :
              release.status === 'PENDING_CONFIRMATION' ? 'Sent to your bank. Waiting for confirmation.' :
              release.status === 'FAILED' ? `${release.failureReason ?? 'Attempt failed.'} Retrying.` :
              release.status === 'REVIEW_REQUIRED' ? 'Our team is checking this release. Your money is safe.' :
              release.status === 'REVERSED' ? 'Cancelled. The money was returned.' : undefined;
            return (
              <Pressable
                key={release.id}
                disabled={release.status === 'SCHEDULED' || release.status === 'REVERSED'}
                onPress={() => router.push({ pathname: '/transactions/[ref]', params: { ref: release.payoutRef } })}
                className={`px-4 py-3 active:bg-[#EEF2F8] ${index < progress.releases.length - 1 ? 'border-b border-[#E9EEF6]' : ''}`}
              >
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Text className="text-[14.5px] font-semibold text-night-950">{formatLagosDateTime(Date.parse(release.scheduledAt), now)}</Text>
                    <Text className="text-[12px] text-[#8793A8]">Release {release.index + 1} of {allocation.releaseCount}</Text>
                  </View>
                  <View className="items-end gap-1">
                    <Text className="text-[14.5px] font-bold text-night-950" style={tabular}>{formatNaira(release.amountKobo)}</Text>
                    <StatusPill label={status.label} tone={status.tone} />
                  </View>
                </View>
                {detail ? <Text className="mt-1.5 text-[12.5px] leading-[18px] text-[#667085]">{detail}</Text> : null}
              </Pressable>
            );
          })}
        </Card>
      </View>

      <InfoNote>Ordinary withdrawals are not available. If something urgent comes up you can request an exceptional refund, which our team reviews.</InfoNote>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/refunds/new', params: { pouchId: allocation.pouchId, allocationId: allocation.id } })} hitSlop={8} className="active:opacity-60">
        <Text className="px-1 text-[14px] font-semibold text-[#0866CE]">Request an exceptional refund</Text>
      </Pressable>
    </ScreenShell>
  );
}
