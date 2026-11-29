import { useState, type ReactNode, type Ref } from 'react';
import { Platform, Text, TextInput, View, type TextInputInstance, type TextInputProps, type TextStyle } from 'react-native';
import { night } from '../../theme/colors';
import type { IconType } from '../../types';

// Browsers draw their own focus box on inputs. The container already shows focus.
const webNoOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as unknown as TextStyle;

type GlassFieldProps = TextInputProps & {
  label: string;
  icon: IconType;
  /** Text shown before the input, for example a country code. */
  prefix?: string;
  trailing?: ReactNode;
  inputRef?: Ref<TextInputInstance>;
  error?: string;
  /** 'light' is for white sheets, 'dark' for night screens. */
  tone?: 'dark' | 'light';
};

/** Text field for dark glass screens. Mint ring on focus, red ring on error. */
export function GlassField({ label, icon: Icon, prefix, trailing, inputRef, error, tone = 'dark', onFocus, onBlur, ...props }: GlassFieldProps) {
  const [focused, setFocused] = useState(false);
  const light = tone === 'light';
  const ring = light
    ? error
      ? 'border-[#E5484D] bg-white'
      : focused
        ? 'border-[#0866CE] bg-white'
        : 'border-[#E3E8F1] bg-[#F3F6FB]'
    : error
    ? 'border-[#FF8A8A]/70 bg-white/[0.08]'
    : focused
      ? 'border-[#6FFBBE]/70 bg-white/[0.12]'
      : 'border-white/10 bg-white/[0.06]';

  return (
    <View className="gap-2">
      <Text className={`ml-1 text-[13px] font-semibold ${light ? 'text-[#4B5567]' : 'font-medium text-white/65'}`}>{label}</Text>
      <View className={`h-14 flex-row items-center rounded-2xl border pl-4 pr-2 ${ring}`}>
        <View className="w-5 shrink-0 items-center">
          <Icon
            size={19}
            color={light ? (error ? '#E5484D' : focused ? '#0866CE' : '#8793A8') : error ? '#FF8A8A' : focused ? night.mint : 'rgba(255,255,255,0.5)'}
            strokeWidth={2.2}
          />
        </View>
        {prefix ? <Text className={`ml-3 text-base font-medium ${light ? 'text-[#4B5567]' : 'text-white/70'}`}>{prefix}</Text> : null}
        <TextInput
          ref={inputRef}
          placeholderTextColor={light ? '#9AA4B5' : 'rgba(255,255,255,0.35)'}
          selectionColor={light ? '#0866CE' : night.mint}
          cursorColor={light ? '#0866CE' : night.mint}
          keyboardAppearance={light ? 'light' : 'dark'}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={`h-full flex-1 text-base ${light ? 'text-night-950' : 'text-white'} ${prefix ? 'pl-2 pr-3' : 'px-3'}`}
          style={[{ minWidth: 0 }, webNoOutline]}
          {...props}
        />
        {trailing}
      </View>
      {error ? <Text className={`ml-1 text-[12px] ${light ? 'text-[#E5484D]' : 'text-[#FF8A8A]'}`}>{error}</Text> : null}
    </View>
  );
}
