import { useRouter } from 'expo-router';
import { Bell, FileClock, KeyRound, Landmark, LogOut, ScanFace, ShieldCheck, Undo2 } from 'lucide-react-native';
import { Alert, Pressable, Text, View } from 'react-native';
import { usePouchStore } from '../context/PouchStore';
import { ledgerImbalance } from '../domain/ledger';
import { unreadCount } from '../domain/selectors';
import { Card, GlassHero, InfoNote, ListRow, SectionTitle, StatusPill } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';

const DAY = 86_400_000;

export function ProfileScreen() {
  const router = useRouter();
  const { state, signOut, dev } = usePouchStore();
  const user = state.user;
  const kyc = user?.kycStatus ?? 'not_started';
  const unread = unreadCount(state);
  const pendingRefund = state.refunds.find((r) => r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW');

  const logout = () => {
    signOut();
    router.dismissAll();
    router.replace({ pathname: '/auth', params: { mode: 'login' } });
  };

  return (
    <ScreenShell
      title="Profile"
      subtitle="Your account, verification and payout settings."
      hero={
        <GlassHero>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[22px] font-bold tracking-tight text-white">{user?.fullName}</Text>
              <Text className="mt-0.5 text-[13px] text-white/80">{user?.email}</Text>
              <Text className="text-[13px] text-white/80">{user?.phone}</Text>
            </View>
            <StatusPill label={kyc === 'verified' ? 'VERIFIED' : kyc === 'pending' ? 'IN PROGRESS' : kyc === 'rejected' ? 'NEEDS ATTENTION' : 'NOT VERIFIED'} tone={kyc === 'verified' ? 'success' : kyc === 'rejected' ? 'danger' : 'warn'} />
          </View>
        </GlassHero>
      }
    >
      <View className="gap-2.5">
        <SectionTitle title="Account" />
        <Card padded={false}>
          <ListRow icon={ShieldCheck} title="Identity verification" subtitle={kyc === 'verified' ? `${user?.kycIdType ?? 'ID'} confirmed` : 'Required before you can add money'} onPress={() => router.push('/kyc')} />
          <ListRow icon={Landmark} title="Payout accounts" subtitle={`${state.bankAccounts.length} verified`} onPress={() => router.push('/bank')} />
          <ListRow icon={Bell} title="Notifications" subtitle={unread ? `${unread} unread` : 'All caught up'} onPress={() => router.push('/notifications')} />
          <ListRow icon={Undo2} title="Refund requests" subtitle={pendingRefund ? 'One in review' : 'Exceptional refunds'} onPress={() => router.push('/refunds')} last />
        </Card>
      </View>

      <View className="gap-2.5">
        <SectionTitle title="Security" />
        <Card padded={false}>
          <ListRow icon={KeyRound} title="Change password" subtitle="Coming soon" />
          <ListRow icon={ScanFace} title="Biometric sign-in" subtitle="Coming soon" last />
        </Card>
      </View>

      <InfoNote>How Pouch works: you add money to your Pouch, allocate it to pockets like Feeding or Wifi, and each pocket releases money on the schedule you set. Ordinary withdrawals are not available, and exceptional cases can request a refund.</InfoNote>

      <Card padded={false}>
        <ListRow icon={LogOut} title="Sign out" danger onPress={() => Alert.alert('Sign out?', 'You will need to log in again.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: logout }])} last />
      </Card>

      {__DEV__ ? (
        <View className="gap-2.5">
          <SectionTitle title="Developer tools" />
          <Card padded={false}>
            <ListRow icon={FileClock} title="Advance time by 1 day" subtitle="Runs due releases through the worker" onPress={() => dev.advance(DAY)} />
            <ListRow icon={FileClock} title={`Fail next payout: ${state.sim.failNextPayout ? 'ON' : 'off'}`} subtitle="Try the failure and retry path" onPress={dev.toggleFailNextPayout} />
            <ListRow icon={FileClock} title="Review oldest refund" subtitle="Start review, then approve" onPress={() => { const r = [...state.refunds].reverse().find((x) => x.status === 'SUBMITTED' || x.status === 'UNDER_REVIEW'); if (r) dev.reviewRefund(r.id, r.status === 'SUBMITTED' ? 'start_review' : 'approve'); }} />
            <ListRow icon={FileClock} title="Reset demo data" subtitle={`Ledger imbalance: ${ledgerImbalance(state)}`} onPress={dev.resetDemo} last />
          </Card>
        </View>
      ) : null}
    </ScreenShell>
  );
}
