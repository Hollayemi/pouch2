import { Check, Eye, EyeOff, KeyRound, Mail, Phone, User } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, Text, View, type TextInputInstance } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BlackButton } from '../components/glass/Buttons';
import { GlassField } from '../components/glass/GlassField';
import { LightAuthShell } from '@/components/home/LightAuthShell';
import { getErrorMessage } from '@/redux/config/errors';
import { useRegisterMutation } from '@/redux/slices/authApi';

type SignUpScreenProps = {
  onBack?: () => void;
  /** Receives the details so the account can be created once the email is verified. */
  onDone: (details: { fullName: string; email: string; phone: string }) => void;
  showLogin: () => void;
};

const STRENGTH = [
  { label: 'Too short', color: '#E5484D' },
  { label: 'Weak', color: '#E5484D' },
  { label: 'Fair', color: '#F5A524' },
  { label: 'Good', color: '#12A594' },
  { label: 'Strong', color: '#12A594' },
] as const;

function passwordScore(value: string) {
  if (value.length < 8) return 0;
  return 1 + Number(/[a-z]/.test(value) && /[A-Z]/.test(value)) + Number(/\d/.test(value)) + Number(/[^A-Za-z0-9]/.test(value) || value.length >= 12);
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());


export function SignUpScreen({ onBack, onDone, showLogin }: SignUpScreenProps) {
  const emailRef = useRef<TextInputInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [hidden, setHidden] = useState(true);
  const [accepted, setAccepted] = useState(false);

  const [register, { isLoading, error }] = useRegisterMutation();
  const score = passwordScore(password);
  const phoneDigits = phone.replace(/\D/g, '');
  const valid = name.trim().length > 1 && isEmail(email) && phoneDigits.length >= 10 && score >= 1 && accepted && !isLoading;
  const submit = async () => {
    if (!valid) return;
    const details = { fullName: name.trim(), email: email.trim(), phone: `+234 ${phoneDigits.replace(/^0/, '')}` };
    try {
      await register({ ...details, password }).unwrap();
      onDone(details);
    } catch {
      // Shown below from the mutation's error.
    }
  };

  return (
    <LightAuthShell onBack={onBack} heroHeight={210}>
      <Animated.View entering={FadeInDown.delay(60).duration(500)}>
        <Text className="text-[32px] font-bold leading-[38px] tracking-tight text-night-950">Create your account</Text>
        <Text className="mt-1.5 text-base leading-6 text-[#5B6577]">It takes a minute. Your money is protected from day one.</Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(140).duration(500)} style={{ marginTop: 24, gap: 16 }}>
        <>
          <GlassField
            tone="light"
            label="Full name"
            icon={User}
            value={name}
            onChangeText={setName}
            placeholder="Tunde Adebayo"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            submitBehavior="submit"
          />
          <GlassField
            tone="light"
            label="Email address"
            icon={Mail}
            inputRef={emailRef}
            value={email}
            onChangeText={setEmail}
            onBlur={() => setEmailTouched(true)}
            error={emailTouched && email.length > 0 && !isEmail(email) ? 'Enter a valid email address' : undefined}
            placeholder="you@email.com"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
            submitBehavior="submit"
          />
          <GlassField
            tone="light"
            label="Phone number"
            icon={Phone}
            prefix="+234"
            inputRef={phoneRef}
            value={phone}
            onChangeText={setPhone}
            placeholder="801 234 5678"
            autoComplete="tel"
            textContentType="telephoneNumber"
            keyboardType="phone-pad"
          />
          <View className="gap-2.5">
            <GlassField
              tone="light"
              label="Password"
              icon={KeyRound}
              inputRef={passwordRef}
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              secureTextEntry={hidden}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={submit}
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
                  onPress={() => setHidden((current) => !current)}
                  hitSlop={6}
                  className="h-11 w-11 items-center justify-center active:opacity-60"
                >
                  {hidden ? <Eye size={20} color="#8793A8" /> : <EyeOff size={20} color="#8793A8" />}
                </Pressable>
              }
            />
            {password.length > 0 && (
              <View className="ml-1 flex-row items-center gap-3">
                <View className="flex-1 flex-row gap-1.5">
                  {[1, 2, 3, 4].map((segment) => (
                    <View
                      key={segment}
                      className="h-1 flex-1 rounded-full bg-[#E3E8F1]"
                      style={segment <= score ? { backgroundColor: STRENGTH[score].color } : undefined}
                    />
                  ))}
                </View>
                <Text className="w-16 text-right text-[12px] font-medium" style={{ color: STRENGTH[score].color }}>
                  {STRENGTH[score].label}
                </Text>
              </View>
            )}
          </View>
        </>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(220).duration(500)} style={{ marginTop: 20, gap: 20 }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
          onPress={() => setAccepted((current) => !current)}
          className="flex-row items-start gap-3.5 active:opacity-80"
        >
          <View className={`mt-0.5 h-6 w-6 items-center justify-center rounded-lg border ${accepted ? 'border-night-950 bg-night-950' : 'border-[#C5CCD9] bg-white'}`}>
            {accepted ? <Check size={15} color="#FFFFFF" strokeWidth={3.4} /> : null}
          </View>
          <Text className="flex-1 text-[14px] leading-5 text-[#4B5567]">
            I agree to the <Text className="font-semibold text-[#0866CE]">Terms of Service</Text> and{' '}
            <Text className="font-semibold text-[#0866CE]">Privacy Policy</Text>.
          </Text>
        </Pressable>

        {error ? <Text className="text-[14px] text-[#C62828]">{getErrorMessage(error)}</Text> : null}
        <BlackButton label={isLoading ? 'Sending code…' : 'Continue'} onPress={submit} disabled={!valid} />
      </Animated.View>

      <View className="flex-1" />

      <View className="flex-row items-center justify-center pt-8">
        <Text className="text-[15px] text-[#4B5567]">Already have an account? </Text>
        <Pressable accessibilityRole="button" onPress={showLogin} hitSlop={10} className="active:opacity-60">
          <Text className="text-[15px] font-bold text-night-950">Log in</Text>
        </Pressable>
      </View>
    </LightAuthShell>
  );
}
