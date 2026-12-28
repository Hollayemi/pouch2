import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CircleCheck, Undo2, XCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { MAIN_POUCH_ID } from '../domain/ledger';
import { getErrorMessage } from '../redux/config/errors';
import { useNow } from '../redux/hooks';
import { useListPocketsQuery } from '../redux/slices/pocketsApi';
import { useCreateRefundMutation, useGetRefundEligibilityQuery, useGetRefundQuery, useListRefundsQuery } from '../redux/slices/refundsApi';
import { useListSchedulesQuery } from '../redux/slices/schedulesApi';
import { formatLagosDateTime } from '../domain/lagos';
import type { RefundReason, RefundStatus } from '../domain/types';
import { BlackButton } from '../components/glass/Buttons';
import { Card, Chip, EmptyState, GlassHero, InfoNote, KeyValue, ListRow, MoneyInput, OptionCard, QueryGate, SectionTitle, StatusPill, tabular } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { REFUND_REASONS, REFUND_STATUS } from '../lib/labels';
import { formatNaira } from '../utils/money';

export function RefundListScreen() {
  const router = useRouter();
  const now = useNow();
  const { data, isLoading, error, refetch } = useListRefundsQuery();
  const refunds = data?.data.refunds;
  return (
    <ScreenShell
      title="Refund requests"
      subtitle="Exceptional refunds are reviewed by our team."
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))}
      footer={<BlackButton label="New request" chevron={false} onPress={() => router.push('/refunds/new')} />}
    >
      {!refunds ? (
        <QueryGate loading={isLoading} error={error} onRetry={refetch} />
      ) : refunds.length === 0 ? (
        <EmptyState doodle="scales" title="No refund requests" body="Ordinary withdrawals are not available. If something urgent comes up, you can ask for an exceptional refund." />
      ) : (
        <Card padded={false}>
          {refunds.map(({ refund, holderName }, index) => {
            const meta = REFUND_STATUS[refund.status];
            return <ListRow key={refund.id} icon={Undo2} title={formatNaira(refund.amountKobo)} subtitle={`${holderName} · ${formatLagosDateTime(Date.parse(refund.updatedAt), now)}`} right={<StatusPill label={meta.label} tone={meta.tone} />} onPress={() => router.push({ pathname: '/refunds/[id]', params: { id: refund.id } })} last={index === refunds.length - 1} />;
          })}
        </Card>
      )}
    </ScreenShell>
  );
}

/** FR-016: a request for an emergency, an error or a legal reason. It goes to review, nothing moves on submit. */
export function RefundNewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ pouchId?: string; allocationId?: string }>();
  const pockets = useListPocketsQuery().data?.data.pockets ?? [];
  const [createRefund, { isLoading: submitting }] = useCreateRefundMutation();
  const [pouchId, setPouchId] = useState(params.pouchId ?? MAIN_POUCH_ID);
  const [allocationId, setAllocationId] = useState<string | undefined>(params.allocationId);
  const [reason, setReason] = useState<RefundReason>('emergency');
  const [amount, setAmount] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string>();
  const schedules = (useListSchedulesQuery({ pocketId: pouchId, status: 'ACTIVE' }).data?.data.schedules ?? []).map((s) => s.allocation);
  const eligible = useGetRefundEligibilityQuery({ holderId: pouchId, allocationId }).data?.data.refundableKobo ?? 0;
  const wholeBalance = useGetRefundEligibilityQuery({ holderId: pouchId }).data?.data.refundableKobo ?? 0;
  const over = Number(amount) * 100 > eligible;

  const submit = async () => {
    if (submitting) return;
    try {
      const { data } = await createRefund({ holderId: pouchId, allocationId, amountKobo: Number(amount) * 100, reason, details }).unwrap();
      router.replace({ pathname: '/refunds/[id]', params: { id: data.refund.id } });
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  return (
    <ScreenShell
      title="Request a refund"
      subtitle="For emergencies, errors or legal reasons."
      onBack={() => router.back()}
      footer={<BlackButton label="Submit request" disabled={Number(amount) <= 0 || over || details.trim().length < 10 || submitting} onPress={submit} />}
    >
      <InfoNote tone="warn">Ordinary withdrawals are not supported. A refund is reviewed first, and cancelling a schedule stops its remaining releases.</InfoNote>
      <View className="gap-2.5">
        <SectionTitle title="From" />
        <View className="flex-row flex-wrap gap-2">
          {[{ id: MAIN_POUCH_ID, name: 'Pouch' }, ...pockets.map((x) => x.pocket)].map((p) => <Chip key={p.id} label={p.name} selected={p.id === pouchId} onPress={() => { setPouchId(p.id); setAllocationId(undefined); setError(undefined); }} />)}
        </View>
      </View>
      <View className="gap-2.5">
        <SectionTitle title="Take it from" />
        <OptionCard title={pouchId === MAIN_POUCH_ID ? 'Money in your Pouch' : 'Unscheduled balance'} description={`Up to ${formatNaira(wholeBalance)}`} selected={!allocationId} onPress={() => setAllocationId(undefined)} />
        {schedules.map((a) => <OptionCard key={a.id} title="Cancel a schedule" description={`${formatNaira(a.allocatedAmountKobo)} schedule. Its unreleased money is included.`} selected={allocationId === a.id} onPress={() => setAllocationId(a.id)} />)}
      </View>
      <View className="gap-2.5">
        <SectionTitle title="Reason" />
        {REFUND_REASONS.map((r) => <OptionCard key={r.value} title={r.title} description={r.description} selected={reason === r.value} onPress={() => setReason(r.value)} />)}
      </View>
      <View className="gap-2.5">
        <SectionTitle title="Amount" />
        <MoneyInput value={amount} onChangeText={(v) => { setAmount(v); setError(undefined); }} error={over ? `You can request up to ${formatNaira(eligible)}.` : error} />
      </View>
      <View className="gap-2">
        <Text className="ml-1 text-[13px] font-semibold text-[#4B5567]">Tell us what happened</Text>
        <TextInput value={details} onChangeText={setDetails} multiline placeholder="A few sentences help us review quickly" placeholderTextColor="#9AA4B5" selectionColor="#0866CE" className="min-h-[110px] rounded-2xl border border-[#E3E8F1] bg-[#F3F6FB] p-4 text-[15px] leading-[22px] text-night-950" style={{ textAlignVertical: 'top' }} />
      </View>
    </ScreenShell>
  );
}

const ORDER: RefundStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'PROCESSING', 'COMPLETED'];

