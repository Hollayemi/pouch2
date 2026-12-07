import * as Haptics from 'expo-haptics';
import { Clock3, Delete as DeleteIcon, MailCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AuthShell } from '../components/glass/AuthShell';
import { GradientButton } from '../components/glass/Buttons';
import { GlassSurface } from '../components/glass/GlassSurface';
import { Gradient } from '../components/glass/Gradient';
import { getErrorMessage } from '@/redux/config/errors';
import { useAppDispatch } from '@/redux/hooks';
import { useResendOtpMutation, useVerifyOtpMutation } from '@/redux/slices/authApi';
import { signedIn } from '@/redux/slices/sessionSlice';
import type { OtpPurpose } from '@/redux/types';
import { gradients, night } from '../theme/colors';

type OtpScreenProps = {
  onBack?: () => void;
  onVerified: () => void;
  /** Where the code was sent. Falls back to generic wording when missing. */
  contact?: string;
  purpose?: OtpPurpose;
};

const CODE_LENGTH = 6;
const RESEND_SECONDS = 55;

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'] as const;

const tick = () => {
  Haptics.selectionAsync().catch(() => {});
};

export function OtpScreen({ onBack, onVerified, contact, purpose = 'signup' }: OtpScreenProps) {
  const dispatch = useAppDispatch();
  const [verifyOtp, verify] = useVerifyOtpMutation();
  const [resendOtp, resend] = useResendOtpMutation();
  const compact = useWindowDimensions().height < 700;
  const [digits, setDigits] = useState<string[]>([]);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (!seconds) return;
    const timer = setInterval(() => setSeconds((current) => Math.max(0, current - 1)), 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  const press = (key: (typeof KEYS)[number]) => {
    if (key === '') return;
    tick();
    if (key === 'delete') setDigits((current) => current.slice(0, -1));
    else setDigits((current) => (current.length < CODE_LENGTH ? [...current, key] : current));
  };

  const complete = digits.length === CODE_LENGTH;
  const error = verify.error ?? resend.error;
  const submit = async () => {
    if (!complete || verify.isLoading) return;
    try {
      const { data } = await verifyOtp({ contact: contact ?? '', purpose, code: digits.join('') }).unwrap();
      if (data.auth) dispatch(signedIn({ accessToken: data.auth.accessToken }));
      onVerified();
    } catch {
      setDigits([]);
    }
  };
  const timerText = `00:${seconds.toString().padStart(2, '0')}`;

  return (
    <AuthShell onBack={onBack} scroll={false}>
      <Animated.View entering={FadeInDown.delay(60).duration(550)} style={{ marginTop: compact ? 4 : 16 }}>
        {!compact && (
          <GlassSurface radius={20} className="mb-5 h-14 w-14 items-center justify-center">
            <MailCheck size={26} color={night.mint} strokeWidth={2.2} />
          </GlassSurface>
        )}
        <Text className="text-[34px] font-bold leading-[40px] tracking-tight text-white">Verify your email</Text>
        <Text className="mt-2 text-base leading-6 text-white/65">
          We sent a 6-digit code to <Text className="font-semibold text-white">{contact ?? 'your email'}</Text>
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(160).duration(550)} style={{ marginTop: compact ? 20 : 32 }}>
        <View className="flex-row justify-between gap-2">
          {Array.from({ length: CODE_LENGTH }, (_, index) => {
            const active = index === digits.length && !complete;
            return (
              <View
                key={index}
                className={`h-[60px] flex-1 items-center justify-center rounded-2xl border ${
                  active ? 'border-[#6FFBBE]/70 bg-white/[0.12]' : digits[index] ? 'border-white/20 bg-white/[0.09]' : 'border-white/10 bg-white/[0.06]'
                }`}
              >
                <Text className="text-[26px] font-bold text-white" style={{ fontVariant: ['tabular-nums'] }}>
                  {digits[index] ?? ''}
                </Text>
              </View>
            );
          })}
        </View>

        <View className="mt-5 flex-row items-center justify-center gap-2">
          <Clock3 size={16} color="rgba(255,255,255,0.5)" />
          {seconds ? (
            <Text className="text-[14px] text-white/55">
              Resend code in <Text className="font-semibold text-white">{timerText}</Text>
            </Text>
          ) : (
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => {
                setDigits([]);
                setSeconds(RESEND_SECONDS);
                resendOtp({ contact: contact ?? '', purpose }).catch(() => {});
              }}
              className="active:opacity-60"
            >
              <Text className="text-[14px] font-bold text-[#6FFBBE]">Resend code</Text>
            </Pressable>
          )}
        </View>
      </Animated.View>

      <View className="flex-1" />

      <Animated.View entering={FadeInDown.delay(260).duration(550)} style={{ gap: 14 }}>
        {error ? <Text className="text-center text-[14px] text-[#FF9C9C]">{getErrorMessage(error)}</Text> : null}
        <GradientButton label={verify.isLoading ? 'Verifying…' : 'Verify'} onPress={submit} disabled={!complete || verify.isLoading} />

        {/* One glass panel holds the whole keypad; the keys themselves are light touch targets. */}
        <GlassSurface radius={28} className="p-2">
          {[0, 1, 2, 3].map((row) => (
            <View key={row} className="flex-row">
              {KEYS.slice(row * 3, row * 3 + 3).map((key, col) => (
                <Pressable
                  key={`${row}-${col}`}
                  disabled={key === ''}
                  accessibilityRole="button"
                  accessibilityLabel={key === 'delete' ? 'Delete digit' : key || undefined}
                  onPress={() => press(key)}
                  className="flex-1 items-center justify-center rounded-2xl active:bg-white/10"
                  style={{ height: compact ? 46 : 58 }}
                >
                  {key === 'delete' ? (
                    <DeleteIcon size={24} color="rgba(255,255,255,0.85)" />
                  ) : (
                    <Text className="text-[26px] font-medium text-white">{key}</Text>
                  )}
                </Pressable>
              ))}
            </View>
          ))}
        </GlassSurface>
      </Animated.View>
    </AuthShell>
  );
}
