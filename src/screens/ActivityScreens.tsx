import * as Clipboard from 'expo-clipboard';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Copy } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { POLL_MS, useNow } from '../redux/hooks';
import { useGetTransactionQuery, useListTransactionsQuery } from '../redux/slices/transactionsApi';
import { MAIN_POUCH_ID } from '../domain/ledger';
import { formatLagosDay, formatLagosFull, lagosParts } from '../domain/lagos';
import { accountLabel, type HistoryKind } from '../domain/selectors';
import { Card, Chip, EmptyState, GlassHero, InfoNote, KeyValue, QueryGate, SectionTitle, StatusPill, tabular } from '../components/kit/kit';
import { HistoryRow } from '../components/kit/HistoryRow';
import { ScreenShell } from '../components/kit/ScreenShell';
import { HISTORY_STATUS } from '../lib/labels';
import { formatNaira } from '../utils/money';

const FILTERS: Array<{ label: string; kinds: HistoryKind[] | null }> = [
  { label: 'All', kinds: null },
  { label: 'Deposits', kinds: ['deposit'] },
  { label: 'To pockets', kinds: ['funding'] },
  { label: 'Releases', kinds: ['payout'] },
  { label: 'Fees', kinds: ['fee', 'reservation', 'reversal'] },
  { label: 'Refunds', kinds: ['refund'] },
];

/** FR-019: every deposit, fee, reservation, payout, refund and reversal, each traceable by its own reference. */
export function ActivityScreen() {
  const router = useRouter();
  const now = useNow();
  const [filter, setFilter] = useState(0);
  // One cached list; the filter chips narrow it on the device so switching is instant.
  const { data, isLoading, error, refetch } = useListTransactionsQuery(undefined, { pollingInterval: POLL_MS });
  const all = data?.data.items ?? [];
  const items = all.filter((item) => !FILTERS[filter].kinds || FILTERS[filter].kinds!.includes(item.kind));

  const month = lagosParts(now);
  const payouts = all.filter((i) => i.kind === 'payout');
  const releasedThisMonth = payouts
    .filter((i) => i.status === 'completed' && lagosParts(Date.parse(i.at)).month === month.month && lagosParts(Date.parse(i.at)).year === month.year)
    .reduce((t, i) => t + i.amountKobo, 0);
  const pending = payouts.filter((i) => i.status === 'pending').reduce((t, i) => t + i.amountKobo, 0);

  const groups: Array<{ day: string; rows: typeof items }> = [];
  for (const item of items) {
    const day = formatLagosDay(Date.parse(item.at), now);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.rows.push(item);
    else groups.push({ day, rows: [item] });
  }

  return (
    <ScreenShell
      title="Activity"
      subtitle="Every movement of your money, with a reference."
      hero={
        <GlassHero>
          <Text className="text-[14px] font-medium text-white/75">Released this month</Text>
          <Text className="mt-1 text-[36px] font-bold leading-[42px] tracking-tight text-white" style={tabular}>{formatNaira(releasedThisMonth)}</Text>
          <Text className="mt-1 text-[12.5px] text-white/85">{pending > 0 ? `${formatNaira(pending)} pending bank confirmation` : 'Nothing pending'}</Text>
        </GlassHero>
      }
    >
      <View className="flex-row flex-wrap gap-2">
        {FILTERS.map((f, index) => <Chip key={f.label} label={f.label} selected={filter === index} onPress={() => setFilter(index)} />)}
      </View>
      {!data ? (
        <QueryGate loading={isLoading} error={error} onRetry={refetch} />
      ) : groups.length === 0 ? (
        <EmptyState doodle="receipt" title="Nothing here yet" body="Deposits, allocations, releases, fees and refunds will show up here as they happen." />
      ) : (
        groups.map((group) => (
          <View key={group.day} className="gap-2.5">
            <SectionTitle title={group.day} />
            <Card padded={false}>
              {group.rows.map((item, index) => (
                <HistoryRow key={item.ref} item={item} now={now} showDate={false} last={index === group.rows.length - 1} onPress={() => router.push({ pathname: '/transactions/[ref]', params: { ref: item.ref } })} />
              ))}
            </Card>
          </View>
        ))
      )}
    </ScreenShell>
  );
}

