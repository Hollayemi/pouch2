import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { Gradient } from './Gradient';

function detectLiquidGlass() {
  try {
    return Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

/** True on iOS 26+ builds where the native Liquid Glass material exists. */
export const hasLiquidGlass = detectLiquidGlass();

type GlassSurfaceProps = ViewProps & {
  className?: string;
  children?: ReactNode;
  /** Corner radius. Applied to the material and to the clip. */
  radius?: number;
  /** Optional tint laid over the glass, e.g. 'rgba(111,251,190,0.18)'. */
  tint?: string;
  /** 'clear' is more transparent, 'regular' is more frosted. */
  variant?: 'regular' | 'clear';
  /** 'light' is milky glass for saturated backdrops. 'dark' is smoked glass for night backdrops. */
  scheme?: 'dark' | 'light';
  /** Blur strength on the fallback path (iOS before 26). */
  intensity?: number;
};

/**
 * One glass component for the whole app.
 *  - iOS 26+: native Liquid Glass (expo-glass-effect), forced to the dark scheme.
 *  - iOS earlier: system blur plus a light sheen and hairline edge.
 *  - Android and web: translucent fill plus the same sheen and edge.
 */
export function GlassSurface({
  className,
  children,
  radius = 24,
  tint,
  variant = 'regular',
  scheme = 'dark',
  intensity = 38,
  style,
  ...rest
}: GlassSurfaceProps) {
  return (
    <View className={className} style={[{ borderRadius: radius, overflow: 'hidden' }, style]} {...rest}>
      {hasLiquidGlass ? (
        <GlassView
          pointerEvents="none"
          glassEffectStyle={variant}
          tintColor={tint}
          colorScheme={scheme}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      ) : (
        <>
          {Platform.OS === 'ios' && (
            <BlurView pointerEvents="none" intensity={intensity} tint={scheme === 'light' ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />
          )}
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: tint ?? (scheme === 'light' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.07)') }]}
          />
          <Gradient
            pointerEvents="none"
            colors={scheme === 'light' ? ['rgba(255,255,255,0.40)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.16)'] : ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.05)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: radius, borderWidth: StyleSheet.hairlineWidth * 1.5, borderColor: scheme === 'light' ? 'rgba(255,255,255,0.50)' : 'rgba(255,255,255,0.20)' },
            ]}
          />
        </>
      )}
      {children}
    </View>
  );
}
