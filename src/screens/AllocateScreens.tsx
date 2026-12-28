import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarCheck, CalendarDays, Check, Landmark, Minus, Plus } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getErrorMessage } from '../redux/config/errors';
import { useAllocationDraft, useNow } from '../redux/hooks';
import { useListBankAccountsQuery } from '../redux/slices/bankApi';
import { useGetPocketQuery } from '../redux/slices/pocketsApi';
import { useActivateScheduleMutation, useGetScheduleQuery, usePreviewScheduleQuery } from '../redux/slices/schedulesApi';
import type { SchedulePreview } from '../domain/schedule';
import { useFlows } from '../lib/flows';
import { ACTIVATION_FEE_KOBO, MAX_RELEASES } from '../domain/config';
import { formatKeyLong, formatLagosDateTime, formatKeyShort, formatTimeKey12, isWeekendKey, lagosDateKey, nextWeekdayKey } from '../domain/lagos';
import { BlackButton, OutlineButton } from '../components/glass/Buttons';
import { Card, Chip, GlassHero, InfoNote, KeyValue, MoneyInput, OptionCard, Segmented, SectionTitle, Spinner, StepIndicator, tabular } from '../components/kit/kit';
import { DateField, TimeField } from '../components/kit/pickers';
import { ScreenShell } from '../components/kit/ScreenShell';
import { frequencyLabel } from '../lib/labels';
import { formatNaira } from '../utils/money';

const TOTAL = 4;

const EMPTY_PREVIEW: SchedulePreview = { releases: [], firstDate: null, lastDate: null, smallestKobo: 0, largestKobo: 0, feeKobo: 0, errors: [] };

/** Everything a step needs: the Pouch, its balances, the draft and a live preview computed by the domain layer. */
function useWizard() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow();
  const { draft, update, start } = useAllocationDraft();
  const pocketQuery = useGetPocketQuery(id);
  const banksQuery = useListBankAccountsQuery();
  const pouch = pocketQuery.data?.data.pocket;
  const balances = pocketQuery.data?.data.balances ?? null;
  const bankAccounts = banksQuery.data?.data.accounts ?? [];
  const verifiedBanks = bankAccounts.filter((b) => b.verificationStatus === 'verified');
  const amountKobo = Number(draft.amount || 0) * 100;
  const maxKobo = balances ? Math.max(0, Math.floor((balances.unscheduledKobo - ACTIVATION_FEE_KOBO) / 100) * 100) : 0;

  // The server owns the rules (dates, splitting, fee), so the preview is a query. While a new answer is on
  // its way the last one stays on screen, so typing never flashes an empty list.
  const previewQuery = usePreviewScheduleQuery(
    { pocketId: id, amountKobo, frequency: draft.frequency, pattern: draft.pattern, releaseCount: draft.releaseCount, startDate: draft.startDate, releaseTime: draft.releaseTime },
    { skip: !pouch },
  );
  const preview: SchedulePreview = previewQuery.data?.data ?? EMPTY_PREVIEW;
  const loading = !pocketQuery.data && pocketQuery.isLoading;
  return { router, id, now, pouch, balances, draft, update, start, verifiedBanks, bankAccounts, amountKobo, maxKobo, preview, loading };
}

const Hero = ({ step, label, children }: { step: number; label: string; children: React.ReactNode }) => (
  <View>
    <StepIndicator step={step} total={TOTAL} label={label} />
    <GlassHero>{children}</GlassHero>
  </View>
);

