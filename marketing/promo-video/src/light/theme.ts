// Light-mode WISP palette for the daylight reels — the dark theme's warm
// charcoal/cream inverted: cream paper ground, deep warm-brown ink, the same
// coral accent family (text variants darkened for contrast on cream).
export const LIGHT = {
  bg: '#FAF3E3', // warm cream paper
  bgSoft: '#F2E8D3',
  card: '#FFFCF4', // card / chrome surfaces
  cardSolid: '#FFFFFF',
  cardBorder: '#E5D7BE',
  cardBorderBright: '#D6C3A2',
  fg: '#2E2113', // warm near-black ink
  muted: '#7C6B53',
  faint: '#A99878',
  coral: '#D97959', // brand accent (fills, gradients)
  coralBright: '#EC9474',
  coralDeep: '#B85C3E',
  coralText: '#C2603C', // accent used AS text on cream
  amber: '#C08A36',
  gold: '#A8842F',
  green: '#3E9D63',
  greenDeep: '#2F7A4C',
  blue: '#4E7FA6',
} as const;

// Warm soft shadows — light mode needs ink-tinted shadows, not black.
export const LIGHT_SHADOW = '0 24px 60px rgba(96,66,38,0.16), 0 2px 8px rgba(96,66,38,0.08)';
export const LIGHT_SHADOW_LG = '0 40px 100px rgba(96,66,38,0.22), 0 4px 14px rgba(96,66,38,0.10)';