export function RefundDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const query = useGetRefundQuery(id, { pollingInterval: 15_000 });
  const summary = query.data?.data;
  if (!summary && (query.error as { status?: number } | undefined)?.status === 404) return <Redirect href="/refunds" />;
  if (!summary) {
    return (
      <ScreenShell title="Refund request" onBack={() => (router.canGoBack() ? router.back() : router.replace('/refunds'))}>
        <QueryGate loading={query.isLoading} error={query.error} onRetry={query.refetch} />
      </ScreenShell>
    );
  }
  const { refund, holderName } = summary;
  const meta = REFUND_STATUS[refund.status];
  const stopped = refund.status === 'REJECTED' || refund.status === 'FAILED';
  const reached = (step: RefundStatus) => (refund.status === 'COMPLETED' ? true : refund.status === 'APPROVED' || refund.status === 'PROCESSING' ? ORDER.indexOf(step) <= 2 : ORDER.indexOf(step) <= ORDER.indexOf(refund.status));

  const steps = [
    { label: 'Request submitted', done: true },
    { label: 'Under review', done: reached('UNDER_REVIEW') && refund.status !== 'SUBMITTED' },
    { label: stopped ? (refund.status === 'REJECTED' ? 'Request declined' : 'Refund could not be completed') : 'Approved', done: stopped || reached('APPROVED'), bad: stopped },
    { label: 'Sent to your verified account', done: refund.status === 'COMPLETED' },
  ];

  return (
    <ScreenShell
      title="Refund request"
      subtitle={holderName}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/refunds'))}
      hero={
        <GlassHero>
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] font-medium text-white/75">Requested</Text>
            <StatusPill label={meta.label} tone={meta.tone} />
          </View>
          <Text className="mt-1 text-[38px] font-bold leading-[44px] tracking-tight text-white" style={tabular}>{formatNaira(refund.amountKobo)}</Text>
          <Text className="mt-1 text-[12.5px] text-white/80">Ref {refund.ref}</Text>
        </GlassHero>
      }
    >
      <Card padded={false}>
        {steps.map((step, index) => (
          <View key={step.label} className={`flex-row items-center gap-3.5 px-4 py-4 ${index < steps.length - 1 ? 'border-b border-[#E9EEF6]' : ''}`}>
            {step.bad ? <XCircle size={22} color="#C93A3F" /> : step.done ? <CircleCheck size={22} color="#0B8574" /> : <View className="h-[22px] w-[22px] rounded-full border-2 border-[#C5CCD9]" />}
            <Text className={`text-[15px] ${step.done ? 'font-semibold text-night-950' : 'text-[#8793A8]'}`}>{step.label}</Text>
          </View>
        ))}
      </Card>
      {refund.reviewNote ? <InfoNote tone={stopped ? 'danger' : 'info'}>{refund.reviewNote}</InfoNote> : null}
      <Card padded={false}>
        <View className="px-4 pt-1">
          <KeyValue label="Reason" value={REFUND_REASONS.find((r) => r.value === refund.reason)?.title ?? ''} />
          <KeyValue label="Source" value={refund.allocationId ? 'Cancelled schedule and unscheduled balance' : refund.pouchId === MAIN_POUCH_ID ? 'Pouch balance' : 'Unscheduled balance'} />
          <KeyValue label="Submitted" value={formatLagosDateTime(Date.parse(refund.createdAt), now)} />
          <KeyValue label="Last update" value={formatLagosDateTime(Date.parse(refund.updatedAt), now)} last />
        </View>
      </Card>
      <Card><Text className="text-[14px] leading-5 text-[#4B5567]">{refund.details}</Text></Card>
    </ScreenShell>
  );
}
