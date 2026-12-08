export const STORAGE_KEYS = {
  palettes: 'lolipop_palettes_v1',
  collections: 'lolipop_collections_v1',
} as const;

export const CURRENT_USER = {
  name: 'You',
  handle: '@creator',
} as const;

export const COLLECTION_ACCENT_COLORS = [
  '#FF3B7F',
  '#0284C7',
  '#059669',
  '#7C3AED',
  '#EA580C',
] as const;

export const UI_TIMINGS = {
  toastDurationMs: 2400,
  copyFeedbackMs: 1400,
} as const;

/**
 * Generates a collision-resistant ID with a semantic prefix.
 */
export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
