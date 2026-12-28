import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassIconButton } from '../glass/Buttons';
import { HeroGradient } from '../home/HeroGradient';
import { DoodleBackdrop } from './Doodle';
import { useKeyboardOpen } from './useKeyboardOpen';
import { useScreenFocus } from './useScreenFocus';

type ScreenShellProps = {
  title?: string;
  subtitle?: string;
  /** Shows a glass back button beside the title. Leave out on tab screens. */
  onBack?: () => void;
  /** Trailing header action, usually a GlassIconButton. */
  right?: ReactNode;
  /** The important card. Pinned under the title, so it stays in view while the page scrolls. */
  hero?: ReactNode;
  /** Replaces the back button and title entirely (the dashboard greeting uses this). */
  header?: ReactNode;
  /** Sticky actions on a white bar. */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * The frame every inner screen uses. The top is pinned: the brand gradient with a faint finance-doodle texture,
 * the back button and title, and the optional glass hero card. Only the white sheet beneath scrolls, so what
 * matters (where you are, and the number you are working with) never moves out of sight.
 *
 * While the keyboard is open the hero steps aside, so a small phone is never left with a sliver of page.
 */
export function ScreenShell({ title, subtitle, onBack, right, hero, header, footer, children }: ScreenShellProps) {
  const insets = useSafeAreaInsets();
  const focused = useScreenFocus();
  const keyboardOpen = useKeyboardOpen();
  const showHero = !!hero && !keyboardOpen;
  const hasBar = !!onBack || !!right;

  return (
    <View className="flex-1 bg-night-950">
      {focused && <StatusBar style="light" />}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        {/* Pinned header */}
        <View style={{ paddingTop: insets.top + 8, paddingBottom: showHero ? 50 : 42 }}>
          <HeroGradient />
          <DoodleBackdrop />
          {header ?? (
            <View className="min-h-[48px] flex-row items-center gap-3 px-5">
              {onBack ? <GlassIconButton icon={ArrowLeft} label="Go back" onPress={onBack} /> : null}
              <View className={`flex-1 ${hasBar ? '' : 'px-1'}`}>
                {title ? (
                  <Text
                    numberOfLines={2}
                    className={`font-bold tracking-tight text-white ${onBack ? 'text-[24px] leading-[29px]' : 'text-[30px] leading-[36px]'}`}
                  >
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text numberOfLines={2} className={`text-white/75 ${onBack ? 'mt-0.5 text-[13.5px] leading-[19px]' : 'mt-1 text-[15px] leading-[22px]'}`}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              {right ?? null}
            </View>
          )}
          {showHero ? <View className="mt-4 px-5">{hero}</View> : null}
        </View>

        {/* Scrolling sheet. The outer layer carries the shadow, the inner one clips the content to the rounded top. */}
        <View
          className="flex-1 rounded-t-[32px] bg-white"
          style={{
            marginTop: -30,
            shadowColor: '#050A1C',
            shadowOffset: { width: 0, height: -8 },
            shadowOpacity: 0.1,
            shadowRadius: 18,
            elevation: 10,
          }}
        >
          <View className="flex-1 overflow-hidden rounded-t-[32px]">
            <ScrollView
              bounces={false}
              overScrollMode="never"
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 28 }}
            >
              <View className="w-full max-w-[560px] flex-1 gap-5 self-center">{children}</View>
            </ScrollView>
          </View>
        </View>

        {footer ? (
          <View className="border-t border-[#EDF0F6] bg-white px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 12) + 4 }}>
            <View className="w-full max-w-[560px] gap-2.5 self-center">{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
