export type PreviewMode = 'dashboard' | 'landing';
export type ThemeMode = 'light' | 'dark';
export type ColorHarmony =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'tetradic'
  | 'custom';

export type ColorDistribution = '60-30-10' | '70-20-10' | '80-15-5';
export type TokenMode = 'auto' | 'custom';

export interface ThemeTokens {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  mutedText: string;
  primary: string;
  onPrimary: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
}

export interface PaletteComment {
  id: string;
  author: string;
  handle: string;
  text: string;
  createdAt: string;
}

export interface PaletteItem {
  id: string;
  name: string;
  description: string;
  author: string;
  authorHandle: string;
  badge?: string; // e.g., 'Preset', 'Community', 'Published', 'Draft'
  harmony?: ColorHarmony;
  distribution?: ColorDistribution;
  tokenMode?: TokenMode;
  coreColors?: string[]; // Core colors for rule-based harmonies (1-4 colors)
  tags: string[];
  light: ThemeTokens;
  dark: ThemeTokens;
  likes: number;
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  comments: PaletteComment[];
  createdAt: string;
  isPublished: boolean;
  isOwned?: boolean;
  // Optional domain sample labels for richer miniature UI realism
  sampleDomain?: {
    appName: string;
    appInitial: string;
    kpi1Label: string;
    kpi1Value: string;
    kpi1Delta: string;
    kpi2Label: string;
    kpi2Value: string;
    kpi2Badge: string;
    rowTitle: string;
    rowAction: string;
    heroEyebrow: string;
    heroHeadline: string;
    heroSubcopy: string;
    heroCta: string;
  };
}

export interface PaletteCollection {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  paletteIds: string[];
  createdAt: string;
}
