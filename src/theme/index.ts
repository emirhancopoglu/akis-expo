// Palette taken from the in-game screen mockups (Akış — Oyun İçi Ekranlar.html).
export const colors = {
  night: '#0d0f16', // deepest background, borders, hard shadows
  bg: '#141824', // screen background
  panel: '#1e2334', // dark panels and buttons
  line: '#2b3148', // state UI navy: dividers, empty slots
  lineSoft: '#4a5270', // panel borders
  muted: '#9aa1b8', // secondary text on dark
  paper: '#ece8dc', // cards and primary text on dark
  inkMuted: '#4a4f60', // secondary text on paper
  danger: '#e0524a', // delete, warnings
  dangerDeep: '#9c2a22',
  dangerBg: '#3a1f24',
  dangerText: '#ff8a80',
  ok: '#5fbf6a', // approve
  okBg: '#1d3324',
  okText: '#9be3a2',
  warm: '#f0a040', // Yankı's only warm colour, timers, primary CTA
  ozge: '#a07cf0', // ÖZGE accents
  ozgeBg: '#3a2d5c',
  ozgeText: '#d8c8ff',
} as const;

export const fonts = {
  regular: 'PixelifySans_400Regular',
  medium: 'PixelifySans_500Medium',
  semibold: 'PixelifySans_600SemiBold',
  bold: 'PixelifySans_700Bold',
} as const;

// Mockups are drawn for a 390x844 portrait frame.
export const DESIGN_WIDTH = 390;
export const DESIGN_HEIGHT = 844;