/* Step 1: how much of the pocket's balance to schedule (FR-006) */
export function AllocateAmountScreen() {
  const w = useWizard();
  const { startFunding } = useFlows();
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !w.pouch) return;
    started.current = true;
    w.start(w.pouch.id, w.verifiedBanks[0]?.id ?? '', w.now);
  }, [w.pouch]); // eslint-disable-line react-hooks/exhaustive-deps

  if (w.loading) return <Spinner label="Loading…" />;
  if (!w.pouch || !w.balances) return <Redirect href="/(tabs)/pouches" />;
  const over = w.amountKobo > w.maxKobo;
  const remainder = Math.max(0, w.balances.unscheduledKobo - w.amountKobo - (w.amountKobo > 0 ? ACTIVATION_FEE_KOBO : 0));
  const pct = (fraction: number) => w.update({ amount: String(Math.floor((w.maxKobo / 100) * fraction)) });

  return (
    <ScreenShell
      title="How much to schedule?"
      subtitle={w.pouch.name}
      onBack={() => w.router.back()}
      hero={
        <Hero step={1} label="Amount">
          <Text className="text-[14px] font-medium text-white/75">In this pocket</Text>
          <Text className="mt-1 text-[36px] font-bold leading-[42px] tracking-tight text-white" style={tabular}>{formatNaira(w.balances.unscheduledKobo)}</Text>
        </Hero>
      }
      footer={w.maxKobo <= 0 ? <BlackButton label="Allocate to this pocket" onPress={() => startFunding(w.pouch!.id)} /> : <BlackButton label="Continue" disabled={w.amountKobo <= 0 || over} onPress={() => w.router.push({ pathname: '/pouches/[id]/allocate/pattern', params: { id: w.pouch!.id } })} />}
    >
      {w.maxKobo <= 0 ? <InfoNote tone="warn">This pocket does not hold enough to schedule yet. Allocate money to it from your Pouch first.</InfoNote> : null}
      <MoneyInput value={w.draft.amount} onChangeText={(amount) => w.update({ amount })} error={over && w.maxKobo > 0 ? `You can schedule up to ${formatNaira(w.maxKobo)}.` : undefined} autoFocus />
      <View className="flex-row flex-wrap gap-2">
        {[0.25, 0.5, 0.75].map((f) => <Chip key={f} label={`${f * 100}%`} onPress={() => pct(f)} />)}
        <Chip label="Max" onPress={() => pct(1)} />
      </View>
      <Card>
        <KeyValue label="Scheduled now" value={formatNaira(w.amountKobo)} />
        <KeyValue label="Activation fee" value={w.amountKobo > 0 ? formatNaira(ACTIVATION_FEE_KOBO) : '₦0'} />
        <KeyValue label="Stays in pocket" value={formatNaira(remainder)} strong last />
      </Card>
      <InfoNote>You can schedule part of this pocket now and the rest later, as separate schedules.</InfoNote>
    </ScreenShell>
  );
}

