import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Dices,
  LayoutDashboard,
  Globe,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  Wand2,
  X,
  Send,
  Save,
} from 'lucide-react';
import type {
  ColorHarmony,
  PaletteItem,
  PreviewMode,
  ThemeMode,
  ThemeTokens,
} from '../types/palette';
import {
  autoFixContrast,
  COLOR_HARMONIES,
  deriveDarkFromLight,
  deriveTokensFromCoreColors,
  extractCoreColorsFromTokens,
  generatePaletteByHarmony,
  getBestOnColor,
  getCoreRolesForHarmony,
  getHarmonyPolicySummary,
  hexToHsl,
  normalizeHex,
  parseImportedTokens,
} from '../utils/color';
import { CURRENT_USER, createId } from '../config/appConfig';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { MiniUiPreview } from './MiniUiPreview';
import { WcagAuditPanel } from './WcagAuditPanel';

interface PaletteStudioModalProps {
  isOpen: boolean;
  initialPalette: PaletteItem | null; // null = create new, non-null = edit or remix
  onClose: () => void;
  onSave: (palette: PaletteItem, publish: boolean) => void;
  onDelete?: (id: string) => void;
}

const TOKEN_FIELDS: { key: keyof ThemeTokens; label: string }[] = [
  { key: 'primary', label: 'Primary' },
  { key: 'onPrimary', label: 'On Primary' },
  { key: 'accent', label: 'Accent' },
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Surface' },
  { key: 'surfaceAlt', label: 'Surface Alt' },
  { key: 'border', label: 'Border' },
  { key: 'text', label: 'Text Ink' },
  { key: 'mutedText', label: 'Muted Text' },
  { key: 'success', label: 'Success' },
  { key: 'warning', label: 'Warning' },
  { key: 'danger', label: 'Danger' },
];

