import { useRouter } from 'expo-router';
import { SetupIntroScreen } from '@/screens/SetupIntroScreen';

/** Shown once after a new account is verified, then hands off to Home. */
export default function SetupRoute() {
  const router = useRouter();
  const enterApp = () => {
    router.dismissAll();
    router.replace('/(tabs)');
  };

  return <SetupIntroScreen onFinish={enterApp} />;
}
