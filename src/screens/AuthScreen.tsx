import { useState } from 'react';
import { LoginScreen } from './LoginScreen';
import { SignUpScreen } from './SignUpScreen';

type AuthScreenProps = {
  initialMode?: 'login' | 'signup';
  onBack?: () => void;
  onDone: () => void;
  onForgotPassword: () => void;
  /** Called with the details once sign up is valid. */
  onSignUp: (details: { fullName: string; email: string; phone: string }) => void;
};

/** Hosts log in and sign up, which swap in place so the backdrop stays put. */
export function AuthScreen({ initialMode = 'login', onBack, onDone, onForgotPassword, onSignUp }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);

  if (mode === 'signup') {
    // With nothing to go back to, "back" from sign up returns to log in.
    return <SignUpScreen onBack={onBack ?? (() => setMode('login'))} onDone={onSignUp} showLogin={() => setMode('login')} />;
  }

  return <LoginScreen onBack={onBack} onDone={onDone} onForgotPassword={onForgotPassword} onSignUp={() => setMode('signup')} />;
}
