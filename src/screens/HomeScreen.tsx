import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { Bell, ShoppingBasket, TrendingUp, Wallet, WalletCards, Plus, Wifi } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddFundsModal } from '../components/AddFundsModal';
import { GlassIconButton } from '../components/glass/Buttons';
import { Gradient } from '../components/glass/Gradient';
import { ActivityItem, ActivityList, HeroBalanceCard, NextReleaseCard, SectionTitle, SetupCard, Tile } from '../components/home/parts';
import { userProfile } from '../data/user';
import { gradients } from '../theme/colors';
import type { Pocket } from '../types';
import { formatNaira } from '../utils/money';
import { formatReleaseDate } from '../utils/pockets';
import { HeroGradient } from '@/components/home/HeroGradient';

type HomeScreenProps = {
  pockets: Pocket[];
  walletBalanceKobo: number;
  kycVerified: boolean;
  onKycRequired: () => void;
  onNewPocket: () => void;
  onOpenPocket: (id: string) => void;
  onActivity: () => void;
  onManagePockets?: () => void;
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const enter = (index: number) => FadeInDown.delay(60 + index * 70).duration(520);

export function HomeScreen({ pockets, walletBalanceKobo, kycVerified, onKycRequired, onNewPocket, onOpenPocket, onActivity, onManagePockets }: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [fundingVisible, setFundingVisible] = useState(false);
  const [hidden, setHidden] = useState(false);

  // Home has a dark gradient at the top while the other tabs are light, so own the status bar only while focused.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  const totalProtected = pockets.reduce((total, pocket) => total + pocket.protectedAmountKobo, 0);
  const totalBalance = totalProtected + walletBalanceKobo;
  const nextPocket = pockets
    .filter((pocket) => pocket.schedule.nextReleaseAt)
    .sort((left, right) => new Date(left.schedule.nextReleaseAt!).getTime() - new Date(right.schedule.nextReleaseAt!).getTime())[0];

  const [firstName] = userProfile.fullName.split(' ');
  const initials = userProfile.fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');

  // Setup progress comes from real state. Biometric login is not built yet, so it stays open.
  const steps = [
    { done: kycVerified, run: onKycRequired },
    { done: walletBalanceKobo > 0, run: () => setFundingVisible(true) },
    { done: pockets.length > 0, run: onNewPocket },
    { done: pockets.some((pocket) => !!pocket.schedule.nextReleaseAt), run: onNewPocket },
    { done: false, run: () => {} },
  ];
  const doneCount = steps.filter((step) => step.done).length;
  const runNextStep = () => steps.find((step) => !step.done)?.run();

  return (
    <View className="flex-1 bg-white">
      <HeroGradient />
      {/* The gradient melts into white about halfway down, as in the reference. */}
      <Gradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.7)', '#FFFFFF']}
        locations={[0, 0.5, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', left: 0, right: 0, top: height * 0.46, height: height * 0.3 }}
      />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: height * 0.76, bottom: 0, backgroundColor: '#FFFFFF' }} />

      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 28, paddingHorizontal: 18, gap: 14 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={enter(0)} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2 }}>
          <Gradient colors={gradients.mint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="h-12 w-12 items-center justify-center rounded-full border-2 border-white/80">
            <Text className="text-[16px] font-extrabold text-night-950">{initials}</Text>
          </Gradient>
          <View className="ml-3 flex-1">
            <Text className="text-[13px] text-white/70">{greeting()},</Text>
            <Text className="text-[22px] font-bold leading-[27px] tracking-tight text-white">{firstName}</Text>
          </View>
          <View>
            <GlassIconButton icon={Bell} label="Notifications" onPress={() => {}} />
            <View className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#FF6B6B]" />
          </View>
        </Animated.View>

        <Animated.View entering={enter(1)}>
          <HeroBalanceCard
            balance={formatNaira(totalBalance)}
            protectedAmount={formatNaira(totalProtected)}
            hidden={hidden}
            onToggleHidden={() => setHidden((current) => !current)}
            onAddMoney={() => setFundingVisible(true)}
          />
        </Animated.View>

        <Animated.View entering={enter(2)} style={{ gap: 12 }}>
          <View className="flex-row gap-3">
            <Tile icon={WalletCards} iconColor="#0866CE" label="Pockets" value={formatNaira(totalProtected)} onPress={onManagePockets} />
            <Tile icon={Wallet} iconColor="#12A594" label="Wallet" value={formatNaira(walletBalanceKobo)} onPress={() => setFundingVisible(true)} />
          </View>
          <View className="flex-row gap-3">
            <Tile icon={Plus} label="New pocket" onPress={onNewPocket} />
            <Tile icon={TrendingUp} label="Insights" onPress={onActivity} />
          </View>
        </Animated.View>

        <Animated.View entering={enter(3)}>
          <SetupCard done={doneCount} total={steps.length} onPress={runNextStep} />
        </Animated.View>

        <Animated.View entering={enter(4)}>
          <NextReleaseCard
            amount={nextPocket ? formatNaira(nextPocket.schedule.releaseAmountKobo) : undefined}
            title={nextPocket?.name}
            detail={nextPocket?.schedule.nextReleaseAt ? formatReleaseDate(nextPocket.schedule.nextReleaseAt) : undefined}
            onPress={nextPocket ? () => onOpenPocket(nextPocket.id) : undefined}
          />
        </Animated.View>

        <Animated.View entering={enter(5)} style={{ gap: 12, marginTop: 6 }}>
          <SectionTitle title="Recent activity" action="View all" onAction={onActivity} />
          <ActivityList>
            <ActivityItem icon={ShoppingBasket} title="Groceries (Spar)" time="Today, 10:24 AM" amount="- ₦4,200" category="Feeding" />
            <ActivityItem icon={Wifi} title="Data bundle" time="Yesterday, 8:15 PM" amount="- ₦2,500" category="Essentials" last />
          </ActivityList>
        </Animated.View>
      </ScrollView>

      <AddFundsModal visible={fundingVisible} kycVerified={kycVerified} onClose={() => setFundingVisible(false)} onKycRequired={onKycRequired} />
    </View>
  );
}