export const PaletteStudioModal: React.FC<PaletteStudioModalProps> = ({
  isOpen,
  initialPalette,
  onClose,
  onSave,
  onDelete,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalAccessibility(isOpen, onClose, dialogRef);

  const [initialGenerated] = useState(() => generatePaletteByHarmony('60-30-10'));
  const [draftMeta] = useState(() => ({
    id:
      initialPalette && initialPalette.isOwned
        ? initialPalette.id
        : createId('pal'),
    createdAt:
      initialPalette && initialPalette.isOwned
        ? initialPalette.createdAt
        : new Date().toISOString(),
  }));

  const [name, setName] = useState(() => {
    if (!initialPalette) return 'Cotton Candy Cloud';
    return initialPalette.isOwned ? initialPalette.name : `${initialPalette.name} Remix`;
  });
  const [description, setDescription] = useState(() =>
    initialPalette
      ? initialPalette.description
      : 'A fresh, high-contrast UI palette crafted in Lolipop Studio for modern web apps.'
  );
  const [tagsText, setTagsText] = useState(() =>
    initialPalette ? initialPalette.tags.join(', ') : 'Candy, SaaS, Modern'
  );
  const [harmony, setHarmony] = useState<ColorHarmony>(
    () => initialPalette?.harmony ?? '60-30-10'
  );
  const [coreColors, setCoreColors] = useState<string[]>(() => {
    const h = initialPalette?.harmony ?? '60-30-10';
    if (initialPalette?.coreColors?.length) return initialPalette.coreColors;
    return extractCoreColorsFromTokens(
      h,
      initialPalette ? initialPalette.light : initialGenerated.light
    );
  });
  const [showAdvancedTokens, setShowAdvancedTokens] = useState(
    () => (initialPalette?.harmony ?? '60-30-10') === 'custom'
  );
  const [light, setLight] = useState<ThemeTokens>(() =>
    initialPalette ? { ...initialPalette.light } : initialGenerated.light
  );
  const [dark, setDark] = useState<ThemeTokens>(() =>
    initialPalette ? { ...initialPalette.dark } : initialGenerated.dark
  );
  const [previewMode, setPreviewMode] = useState<PreviewMode>('dashboard');
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!isOpen) return null;

  const activeTokens = themeMode === 'light' ? light : dark;
  const currentHarmonyMeta = COLOR_HARMONIES.find((h) => h.id === harmony);
  const coreRoles = getCoreRolesForHarmony(harmony);

  const updateToken = (key: keyof ThemeTokens, value: string) => {
    const normalized = value.startsWith('#') && value.length === 7 ? value.toUpperCase() : value;
    if (themeMode === 'light') {
      setLight((prev) => {
        const next = { ...prev, [key]: normalized };
        if (key === 'primary' && /^#[0-9A-Fa-f]{6}$/.test(normalized)) {
          next.onPrimary = getBestOnColor(normalized);
        }
        return next;
      });
    } else {
      setDark((prev) => {
        const next = { ...prev, [key]: normalized };
        if (key === 'primary' && /^#[0-9A-Fa-f]{6}$/.test(normalized)) {
          next.onPrimary = getBestOnColor(normalized);
        }
        return next;
      });
    }
  };

  const handleRandomize = () => {
    const fresh = generatePaletteByHarmony(harmony);
    setLight(fresh.light);
    setDark(fresh.dark);
    setCoreColors(extractCoreColorsFromTokens(harmony, fresh.light));
  };

  const handleSelectHarmony = (nextHarmony: ColorHarmony) => {
    setHarmony(nextHarmony);
    if (nextHarmony === 'custom') {
      setShowAdvancedTokens(true);
      setCoreColors([]);
      return;
    }
    setShowAdvancedTokens(false);
    const currentHue = hexToHsl(light.primary).h;
    const regenerated = generatePaletteByHarmony(nextHarmony, currentHue);
    setLight(regenerated.light);
    setDark(regenerated.dark);
    setCoreColors(extractCoreColorsFromTokens(nextHarmony, regenerated.light));
  };

  const handleCoreColorChange = (index: number, value: string) => {
    const normalized = value.startsWith('#') && value.length === 7 ? value.toUpperCase() : value;
    const nextCores = coreColors.map((c, i) => (i === index ? normalized : c));
    setCoreColors(nextCores);
    if (/^#[0-9A-Fa-f]{6}$/.test(normalized)) {
      const derived = deriveTokensFromCoreColors(harmony, nextCores);
      setLight(derived.light);
      setDark(derived.dark);
    }
  };

  const handleSyncDark = () => {
    setDark(deriveDarkFromLight(light, harmony));
    setThemeMode('dark');
  };

  const handleAutoFixContrast = () => {
    if (themeMode === 'light') {
      setLight((prev) => autoFixContrast(prev));
    } else {
      setDark((prev) => autoFixContrast(prev));
    }
  };

  const handleReset = () => {
    if (initialPalette) {
      const isRemix = !initialPalette.isOwned;
      const h = initialPalette.harmony ?? '60-30-10';
      setName(isRemix ? `${initialPalette.name} Remix` : initialPalette.name);
      setDescription(initialPalette.description);
      setTagsText(initialPalette.tags.join(', '));
      setHarmony(h);
      setCoreColors(
        initialPalette.coreColors?.length
          ? initialPalette.coreColors
          : extractCoreColorsFromTokens(h, initialPalette.light)
      );
      setShowAdvancedTokens(h === 'custom');
      setLight({ ...initialPalette.light });
      setDark({ ...initialPalette.dark });
    } else {
      setName('Cotton Candy Cloud');
      setDescription(
        'A fresh, high-contrast UI palette crafted in Lolipop Studio for modern web apps.'
      );
      setTagsText('Candy, SaaS, Modern');
      setHarmony('60-30-10');
      setCoreColors(extractCoreColorsFromTokens('60-30-10', initialGenerated.light));
      setShowAdvancedTokens(false);
      setLight(initialGenerated.light);
      setDark(initialGenerated.dark);
    }
  };

  const handleApplyImport = () => {
    const parsed = parseImportedTokens(importText);
    if (!parsed || !parsed.light) {
      setImportError('Could not detect valid CSS variables, JSON tokens, or Tailwind colors.');
      return;
    }
    setImportError(null);
    const mergedLight: ThemeTokens = { ...light, ...parsed.light };
    if (parsed.light.primary && !parsed.light.onPrimary) {
      mergedLight.onPrimary = getBestOnColor(mergedLight.primary);
    }
    setLight(mergedLight);
    if (parsed.dark) {
      setDark({ ...dark, ...parsed.dark });
    } else {
      setDark(deriveDarkFromLight(mergedLight, 'custom'));
    }
    if (parsed.name) setName(parsed.name);
    setHarmony('custom');
    setShowAdvancedTokens(true);
    setCoreColors([]);
    setShowImport(false);
    setImportText('');
  };

  const sanitizeTokens = (t: ThemeTokens): ThemeTokens => ({
    background: normalizeHex(t.background),
    surface: normalizeHex(t.surface),
    surfaceAlt: normalizeHex(t.surfaceAlt),
    border: normalizeHex(t.border),
    text: normalizeHex(t.text),
    mutedText: normalizeHex(t.mutedText),
    primary: normalizeHex(t.primary),
    onPrimary: normalizeHex(t.onPrimary),
    accent: normalizeHex(t.accent),
    success: normalizeHex(t.success),
    warning: normalizeHex(t.warning),
    danger: normalizeHex(t.danger),
  });

  const draftPalette: PaletteItem = {
    id: draftMeta.id,
    name: name.trim() || 'Untitled Palette',
    description: description.trim() || 'Custom palette created in Lolipop Studio.',
    author: CURRENT_USER.name,
    authorHandle: CURRENT_USER.handle,
    badge: 'Studio',
    harmony,
    coreColors: coreColors.length > 0 ? coreColors.map((c) => normalizeHex(c)) : undefined,
    tags: tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 4),
    light,
    dark,
    likes: initialPalette && initialPalette.isOwned ? initialPalette.likes : 1,
    likedByMe: initialPalette && initialPalette.isOwned ? initialPalette.likedByMe : true,
    bookmarkedByMe:
      initialPalette && initialPalette.isOwned ? initialPalette.bookmarkedByMe : false,
    comments: initialPalette && initialPalette.isOwned ? initialPalette.comments : [],
    createdAt: draftMeta.createdAt,
    isPublished: true,
    isOwned: true,
    sampleDomain: initialPalette?.sampleDomain,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181523]/55 backdrop-blur-sm p-2.5 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-6xl rounded-3xl border border-[#E5E0EF] bg-[#FAF9FC] shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-white border-b border-[#E5E0EF]">
          <div>
            <h2 id="studio-title" className="font-display text-lg sm:text-xl font-bold text-[#181523]">
              Lolipop Studio
            </h2>
            <p className="text-xs text-[#645E75]">
              Design tokens in real time with live UI previews and WCAG contrast verification.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio"
            className="p-2 rounded-xl border border-[#E5E0EF] text-[#645E75] hover:text-[#181523] hover:bg-[#F5F2FA] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 max-h-[80vh] overflow-y-auto">
          {/* Left: Live UI Preview + WCAG Audit */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center rounded-xl bg-white border border-[#E5E0EF] p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('dashboard')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    previewMode === 'dashboard'
                      ? 'bg-[#181523] text-white'
                      : 'text-[#645E75] hover:text-[#181523]'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('landing')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    previewMode === 'landing'
                      ? 'bg-[#181523] text-white'
                      : 'text-[#645E75] hover:text-[#181523]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  Landing Page
                </button>
              </div>

              <div className="inline-flex items-center rounded-xl bg-white border border-[#E5E0EF] p-1">
                <button
                  type="button"
                  onClick={() => setThemeMode('light')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    themeMode === 'light'
                      ? 'bg-[#D91B5C] text-white'
                      : 'text-[#5C5470] hover:text-[#181523]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  Editing Light
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode('dark')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    themeMode === 'dark'
                      ? 'bg-[#181523] text-white'
                      : 'text-[#645E75] hover:text-[#181523]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  Editing Dark
                </button>
              </div>
            </div>

            <MiniUiPreview
              palette={draftPalette}
              previewMode={previewMode}
              themeMode={themeMode}
              onToggleTheme={setThemeMode}
              size="expanded"
            />

            <WcagAuditPanel
              tokens={activeTokens}
              themeMode={themeMode}
              onAutoFix={handleAutoFixContrast}
            />
          </div>

          {/* Right: Metadata & Token Pickers */}
          <div className="lg:col-span-5 flex flex-col gap-4 rounded-2xl border border-[#E5E0EF] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#181523]">
                Palette Details &amp; Tokens
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleRandomize}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E0EF] bg-[#FAF9FC] text-xs font-semibold text-[#181523] hover:bg-[#F1ECF9] cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5 text-[#FF3B7F]" aria-hidden="true" />
                  Randomize
                </button>
                <button
                  type="button"
                  onClick={handleSyncDark}
                  title="Auto-generate dark mode from light tokens"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E0EF] bg-[#FAF9FC] text-xs font-semibold text-[#181523] hover:bg-[#F1ECF9] cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5 text-violet-600" aria-hidden="true" />
                  Auto Dark
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowImport((v) => !v);
                    setImportError(null);
                  }}
                  title="Import JSON, CSS variables, or Tailwind config"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E0EF] bg-[#FAF9FC] text-xs font-semibold text-[#181523] hover:bg-[#F1ECF9] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  Import
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset changes"
                  aria-label="Reset changes"
                  className="p-1.5 rounded-lg border border-[#E5E0EF] bg-[#FAF9FC] text-[#645E75] hover:text-[#181523] hover:bg-[#F1ECF9] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {showImport && (
              <div className="rounded-xl border border-[#E2DCEB] bg-[#FAF9FC] p-3 space-y-2">
                <label htmlFor="import-tokens" className="block text-[11px] font-semibold text-[#181523]">
                  Paste CSS Variables, JSON Tokens, or Tailwind Colors
                </label>
                <textarea
                  id="import-tokens"
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={`--color-primary: #FF3B7F;\n--color-bg: #FAF9FC;`}
                  className="w-full px-2.5 py-2 rounded-lg border border-[#DED8EC] bg-white font-mono text-[11px] text-[#181523]"
                />
                {importError && <p className="text-[11px] text-rose-600 font-medium">{importError}</p>}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImport(false)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#645E75] hover:bg-[#EFEBF7] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyImport}
                    className="px-3 py-1 rounded-lg bg-[#181523] text-white text-xs font-semibold hover:bg-[#2B263D] cursor-pointer"
                  >
                    Apply Tokens
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label htmlFor="pal-name" className="block text-[11px] font-semibold text-[#4C465C] mb-1">
                  Palette Name
                </label>
                <input
                  id="pal-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DED8EC] bg-[#FAF9FC] text-sm text-[#181523]"
                />
              </div>

              <div>
                <label htmlFor="pal-desc" className="block text-[11px] font-semibold text-[#4C465C] mb-1">
                  Description
                </label>
                <textarea
                  id="pal-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DED8EC] bg-[#FAF9FC] text-xs text-[#181523] resize-none"
                />
              </div>

              <div>
                <label htmlFor="pal-tags" className="block text-[11px] font-semibold text-[#4C465C] mb-1">
                  Tags (comma separated)
                </label>
                <input
                  id="pal-tags"
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DED8EC] bg-[#FAF9FC] text-xs text-[#181523]"
                />
              </div>
            </div>

            <div className="border-t border-[#F0ECF8] pt-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C5470]">
                  Color Harmony Rule
                </span>
                <span className="text-[10px] font-medium text-[#5C5470]">
                  {currentHarmonyMeta?.shortLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-2">
                {COLOR_HARMONIES.map((rule) => (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => handleSelectHarmony(rule.id)}
                    title={rule.description}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      harmony === rule.id
                        ? 'bg-[#181523] text-white border-[#181523]'
                        : 'bg-[#FAF9FC] text-[#4C465C] border-[#E7E3F0] hover:bg-[#F0ECF8]'
                    }`}
                  >
                    {rule.shortLabel}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#5C5470] leading-snug">
                {currentHarmonyMeta?.description}
              </p>
              <p className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-[#FAF9FC] border border-[#ECE8F4] text-[10px] font-medium text-[#4C465C]">
                {getHarmonyPolicySummary(harmony)}
              </p>
            </div>

            {/* Core Rule-Based Colors (e.g. 3 colors for 60-30-10, 1 for Mono, 2 for Comp, etc.) */}
            {harmony !== 'custom' && (
              <div className="border-t border-[#F0ECF8] pt-3">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C5470]">
                    Core Rule Colors ({coreRoles.length})
                  </span>
                  <span className="text-[10px] font-medium text-[#5C5470]">
                    Auto-derives UI &amp; Dark mode
                  </span>
                </div>

                {/* Proportional bar preview for 60-30-10 */}
                {harmony === '60-30-10' && coreColors.length === 3 && (
                  <div className="flex h-3 w-full rounded-full overflow-hidden border border-black/10 mb-3">
                    <div
                      style={{ width: '60%', backgroundColor: coreColors[0] }}
                      title={`60% Dominant: ${coreColors[0]}`}
                    />
                    <div
                      style={{ width: '30%', backgroundColor: coreColors[1] }}
                      title={`30% Secondary: ${coreColors[1]}`}
                    />
                    <div
                      style={{ width: '10%', backgroundColor: coreColors[2] }}
                      title={`10% Accent: ${coreColors[2]}`}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  {coreRoles.map((role, idx) => {
                    const val = coreColors[idx] ?? '#000000';
                    const safeHex = /^#[0-9A-Fa-f]{6}$/.test(val) ? val : normalizeHex(val);
                    return (
                      <div
                        key={role.label}
                        className="flex items-center gap-3 rounded-xl border border-[#ECE8F4] bg-[#FAF9FC] px-3 py-2"
                      >
                        <input
                          type="color"
                          aria-label={`${role.label} color picker`}
                          value={safeHex}
                          onChange={(e) => handleCoreColorChange(idx, e.target.value)}
                          className="w-8 h-8 rounded-lg border border-black/10 cursor-pointer bg-transparent p-0 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-[#181523]">
                              {role.label}
                            </span>
                            {role.ratio && (
                              <span className="px-1.5 py-0.5 rounded bg-[#181523]/8 text-[10px] font-bold text-[#181523]">
                                {role.ratio}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#645E75]">{role.hint}</div>
                        </div>
                        <input
                          type="text"
                          aria-label={`${role.label} hex value`}
                          value={val}
                          onChange={(e) => handleCoreColorChange(idx, e.target.value)}
                          className="w-20 text-right font-mono text-xs font-semibold text-[#181523] bg-white border border-[#E2DCEB] rounded-lg px-2 py-1"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Full 12 Semantic Tokens (shown directly for 'custom', or collapsible for rule-based modes) */}
            <div className="border-t border-[#F0ECF8] pt-3">
              {harmony !== 'custom' ? (
                <button
                  type="button"
                  onClick={() => setShowAdvancedTokens((v) => !v)}
                  className="w-full flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#645E75] hover:text-[#181523] cursor-pointer py-1"
                >
                  <span>
                    Fine-tune 12 UI Tokens ({themeMode === 'light' ? 'Light' : 'Dark'})
                  </span>
                  {showAdvancedTokens ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              ) : (
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A839C] mb-2.5">
                  {themeMode === 'light' ? 'Light Mode Tokens (12)' : 'Dark Mode Tokens (12)'}
                </div>
              )}

              {(harmony === 'custom' || showAdvancedTokens) && (
                <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                  {TOKEN_FIELDS.map(({ key, label }) => {
                    const val = activeTokens[key];
                    const safeHex = /^#[0-9A-Fa-f]{6}$/.test(val) ? val : normalizeHex(val);
                    return (
                      <div
                        key={key}
                        className="flex items-center gap-2 rounded-xl border border-[#ECE8F4] bg-[#FAF9FC] px-2.5 py-1.5"
                      >
                        <input
                          type="color"
                          aria-label={`${label} color picker`}
                          value={safeHex}
                          onChange={(e) => updateToken(key, e.target.value)}
                          className="w-6 h-6 rounded-md border border-black/10 cursor-pointer bg-transparent p-0 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-semibold text-[#645E75] truncate">
                            {label}
                          </div>
                          <input
                            type="text"
                            aria-label={`${label} hex value`}
                            value={val}
                            onChange={(e) => updateToken(key, e.target.value)}
                            className="w-full font-mono text-[11px] font-medium text-[#181523] bg-transparent focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-white border-t border-[#E5E0EF]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#645E75] hover:bg-[#F5F2FA] cursor-pointer"
            >
              Cancel
            </button>
            {initialPalette?.isOwned && onDelete && (
              confirmDelete ? (
                <button
                  type="button"
                  onClick={() => onDelete(initialPalette.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Confirm Delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete
                </button>
              )
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSave(
                  {
                    ...draftPalette,
                    light: sanitizeTokens(light),
                    dark: sanitizeTokens(dark),
                    isPublished: false,
                    badge: 'Draft',
                  },
                  false
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DED8EC] bg-white text-xs sm:text-sm font-semibold text-[#181523] hover:bg-[#FAF9FC] cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              Save Draft
            </button>
            <button
              type="button"
              onClick={() =>
                onSave(
                  {
                    ...draftPalette,
                    light: sanitizeTokens(light),
                    dark: sanitizeTokens(dark),
                    isPublished: true,
                    badge: 'Published',
                  },
                  true
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D91B5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#B8144B] transition-colors shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              Publish to Gallery
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
