import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

/**
 * The finance doodle sheet: one transparent PNG of hand-drawn line icons, cut into single doodles here.
 * Boxes are in pixels of the original 800 x 534 sheet. They are scaled by the sheet's own size, so a
 * higher-resolution export of the same artwork drops in without changing anything.
 */
const SHEET = require('../../../assets/finance-doodle.png');
const SHEET_W = 800;
const SHEET_H = 534;

const BOXES = {
  wallet: [22, 8, 134, 106],
  purse: [148, 12, 250, 100],
  coins: [260, 6, 386, 94],
  moneyBag: [400, 3, 512, 102],
  coinJar: [530, 5, 617, 100],
  cash: [636, 6, 798, 102],
  calculator: [12, 114, 108, 209],
  receipt: [118, 108, 206, 210],
  sheet: [222, 110, 308, 208],
  notebook: [334, 108, 424, 208],
  clipboard: [446, 102, 540, 212],
  briefcase: [556, 114, 668, 208],
  folder: [680, 122, 792, 206],
  bank: [12, 214, 110, 303],
  safe: [124, 215, 218, 301],
  lockbox: [230, 219, 332, 299],
  scales: [346, 219, 456, 301],
  growth: [468, 223, 562, 297],
  decline: [574, 223, 668, 297],
  bars: [684, 223, 790, 301],
  donut: [12, 307, 92, 385],
  pie: [106, 307, 182, 387],
  arrowUp: [188, 315, 262, 381],
  sprout: [266, 307, 344, 385],
  hands: [358, 307, 450, 385],
  target: [462, 305, 540, 383],
  calendar: [544, 307, 644, 385],
  hourglass: [650, 303, 706, 385],
  clock: [712, 309, 792, 387],
  files: [12, 393, 98, 469],
  signed: [106, 387, 212, 467],
  handshake: [212, 395, 320, 469],
  bulb: [322, 377, 392, 467],
  desktop: [394, 387, 504, 485],
  phone: [526, 393, 584, 477],
  pos: [586, 387, 680, 487],
  basket: [698, 389, 796, 477],
  shield: [28, 473, 96, 531],
  network: [112, 481, 196, 527],
  check: [310, 477, 356, 527],
} as const;

export type DoodleName = keyof typeof BOXES;

type DoodleProps = {
  name: DoodleName;
  /** Length of the longer side, in points. */
  size?: number;
  /** Line colour. The artwork is a single colour, so any colour can be applied. */
  color?: string;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
};

/** One doodle from the sheet. Decorative only, so it is hidden from screen readers. */
export function Doodle({ name, size = 72, color = '#0B2A5B', opacity = 1, style }: DoodleProps) {
  const [x0, y0, x1, y1] = BOXES[name];
  const scale = size / Math.max(x1 - x0, y1 - y0);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: (x1 - x0) * scale, height: (y1 - y0) * scale, overflow: 'hidden', opacity }, style]}
    >
      <Image
        source={SHEET}
        resizeMode="stretch"
        style={{ position: 'absolute', width: SHEET_W * scale, height: SHEET_H * scale, left: -x0 * scale, top: -y0 * scale, tintColor: color }}
      />
    </View>
  );
}

/** The whole sheet as a faint texture that fills its parent. Used behind the blue headers. */
export function DoodleBackdrop({ color = '#FFFFFF', opacity = 0.08 }: { color?: string; opacity?: number }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Image source={SHEET} resizeMode="cover" style={[StyleSheet.absoluteFill, { opacity, tintColor: color }]} />
    </View>
  );
}
