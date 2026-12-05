import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { AllocationDraftProvider } from '@/context/AllocationDraft';
import { PouchStoreProvider } from '@/context/PouchStore';
import { night } from '@/theme/colors';
import '../global.css';

const dark = { contentStyle: { backgroundColor: night[950] } } as const;

export default function RootLayout() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <PouchStoreProvider>
        <AllocationDraftProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, ...dark }}>
            <Stack.Screen name="index" options={{ gestureEnabled: false, ...dark }} />
            <Stack.Screen name="auth" options={dark} />
            <Stack.Screen name="otp" options={dark} />
            <Stack.Screen name="setup" options={{ gestureEnabled: false, animation: 'fade', ...dark }} />
            <Stack.Screen name="forgot-password" options={dark} />
            <Stack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
            <Stack.Screen name="pouches/[id]/allocate/done" options={{ gestureEnabled: false, ...dark }} />
          </Stack>
        </AllocationDraftProvider>
      </PouchStoreProvider>
    </SafeAreaProvider>
  );
}
