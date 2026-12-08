import type {
  ColorDistribution,
  ColorHarmony,
  PaletteItem,
  ThemeTokens,
  TokenMode,
} from '../types/palette';
import { createId } from '../config/appConfig';
import {
  isRecord,
  isValidColorDistribution,
  isValidColorHarmony,
  isValidThemeTokens,
  isValidTokenMode,
  THEME_TOKEN_KEYS,
} from './validation';

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase();
  }
  return '#000000';
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  const num = parseInt(norm, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export type WcagRating = 'AAA' | 'AA' | 'AA Large' | 'Fail';

export function getWcagRating(ratio: number): WcagRating {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

export function getBestOnColor(bgHex: string): string {
  const whiteContrast = getContrastRatio('#FFFFFF', bgHex);
  const darkContrast = getContrastRatio('#111827', bgHex);
  return whiteContrast >= darkContrast ? '#FFFFFF' : '#111827';
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) =>
    lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex);
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

interface DistributionTuning {
  bgSatScale: number;
  bgLightness: number;
  secSatScale: number;
  secLightness: number;
  borderSatScale: number;
  borderLightness: number;
  accentSatBoost: number;
  darkBgSatScale: number;
  darkSecLightness: number;
}

function getDistributionTuning(distribution: ColorDistribution = '60-30-10'): DistributionTuning {
  switch (distribution) {
    case '80-15-5':
      return {
        bgSatScale: 0.3,
        bgLightness: 98,
        secSatScale: 0.5,
        secLightness: 96,
        borderSatScale: 0.55,
        borderLightness: 90,
        accentSatBoost: -8,
        darkBgSatScale: 0.55,
        darkSecLightness: 13,
      };
    case '70-20-10':
      return {
        bgSatScale: 0.65,
        bgLightness: 97,
        secSatScale: 0.85,
        secLightness: 94,
        borderSatScale: 0.85,
        borderLightness: 87,
        accentSatBoost: 0,
        darkBgSatScale: 0.85,
        darkSecLightness: 15,
      };
    case '60-30-10':
    default:
      return {
        bgSatScale: 1.0,
        bgLightness: 96,
        secSatScale: 1.15,
        secLightness: 92,
        borderSatScale: 1.1,
        borderLightness: 84,
        accentSatBoost: 4,
        darkBgSatScale: 1.05,
        darkSecLightness: 17,
      };
  }
}

/**
 * Generates a cohesive Dark Mode token set from a Light Mode token set,
 * preserving the specific Color Harmony Rule's hue and Distribution balance.
 */
export function deriveDarkFromLight(
  light: ThemeTokens,
  harmony?: ColorHarmony,
  distribution: ColorDistribution = '60-30-10'
): ThemeTokens {
  const tuning = getDistributionTuning(distribution);
  const primaryHsl = hexToHsl(light.primary);
  const accentHsl = hexToHsl(light.accent);
  const surfaceAltHsl = hexToHsl(light.surfaceAlt);
  const warningHsl = hexToHsl(light.warning);

  const darkPrimary = hslToHex(
    primaryHsl.h,
    Math.min(92, Math.max(55, primaryHsl.s)),
    Math.min(68, Math.max(54, primaryHsl.l + 10))
  );

  const isMono = harmony === 'monochromatic';
  const darkAccent = isMono
    ? hslToHex(
        primaryHsl.h,
        Math.min(72, Math.max(38, accentHsl.s + tuning.accentSatBoost)),
        Math.min(76, Math.max(62, accentHsl.l + 12))
      )
    : hslToHex(
        accentHsl.h,
        Math.min(90, Math.max(46, accentHsl.s + tuning.accentSatBoost)),
        Math.min(70, Math.max(56, accentHsl.l + 10))
      );

  // Canvas & surface hues per harmony policy, scaled by distribution
  const canvasHue =
    harmony === 'triadic' || harmony === 'analogous'
      ? surfaceAltHsl.h
      : primaryHsl.h;
  const baseCanvasSat = isMono ? 26 : 18;
  const canvasSat = Math.max(4, Math.round(baseCanvasSat * tuning.darkBgSatScale));
  const surfaceAltHue =
    harmony === 'complementary'
      ? accentHsl.h
      : harmony === 'tetradic'
        ? warningHsl.h
        : canvasHue;

  return {
    background: hslToHex(canvasHue, canvasSat, 7),
    surface: hslToHex(canvasHue, Math.min(26, canvasSat + 2), 11),
    surfaceAlt: hslToHex(
      surfaceAltHue,
      Math.max(6, Math.round(24 * tuning.secSatScale)),
      tuning.darkSecLightness
    ),
    border: hslToHex(canvasHue, Math.max(8, Math.round(16 * tuning.borderSatScale)), 23),
    text: isMono ? hslToHex(primaryHsl.h, 18, 97) : '#F8FAFC',
    mutedText: isMono ? hslToHex(primaryHsl.h, 18, 66) : '#94A3B8',
    primary: darkPrimary,
    onPrimary: getBestOnColor(darkPrimary),
    accent: darkAccent,
    success: isMono ? hslToHex(primaryHsl.h, 64, 58) : '#22C55E',
    warning:
      harmony === 'tetradic'
        ? hslToHex(warningHsl.h, Math.max(65, warningHsl.s), 62)
        : '#F59E0B',
    danger: '#F87171',
  };
}

/**
 * Derives a vivid accent color from a subtle surface tint (used for 3rd triad/tetrad corner in UI).
 */
export function getVividFromSurface(surfaceHex: string, isDark: boolean): string {
  const { h, s } = hexToHsl(surfaceHex);
  return hslToHex(h, Math.max(62, Math.min(82, s + 40)), isDark ? 64 : 44);
}

export interface ColorHarmonyMeta {
  id: ColorHarmony;
  label: string;
  shortLabel: string;
  description: string;
}

export const COLOR_HARMONIES: ColorHarmonyMeta[] = [
  {
    id: 'monochromatic',
    label: 'Monochromatic',
    shortLabel: 'Mono',
    description: 'Single hue across varied lightness & saturation for cohesive calm.',
  },
  {
    id: 'analogous',
    label: 'Analogous',
    shortLabel: 'Analogous',
    description: 'Adjacent hues (±30°) for natural, eye-comfortable transitions.',
  },
  {
    id: 'complementary',
    label: 'Complementary',
    shortLabel: 'Complementary',
    description: 'Opposite hues (180° apart) for crisp focal contrast.',
  },
  {
    id: 'triadic',
    label: 'Triadic',
    shortLabel: 'Triadic',
    description: 'Three evenly spaced hues (120°) balancing primary, accent, and surface.',
  },
  {
    id: 'tetradic',
    label: 'Tetradic',
    shortLabel: 'Tetradic',
    description: 'Four-corner harmony (0°/90°/180°/270°) for rich multi-accent UIs.',
  },
  {
    id: 'custom',
    label: 'Custom Harmony',
    shortLabel: 'Custom',
    description: 'Free color selection without color-wheel constraints.',
  },
];

export interface ColorDistributionMeta {
  id: ColorDistribution;
  label: string;
  shortLabel: string;
  ratios: [number, number, number];
  description: string;
}

export const COLOR_DISTRIBUTIONS: ColorDistributionMeta[] = [
  {
    id: '60-30-10',
    label: '60-30-10 Balanced',
    shortLabel: '60 / 30 / 10',
    ratios: [60, 30, 10],
    description: '60% dominant canvas, 30% rich secondary surfaces & sidebar, 10% bold accent.',
  },
  {
    id: '70-20-10',
    label: '70-20-10 Clean SaaS',
    shortLabel: '70 / 20 / 10',
    ratios: [70, 20, 10],
    description: '70% airy canvas, 20% structured secondary panels, 10% crisp focal accent.',
  },
  {
    id: '80-15-5',
    label: '80-15-5 Minimal',
    shortLabel: '80 / 15 / 5',
    ratios: [80, 15, 5],
    description: '80% neutral whitespace, 15% subtle secondary borders, 5% surgical accent.',
  },
];

export function getDistributionLabel(distribution?: ColorDistribution): string {
  const id = distribution ?? '60-30-10';
  return COLOR_DISTRIBUTIONS.find((d) => d.id === id)?.shortLabel ?? '60 / 30 / 10';
}

export function getDistributionRatios(
  distribution?: ColorDistribution
): [number, number, number] {
  const id = distribution ?? '60-30-10';
  return COLOR_DISTRIBUTIONS.find((d) => d.id === id)?.ratios ?? [60, 30, 10];
}

export function getDistributionPolicySummary(distribution?: ColorDistribution): string {
  const id = distribution ?? '60-30-10';
  return (
    COLOR_DISTRIBUTIONS.find((d) => d.id === id)?.description ??
    '60% dominant canvas, 30% secondary surfaces, 10% accent.'
  );
}

export interface CoreColorRole {
  label: string;
  hint: string;
  ratio?: string;
}

export function getCoreRolesForHarmony(harmony: ColorHarmony): CoreColorRole[] {
  switch (harmony) {
    case 'monochromatic':
      return [{ label: 'Base Hue', hint: 'Single hue for all shades & surfaces' }];
    case 'complementary':
      return [
        { label: 'Primary (0°)', hint: 'Main brand & actions' },
        { label: 'Complement (180°)', hint: 'Opposing accent contrast' },
      ];
    case 'analogous':
      return [
        { label: 'Primary (0°)', hint: 'Center brand hue' },
        { label: 'Adjacent (-30°)', hint: 'Supporting surface tint' },
        { label: 'Adjacent (+30°)', hint: 'Secondary accent' },
      ];
    case 'triadic':
      return [
        { label: 'Primary (0°)', hint: 'Main brand color' },
        { label: 'Triad 2 (120°)', hint: 'Accent & badges' },
        { label: 'Triad 3 (240°)', hint: 'Subtle surface tint' },
      ];
    case 'tetradic':
      return [
        { label: 'Primary (0°)', hint: 'Main brand color' },
        { label: 'Corner 2 (90°)', hint: 'Accent highlights' },
        { label: 'Corner 3 (180°)', hint: 'Secondary surface tint' },
        { label: 'Corner 4 (270°)', hint: 'Status & emphasis' },
      ];
    case 'custom':
      return [
        { label: 'Primary', hint: 'Main CTA & focal brand color' },
        { label: 'Secondary Surface', hint: 'Sidebar & alternate panels' },
        { label: 'Accent', hint: 'Badges, highlights & secondary actions' },
      ];
  }
}

export function getHarmonyLabel(harmony?: ColorHarmony): string {
  if (!harmony) return 'Analogous';
  return COLOR_HARMONIES.find((h) => h.id === harmony)?.label ?? harmony;
}

export function getHarmonyPolicySummary(harmony?: ColorHarmony): string {
  switch (harmony) {
    case 'monochromatic':
      return 'Harmony: Single hue across canvas, tonal borders, and status indicators.';
    case 'complementary':
      return 'Harmony: 0° primary CTAs vs. 180° opposing accent without equal-area clash.';
    case 'triadic':
      return 'Harmony: 0° primary, 120° accent, and 240° third-corner card/chart balance.';
    case 'tetradic':
      return 'Harmony: 0° primary, 90° accent, 180° surface, and 270° warning/status channel.';
    case 'custom':
      return 'Harmony: Free color selection without color-wheel constraints.';
    case 'analogous':
    default:
      return 'Harmony: -30° surface tint, 0° primary, +32° accent with smooth transitions.';
  }
}

/**
 * Generates a full Light + Dark UI token set following a specific Color Harmony rule
 * and Distribution ratio (60-30-10, 70-20-10, or 80-15-5).
 */
export function generatePaletteByHarmony(
  harmony: ColorHarmony,
  baseHue?: number,
  distribution: ColorDistribution = '60-30-10'
): { light: ThemeTokens; dark: ThemeTokens } {
  const hue = baseHue !== undefined ? ((baseHue % 360) + 360) % 360 : Math.floor(Math.random() * 360);
  const tuning = getDistributionTuning(distribution);
  const scaleSat = (base: number, scale: number) =>
    Math.max(4, Math.min(90, Math.round(base * scale)));
  const clampSat = (val: number) => Math.max(35, Math.min(92, val));

  let light: ThemeTokens;

  switch (harmony) {
    case 'monochromatic': {
      // All surfaces, borders, text, primary, and accent share the same hue
      const primary = hslToHex(hue, 76, 42);
      const accent = hslToHex(hue, clampSat(64 + tuning.accentSatBoost), 56);
      light = {
        background: hslToHex(hue, scaleSat(40, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: hslToHex(hue, scaleSat(36, tuning.secSatScale), tuning.secLightness),
        border: hslToHex(hue, scaleSat(28, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(hue, 45, 13),
        mutedText: hslToHex(hue, 26, 40),
        primary,
        onPrimary: getBestOnColor(primary),
        accent,
        success: hslToHex(hue, 68, 30),
        warning: '#D97706',
        danger: '#DC2626',
      };
      break;
    }

    case 'analogous': {
      // Neighboring hues: -30° for surface tint, 0° for primary, +32° for accent
      const surfaceHue = (hue + 330) % 360;
      const accentHue = (hue + 32) % 360;
      const primary = hslToHex(hue, 80, 46);
      const accent = hslToHex(accentHue, clampSat(82 + tuning.accentSatBoost), 52);
      light = {
        background: hslToHex(surfaceHue, scaleSat(38, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: hslToHex(surfaceHue, scaleSat(34, tuning.secSatScale), tuning.secLightness),
        border: hslToHex(surfaceHue, scaleSat(26, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(hue, 36, 14),
        mutedText: hslToHex(surfaceHue, 18, 42),
        primary,
        onPrimary: getBestOnColor(primary),
        accent,
        success: '#10B981',
        warning: '#D97706',
        danger: '#E11D48',
      };
      break;
    }

    case 'complementary': {
      // Opposite hues: 0° primary, 180° accent
      const compHue = (hue + 180) % 360;
      const primary = hslToHex(hue, 80, 45);
      const accent = hslToHex(compHue, clampSat(78 + tuning.accentSatBoost), 48);
      light = {
        background: hslToHex(hue, scaleSat(24, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: hslToHex(compHue, scaleSat(26, tuning.secSatScale), tuning.secLightness),
        border: hslToHex(hue, scaleSat(18, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(hue, 32, 13),
        mutedText: hslToHex(hue, 14, 42),
        primary,
        onPrimary: getBestOnColor(primary),
        accent,
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
      };
      break;
    }

    case 'triadic': {
      // 0° primary, +120° accent, +240° subtle surfaceAlt tint
      const triad1 = (hue + 120) % 360;
      const triad2 = (hue + 240) % 360;
      const primary = hslToHex(hue, 78, 46);
      const accent = hslToHex(triad1, clampSat(76 + tuning.accentSatBoost), 46);
      light = {
        background: hslToHex(triad2, scaleSat(30, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: hslToHex(triad2, scaleSat(28, tuning.secSatScale), tuning.secLightness),
        border: hslToHex(triad2, scaleSat(22, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(hue, 34, 14),
        mutedText: hslToHex(triad2, 16, 42),
        primary,
        onPrimary: getBestOnColor(primary),
        accent,
        success: '#10B981',
        warning: '#D97706',
        danger: '#DC2626',
      };
      break;
    }

    case 'tetradic': {
      // Rectangle harmony: 0° primary, +90° accent, +180° surfaceAlt, +270° warning/highlight
      const h90 = (hue + 90) % 360;
      const h180 = (hue + 180) % 360;
      const h270 = (hue + 270) % 360;
      const primary = hslToHex(hue, 78, 45);
      const accent = hslToHex(h90, clampSat(76 + tuning.accentSatBoost), 44);
      light = {
        background: hslToHex(h180, scaleSat(26, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: hslToHex(h270, scaleSat(28, tuning.secSatScale), tuning.secLightness),
        border: hslToHex(h180, scaleSat(20, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(hue, 32, 13),
        mutedText: hslToHex(h180, 16, 42),
        primary,
        onPrimary: getBestOnColor(primary),
        accent,
        success: '#16A34A',
        warning: hslToHex(h270, 74, 44),
        danger: '#DC2626',
      };
      break;
    }

    case 'custom': {
      // Free selection starting point without wheel lock
      const primary = hslToHex(hue, 78, 46);
      const accent = hslToHex((hue + 48) % 360, clampSat(80 + tuning.accentSatBoost), 50);
      light = {
        background: hslToHex(hue, scaleSat(26, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: hslToHex(hue, scaleSat(26, tuning.secSatScale), tuning.secLightness),
        border: hslToHex(hue, scaleSat(20, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(hue, 32, 13),
        mutedText: hslToHex(hue, 15, 42),
        primary,
        onPrimary: getBestOnColor(primary),
        accent,
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
      };
      break;
    }
  }

  const safeLight = autoFixContrast(light);
  const safeDark = autoFixContrast(deriveDarkFromLight(safeLight, harmony, distribution));

  return {
    light: safeLight,
    dark: safeDark,
  };
}

/**
 * Extracts 1-4 core colors from existing ThemeTokens for a given harmony rule.
 */
export function extractCoreColorsFromTokens(
  harmony: ColorHarmony,
  tokens: ThemeTokens
): string[] {
  switch (harmony) {
    case 'monochromatic':
      return [tokens.primary];
    case 'complementary':
      return [tokens.primary, tokens.accent];
    case 'analogous':
      return [tokens.primary, tokens.surfaceAlt, tokens.accent];
    case 'triadic':
      return [tokens.primary, tokens.accent, tokens.surfaceAlt];
    case 'tetradic':
      return [tokens.primary, tokens.accent, tokens.surfaceAlt, tokens.warning];
    case 'custom':
      return [tokens.primary, tokens.surfaceAlt, tokens.accent];
  }
}

/**
 * Derives complete Light & Dark ThemeTokens from 1-4 core harmony colors
 * modulated by the chosen Distribution ratio.
 */
export function deriveTokensFromCoreColors(
  harmony: ColorHarmony,
  cores: string[],
  distribution: ColorDistribution = '60-30-10'
): { light: ThemeTokens; dark: ThemeTokens } {
  const safe = (idx: number, fallback: string) =>
    cores[idx] && /^#[0-9A-Fa-f]{6}$/.test(cores[idx]) ? cores[idx].toUpperCase() : fallback;

  const tuning = getDistributionTuning(distribution);
  const scaleSat = (base: number, scale: number) =>
    Math.max(4, Math.min(90, Math.round(base * scale)));
  const clampSat = (val: number) => Math.max(35, Math.min(92, val));

  let light: ThemeTokens;

  switch (harmony) {
    case 'monochromatic': {
      const base = safe(0, '#0284C7');
      const h = hexToHsl(base).h;
      light = {
        background: hslToHex(h, scaleSat(40, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: hslToHex(h, scaleSat(36, tuning.secSatScale), tuning.secLightness),
        border: hslToHex(h, scaleSat(28, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(h, 45, 13),
        mutedText: hslToHex(h, 26, 40),
        primary: base,
        onPrimary: getBestOnColor(base),
        accent: hslToHex(h, clampSat(64 + tuning.accentSatBoost), 54),
        success: hslToHex(h, 68, 30),
        warning: '#D97706',
        danger: '#DC2626',
      };
      break;
    }

    case 'complementary': {
      const c1 = safe(0, '#2563EB');
      const c2 = safe(1, '#EA580C');
      const h1 = hexToHsl(c1).h;
      const h2 = hexToHsl(c2).h;
      light = {
        background: hslToHex(h1, scaleSat(24, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: hslToHex(h2, scaleSat(26, tuning.secSatScale), tuning.secLightness),
        border: hslToHex(h1, scaleSat(18, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(h1, 32, 13),
        mutedText: hslToHex(h1, 14, 42),
        primary: c1,
        onPrimary: getBestOnColor(c1),
        accent: c2,
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
      };
      break;
    }

    case 'analogous': {
      const c1 = safe(0, '#E11D62');
      const c2 = safe(1, '#FFEBF1');
      const c3 = safe(2, '#FF6B35');
      const h1 = hexToHsl(c1).h;
      const h2Hsl = hexToHsl(c2);
      const secLum = Math.max(88, Math.min(97, Math.round((h2Hsl.l + tuning.secLightness) / 2)));
      light = {
        background: hslToHex(h2Hsl.h, scaleSat(36, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: distribution === '60-30-10' ? c2 : hslToHex(h2Hsl.h, scaleSat(Math.max(24, h2Hsl.s), tuning.secSatScale), secLum),
        border: hslToHex(h2Hsl.h, scaleSat(26, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(h1, 36, 14),
        mutedText: hslToHex(h2Hsl.h, 18, 42),
        primary: c1,
        onPrimary: getBestOnColor(c1),
        accent: c3,
        success: '#10B981',
        warning: '#D97706',
        danger: '#E11D48',
      };
      break;
    }

    case 'triadic': {
      const c1 = safe(0, '#6D28D9');
      const c2 = safe(1, '#EC4899');
      const c3 = safe(2, '#EEECFE');
      const h1 = hexToHsl(c1).h;
      const h3Hsl = hexToHsl(c3);
      const secLum = Math.max(88, Math.min(97, Math.round((h3Hsl.l + tuning.secLightness) / 2)));
      light = {
        background: hslToHex(h3Hsl.h, scaleSat(30, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: distribution === '60-30-10' ? c3 : hslToHex(h3Hsl.h, scaleSat(Math.max(24, h3Hsl.s), tuning.secSatScale), secLum),
        border: hslToHex(h3Hsl.h, scaleSat(22, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(h1, 34, 14),
        mutedText: hslToHex(h3Hsl.h, 16, 42),
        primary: c1,
        onPrimary: getBestOnColor(c1),
        accent: c2,
        success: '#10B981',
        warning: '#D97706',
        danger: '#DC2626',
      };
      break;
    }

    case 'tetradic': {
      const c1 = safe(0, '#4D7C0F');
      const c2 = safe(1, '#CA8A04');
      const c3 = safe(2, '#EFF2E1');
      const c4 = safe(3, '#0284C7');
      const h1 = hexToHsl(c1).h;
      const h3Hsl = hexToHsl(c3);
      const secLum = Math.max(88, Math.min(97, Math.round((h3Hsl.l + tuning.secLightness) / 2)));
      light = {
        background: hslToHex(h3Hsl.h, scaleSat(28, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: distribution === '60-30-10' ? c3 : hslToHex(h3Hsl.h, scaleSat(Math.max(22, h3Hsl.s), tuning.secSatScale), secLum),
        border: hslToHex(h3Hsl.h, scaleSat(20, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(h1, 32, 13),
        mutedText: hslToHex(h3Hsl.h, 16, 42),
        primary: c1,
        onPrimary: getBestOnColor(c1),
        accent: c2,
        success: '#16A34A',
        warning: c4,
        danger: '#DC2626',
      };
      break;
    }

    case 'custom':
    default: {
      const c1 = safe(0, '#D91B5C');
      const c2 = safe(1, '#F1ECF9');
      const c3 = safe(2, '#0EA5E9');
      const h1 = hexToHsl(c1).h;
      const h2Hsl = hexToHsl(c2);
      const secLum = Math.max(88, Math.min(97, Math.round((h2Hsl.l + tuning.secLightness) / 2)));
      light = {
        background: hslToHex(h2Hsl.h, scaleSat(26, tuning.bgSatScale), tuning.bgLightness),
        surface: '#FFFFFF',
        surfaceAlt: distribution === '60-30-10' ? c2 : hslToHex(h2Hsl.h, scaleSat(Math.max(20, h2Hsl.s), tuning.secSatScale), secLum),
        border: hslToHex(h2Hsl.h, scaleSat(20, tuning.borderSatScale), tuning.borderLightness),
        text: hslToHex(h1, 30, 13),
        mutedText: hslToHex(h2Hsl.h, 16, 42),
        primary: c1,
        onPrimary: getBestOnColor(c1),
        accent: c3,
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
      };
      break;
    }
  }

  const safeLight = autoFixContrast(light);
  const safeDark = autoFixContrast(deriveDarkFromLight(safeLight, harmony, distribution));

  return {
    light: safeLight,
    dark: safeDark,
  };
}

/**
 * Generates a fresh, readable, candy-inspired UI palette.
 */
export function generateHarmoniousPalette(): { light: ThemeTokens; dark: ThemeTokens } {
  return generatePaletteByHarmony('analogous', undefined, '60-30-10');
}

export function getSwatchList(tokens: ThemeTokens): string[] {
  return [
    tokens.primary,
    tokens.accent,
    tokens.background,
    tokens.surface,
    tokens.surfaceAlt,
    tokens.text,
    tokens.mutedText,
    tokens.success,
    tokens.warning,
    tokens.danger,
  ];
}

export function exportAsCss(palette: PaletteItem): string {
  const toVars = (t: ThemeTokens, prefix = '  ') =>
    [
      `${prefix}--color-bg: ${t.background};`,
      `${prefix}--color-surface: ${t.surface};`,
      `${prefix}--color-surface-alt: ${t.surfaceAlt};`,
      `${prefix}--color-border: ${t.border};`,
      `${prefix}--color-text: ${t.text};`,
      `${prefix}--color-text-muted: ${t.mutedText};`,
      `${prefix}--color-primary: ${t.primary};`,
      `${prefix}--color-on-primary: ${t.onPrimary};`,
      `${prefix}--color-accent: ${t.accent};`,
      `${prefix}--color-success: ${t.success};`,
      `${prefix}--color-warning: ${t.warning};`,
      `${prefix}--color-danger: ${t.danger};`,
    ].join('\n');

  return `/* ${palette.name} | Exported from Lolipop */\n:root {\n${toVars(palette.light)}\n}\n\n[data-theme="dark"] {\n${toVars(palette.dark)}\n}`;
}

export function exportAsJson(palette: PaletteItem): string {
  return JSON.stringify(
    {
      name: palette.name,
      description: palette.description,
      light: palette.light,
      dark: palette.dark,
    },
    null,
    2
  );
}

export function exportAsTailwind(palette: PaletteItem): string {
  const slug =
    palette.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'theme';

  return `/* ${palette.name} | Tailwind v4 @theme (${slug}) */
@theme {
  --color-bg: ${palette.light.background};
  --color-surface: ${palette.light.surface};
  --color-surface-alt: ${palette.light.surfaceAlt};
  --color-border: ${palette.light.border};
  --color-text: ${palette.light.text};
  --color-muted: ${palette.light.mutedText};
  --color-primary: ${palette.light.primary};
  --color-on-primary: ${palette.light.onPrimary};
  --color-accent: ${palette.light.accent};
  --color-success: ${palette.light.success};
  --color-warning: ${palette.light.warning};
  --color-danger: ${palette.light.danger};
}

/* Tailwind v3 tailwind.config.js */
// colors: {
//   background: '${palette.light.background}',
//   surface: '${palette.light.surface}',
//   surfaceAlt: '${palette.light.surfaceAlt}',
//   border: '${palette.light.border}',
//   text: '${palette.light.text}',
//   mutedText: '${palette.light.mutedText}',
//   primary: '${palette.light.primary}',
//   onPrimary: '${palette.light.onPrimary}',
//   accent: '${palette.light.accent}',
//   success: '${palette.light.success}',
//   warning: '${palette.light.warning}',
//   danger: '${palette.light.danger}',
// }`;
}

function adjustForegroundForContrast(
  fgHex: string,
  bgHex: string,
  minRatio = 4.5
): string {
  if (getContrastRatio(fgHex, bgHex) >= minRatio) return fgHex;
  const bgLum = getRelativeLuminance(bgHex);
  const { h, s, l: initialL } = hexToHsl(fgHex);
  const goDarker = bgLum > 0.179;

  let best = fgHex;
  let bestRatio = getContrastRatio(fgHex, bgHex);

  for (let step = 1; step <= 20; step++) {
    const l = goDarker
      ? Math.max(4, Math.round(initialL - step * 4))
      : Math.min(98, Math.round(initialL + step * 4));
    const candidate = hslToHex(h, Math.min(s, 38), l);
    const ratio = getContrastRatio(candidate, bgHex);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
    if (ratio >= minRatio) return candidate;
  }

  // Fallback to crisp neutral if hue cannot reach target
  const fallback = goDarker ? '#111827' : '#F8FAFC';
  return getContrastRatio(fallback, bgHex) > bestRatio ? fallback : best;
}

/**
 * Automatically adjusts foreground & primary contrast in ThemeTokens
 * so all core WCAG AA checks (>= 4.5:1) pass.
 */
export function autoFixContrast(tokens: ThemeTokens): ThemeTokens {
  let fixedText = adjustForegroundForContrast(tokens.text, tokens.surface, 4.5);
  if (getContrastRatio(fixedText, tokens.background) < 4.5) {
    fixedText = adjustForegroundForContrast(fixedText, tokens.background, 4.5);
  }

  const fixedMuted = adjustForegroundForContrast(tokens.mutedText, tokens.surface, 4.5);
  let fixedPrimary = tokens.primary;
  let fixedOnPrimary = getBestOnColor(fixedPrimary);

  // If even white/dark onPrimary fails 4.5:1, nudge primary lightness away from mid-tones
  if (getContrastRatio(fixedOnPrimary, fixedPrimary) < 4.5) {
    const { h, s, l } = hexToHsl(fixedPrimary);
    const targetDarker = l < 55;
    for (let step = 1; step <= 12; step++) {
      const nextL = targetDarker ? Math.max(22, l - step * 3) : Math.min(78, l + step * 3);
      const candidate = hslToHex(h, s, nextL);
      const onCandidate = getBestOnColor(candidate);
      if (getContrastRatio(onCandidate, candidate) >= 4.5) {
        fixedPrimary = candidate;
        fixedOnPrimary = onCandidate;
        break;
      }
    }
  }

  return {
    ...tokens,
    text: fixedText,
    mutedText: fixedMuted,
    primary: fixedPrimary,
    onPrimary: fixedOnPrimary,
  };
}

export function getWcagIssuesCount(tokens: ThemeTokens): number {
  const pairs: [string, string][] = [
    [tokens.text, tokens.surface],
    [tokens.text, tokens.background],
    [tokens.onPrimary, tokens.primary],
    [tokens.mutedText, tokens.surface],
  ];
  return pairs.filter(([fg, bg]) => getContrastRatio(fg, bg) < 4.5).length;
}

const CSS_VAR_TO_TOKEN: Record<string, keyof ThemeTokens> = {
  '--color-bg': 'background',
  '--color-background': 'background',
  '--color-surface': 'surface',
  '--color-surface-alt': 'surfaceAlt',
  '--color-border': 'border',
  '--color-text': 'text',
  '--color-text-muted': 'mutedText',
  '--color-muted': 'mutedText',
  '--color-primary': 'primary',
  '--color-on-primary': 'onPrimary',
  '--color-accent': 'accent',
  '--color-success': 'success',
  '--color-warning': 'warning',
  '--color-danger': 'danger',
};

function sanitizeTokenMap(obj: Record<string, unknown>): Partial<ThemeTokens> {
  const result: Partial<ThemeTokens> = {};
  for (const key of THEME_TOKEN_KEYS) {
    const val = obj[key];
    if (typeof val === 'string' && /^#?[0-9a-fA-F]{3,6}$/.test(val.trim())) {
      result[key] = normalizeHex(val);
    }
  }
  return result;
}

function isThemeTokenKey(key: string): key is keyof ThemeTokens {
  return THEME_TOKEN_KEYS.some((k) => k === key);
}

/**
 * Parses JSON, CSS variables, or Tailwind config snippets into theme tokens.
 */
export function parseImportedTokens(input: string): {
  name?: string;
  light?: Partial<ThemeTokens>;
  dark?: Partial<ThemeTokens>;
} | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // 1. Try JSON
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (isRecord(parsed)) {
      const name = typeof parsed.name === 'string' ? parsed.name : undefined;
      if (isRecord(parsed.light)) {
        const light = sanitizeTokenMap(parsed.light);
        const dark = isRecord(parsed.dark) ? sanitizeTokenMap(parsed.dark) : undefined;
        if (Object.keys(light).length > 0) return { name, light, dark };
      }
      const flat = sanitizeTokenMap(parsed);
      if (Object.keys(flat).length > 0) return { name, light: flat };
    }
  } catch {
    // Not JSON, continue to CSS / Tailwind parsing
  }

  // 2. Try CSS variables (--color-primary: #FF3B7F;)
  const cssTokens: Partial<ThemeTokens> = {};
  const cssRegex = /(--color-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{3,6})/gi;
  let match: RegExpExecArray | null;
  while ((match = cssRegex.exec(trimmed)) !== null) {
    const tokenKey = CSS_VAR_TO_TOKEN[match[1].toLowerCase()];
    if (tokenKey) {
      cssTokens[tokenKey] = normalizeHex(match[2]);
    }
  }
  if (Object.keys(cssTokens).length > 0) {
    return { light: cssTokens };
  }

  // 3. Try Tailwind key: '#HEX' pairs
  const twTokens: Partial<ThemeTokens> = {};
  const twRegex = /\b(background|surface|surfaceAlt|border|text|mutedText|primary|onPrimary|accent|success|warning|danger)\b\s*:\s*['"](#[0-9a-fA-F]{3,6})['"]/g;
  while ((match = twRegex.exec(trimmed)) !== null) {
    const key = match[1];
    if (isThemeTokenKey(key)) {
      twTokens[key] = normalizeHex(match[2]);
    }
  }
  if (Object.keys(twTokens).length > 0) {
    return { light: twTokens };
  }

  return null;
}

export function encodePaletteToUrlParam(palette: PaletteItem): string {
  const compact = {
    i: palette.id,
    n: palette.name,
    d: palette.description,
    a: palette.author,
    ah: palette.authorHandle,
    h: palette.harmony ?? 'analogous',
    dist: palette.distribution ?? '60-30-10',
    tm: palette.tokenMode ?? 'auto',
    t: palette.tags,
    l: palette.light,
    dk: palette.dark,
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const MAX_URL_PARAM_LENGTH = 16384;

function normalizeThemeTokens(tokens: ThemeTokens): ThemeTokens {
  return {
    background: normalizeHex(tokens.background),
    surface: normalizeHex(tokens.surface),
    surfaceAlt: normalizeHex(tokens.surfaceAlt),
    border: normalizeHex(tokens.border),
    text: normalizeHex(tokens.text),
    mutedText: normalizeHex(tokens.mutedText),
    primary: normalizeHex(tokens.primary),
    onPrimary: normalizeHex(tokens.onPrimary),
    accent: normalizeHex(tokens.accent),
    success: normalizeHex(tokens.success),
    warning: normalizeHex(tokens.warning),
    danger: normalizeHex(tokens.danger),
  };
}

export function decodePaletteFromUrlParam(encoded: string): PaletteItem | null {
  if (!encoded || encoded.length > MAX_URL_PARAM_LENGTH) return null;
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const binary = atob(base64 + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data: unknown = JSON.parse(json);
    if (!isRecord(data)) return null;

    if (
      typeof data.n !== 'string' ||
      !data.n.trim() ||
      !isValidThemeTokens(data.l) ||
      !isValidThemeTokens(data.dk)
    ) {
      return null;
    }

    const tags = Array.isArray(data.t)
      ? data.t.filter((tag): tag is string => typeof tag === 'string')
      : [];

    const rawHarmony = data.h;
    let harmony: ColorHarmony;
    let distribution: ColorDistribution = isValidColorDistribution(data.dist)
      ? data.dist
      : '60-30-10';

    if (rawHarmony === '60-30-10') {
      harmony = 'analogous';
      distribution = '60-30-10';
    } else if (isValidColorHarmony(rawHarmony)) {
      harmony = rawHarmony;
    } else {
      harmony = 'analogous';
    }

    const tokenMode: TokenMode = isValidTokenMode(data.tm)
      ? data.tm
      : harmony === 'custom'
        ? 'custom'
        : 'auto';

    return {
      id: typeof data.i === 'string' && data.i.trim() ? data.i : createId('shared'),
      name: data.n,
      description:
        typeof data.d === 'string' && data.d.trim()
          ? data.d
          : 'Shared Lolipop palette.',
      author:
        typeof data.a === 'string' && data.a.trim() ? data.a : 'Shared Creator',
      authorHandle:
        typeof data.ah === 'string' && data.ah.trim() ? data.ah : '@shared',
      badge: 'Shared',
      harmony,
      distribution,
      tokenMode,
      tags,
      light: normalizeThemeTokens(data.l),
      dark: normalizeThemeTokens(data.dk),
      likes: 1,
      likedByMe: false,
      bookmarkedByMe: false,
      comments: [],
      createdAt: new Date().toISOString(),
      isPublished: false,
      isOwned: false,
    };
  } catch (err) {
    console.warn('[Lolipop] Failed to decode shared palette URL parameter:', err);
    return null;
  }
}
