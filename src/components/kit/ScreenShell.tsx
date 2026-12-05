import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassIconButton } from '../glass/Buttons';
import { HeroGradient } from '../home/HeroGradient';
import { useScreenFocus } from './useScreenFocus';

type ScreenShellProps = {
  title: string;
  subtitle?: string;
  /** Shows a glass back button. Leave out on tab screens. */
  onBack?: () => void;
  /** Trailing header action, usually a GlassIconButton. */
  right?: ReactNode;
  /** A glass card shown on the gradient, below the title. */
  hero?: ReactNode;
  /** Sticky actions on a white bar. */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * The frame every inner screen uses: the brand gradient on top with a title and an optional glass hero card,
 * and a white sheet rising over it that holds the content. The same language as welcome, login and Home.
 */
export function ScreenShell({ title, subtitle, onBack, right, hero, footer, children }: ScreenShellProps) {
  const insets = useSafeAreaInsets();
  const focused = useScreenFocus();

  return (
    <View className="flex-1 bg-night-950">
      {focused && <StatusBar style="light" />}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          bounces={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <View style={{ paddingTop: insets.top + 8, paddingBottom: hero ? 50 : 42 }}>
            <HeroGradient />
            <View className="h-12 flex-row items-center justify-between px-5">
              {onBack ? <GlassIconButton icon={ArrowLeft} label="Go back" onPress={onBack} /> : <View />}
              {right ?? <View />}
            </View>
            <View className="mt-2 px-6">
              <Text className="text-[30px] font-bold leading-[36px] tracking-tight text-white">{title}</Text>
              {subtitle ? <Text className="mt-1.5 text-[15px] leading-[22px] text-white/75">{subtitle}</Text> : null}
            </View>
            {hero ? <View className="mt-5 px-5">{hero}</View> : null}
          </View>

          <View
            className="flex-1 rounded-t-[32px] bg-white px-5 pt-6"
            style={{
              marginTop: -30,
              paddingBottom: 28,
              shadowColor: '#050A1C',
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.1,
              shadowRadius: 18,
              elevation: 10,
            }}
          >
            <View className="w-full max-w-[560px] flex-1 gap-5 self-center">{children}</View>
          </View>
        </ScrollView>

        {footer ? (
          <View className="border-t border-[#EDF0F6] bg-white px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 12) + 4 }}>
            <View className="w-full max-w-[560px] gap-2.5 self-center">{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
