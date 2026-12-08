import type {
  ColorDistribution,
  ColorHarmony,
  PaletteCollection,
  PaletteComment,
  PaletteItem,
  ThemeTokens,
  TokenMode,
} from '../types/palette';

export const THEME_TOKEN_KEYS: readonly (keyof ThemeTokens)[] = [
  'background',
  'surface',
  'surfaceAlt',
  'border',
  'text',
  'mutedText',
  'primary',
  'onPrimary',
  'accent',
  'success',
  'warning',
  'danger',
];

const VALID_HARMONIES: readonly ColorHarmony[] = [
  'monochromatic',
  'analogous',
  'complementary',
  'triadic',
  'tetradic',
  'custom',
];

const VALID_DISTRIBUTIONS: readonly ColorDistribution[] = [
  '60-30-10',
  '70-20-10',
  '80-15-5',
];

const VALID_TOKEN_MODES: readonly TokenMode[] = ['auto', 'custom'];

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_REGEX.test(value.trim());
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidColorHarmony(value: unknown): value is ColorHarmony {
  return typeof value === 'string' && VALID_HARMONIES.some((h) => h === value);
}

export function isValidColorDistribution(value: unknown): value is ColorDistribution {
  return typeof value === 'string' && VALID_DISTRIBUTIONS.some((d) => d === value);
}

export function isValidTokenMode(value: unknown): value is TokenMode {
  return typeof value === 'string' && VALID_TOKEN_MODES.some((m) => m === value);
}

/**
 * Migrates legacy palette data (e.g. harmony: '60-30-10') to the separated
 * three-axis model (harmony + distribution + tokenMode).
 */
export function migratePaletteItem(item: PaletteItem): PaletteItem {
  const rawHarmony: unknown = item.harmony;
  let harmony: ColorHarmony;
  let distribution: ColorDistribution = isValidColorDistribution(item.distribution)
    ? item.distribution
    : '60-30-10';

  if (rawHarmony === '60-30-10') {
    harmony = 'analogous';
    distribution = '60-30-10';
  } else if (isValidColorHarmony(rawHarmony)) {
    harmony = rawHarmony;
  } else {
    harmony = 'analogous';
  }

  const tokenMode: TokenMode = isValidTokenMode(item.tokenMode)
    ? item.tokenMode
    : harmony === 'custom'
      ? 'custom'
      : 'auto';

  return {
    ...item,
    harmony,
    distribution,
    tokenMode,
  };
}

export function isValidThemeTokens(value: unknown): value is ThemeTokens {
  if (!isRecord(value)) return false;
  return THEME_TOKEN_KEYS.every((key) => isValidHexColor(value[key]));
}

function isValidComment(value: unknown): value is PaletteComment {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.author === 'string' &&
    typeof value.handle === 'string' &&
    typeof value.text === 'string' &&
    typeof value.createdAt === 'string'
  );
}

export function isValidPaletteItem(value: unknown): value is PaletteItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.author === 'string' &&
    typeof value.authorHandle === 'string' &&
    Array.isArray(value.tags) &&
    value.tags.every((t) => typeof t === 'string') &&
    isValidThemeTokens(value.light) &&
    isValidThemeTokens(value.dark) &&
    typeof value.likes === 'number' &&
    Number.isFinite(value.likes) &&
    Array.isArray(value.comments) &&
    value.comments.every(isValidComment) &&
    typeof value.createdAt === 'string' &&
    typeof value.isPublished === 'boolean'
  );
}

export function isValidPaletteCollection(value: unknown): value is PaletteCollection {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    isValidHexColor(value.accentColor) &&
    Array.isArray(value.paletteIds) &&
    value.paletteIds.every((id) => typeof id === 'string') &&
    typeof value.createdAt === 'string'
  );
}

export function parseStoredList<T>(
  raw: string | null,
  guard: (item: unknown) => item is T,
  fallback: T[],
  label: string
): T[] {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      console.warn(`[Lolipop] Ignoring invalid ${label} data in storage (expected array).`);
      return fallback;
    }
    const validItems = parsed.filter(guard);
    if (validItems.length === 0 && parsed.length > 0) {
      console.warn(`[Lolipop] All stored ${label} entries failed validation; falling back to defaults.`);
      return fallback;
    }
    return validItems;
  } catch (err) {
    console.warn(`[Lolipop] Failed to parse stored ${label}:`, err);
    return fallback;
  }
}

export function safeTimestamp(isoOrDate: string): number {
  const ms = Date.parse(isoOrDate);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Formats an ISO timestamp into a concise relative string (e.g. "Just now", "5m ago"),
 * while passing through pre-formatted relative strings from seed data.
 */
export function formatRelativeTime(isoOrRelative: string): string {
  const parsed = Date.parse(isoOrRelative);
  if (Number.isNaN(parsed)) return isoOrRelative;

  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(parsed).toLocaleDateString();
}
