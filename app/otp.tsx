import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePouchStore } from '@/context/PouchStore';
import { OtpScreen } from '@/screens/OtpScreen';

export default function OtpRoute() {
  const router = useRouter();
  const { completeSignup } = usePouchStore();
  const { purpose, contact } = useLocalSearchParams<{ purpose?: string; contact?: string }>();
  const backTarget = purpose === 'signup' ? { pathname: '/auth' as const, params: { mode: 'signup' } } : { pathname: '/forgot-password' as const };
  const finishVerification = () => {
    router.dismissAll();
    // A new account lands on the intro page. Anything else goes back to log in.
    if (purpose === 'signup') {
      completeSignup();
      router.replace('/setup');
    }
    else router.replace({ pathname: '/auth', params: { mode: 'login' } });
  };

  return (
    <OtpScreen
      onBack={() => router.canGoBack() ? router.back() : router.replace(backTarget)}
      onVerified={finishVerification}
      contact={contact}
    />
  );
}
