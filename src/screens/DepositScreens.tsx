import * as Clipboard from 'expo-clipboard';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, CircleCheck, Copy, CreditCard, Landmark, XCircle } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getErrorMessage } from '../redux/config/errors';
import { useSimulateDepositWebhookMutation } from '../redux/slices/devApi';
import { useGetOverviewQuery } from '../redux/slices/overviewApi';
import { useCreateDepositMutation, useGetDepositQuery } from '../redux/slices/pouchApi';
import { formatLagosFull } from '../domain/lagos';
import { BlackButton, OutlineButton } from '../components/glass/Buttons';
import { Doodle } from '../components/kit/Doodle';
import { Card, Chip, GlassHero, InfoNote, KeyValue, MoneyInput, QueryGate, Segmented, Spinner, StatusPill, tabular } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { useFlows } from '../lib/flows';
import { formatNaira } from '../utils/money';
import type { DepositMethod } from '../domain/types';

const QUICK = [5_000, 10_000, 20_000, 50_000];

/**
 * FR-004: deposit any amount, any time, by bank transfer or debit card. No minimum or maximum.
 * A deposit always goes into the user's Pouch. It is allocated to a pocket afterwards, never directly.
 */
export function DepositScreen() {
  const router = useRouter();
  const isKycVerified = useGetOverviewQuery().data?.data.user.kycStatus === 'verified';
  const [createDeposit, { isLoading: submitting }] = useCreateDepositMutation();
  const [method, setMethod] = useState<DepositMethod>('bank_transfer');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string>();

  const submit = async () => {
    if (submitting) return;
    try {
      const { data } = await createDeposit({ amountKobo: Number(amount) * 100, method }).unwrap();
      router.replace({ pathname: '/deposits/[id]', params: { id: data.id } });
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  return (
    <ScreenShell
      title="Add money"
      subtitle="Into your Pouch"
      onBack={() => router.back()}
      footer={isKycVerified ? <BlackButton label="Continue" disabled={Number(amount) <= 0 || submitting} onPress={submit} /> : <BlackButton label="Verify identity" onPress={() => router.replace('/kyc')} />}
    >
      {!isKycVerified ? (
        <InfoNote tone="warn">Deposits are blocked until your identity is verified. It takes about a minute.</InfoNote>
      ) : (
        <>
          <Segmented options={[{ value: 'bank_transfer', label: 'Bank transfer' }, { value: 'card', label: 'Debit card' }]} value={method} onChange={setMethod} />
          <MoneyInput value={amount} onChangeText={(v) => { setAmount(v); setError(undefined); }} error={error} autoFocus />
          <View className="flex-row flex-wrap gap-2">
            {QUICK.map((value) => (
              <Chip key={value} label={`₦${value.toLocaleString('en-NG')}`} selected={Number(amount) === value} onPress={() => setAmount(String(value))} />
            ))}
          </View>
          <InfoNote icon={Landmark}>Money lands in your Pouch first. Then you allocate it to pockets like Feeding or Wifi. You cannot deposit into a pocket directly.</InfoNote>
          <Text className="px-1 text-[12.5px] leading-[18px] text-[#8793A8]">Pouch sets no minimum or maximum. Your bank or card issuer may apply its own limits and charges.</Text>
        </>
      )}
    </ScreenShell>
  );
}

/** Deposit confirmation. A deposit is only credited once the provider verifies it, so pending is never shown as received. */
export function DepositConfirmationScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { startFunding } = useFlows();
  const [working, setWorking] = useState(false);
  const [copied, setCopied] = useState(false);
  // Poll while the deposit is pending: the provider's webhook credits it on the server, not in this screen.
  const [pollMs, setPollMs] = useState(3000);
  const query = useGetDepositQuery(id, { pollingInterval: pollMs });
  const [webhook] = useSimulateDepositWebhookMutation();
  const detail = query.data?.data;
  const status = detail?.deposit.status;
  useEffect(() => setPollMs(status === 'pending' || status === undefined ? 3000 : 0), [status]);

  if (!detail && (query.error as { status?: number } | undefined)?.status === 404) return <Redirect href="/(tabs)" />;
  if (!detail) {
    return (
      <ScreenShell title="Deposit" subtitle="Your Pouch" onBack={() => router.back()}>
        <QueryGate loading={query.isLoading} error={query.error} onRetry={query.refetch} />
      </ScreenShell>
    );
  }
  const { deposit, pouch: balances, transfer } = detail;
  const home = () => router.dismissTo('/(tabs)');
  const account = transfer?.accountNumber ?? '';

  // Demo mode only: stands in for the payment provider calling our webhook. Against a real backend
  // the provider does this itself, and polling picks the result up.
  const simulateWebhook = (delay: number, outcome: 'success' | 'failure' = 'success', reason?: string) => {
    setWorking(true);
    setTimeout(() => {
      webhook({ id: deposit.id, outcome, reason })
        .unwrap()
        .catch(() => setWorking(false));
    }, delay);
  };

  const copy = async () => {
    await Clipboard.setStringAsync(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const confirmed = deposit.status === 'confirmed';
  const failed = deposit.status === 'failed';
  const heading = confirmed ? 'Deposit received' : failed ? 'Deposit failed' : deposit.method === 'card' ? 'Pay with card' : 'Complete your transfer';

  const timeline = [
    { label: 'Deposit started', done: true },
    { label: deposit.method === 'card' ? 'Card payment' : 'Bank transfer received', done: confirmed, failed },
    { label: 'Verified and credited', done: confirmed },
  ];

  return (
    <ScreenShell
      title={heading}
      subtitle="Your Pouch"
      onBack={confirmed || failed ? home : () => router.back()}
      hero={
        <GlassHero>
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] font-medium text-white/75">{deposit.method === 'card' ? 'Debit card' : 'Bank transfer'}</Text>
            <StatusPill label={confirmed ? 'CREDITED' : failed ? 'FAILED' : 'PENDING'} tone={confirmed ? 'success' : failed ? 'danger' : 'info'} />
          </View>
          <Text className="mt-2 text-[38px] font-bold leading-[44px] tracking-tight text-white" style={tabular}>
            {formatNaira(deposit.amountKobo)}
          </Text>
          <Text className="mt-1 text-[12.5px] text-white/80">Ref {deposit.ref}</Text>
        </GlassHero>
      }
      footer={
        confirmed ? (
          <>
            <BlackButton label="Allocate to a pocket" onPress={() => startFunding()} />
            <OutlineButton label="Done" onPress={home} />
          </>
        ) : failed ? (
          <>
            <BlackButton label="Try again" onPress={() => router.replace('/deposit')} />
            <OutlineButton label="Back home" onPress={home} />
          </>
        ) : deposit.method === 'bank_transfer' && !working ? (
          <BlackButton label="I have made the transfer" onPress={() => simulateWebhook(5000)} />
        ) : deposit.method === 'card' && !working ? (
          <>
            <BlackButton label={`Pay ${formatNaira(deposit.amountKobo)}`} onPress={() => simulateWebhook(1800)} />
            <OutlineButton label="Simulate a declined card" onPress={() => simulateWebhook(0, 'failure', 'Your card was declined by the issuer.')} />
          </>
        ) : undefined
      }
    >
      <Card padded={false}>
        {timeline.map((step, index) => (
          <View key={step.label} className={`flex-row items-center gap-3.5 px-4 py-4 ${index < timeline.length - 1 ? 'border-b border-[#E9EEF6]' : ''}`}>
            {step.failed ? <XCircle size={22} color="#C93A3F" /> : step.done ? <CircleCheck size={22} color="#0B8574" /> : <View className="h-[22px] w-[22px] rounded-full border-2 border-[#C5CCD9]" />}
            <Text className={`text-[15px] ${step.done || step.failed ? 'font-semibold text-night-950' : 'text-[#8793A8]'}`}>{step.label}</Text>
          </View>
        ))}
      </Card>

      {confirmed ? (
        <>
          <Card>
            <View className="flex-row items-center gap-4">
              <Doodle name="moneyBag" size={64} />
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-night-950">{formatNaira(deposit.amountKobo)} is in your Pouch</Text>
                <Text className="mt-0.5 text-[13.5px] leading-5 text-[#4B5567]">Your Pouch now holds {formatNaira(balances.unscheduledKobo)}. Allocate it to a pocket when you are ready. Active schedules are unchanged.</Text>
              </View>
            </View>
          </Card>
          <Text className="px-1 text-[12.5px] text-[#8793A8]">Credited {deposit.confirmedAt ? formatLagosFull(Date.parse(deposit.confirmedAt)) : ''}</Text>
        </>
      ) : failed ? (
        <InfoNote tone="danger">{deposit.failureReason ?? 'The payment did not go through.'} Nothing was added to your Pouch.</InfoNote>
      ) : working ? (
        <Card>
          <Spinner label={deposit.method === 'card' ? 'Processing your payment…' : 'Waiting for your bank to confirm…'} />
        </Card>
      ) : deposit.method === 'bank_transfer' ? (
        <Card padded={false}>
          <View className="px-4 pt-2">
            <KeyValue label="Bank" value={transfer?.bankName ?? ''} />
            <View className="flex-row items-center justify-between gap-4 border-b border-[#E9EEF6] py-3">
              <Text className="text-[14px] text-[#667085]">Account number</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Copy account number" onPress={copy} className="flex-row items-center gap-2 active:opacity-60">
                <Text className="text-[17px] font-bold tracking-wider text-night-950" style={tabular}>{account}</Text>
                {copied ? <Check size={16} color="#0B8574" strokeWidth={3} /> : <Copy size={16} color="#0866CE" />}
              </Pressable>
            </View>
            <KeyValue label="Account name" value={transfer?.accountName ?? ''} />
            <KeyValue label="Amount" value={formatNaira(deposit.amountKobo)} strong last />
          </View>
        </Card>
      ) : (
        <InfoNote icon={CreditCard}>Prototype note: the card checkout is simulated. In production this opens the payment partner's secure page.</InfoNote>
      )}
      {deposit.method === 'bank_transfer' && !confirmed && !failed ? <InfoNote icon={Landmark}>Prototype note: these partner account details are placeholders. Your deposit is only credited after the provider confirms it.</InfoNote> : null}
    </ScreenShell>
  );
}
