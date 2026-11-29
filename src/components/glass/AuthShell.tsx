import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Aurora } from './Aurora';
import { GlassIconButton, LogoMark } from './Buttons';

type AuthShellProps = {
  /** Omit when there is nothing to go back to. The logo then takes the left slot. */
  onBack?: () => void;
  children: ReactNode;
  /** Set false for screens that must fit exactly, such as the OTP keypad. */
  scroll?: boolean;
};

/**
 * Frame shared by every auth screen: dark backdrop with a barely visible gradient,
 * light status bar, safe areas, keyboard handling, and the back and logo header.
 * Children render inside a flex-1 column so they can use spacers to pin content to the bottom.
 */
export function AuthShell({ onBack, children, scroll = true }: AuthShellProps) {
  const insets = useSafeAreaInsets();

  const body = (
    <View className="w-full max-w-[480px] flex-1 self-center px-6">
      <View className="h-14 flex-row items-center justify-between">
        {onBack ? <GlassIconButton icon={ArrowLeft} label="Go back" onPress={onBack} /> : <LogoMark />}
        {onBack ? <LogoMark /> : null}
      </View>
      {children}
    </View>
  );

  return (
    <View className="flex-1 bg-night-950">
      <StatusBar style="light" />
      <Aurora intensity="subtle" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        {scroll ? (
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) + 8 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {body}
          </ScrollView>
        ) : (
          <View className="flex-1" style={{ paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
            {body}
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
