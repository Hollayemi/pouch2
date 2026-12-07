import { useRouter } from 'expo-router';
import { ChevronRight, Plus } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { ACTIVATION_FEE_KOBO } from '../domain/config';
import { useListPocketsQuery } from '../redux/slices/pocketsApi';
import { Card, EmptyState, ListRow, QueryGate } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import { categoryIcon } from '../lib/labels';
import { formatNaira } from '../utils/money';

/** Choose which pocket to schedule releases from. Deposits are not routed here: they always go to the Pouch. */
export function PickPouchScreen() {
  const router = useRouter();
  const { data, isLoading, error, refetch } = useListPocketsQuery();
  const pockets = data?.data.pockets;

  return (
    <ScreenShell title="Schedule from…" subtitle="Choose the pocket whose money you want to schedule." onBack={() => router.back()}>
      {!pockets ? (
        <QueryGate loading={isLoading} error={error} onRetry={refetch} />
      ) : pockets.length === 0 ? (
        <EmptyState doodle="moneyBag" title="No pockets yet" body="Create a pocket and allocate money to it from your Pouch, then schedule it." />
      ) : (
        <Card padded={false}>
          {pockets.map(({ pocket, balances: b }, index) => {
            const blocked = b.unscheduledKobo <= ACTIVATION_FEE_KOBO;
            return (
              <View key={pocket.id} className={blocked ? 'opacity-50' : ''}>
                <ListRow
                  icon={categoryIcon(pocket.category)}
                  title={pocket.name}
                  subtitle={blocked ? 'Allocate money to this pocket first' : `${formatNaira(b.unscheduledKobo)} ready to schedule · ${formatNaira(b.confirmedHeldKobo)} held`}
                  last={index === pockets.length - 1}
                  onPress={blocked ? undefined : () => router.replace({ pathname: '/pouches/[id]/allocate', params: { id: pocket.id } })}
                />
              </View>
            );
          })}
        </Card>
      )}
      <Pressable accessibilityRole="button" onPress={() => router.push('/pouches/create')} className="h-16 flex-row items-center justify-center gap-3 rounded-[22px] border border-dashed border-[#C5CCD9] active:bg-[#F6F8FC]">
        <Plus size={19} color="#0866CE" strokeWidth={2.6} />
        <Text className="text-[15px] font-semibold text-night-950">Create a new pocket</Text>
        <ChevronRight size={16} color="#9AA4B5" />
      </Pressable>
    </ScreenShell>
  );
}
