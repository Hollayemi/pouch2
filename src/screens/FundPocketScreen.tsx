import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { usePouchStore } from '../context/PouchStore';
import { mainBalances, pouchBalances } from '../domain/ledger';
import { BlackButton } from '../components/glass/Buttons';
import { Card, Chip, EmptyState, GlassHero, InfoNote, KeyValue, MoneyInput, OptionCard, SectionTitle, tabular } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { useFlows } from '../lib/flows';
import { categoryIcon } from '../lib/labels';
import { formatNaira } from '../utils/money';

/**
 * Allocate money from the Pouch to a pocket. This is the only way a pocket receives money:
 * deposits go to the Pouch, never to a pocket directly.
 */
export function FundPocketScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ pocketId?: string }>();
  const { state, fundPocket } = usePouchStore();
  const { startDeposit } = useFlows();
  const [pocketId, setPocketId] = useState(params.pocketId ?? (state.pouches.length === 1 ? state.pouches[0].id : ''));
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string>();

  const available = mainBalances(state).unscheduledKobo;
  const maxNaira = Math.floor(available / 100);
  const amountKobo = Number(amount || 0) * 100;
  const pocket = state.pouches.find((p) => p.id === pocketId);
  const pocketHeld = pocket ? pouchBalances(state, pocket.id).unscheduledKobo : 0;
  const over = amountKobo > available;
  const pct = (fraction: number) => setAmount(String(Math.floor(maxNaira * fraction)));

  const submit = () => {
    if (!pocket) return;
    const result = fundPocket({ pouchId: pocket.id, amountKobo });
    if (!result.ok) return setError(result.error);
    router.dismissTo({ pathname: '/pouches/[id]', params: { id: pocket.id } });
  };

  const empty = available <= 0;
  const noPockets = state.pouches.length === 0;

  return (
    <ScreenShell
      title="Allocate to a pocket"
      subtitle="Move money out of your Pouch"
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/pouches'))}
      hero={
        <GlassHero>
          <Text className="text-[14px] font-medium text-white/75">Available in your Pouch</Text>
          <Text className="mt-1 text-[36px] font-bold leading-[42px] tracking-tight text-white" style={tabular}>
            {formatNaira(available)}
          </Text>
        </GlassHero>
      }
      footer={
        noPockets ? (
          <BlackButton label="Create a pocket" onPress={() => router.push('/pouches/create')} />
        ) : empty ? (
          <BlackButton label="Add money to your Pouch" onPress={() => startDeposit()} />
        ) : (
          <BlackButton label={amountKobo > 0 && pocket ? `Allocate ${formatNaira(amountKobo)} to ${pocket.name}` : 'Allocate'} disabled={!pocket || amountKobo <= 0 || over} onPress={submit} />
        )
      }
    >
      {noPockets ? (
        <EmptyState doodle="moneyBag" title="Create a pocket first" body="A pocket is a purpose, like Feeding or Wifi. Create one, then allocate money to it from your Pouch." />
      ) : empty ? (
        <EmptyState doodle="wallet" title="Your Pouch is empty" body="Add money to your Pouch first. Then you can allocate it to a pocket." />
      ) : (
        <>
          <View className="gap-2.5">
            <SectionTitle title="Which pocket?" />
            {state.pouches.map((p) => {
              const held = pouchBalances(state, p.id).unscheduledKobo;
              return <OptionCard key={p.id} icon={categoryIcon(p.category)} title={p.name} description={`${formatNaira(held)} in this pocket`} selected={pocketId === p.id} onPress={() => { setPocketId(p.id); setError(undefined); }} />;
            })}
            <Pressable accessibilityRole="button" onPress={() => router.push('/pouches/create')} hitSlop={8} className="flex-row items-center gap-2 px-1 py-1 active:opacity-60">
              <Plus size={17} color="#0866CE" strokeWidth={2.6} />
              <Text className="text-[14px] font-semibold text-[#0866CE]">Create a new pocket</Text>
            </Pressable>
          </View>

          <View className="gap-2.5">
            <SectionTitle title="How much?" />
            <MoneyInput value={amount} onChangeText={(v) => { setAmount(v); setError(undefined); }} error={over ? `Your Pouch holds ${formatNaira(available)}.` : error} />
            <View className="flex-row flex-wrap gap-2">
              {[0.25, 0.5, 0.75].map((f) => <Chip key={f} label={`${f * 100}%`} onPress={() => pct(f)} />)}
              <Chip label="All" selected={amountKobo > 0 && amountKobo === maxNaira * 100} onPress={() => pct(1)} />
            </View>
          </View>

          <Card padded={false}>
            <View className="px-4 pt-1">
              <KeyValue label="Left in your Pouch" value={formatNaira(Math.max(0, available - amountKobo))} />
              <KeyValue label={pocket ? `${pocket.name} after` : 'Pocket after'} value={pocket ? formatNaira(pocketHeld + (over ? 0 : amountKobo)) : '—'} strong last />
            </View>
          </Card>
          <InfoNote>Pockets only receive money from your Pouch. Once a pocket is funded, schedule it to choose when it is released to you.</InfoNote>
        </>
      )}
    </ScreenShell>
  );
}
