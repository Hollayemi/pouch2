import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useSession } from '@/redux/hooks';
import { OnboardingScreen } from '@/screens/OnboardingScreen';
import { hasCompletedOnboarding, markOnboardingCompleted } from '@/storage/onboarding';
import { colors } from '@/theme/colors';

export default function OnboardingRoute() {
  const router = useRouter();
  const session = useSession();
  const [completed, setCompleted] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;

    if (__DEV__) {
      setCompleted(false);
      return () => {
        active = false;
      };
    }

    hasCompletedOnboarding()
      .then((value) => {
        if (active) setCompleted(value);
      })
      .catch(() => {
        if (active) setCompleted(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const finish = async (mode: 'login' | 'signup') => {
    try {
      if (!__DEV__) await markOnboardingCompleted();
    } finally {
      // Push, so the back gesture returns to the last slide on first run.
      router.push({ pathname: '/auth', params: { mode } });
    }
  };

  if (completed === null || session.isLoading) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-night-950">
        <Text className="text-3xl font-extrabold text-white">Pouch</Text>
        <ActivityIndicator color={colors.mint} />
      </View>
    );
  }

  // A stored session goes straight to the app.
  if (session.isAuthenticated) return <Redirect href="/(tabs)" />;

  // Returning users skip the slides and land straight on log in.
  if (completed) return <Redirect href={{ pathname: '/auth', params: { mode: 'login' } }} />;

  return <OnboardingScreen onLogin={() => finish('login')} onSignUp={() => finish('signup')} />;
}
