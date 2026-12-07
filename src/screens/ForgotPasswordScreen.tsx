import { CircleCheck, KeyRound, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { AuthShell } from '../components/glass/AuthShell';
import { GradientButton } from '../components/glass/Buttons';
import { GlassField } from '../components/glass/GlassField';
import { GlassSurface } from '../components/glass/GlassSurface';
import { getErrorMessage } from '@/redux/config/errors';
import { useForgotPasswordMutation } from '@/redux/slices/authApi';
import { night } from '../theme/colors';

type ForgotPasswordScreenProps = {
  onBack: () => void;
};

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

export function ForgotPasswordScreen({ onBack }: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);

  const [forgotPassword, { isLoading, error }] = useForgotPasswordMutation();

  const valid = isEmail(email) && !isLoading;
  const send = async () => {
    if (!valid) return;
    try {
      const { data } = await forgotPassword({ email: email.trim() }).unwrap();
      setSentTo(data.contact);
    } catch {
      // Shown below from the mutation's error.
    }
  };

  return (
    <AuthShell onBack={onBack}>
      <Animated.View entering={FadeInDown.delay(60).duration(550)} style={{ marginTop: 16 }}>
        <GlassSurface radius={22} className="mb-5 h-16 w-16 items-center justify-center">
          <KeyRound size={28} color={night.mint} strokeWidth={2.2} />
        </GlassSurface>
        <Text className="text-[34px] font-bold leading-[40px] tracking-tight text-white">Reset password</Text>
        <Text className="mt-2 text-base leading-6 text-white/65">Enter the email linked to your account and we will send you a reset link.</Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(160).duration(550)} style={{ marginTop: 28 }}>
        <GlassSurface radius={30} className="gap-5 p-5">
          <GlassField
            label="Email address"
            icon={Mail}
            value={email}
            onChangeText={setEmail}
            placeholder="you@email.com"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={send}
          />
          {error ? <Text className="text-[14px] text-[#FF9C9C]">{getErrorMessage(error)}</Text> : null}
          <GradientButton label={isLoading ? 'Sending…' : sentTo ? 'Resend link' : 'Send reset link'} onPress={send} disabled={!valid} />
        </GlassSurface>
      </Animated.View>

      {sentTo ? (
        <Animated.View entering={FadeIn.duration(400)} style={{ marginTop: 16 }}>
          <GlassSurface radius={24} tint="rgba(111,251,190,0.10)" className="flex-row items-start gap-3.5 p-4">
            <CircleCheck size={22} color={night.mint} strokeWidth={2.2} />
            <View className="flex-1">
              <Text className="text-[15px] font-semibold text-white">Check your inbox</Text>
              <Text className="mt-1 text-[14px] leading-5 text-white/65">
                We sent a reset link to <Text className="font-semibold text-white">{sentTo}</Text>. It can take a minute to arrive, so check spam too.
              </Text>
            </View>
          </GlassSurface>
        </Animated.View>
      ) : null}

      <View className="flex-1" />

      <View className="flex-row items-center justify-center pt-10">
        <Text className="text-[15px] text-white/65">Remember your password? </Text>
        <Pressable accessibilityRole="button" onPress={onBack} hitSlop={10} className="active:opacity-60">
          <Text className="text-[15px] font-bold text-[#6FFBBE]">Back to login</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}
