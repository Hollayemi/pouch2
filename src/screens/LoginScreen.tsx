import { Eye, EyeOff, Fingerprint, KeyRound, Lock, Mail, ScanFace } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Platform, Pressable, Text, View, type TextInputInstance } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BlackButton, OutlineButton } from '../components/glass/Buttons';
import { GlassField } from '../components/glass/GlassField';
import { LightAuthShell } from '@/components/home/LightAuthShell';
import { getErrorMessage } from '@/redux/config/errors';
import { useAppDispatch } from '@/redux/hooks';
import { useLoginMutation } from '@/redux/slices/authApi';
import { signedIn } from '@/redux/slices/sessionSlice';


type LoginScreenProps = {
  /** Omit when there is nothing to go back to, for example a returning user who lands here directly. */
  onBack?: () => void;
  onDone: () => void;
  onForgotPassword: () => void;
  onSignUp: () => void;
};

export function LoginScreen({ onBack, onDone, onForgotPassword, onSignUp }: LoginScreenProps) {
  const passwordRef = useRef<TextInputInstance>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [hidden, setHidden] = useState(true);

  const dispatch = useAppDispatch();
  const [login, { isLoading, error }] = useLoginMutation();

  const canSubmit = identifier.trim().length > 0 && password.length > 0 && !isLoading;
  const submit = async () => {
    if (!canSubmit) return;
    try {
      const { data } = await login({ identifier: identifier.trim(), password }).unwrap();
      dispatch(signedIn({ accessToken: data.accessToken }));
      onDone();
    } catch {
      // The message is shown below from the mutation's error.
    }
  };

  const eye = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
      onPress={() => setHidden((current) => !current)}
      hitSlop={6}
      className="h-11 w-11 items-center justify-center active:opacity-60"
    >
      {hidden ? <Eye size={20} color="#8793A8" /> : <EyeOff size={20} color="#8793A8" />}
    </Pressable>
  );

  return (
    <LightAuthShell onBack={onBack}>
      <Animated.View entering={FadeInDown.delay(60).duration(500)}>
        <Text className="text-[32px] font-bold leading-[38px] tracking-tight text-night-950">Welcome back</Text>
        <Text className="mt-1.5 text-base leading-6 text-[#5B6577]">Log in to see your pockets.</Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(140).duration(500)} style={{ marginTop: 24, gap: 16 }}>
        <GlassField
          tone="light"
          label="Email or phone number"
          icon={Mail}
          value={identifier}
          onChangeText={setIdentifier}
          placeholder="you@email.com"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
        />
        <GlassField
          tone="light"
          label="Password"
          icon={KeyRound}
          inputRef={passwordRef}
          value={password}
          onChangeText={setPassword}
          placeholder="Enter your password"
          secureTextEntry={hidden}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          trailing={eye}
        />
        <Pressable accessibilityRole="button" onPress={onForgotPassword} hitSlop={10} className="-mt-1 self-end py-1 active:opacity-60">
          <Text className="text-[14px] font-semibold text-[#0866CE]">Forgot password?</Text>
        </Pressable>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(220).duration(500)} style={{ marginTop: 8, gap: 16 }}>
        {error ? <Text className="text-[14px] text-[#C62828]">{getErrorMessage(error)}</Text> : null}
        <BlackButton label={isLoading ? 'Logging in…' : 'Log in'} onPress={submit} disabled={!canSubmit} />
        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-[#E3E8F1]" />
          <Text className="text-[12px] font-medium uppercase tracking-[1.5px] text-[#9AA4B5]">or</Text>
          <View className="h-px flex-1 bg-[#E3E8F1]" />
        </View>
        {/* Placeholder: wire to expo-local-authentication when the backend session exists. */}
        <OutlineButton
          label={Platform.OS === 'ios' ? 'Log in with Face ID' : 'Log in with fingerprint'}
          icon={Platform.OS === 'ios' ? ScanFace : Fingerprint}
          onPress={() => {}}
        />
      </Animated.View>

      <View className="flex-1" />

      <Animated.View entering={FadeInDown.delay(300).duration(500)} style={{ alignItems: 'center', paddingTop: 32 }}>
        <View className="mb-4 flex-row items-center gap-1.5">
          <Lock size={13} color="#9AA4B5" strokeWidth={2.4} />
          <Text className="text-[12px] text-[#8793A8]">Your details are encrypted and never shared</Text>
        </View>
        <View className="flex-row items-center">
          <Text className="text-[15px] text-[#4B5567]">New to Pouch? </Text>
          <Pressable accessibilityRole="button" onPress={onSignUp} hitSlop={10} className="active:opacity-60">
            <Text className="text-[15px] font-bold text-night-950">Create account</Text>
          </Pressable>
        </View>
      </Animated.View>
    </LightAuthShell>
  );
}
