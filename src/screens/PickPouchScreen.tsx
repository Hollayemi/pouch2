import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight, Plus } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { usePouchStore } from '../context/PouchStore';
import { ACTIVATION_FEE_KOBO } from '../domain/config';
import { pouchBalances } from '../domain/ledger';
import { ListRow, Card } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { categoryIcon } from '../lib/labels';
import { formatNaira } from '../utils/money';

export function PickPouchScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { state } = usePouchStore();
  const deposit = next !== 'allocate';

  const open = (id: string) =>
    router.replace({ pathname: deposit ? '/pouches/[id]/deposit' : '/pouches/[id]/allocate', params: { id } });

  return (
    <ScreenShell title={deposit ? 'Deposit into…' : 'Schedule from…'} subtitle={deposit ? 'Choose the Pouch that should hold this money.' : 'Choose the Pouch with money you want to schedule.'} onBack={() => router.back()}>
      <Card padded={false}>
        {state.pouches.map((pouch) => {
          const b = pouchBalances(state, pouch.id);
          const blocked = !deposit && b.unscheduledKobo <= ACTIVATION_FEE_KOBO;
          return (
            <View key={pouch.id} className={blocked ? 'opacity-50' : ''}>
              <ListRow
                icon={categoryIcon(pouch.category)}
                title={pouch.name}
                subtitle={blocked ? 'No unscheduled money to allocate' : `${formatNaira(b.unscheduledKobo)} unscheduled · ${formatNaira(b.confirmedHeldKobo)} held`}
                onPress={blocked ? undefined : () => open(pouch.id)}
              />
            </View>
          );
        })}
      </Card>
      <Pressable accessibilityRole="button" onPress={() => router.push('/pouches/create')} className="h-16 flex-row items-center justify-center gap-3 rounded-[22px] border border-dashed border-[#C5CCD9] active:bg-[#F6F8FC]">
        <Plus size={19} color="#0866CE" strokeWidth={2.6} />
        <Text className="text-[15px] font-semibold text-night-950">Create a new Pouch</Text>
        <ChevronRight size={16} color="#9AA4B5" />
      </Pressable>
    </ScreenShell>
  );
}