/* Step 2: frequency, release days and number of releases (FR-008, FR-009) */
export function AllocatePatternScreen() {
  const w = useWizard();
  if (w.loading) return <Spinner label="Loading…" />;
  if (!w.pouch) return <Redirect href="/(tabs)/pouches" />;
  const presets = w.draft.frequency === 'daily' ? [5, 10, 20, 30] : [4, 8, 12, 26];
  const setCount = (n: number) => w.update({ releaseCount: Math.max(1, Math.min(MAX_RELEASES, n)) });
  const sizeError = w.preview.errors.find((e) => e.includes('at least ₦100'));

  return (
    <ScreenShell
      title="Release days"
      subtitle="Pick how often money is sent to you."
      onBack={() => w.router.back()}
      hero={
        <Hero step={2} label="Release days">
          <Text className="text-[14px] font-medium text-white/75">Scheduling</Text>
          <Text className="mt-1 text-[36px] font-bold leading-[42px] tracking-tight text-white" style={tabular}>{formatNaira(w.amountKobo)}</Text>
        </Hero>
      }
      footer={<BlackButton label="Continue" disabled={!!sizeError || w.draft.releaseCount < 1} onPress={() => w.router.push({ pathname: '/pouches/[id]/allocate/timing', params: { id: w.pouch!.id } })} />}
    >
      <View className="gap-2.5">
        <SectionTitle title="Frequency" />
        <Segmented options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }]} value={w.draft.frequency} onChange={(frequency) => w.update({ frequency, releaseCount: frequency === 'daily' ? 20 : 8 })} />
      </View>
      <View className="gap-2.5">
        <SectionTitle title="Release days" />
        <OptionCard icon={CalendarDays} title="Every day" description="Monday to Sunday, public holidays included." selected={w.draft.pattern === 'every_day'} onPress={() => w.update({ pattern: 'every_day' })} />
        <OptionCard icon={CalendarCheck} title="Weekdays only" description="Monday to Friday. Weekday public holidays are still attempted." selected={w.draft.pattern === 'weekdays_only'} onPress={() => w.update({ pattern: 'weekdays_only' })} />
      </View>
      <View className="gap-2.5">
        <SectionTitle title="Number of releases" />
        <View className="flex-row items-center justify-between rounded-[22px] border border-[#E3E8F1] bg-[#F3F6FB] p-2">
          <Pressable accessibilityLabel="Fewer releases" onPress={() => setCount(w.draft.releaseCount - 1)} className="h-12 w-12 items-center justify-center rounded-2xl bg-white active:opacity-60"><Minus size={20} color="#080D1C" /></Pressable>
          <View className="items-center">
            <Text className="text-[28px] font-bold text-night-950" style={tabular}>{w.draft.releaseCount}</Text>
            <Text className="text-[12px] text-[#667085]">{w.draft.frequency === 'daily' ? 'daily releases' : 'weekly releases'}</Text>
          </View>
          <Pressable accessibilityLabel="More releases" onPress={() => setCount(w.draft.releaseCount + 1)} className="h-12 w-12 items-center justify-center rounded-2xl bg-white active:opacity-60"><Plus size={20} color="#080D1C" /></Pressable>
        </View>
        <View className="flex-row flex-wrap gap-2">{presets.map((n) => <Chip key={n} label={String(n)} selected={w.draft.releaseCount === n} onPress={() => setCount(n)} />)}</View>
      </View>
      {sizeError ? (
        <InfoNote tone="danger">{sizeError}</InfoNote>
      ) : w.preview.releases.length ? (
        <Card>
          <KeyValue label="Each release" value={w.preview.smallestKobo === w.preview.largestKobo ? formatNaira(w.preview.smallestKobo) : `${formatNaira(w.preview.smallestKobo)} to ${formatNaira(w.preview.largestKobo)}`} strong last />
        </Card>
      ) : null}
      {w.draft.frequency === 'weekly' ? <InfoNote>Weekly releases go out on the weekday of your first release.</InfoNote> : null}
      {w.preview.smallestKobo !== w.preview.largestKobo && !sizeError ? <InfoNote>Any leftover naira is spread over the earliest releases, so the total always matches exactly.</InfoNote> : null}
    </ScreenShell>
  );
}

