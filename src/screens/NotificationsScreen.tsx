import { useRouter } from 'expo-router';
import { ArrowDownToLine, ArrowUpRight, CalendarCheck, CircleCheck, Clock3, ShieldCheck, Undo2, WalletCards } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { useNow } from '../redux/hooks';
import { useListNotificationsQuery, useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation } from '../redux/slices/notificationsApi';
import { formatLagosDateTime } from '../domain/lagos';
import type { NotificationType } from '../domain/types';
import { Card, EmptyState, QueryGate } from '../components/kit/kit';
import { ScreenShell } from '../components/kit/ScreenShell';
import type { IconType } from '../types';

const ICONS: Record<NotificationType, IconType> = {
  deposit: ArrowDownToLine,
  pocket_funding: WalletCards,
  schedule: CalendarCheck,
  upcoming_release: Clock3,
  payout: ArrowUpRight,
  refund: Undo2,
  completed: CircleCheck,
  security: ShieldCheck,
};

/** FR-020: notifications describe what actually happened and never imply settlement before it is verified. */
export function NotificationsScreen() {
  const router = useRouter();
  const now = useNow();
  const { data, isLoading, error, refetch } = useListNotificationsQuery(undefined, { pollingInterval: 15_000 });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead] = useMarkAllNotificationsReadMutation();
  const notifications = data?.data.notifications;
  const unread = data?.data.unread ?? 0;

  return (
    <ScreenShell
      title="Notifications"
      subtitle={unread ? `${unread} unread` : 'You are all caught up.'}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
      right={unread ? (
        <Pressable accessibilityRole="button" onPress={() => markAllRead()} hitSlop={10} className="h-10 justify-center rounded-full bg-white/20 px-4 active:opacity-60">
          <Text className="text-[13px] font-semibold text-white">Mark all read</Text>
        </Pressable>
      ) : undefined}
    >
      {!notifications ? (
        <QueryGate loading={isLoading} error={error} onRetry={refetch} />
      ) : notifications.length === 0 ? (
        <EmptyState doodle="bulb" title="No notifications yet" body="Deposits, allocations, upcoming releases, payouts and security changes will be listed here." />
      ) : (
        <Card padded={false}>
          {notifications.map((n, index) => {
            const Icon = ICONS[n.type];
            return (
              <Pressable
                key={n.id}
                accessibilityRole="button"
                onPress={() => {
                  if (!n.readAt) markRead(n.id);
                  if (n.link) router.push(n.link as never);
                }}
                className={`flex-row gap-3.5 px-4 py-4 active:bg-[#EEF2F8] ${index < notifications.length - 1 ? 'border-b border-[#E9EEF6]' : ''}`}
              >
                <View className="h-11 w-11 items-center justify-center rounded-full bg-white">
                  <Icon size={20} color="#0866CE" />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text className={`flex-1 text-[15px] ${n.readAt ? 'font-medium' : 'font-bold'} text-night-950`}>{n.title}</Text>
                    {!n.readAt ? <View className="h-2.5 w-2.5 rounded-full bg-[#0866CE]" /> : null}
                  </View>
                  <Text className="mt-0.5 text-[13.5px] leading-5 text-[#4B5567]">{n.message}</Text>
                  <Text className="mt-1 text-[12px] text-[#8793A8]">{formatLagosDateTime(Date.parse(n.createdAt), now)}</Text>
                </View>
              </Pressable>
            );
          })}
        </Card>
      )}
    </ScreenShell>
  );
}