export function TransactionDetailScreen() {
  const router = useRouter();
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const [copied, setCopied] = useState(false);
  const query = useGetTransactionQuery(ref, { pollingInterval: POLL_MS });
  const detail = query.data?.data;
  if (!detail && (query.error as { status?: number } | undefined)?.status === 404) return <Redirect href="/(tabs)/activity" />;
  if (!detail) {
    return (
      <ScreenShell title="Transaction" onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/activity'))}>
        <QueryGate loading={query.isLoading} error={query.error} onRetry={query.refetch} />
      </ScreenShell>
    );
  }
  const { item, deposit, release, refund, allocation, bank, lines } = detail;
  const status = HISTORY_STATUS[item.status];
  const label = status?.label ?? 'COMPLETED';

  const copy = async () => {
    await Clipboard.setStringAsync(item.ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ScreenShell
      title={item.title}
      subtitle={item.pouchName}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/activity'))}
      hero={
        <GlassHero>
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] font-medium text-white/75">{item.direction === 'in' ? 'Received' : item.direction === 'out' ? 'Amount' : 'Moved'}</Text>
            <StatusPill label={label} tone={status?.tone ?? 'success'} />
          </View>
          <Text className="mt-1 text-[38px] font-bold leading-[44px] tracking-tight text-white" style={tabular}>{formatNaira(item.amountKobo)}</Text>
        </GlassHero>
      }
    >
      {item.status === 'pending' ? <InfoNote>Pending until the provider verifies it. It is not counted as {item.kind === 'payout' ? 'released' : 'received'} yet.</InfoNote> : null}
      {release?.status === 'FAILED' ? <InfoNote tone="warn">{release.failureReason} Your money is safe in your pocket and the release will be retried.</InfoNote> : null}
      {item.status === 'review' ? <InfoNote tone="warn">Our team is checking this. Your money is safe and nothing will be sent twice.</InfoNote> : null}

      <Card padded={false}>
        <View className="px-4 pt-1">
          <View className="flex-row items-center justify-between gap-4 border-b border-[#E9EEF6] py-3">
            <Text className="text-[14px] text-[#667085]">Reference</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Copy reference" onPress={copy} className="flex-row items-center gap-2 active:opacity-60">
              <Text className="text-[14px] font-bold text-night-950" style={tabular}>{item.ref}</Text>
              {copied ? <Check size={15} color="#0B8574" strokeWidth={3} /> : <Copy size={15} color="#0866CE" />}
            </Pressable>
          </View>
          <KeyValue label={item.pouchId === MAIN_POUCH_ID ? 'Held in' : 'Pocket'} value={item.pouchName} />
          {deposit ? (
            <>
              <KeyValue label="Method" value={deposit.method === 'card' ? 'Debit card' : 'Bank transfer'} />
              <KeyValue label="Provider reference" value={deposit.providerReference} />
              <KeyValue label="Started" value={formatLagosFull(Date.parse(deposit.createdAt))} />
              {deposit.confirmedAt ? <KeyValue label="Credited" value={formatLagosFull(Date.parse(deposit.confirmedAt))} /> : null}
              {deposit.failureReason ? <KeyValue label="Reason" value={deposit.failureReason} /> : null}
            </>
          ) : null}
          {release ? (
            <>
              <KeyValue label="Scheduled for" value={formatLagosFull(Date.parse(release.scheduledAt))} />
              {release.submittedAt ? <KeyValue label="Initiated" value={formatLagosFull(Date.parse(release.submittedAt))} /> : null}
              {release.settledAt ? <KeyValue label="Settled" value={formatLagosFull(Date.parse(release.settledAt))} /> : null}
              <KeyValue label="Attempts" value={String(release.attemptCount)} />
              {bank ? <KeyValue label="Sent to" value={`${bank.bankName} •••• ${bank.accountNumber.slice(-4)}`} /> : null}
              {release.providerReference ? <KeyValue label="Provider reference" value={release.providerReference} /> : null}
            </>
          ) : null}
          {refund ? <KeyValue label="Requested" value={formatLagosFull(Date.parse(refund.createdAt))} /> : null}
          {!deposit && !release && !refund ? <KeyValue label="Date" value={formatLagosFull(Date.parse(item.at))} /> : null}
          <KeyValue label="Status" value={label.charAt(0) + label.slice(1).toLowerCase()} last />
        </View>
      </Card>

      {allocation ? (
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/allocations/[id]', params: { id: allocation.id } })} className="active:opacity-60">
          <Text className="px-1 text-[14px] font-semibold text-[#0866CE]">View the schedule this belongs to</Text>
        </Pressable>
      ) : null}

      {lines.length > 0 ? (
        <View className="gap-2.5">
          <SectionTitle title="Ledger entries" />
          <Card padded={false}>
            <View className="px-4 pt-1">
              {lines.map((line, index) => (
                <KeyValue key={`${line.ref}-${line.account}-${index}`} label={accountLabel(line.account)} value={`${line.amountKobo >= 0 ? '+ ' : '- '}${formatNaira(Math.abs(line.amountKobo))}`} last={index === lines.length - 1} />
              ))}
            </View>
          </Card>
          <Text className="px-1 text-[12.5px] leading-[18px] text-[#8793A8]">Every movement is recorded as balanced entries, so the totals always add up.</Text>
        </View>
      ) : null}
    </ScreenShell>
  );
}