/* Step 3: start date, release time and destination (FR-010, FR-014) */
export function AllocateTimingScreen() {
  const w = useWizard();
  const weekdays = w.draft.pattern === 'weekdays_only';

  useEffect(() => {
    if (weekdays && isWeekendKey(w.draft.startDate)) w.update({ startDate: nextWeekdayKey(w.draft.startDate) });
    if (!w.draft.destinationAccountId && w.verifiedBanks[0]) w.update({ destinationAccountId: w.verifiedBanks[0].id });
  }, [weekdays, w.draft.startDate, w.draft.destinationAccountId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (w.loading) return <Spinner label="Loading…" />;
  if (!w.pouch) return <Redirect href="/(tabs)/pouches" />;
  const first = w.preview.releases[0];
  const blocked = w.preview.errors.length > 0 || !w.draft.destinationAccountId;

  return (
    <ScreenShell
      title="When and where?"
      subtitle="Choose the start date, time and account."
      onBack={() => w.router.back()}
      hero={
        <Hero step={3} label="Time and account">
          <Text className="text-[14px] font-medium text-white/75">First release</Text>
          <Text className="mt-1 text-[24px] font-bold leading-[30px] tracking-tight text-white">{first ? `${formatKeyShort(first.dateKey)}, ${formatTimeKey12(w.draft.releaseTime)}` : 'Pick a date'}</Text>
          <Text className="mt-1 text-[12.5px] text-white/80">Lagos time (WAT)</Text>
        </Hero>
      }
      footer={<BlackButton label="Review schedule" disabled={blocked} onPress={() => w.router.push({ pathname: '/pouches/[id]/allocate/preview', params: { id: w.pouch!.id } })} />}
    >
      <DateField label="Start date" value={w.draft.startDate} onChange={(startDate) => w.update({ startDate })} minKey={lagosDateKey(w.now)} disableWeekends={weekdays} error={w.preview.errors.some((e) => e.includes('first release'))} />
      <TimeField label="Release time" value={w.draft.releaseTime} onChange={(releaseTime) => w.update({ releaseTime })} hint="Releases start at this time. The bank may take a little longer to settle." />
      {w.preview.errors.filter((e) => e.includes('first release')).map((e) => <InfoNote key={e} tone="danger">{e} Choose a later time or date.</InfoNote>)}

      <View className="gap-2.5">
        <SectionTitle title="Send to" />
        {w.verifiedBanks.length === 0 ? (
          <InfoNote tone="warn">Add a verified payout account to schedule releases.</InfoNote>
        ) : (
          w.verifiedBanks.map((bank) => (
            <OptionCard key={bank.id} icon={Landmark} title={`${bank.bankName} •••• ${bank.accountNumber.slice(-4)}`} description={bank.accountName} selected={w.draft.destinationAccountId === bank.id} onPress={() => w.update({ destinationAccountId: bank.id })} />
          ))
        )}
        <Pressable accessibilityRole="button" onPress={() => w.router.push('/bank/add')} hitSlop={8} className="active:opacity-60">
          <Text className="px-1 text-[14px] font-semibold text-[#0866CE]">Add another payout account</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

/* Step 4: preview every release, disclose the fee, and ask for explicit confirmation (FR-008, FR-017) */
export function AllocatePreviewScreen() {
  const w = useWizard();
  const [activateSchedule, { isLoading: activating }] = useActivateScheduleMutation();
  const [consented, setConsented] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState<string>();
  if (w.loading) return <Spinner label="Loading…" />;
  if (!w.pouch || !w.balances) return <Redirect href="/(tabs)/pouches" />;
  const bank = w.bankAccounts.find((b) => b.id === w.draft.destinationAccountId);
  const p = w.preview;
  const list = showAll ? p.releases : p.releases.slice(0, 5);
  const after = Math.max(0, w.balances.unscheduledKobo - w.amountKobo - ACTIVATION_FEE_KOBO);

  const activate = async () => {
    if (activating) return;
    try {
      const { data } = await activateSchedule({ pocketId: w.pouch!.id, amountKobo: w.amountKobo, frequency: w.draft.frequency, pattern: w.draft.pattern, releaseCount: w.draft.releaseCount, startDate: w.draft.startDate, releaseTime: w.draft.releaseTime, destinationAccountId: w.draft.destinationAccountId, consented }).unwrap();
      w.router.replace({ pathname: '/pouches/[id]/allocate/done', params: { id: w.pouch!.id, allocationId: data.allocationId } });
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  return (
    <ScreenShell
      title="Review and confirm"
      subtitle="Check every release before you activate."
      onBack={() => w.router.back()}
      hero={
        <Hero step={4} label="Review">
          <Text className="text-[14px] font-medium text-white/75">{w.draft.releaseCount} releases of about</Text>
          <Text className="mt-1 text-[36px] font-bold leading-[42px] tracking-tight text-white" style={tabular}>{formatNaira(p.largestKobo)}</Text>
        </Hero>
      }
      footer={<BlackButton label="Activate schedule" disabled={!consented || p.errors.length > 0 || activating} onPress={activate} />}
    >
      <Card padded={false}>
        <View className="px-4 pt-1">
          <KeyValue label="Scheduled amount" value={formatNaira(w.amountKobo)} strong />
          <KeyValue label="Schedule" value={frequencyLabel(w.draft.frequency, w.draft.pattern)} />
          <KeyValue label="First release" value={p.firstDate ? formatKeyLong(p.firstDate) : ''} />
          <KeyValue label="Last release" value={p.lastDate ? formatKeyLong(p.lastDate) : ''} />
          <KeyValue label="Time" value={`${formatTimeKey12(w.draft.releaseTime)} (Lagos)`} />
          <KeyValue label="Send to" value={bank ? `${bank.bankName} •••• ${bank.accountNumber.slice(-4)}` : ''} last />
        </View>
      </Card>

      <View className="gap-2.5">
        <SectionTitle title="Fees" />
        <Card>
          <KeyValue label="Scheduled amount (your money)" value={formatNaira(w.amountKobo)} />
          <KeyValue label="Activation fee" value={formatNaira(ACTIVATION_FEE_KOBO)} />
          <KeyValue label="Left in pocket after" value={formatNaira(after)} strong last />
        </Card>
        <Text className="px-1 text-[12.5px] leading-[18px] text-[#8793A8]">The fee is charged once, separately, from this pocket's balance. It never reduces your scheduled releases. Placeholder pricing until partner rates are confirmed.</Text>
      </View>

      <View className="gap-2.5">
        <SectionTitle title={`All ${p.releases.length} releases`} />
        <Card padded={false}>
          {list.map((r, index) => (
            <View key={r.index} className={`flex-row items-center justify-between px-4 py-3 ${index < list.length - 1 || !showAll ? 'border-b border-[#E9EEF6]' : ''}`}>
              <View>
                <Text className="text-[14px] font-semibold text-night-950">{formatKeyShort(r.dateKey)}</Text>
                <Text className="text-[12px] text-[#8793A8]">Release {r.index + 1} · {formatTimeKey12(w.draft.releaseTime)}</Text>
              </View>
              <Text className="text-[14px] font-bold text-night-950" style={tabular}>{formatNaira(r.amountKobo)}</Text>
            </View>
          ))}
          {p.releases.length > 5 ? (
            <Pressable accessibilityRole="button" onPress={() => setShowAll((s) => !s)} className="h-12 items-center justify-center active:bg-[#EEF2F8]">
              <Text className="text-[14px] font-semibold text-[#0866CE]">{showAll ? 'Show fewer' : `Show all ${p.releases.length}`}</Text>
            </Pressable>
          ) : null}
        </Card>
      </View>

      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consented }} onPress={() => setConsented((c) => !c)} className="flex-row items-start gap-3.5">
        <View className={`mt-0.5 h-6 w-6 items-center justify-center rounded-lg border ${consented ? 'border-night-950 bg-night-950' : 'border-[#C5CCD9] bg-white'}`}>{consented ? <Check size={15} color="#FFFFFF" strokeWidth={3.4} /> : null}</View>
        <Text className="flex-1 text-[14px] leading-5 text-[#4B5567]">I understand this schedule is fixed once activated. The amount, days and time cannot be changed, and ordinary withdrawals are not available.</Text>
      </Pressable>
      {error ? <InfoNote tone="danger">{error}</InfoNote> : null}
      {p.errors.map((e) => <InfoNote key={e} tone="danger">{e}</InfoNote>)}
    </ScreenShell>
  );
}

/* Confirmation */
export function AllocateDoneScreen() {
  const router = useRouter();
  const { id, allocationId } = useLocalSearchParams<{ id: string; allocationId: string }>();
  const now = useNow();
  const query = useGetScheduleQuery(allocationId);
  const detail = query.data?.data;
  if (!detail && query.isLoading) return <Spinner label="Loading…" />;
  if (!detail) return <Redirect href="/(tabs)" />;
  const { allocation, destination: bank } = detail;
  const first = detail.progress.releases[0];

  return (
    <ScreenShell
      title="Schedule activated"
      subtitle="Your releases are set and locked in."
      hero={
        <GlassHero>
          <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-white">
            <Check size={26} color="#0866CE" strokeWidth={3} />
          </View>
          <Text className="text-[36px] font-bold leading-[42px] tracking-tight text-white" style={tabular}>{formatNaira(allocation.allocatedAmountKobo)}</Text>
          <Text className="mt-1 text-[13px] text-white/85">in {allocation.releaseCount} releases</Text>
        </GlassHero>
      }
      footer={
        <>
          <BlackButton label="View schedule" onPress={() => router.replace({ pathname: '/allocations/[id]', params: { id: allocation.id } })} />
          <OutlineButton label="Back to pocket" onPress={() => router.dismissTo({ pathname: '/pouches/[id]', params: { id } })} />
        </>
      }
    >
      <Card padded={false}>
        <View className="px-4 pt-1">
          <KeyValue label="First release" value={first ? formatLagosDateTime(Date.parse(first.scheduledAt), now) : ''} />
          <KeyValue label="Frequency" value={frequencyLabel(allocation.frequency, allocation.pattern)} />
          <KeyValue label="Send to" value={bank ? `${bank.bankName} •••• ${bank.accountNumber.slice(-4)}` : ''} last />
        </View>
      </Card>
      <InfoNote tone="success">We will notify you before each release and when it is sent. Money you allocate to this pocket later stays unscheduled and does not change this schedule.</InfoNote>
    </ScreenShell>
  );
}
