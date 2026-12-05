import * as Clipboard from 'expo-clipboard';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, CircleCheck, Copy, CreditCard, Landmark, XCircle } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { usePouchStore } from '../context/PouchStore';
import { pouchBalances } from '../domain/ledger';
import { formatLagosFull } from '../domain/lagos';
import { BlackButton, OutlineButton } from '../components/glass/Buttons';
import { Card, Chip, GlassHero, InfoNote, KeyValue, MoneyInput, Segmented, Spinner, StatusPill, tabular } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { useFlows } from '../lib/flows';
import { formatNaira } from '../utils/money';
import type { DepositMethod } from '../domain/types';

const QUICK = [5_000, 10_000, 20_000, 50_000];

/** FR-004: deposit any amount, any time, by bank transfer or debit card. No Pouch-defined minimum or maximum. */
export function DepositScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, isKycVerified, initiateDeposit } = usePouchStore();
  const [method, setMethod] = useState<DepositMethod>('bank_transfer');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string>();
  const pouch = state.pouches.find((p) => p.id === id);
  if (!pouch) return <Redirect href="/(tabs)/pouches" />;

  const submit = () => {
    const result = initiateDeposit({ pouchId: pouch.id, amountKobo: Number(amount) * 100, method });
    if (!result.ok) return setError(result.error);
    router.replace({ pathname: '/deposits/[id]', params: { id: result.value } });
  };

  return (
    <ScreenShell
      title="Deposit"
      subtitle={`Into ${pouch.name}`}
      onBack={() => router.back()}
      footer={isKycVerified ? <BlackButton label="Continue" disabled={Number(amount) <= 0} onPress={submit} /> : <BlackButton label="Verify identity" onPress={() => router.replace('/kyc')} />}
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
          <InfoNote>Pouch sets no minimum or maximum. Your bank or card issuer may apply its own limits and charges. Deposited money stays unscheduled until you allocate it.</InfoNote>
        </>
      )}
    </ScreenShell>
  );
}

const providerAccountNumber = (reference: string) => `7${reference.replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;

/** Deposit confirmation. A deposit is only credited once the provider verifies it, so pending is never shown as received. */
export function DepositConfirmationScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, now, confirmDeposit, failDeposit } = usePouchStore();
  const { startAllocation } = useFlows();
  const [working, setWorking] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const deposit = state.deposits.find((d) => d.id === id);
  if (!deposit) return <Redirect href="/(tabs)" />;
  const pouch = state.pouches.find((p) => p.id === deposit.pouchId);
  const balances = pouchBalances(state, deposit.pouchId);
  const reference = deposit.providerReference;
  const account = providerAccountNumber(reference);

  // The provider's webhook, simulated. It lands whether or not the user stays on this screen.
  const simulateWebhook = (delay: number) => {
    setWorking(true);
    timer.current = setTimeout(() => confirmDeposit(reference), delay);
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
      subtitle={pouch?.name}
      onBack={confirmed || failed ? () => router.dismissTo({ pathname: '/pouches/[id]', params: { id: deposit.pouchId } }) : () => router.back()}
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
            <BlackButton label="Schedule releases" onPress={() => startAllocation(deposit.pouchId)} />
            <OutlineButton label="Back to Pouch" onPress={() => router.dismissTo({ pathname: '/pouches/[id]', params: { id: deposit.pouchId } })} />
          </>
        ) : failed ? (
          <>
            <BlackButton label="Try again" onPress={() => router.replace({ pathname: '/pouches/[id]/deposit', params: { id: deposit.pouchId } })} />
            <OutlineButton label="Back to Pouch" onPress={() => router.dismissTo({ pathname: '/pouches/[id]', params: { id: deposit.pouchId } })} />
          </>
        ) : deposit.method === 'bank_transfer' && !working ? (
          <BlackButton label="I have made the transfer" onPress={() => simulateWebhook(5000)} />
        ) : deposit.method === 'card' && !working ? (
          <>
            <BlackButton label={`Pay ${formatNaira(deposit.amountKobo)}`} onPress={() => simulateWebhook(1800)} />
            <OutlineButton label="Simulate a declined card" onPress={() => failDeposit(reference, 'Your card was declined by the issuer.')} />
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
          <InfoNote tone="success">
            {formatNaira(deposit.amountKobo)} was added to {pouch?.name}. Your unscheduled balance is now {formatNaira(balances.unscheduledKobo)}, and any active schedules are unchanged.
          </InfoNote>
          <Text className="px-1 text-[12.5px] text-[#8793A8]">Credited {deposit.confirmedAt ? formatLagosFull(Date.parse(deposit.confirmedAt)) : ''}</Text>
        </>
      ) : failed ? (
        <InfoNote tone="danger">{deposit.failureReason ?? 'The payment did not go through.'} No money was taken into your Pouch.</InfoNote>
      ) : working ? (
        <Card>
          <Spinner label={deposit.method === 'card' ? 'Processing your payment…' : 'Waiting for your bank to confirm…'} />
        </Card>
      ) : deposit.method === 'bank_transfer' ? (
        <Card padded={false}>
          <View className="px-4 pt-2">
            <KeyValue label="Bank" value="Wema Bank" />
            <View className="flex-row items-center justify-between gap-4 border-b border-[#E9EEF6] py-3">
              <Text className="text-[14px] text-[#667085]">Account number</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Copy account number" onPress={copy} className="flex-row items-center gap-2 active:opacity-60">
                <Text className="text-[17px] font-bold tracking-wider text-night-950" style={tabular}>{account}</Text>
                {copied ? <Check size={16} color="#0B8574" strokeWidth={3} /> : <Copy size={16} color="#0866CE" />}
              </Pressable>
            </View>
            <KeyValue label="Account name" value={`POUCH / ${(state.user?.fullName ?? '').toUpperCase()}`} />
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
