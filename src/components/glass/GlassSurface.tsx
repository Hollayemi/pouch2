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
  /** Specular rim and soft inner depth on the fallback path. On by default; turn off for flat glass. */
  highlight?: boolean;
};

/**
 * One glass component for the whole app.
 *  - iOS 26+: native Liquid Glass (expo-glass-effect), which already draws its own rim and depth.
 *  - iOS earlier: system blur, a milky wash, a specular rim along the top edge and a soft shade at the base.
 *  - Android and web: the same layers over a slightly denser fill, since there is no backdrop blur.
 *
 * Children render above every layer, so content never has to know which path it is on.
 */
export function GlassSurface({
  className,
  children,
  radius = 24,
  tint,
  variant = 'regular',
  scheme = 'dark',
  intensity = 38,
  highlight = true,
  style,
  ...rest
}: GlassSurfaceProps) {
  const light = scheme === 'light';
  const denseFill = Platform.OS !== 'ios';
  const fill = tint ?? (light ? (denseFill ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.14)') : denseFill ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.07)');
  const rim = Math.min(radius * 0.75, 28);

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
          {Platform.OS === 'ios' && <BlurView pointerEvents="none" intensity={intensity} tint={light ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
          <Gradient
            pointerEvents="none"
            colors={light ? ['rgba(255,255,255,0.42)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.18)'] : ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.05)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {highlight && (
            <>
              {/* Soft shade at the base: gives the pane thickness. */}
              <Gradient
                pointerEvents="none"
                colors={['rgba(5,10,28,0)', light ? 'rgba(5,10,28,0.10)' : 'rgba(0,0,0,0.18)']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' }}
              />
              {/* Light pooling just under the top edge. */}
              <Gradient
                pointerEvents="none"
                colors={[light ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.14)', 'rgba(255,255,255,0)']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.min(radius * 1.8, 64) }}
              />
              {/* Specular line: fades out toward the corners, the way a bevel catches light. */}
              <Gradient
                pointerEvents="none"
                colors={['rgba(255,255,255,0)', light ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ position: 'absolute', top: 0, left: rim, right: rim, height: StyleSheet.hairlineWidth * 2 }}
              />
            </>
          )}
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: StyleSheet.hairlineWidth * 1.5, borderColor: light ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.20)' }]}
          />
        </>
      )}
      {children}
    </View>
  );
}