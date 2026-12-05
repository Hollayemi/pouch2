import { StatusBar } from 'expo-status-bar';
import { X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlackButton, GlassIconButton } from '../components/glass/Buttons';
import { Gradient } from '../components/glass/Gradient';
import { ILLUSTRATION_H, ILLUSTRATION_W, Illustration } from '../components/setup/Illustration';
import { HeroGradient } from '@/components/home/HeroGradient';

type SetupIntroScreenProps = {
  /** Called when the user finishes the last step or closes the page. */
  onFinish: () => void;
};

const STEPS = [
  {
    title: 'Automated, like the rest of you',
    body: 'Relax, everything works in the background. Pouch releases your money on the days you choose, so you never have to remember.',
    cta: 'Continue',
  },
  {
    title: 'Start with a Pouch',
    body: 'Make a Pouch for something you pay for often, like daily transport. It needs no deposit and no schedule to begin with.',
    cta: 'Continue',
  },
  {
    title: 'Deposit, then schedule',
    body: 'Verify your identity, deposit any amount, then choose the days and time you want it sent to your bank account.',
    cta: 'Get started',
  },
] as const;

function Dot({ index, progress }: { index: number; progress: { value: number } }) {
  const style = useAnimatedStyle(() => {
    const range = [index - 1, index, index + 1];
    return {
      width: interpolate(progress.value, range, [8, 24, 8], 'clamp'),
      backgroundColor: interpolateColor(progress.value, range, ['rgba(8,13,28,0.16)', '#080D1C', 'rgba(8,13,28,0.16)']),
    };
  });
  return <Animated.View style={[{ height: 8, borderRadius: 4 }, style]} />;
}

/** Shown once, straight after the account is verified. Mirrors the reference: gradient, illustration, floating white card. */
export function SetupIntroScreen({ onFinish }: SetupIntroScreenProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const progress = useSharedValue(0);
  const last = step === STEPS.length - 1;
  const compact = height < 700;

  useEffect(() => {
    progress.value = withTiming(step, { duration: 320 });
  }, [step, progress]);

  const cardHeight = (compact ? 318 : 352) + Math.max(insets.bottom - 16, 0);
  const onStageLayout = (e: LayoutChangeEvent) => setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const scale = stage.w && stage.h ? Math.min(1.1, (stage.h - 8) / ILLUSTRATION_H, stage.w / ILLUSTRATION_W) : 0;

  const next = () => (last ? onFinish() : setStep((current) => current + 1));
  const copy = STEPS[step];

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="light" />
      <HeroGradient />
      <Gradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.6)', '#FFFFFF']}
        locations={[0, 0.5, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ position: 'absolute', left: 0, right: 0, top: height - cardHeight - 150, height: 150 }}
      />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: height - cardHeight, bottom: 0, backgroundColor: '#FFFFFF' }} />

      <View className="flex-1" style={{ paddingTop: insets.top }}>
        <View className="h-14 flex-row items-center justify-end px-5">
          <GlassIconButton icon={X} label="Close" onPress={onFinish} />
        </View>

        <View className="flex-1 items-center justify-center" onLayout={onStageLayout}>
          <Animated.View
            key={step}
            entering={FadeIn.duration(520)}
            exiting={FadeOut.duration(160)}
            style={{ width: ILLUSTRATION_W, height: ILLUSTRATION_H, opacity: scale ? 1 : 0, transform: [{ scale }] }}
          >
            <Illustration variant={step} />
          </Animated.View>
        </View>
      </View>

      <View
        style={{
          marginHorizontal: 16,
          height: cardHeight - 16,
          marginBottom: 16,
          borderRadius: 36,
          backgroundColor: '#FFFFFF',
          paddingHorizontal: 22,
          paddingTop: compact ? 22 : 30,
          paddingBottom: Math.max(insets.bottom, 12),
          shadowColor: '#0A1A40',
          shadowOffset: { width: 0, height: -6 },
          shadowOpacity: 0.08,
          shadowRadius: 22,
          elevation: 10,
        }}
      >
        <Animated.View key={step} entering={FadeInDown.duration(420)} exiting={FadeOut.duration(120)} style={{ alignItems: 'center', flex: 1 }}>
          <Text className={`text-center font-bold tracking-tight text-night-950 ${compact ? 'text-[26px] leading-[31px]' : 'text-[30px] leading-[36px]'}`}>{copy.title}</Text>
          <Text className={`mt-3 text-center text-[#4B5567] ${compact ? 'text-[15px] leading-[22px]' : 'text-base leading-6'}`}>{copy.body}</Text>
        </Animated.View>

        <View className="mb-5 flex-row items-center justify-center gap-2">
          {STEPS.map((item, index) => (
            <Dot key={item.title} index={index} progress={progress} />
          ))}
        </View>
        <BlackButton label={copy.cta} onPress={next} />
      </View>
    </View>
  );
}
