import { useEffect } from 'react';
import { View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const W = 360;
const H = 270;
const MINT = '#6FFBBE';

/** Hand-drawn feel: the corners are a touch off-square and the strokes are round. */
const bar = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y + h} L${x + 0.6} ${y + 5} Q${x} ${y} ${x + 5} ${y - 0.6} L${x + w - 5} ${y + 0.5} Q${x + w} ${y} ${x + w - 0.5} ${y + 5} L${x + w + 0.5} ${y + h}`;

const BARS = [
  { x: 226, h: 40 },
  { x: 254, h: 62 },
  { x: 282, h: 86 },
  { x: 310, h: 112 },
].map((b) => ({ ...b, w: 20, y: 236 - b.h }));

const star = (x: number, y: number, s: number) => `M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`;
const plus = (x: number, y: number, s: number) => `M${x - s} ${y} L${x + s} ${y} M${x} ${y - s} L${x} ${y + s}`;

const TREND = 'M200 212 C226 206 240 188 262 172 S296 130 316 114 S338 100 346 94';
const TREND_LENGTH = 200;
const ARROW = 'M328 92 L347 93 L340 110';

type FinanceDoodleProps = {
  style?: StyleProp<ViewStyle>;
};

/**
 * A line-art finance doodle for the dashboard hero: a growing bar chart with a trend line and arrow,
 * a coin marked with the naira sign, and a few sparkles. Drawn in white and mint at low contrast so it
 * reads as texture behind the glass card and never competes with the balance.
 */
export function FinanceDoodle({ style }: FinanceDoodleProps) {
  const { width } = useWindowDimensions();
  const height = (width * H) / W;
  const draw = useSharedValue(0);
  const arrow = useSharedValue(0);

  useEffect(() => {
    draw.value = withDelay(500, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) }));
    arrow.value = withDelay(1500, withTiming(1, { duration: 350 }));
  }, [arrow, draw]);

  const trendProps = useAnimatedProps(() => ({ strokeDashoffset: TREND_LENGTH * (1 - draw.value) }));
  const arrowProps = useAnimatedProps(() => ({ strokeOpacity: arrow.value }));

  return (
    <View pointerEvents="none" style={[{ width, height }, style]}>
      <Svg width={width} height={height} viewBox={`0 0 ${W} ${H}`}>
        <G fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Radar rings, far top right */}
          <Circle cx={338} cy={34} r={74} stroke="#FFFFFF" strokeOpacity={0.09} strokeWidth={1.5} />
          <Circle cx={338} cy={34} r={112} stroke="#FFFFFF" strokeOpacity={0.06} strokeWidth={1.5} />

          {/* Chart gridlines */}
          {[150, 193, 236].map((y) => (
            <Line key={y} x1={210} y1={y} x2={352} y2={y} stroke="#FFFFFF" strokeOpacity={0.14} strokeWidth={1.4} strokeDasharray="2 7" />
          ))}

          {/* Bars with pencil hatching */}
          {BARS.map((b) => (
            <G key={b.x}>
              <Path d={bar(b.x, b.y, b.w, b.h)} fill="#FFFFFF" fillOpacity={0.09} stroke="#FFFFFF" strokeOpacity={0.42} strokeWidth={2} />
              {Array.from({ length: Math.max(0, Math.floor((b.h - 12) / 14)) }).map((_, i) => (
                <Path key={i} d={`M${b.x + 5} ${236 - 8 - i * 14} L${b.x + b.w - 5} ${236 - 18 - i * 14}`} stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={1.6} />
              ))}
            </G>
          ))}

          {/* Trend line, drawn in, with an arrowhead */}
          <AnimatedPath d={TREND} stroke={MINT} strokeOpacity={0.95} strokeWidth={3} strokeDasharray={TREND_LENGTH} animatedProps={trendProps} />
          <AnimatedPath d={ARROW} stroke={MINT} strokeWidth={3} animatedProps={arrowProps} />
          <Circle cx={262} cy={172} r={4.5} stroke={MINT} strokeWidth={2} fill="#0A2A78" fillOpacity={0.6} />
          <Circle cx={316} cy={114} r={4.5} stroke={MINT} strokeWidth={2} fill="#0A2A78" fillOpacity={0.6} />

          {/* Coin */}
          <Circle cx={92} cy={134} r={21} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2.2} fill="#FFFFFF" fillOpacity={0.1} />
          <Circle cx={92} cy={134} r={16} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.6} strokeDasharray="3 4" />
          <Path d="M75 119 Q81 111 91 109" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={2} />
          <SvgText x={92} y={142} fontSize={22} fontWeight="700" fill="#FFFFFF" fillOpacity={0.8} textAnchor="middle">
            ₦
          </SvgText>
          <Circle cx={92} cy={134} r={30} stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={1.6} strokeDasharray="1 8" />

          {/* Sparkles, plus signs and dots */}
          <Path d={star(214, 34, 9)} fill="#FFFFFF" fillOpacity={0.75} stroke="none" />
          <Path d={star(250, 58, 5)} fill={MINT} fillOpacity={0.85} stroke="none" />
          <Path d={star(150, 118, 7)} fill="#FFFFFF" fillOpacity={0.55} stroke="none" />
          <Path d={star(318, 160, 5)} fill="#FFFFFF" fillOpacity={0.5} stroke="none" />
          <Path d={plus(40, 108, 5)} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2} />
          <Path d={plus(166, 146, 4)} stroke={MINT} strokeOpacity={0.7} strokeWidth={2} />
          <Path d={plus(184, 22, 4)} stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={2} />
          <Circle cx={58} cy={150} r={2.4} fill="#FFFFFF" fillOpacity={0.5} stroke="none" />
          <Circle cx={272} cy={30} r={2.6} fill={MINT} fillOpacity={0.8} stroke="none" />
          <Circle cx={128} cy={96} r={2.2} fill="#FFFFFF" fillOpacity={0.5} stroke="none" />
        </G>
      </Svg>
    </View>
  );
}