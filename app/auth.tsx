import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePouchStore } from '@/context/PouchStore';
import { AuthScreen } from '@/screens/AuthScreen';

export default function AuthRoute() {
  const router = useRouter();
  const { loadDemo, beginSignup } = usePouchStore();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const enterApp = () => {
    // Prototype: signing in opens the seeded demo account. A real backend session replaces this.
    loadDemo();
    router.dismissAll();
    router.replace('/(tabs)');
  };

  return (
    <AuthScreen
      initialMode={mode === 'signup' ? 'signup' : 'login'}
      onBack={router.canGoBack() ? () => router.back() : undefined}
      onDone={enterApp}
      onForgotPassword={() => router.push('/forgot-password')}
      onSignUp={(details) => {
        beginSignup(details);
        router.push({ pathname: '/otp', params: { purpose: 'signup', contact: details.email } });
      }}
    />
  );
}
