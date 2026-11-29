export const colors = {
  bg: '#F8F9FF',
  surface: '#FFFFFF',
  soft: '#EFF4FF',
  softBlue: '#DCE9FF',
  ink: '#0B1C30',
  navy: '#131B2E',
  muted: '#667085',
  border: '#D8DEE9',
  blue: '#0866CE',
  mint: '#6FFBBE',
  green: '#009668',
  greenSoft: '#E6FAF2',
  red: '#D92D20',
  redSoft: '#FFF0F0',
  amber: '#B54708',
  amberSoft: '#FFF4E5',
} as const;

export const cardShadow = {
  shadowColor: '#101828',
  shadowOffset: { width: 0, height: 5 },
  shadowOpacity: 0.07,
  shadowRadius: 12,
  elevation: 3,
};

/** Dark, glass-friendly palette used by the welcome flow and auth screens. */
export const night = {
  950: '#050A1C',
  900: '#081230',
  800: '#0A1A40',
  700: '#0B2A5B',
  glow: '#3B97FF',
  mint: '#6FFBBE',
  textMuted: 'rgba(255,255,255,0.66)',
  textFaint: 'rgba(255,255,255,0.42)',
} as const;

export const gradients = {
  /** Page background. Diagonal, deep navy into brand blue. */
  background: [night[950], night[900], night[800], night[700]] as const,
  /** Same diagonal, but nearly flat. Used behind app screens so content leads. */
  backgroundSubtle: ['#050A1C', '#060C22', '#071230', '#081538'] as const,
  /** Hero backdrop: deep navy into vivid brand blue, the way the welcome flow opens. */
  hero: ['#050A1C', '#0A2A78', '#1F6BEA', '#6FA8FF'] as const,
  /** Primary call to action. */
  action: ['#4AA3FF', '#0866CE'] as const,
  actionDisabled: ['#33415C', '#27344E'] as const,
  /** Brand mark and positive accents. */
  mint: ['#6FFBBE', '#3B97FF'] as const,
  /** Fills a progress bar. */
  progress: ['#6FFBBE', '#3B97FF'] as const,
  sheen: ['rgba(255,255,255,0.30)', 'rgba(255,255,255,0)'] as const,
} as const;
