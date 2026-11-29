import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassIconButton, LogoMark } from '../glass/Buttons';
import { Breathe, PouchCard } from './PouchCard';
import { HeroGradient } from './HeroGradient';

type LightAuthShellProps = {
  onBack?: () => void;
  children: ReactNode;
  /** Height of the gradient area below the status bar. The sheet overlaps its lower edge. */
  heroHeight?: number;
};

/**
 * Frame for the light auth screens: brand gradient on top with two breathing liquid glass cards,
 * and a white sheet rising over it that holds the form. The hero scrolls away with the form.
 */
export function LightAuthShell({ onBack, children, heroHeight = 236 }: LightAuthShellProps) {
  const insets = useSafeAreaInsets();
  const top = insets.top;

  return (
    <View className="flex-1 bg-night-950">
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          bounces={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <View style={{ height: heroHeight + top }}>
            <HeroGradient />

            <View style={{ position: 'absolute', left: -56, top: top + 84 }}>
              <View style={{ transform: [{ rotate: '-12deg' }] }}>
                <Breathe delay={700} amplitude={5}>
                  <PouchCard width={220} height={140} plain label="School feeding" amount="₦20,000" sheenDelay={3800} />
                </Breathe>
              </View>
            </View>
            <View style={{ position: 'absolute', right: -34, top: top + 52 }}>
              <View style={{ transform: [{ rotate: '8deg' }] }}>
                <Breathe>
                  <PouchCard width={250} height={156} label="Work transport" amount="₦45,000" caption="Locked until Mon, 7:00 AM" />
                </Breathe>
              </View>
            </View>

            <View className="absolute left-6 right-6 h-14 flex-row items-center justify-between" style={{ top }}>
              {onBack ? <GlassIconButton icon={ArrowLeft} label="Go back" onPress={onBack} /> : <LogoMark />}
              {onBack ? <LogoMark /> : null}
            </View>
          </View>

          <View
            className="flex-1 rounded-t-[36px] bg-white px-6 pt-8"
            style={{
              marginTop: -34,
              paddingBottom: Math.max(insets.bottom, 16) + 20,
              shadowColor: '#050A1C',
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.12,
              shadowRadius: 20,
              elevation: 12,
            }}
          >
            <View className="w-full max-w-[480px] flex-1 self-center">{children}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
