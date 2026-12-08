import React, { memo, useState } from 'react';
import {
  Bookmark,
  Check,
  Eye,
  FolderPlus,
  Heart,
  MessageCircle,
  Pencil,
  Share2,
} from 'lucide-react';
import type { PaletteItem, PreviewMode, ThemeMode } from '../types/palette';
import { UI_TIMINGS } from '../config/appConfig';
import { useTransientValue } from '../hooks/useTransientValue';
import {
  extractCoreColorsFromTokens,
  getDistributionLabel,
  getHarmonyLabel,
  getSwatchList,
} from '../utils/color';
import { MiniUiPreview } from './MiniUiPreview';

interface PaletteCardProps {
  palette: PaletteItem;
  previewMode: PreviewMode;
  onInspect: (palette: PaletteItem, themeMode: ThemeMode) => void;
  onEdit: (palette: PaletteItem) => void;
  onToggleLike: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onAddToCollection: (palette: PaletteItem) => void;
  onShare: (palette: PaletteItem) => void;
  onCopyHex: (hex: string) => void;
}

export const PaletteCard: React.FC<PaletteCardProps> = memo(({
  palette,
  previewMode,
  onInspect,
  onEdit,
  onToggleLike,
  onToggleBookmark,
  onAddToCollection,
  onShare,
  onCopyHex,
}) => {
  const [cardTheme, setCardTheme] = useState<ThemeMode>('light');
  const [copiedHex, triggerCopiedHex] = useTransientValue<string>(UI_TIMINGS.copyFeedbackMs);

  const activeTokens = cardTheme === 'light' ? palette.light : palette.dark;
  const swatches =
    palette.harmony && palette.harmony !== 'custom'
      ? extractCoreColorsFromTokens(palette.harmony, activeTokens)
      : getSwatchList(activeTokens);

  const handleSwatchClick = (e: React.MouseEvent, hex: string) => {
    e.stopPropagation();
    onCopyHex(hex);
    triggerCopiedHex(hex);
  };

  return (
    <article className="group flex flex-col rounded-2xl border border-[#E5E0EF] bg-white shadow-[0_2px_12px_rgba(24,21,35,0.04)] hover:shadow-[0_10px_28px_rgba(24,21,35,0.08)] hover:border-[#D3CAE6] transition-all duration-200 overflow-hidden">
      {/* Live Miniature UI Preview */}
      <div
        className="border-b border-[#ECE8F4] cursor-pointer"
        onClick={() => onInspect(palette, cardTheme)}
      >
        <MiniUiPreview
          palette={palette}
          previewMode={previewMode}
          themeMode={cardTheme}
          onToggleTheme={setCardTheme}
          size="card"
        />
      </div>

      {/* Card Metadata & Actions */}
      <div className="flex flex-col flex-1 p-4">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onInspect(palette, cardTheme)}
              className="text-left font-display font-bold text-[15px] text-[#181523] hover:text-[#C81E5D] transition-colors truncate block w-full cursor-pointer"
            >
              {palette.name}
            </button>
            <div className="text-[11px] text-[#5C5470] font-medium">
              by {palette.author}{' '}
              <span className="text-[#645E75]">{palette.authorHandle}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
            {!palette.isPublished && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-800">
                Draft
              </span>
            )}
            {palette.harmony ? (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F4F1FA] text-[#5C5470]">
                {getHarmonyLabel(palette.harmony)}
              </span>
            ) : palette.badge ? (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F4F1FA] text-[#5C5470]">
                {palette.badge}
              </span>
            ) : null}
            {palette.distribution && (
              <span
                className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#FAF9FC] border border-[#E7E3F0] text-[#5C5470]"
                title="Color Distribution Ratio"
              >
                {getDistributionLabel(palette.distribution)}
              </span>
            )}
          </div>
        </div>

        <p className="text-xs text-[#5C5470] leading-relaxed line-clamp-2 mb-3">
          {palette.description}
        </p>

        {/* Swatch Row */}
        <div className="flex items-center justify-between gap-2 py-2.5 border-y border-[#F1EDF7] mb-3">
          <span className="text-[10px] font-bold tracking-wider uppercase text-[#5C5470]">
            Palette
          </span>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {swatches.map((hex, idx) => (
              <button
                key={`${hex}-${idx}`}
                type="button"
                onClick={(e) => handleSwatchClick(e, hex)}
                title={`Copy ${hex}`}
                aria-label={`Copy color ${hex}`}
                className="relative w-4 h-4 rounded-full border border-black/12 hover:scale-125 transition-transform cursor-pointer focus-visible:scale-125"
                style={{ backgroundColor: hex }}
              >
                {copiedHex === hex && (
                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#181523] text-white text-[9px] font-mono whitespace-nowrap flex items-center gap-0.5 shadow">
                    <Check className="w-2.5 h-2.5" aria-hidden="true" />
                    {hex}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-auto flex items-center justify-between gap-2">
          {/* Social engagement */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleLike(palette.id)}
              aria-label={palette.likedByMe ? `Unlike ${palette.name}` : `Like ${palette.name}`}
              aria-pressed={!!palette.likedByMe}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                palette.likedByMe
                  ? 'bg-[#D91B5C]/10 text-[#C81E5D]'
                  : 'text-[#5C5470] hover:bg-[#F5F2FA] hover:text-[#181523]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${palette.likedByMe ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span className="tabular-nums">{palette.likes}</span>
            </button>

            <button
              type="button"
              onClick={() => onInspect(palette, cardTheme)}
              aria-label={`View ${palette.comments.length} comments on ${palette.name}`}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-[#645E75] hover:bg-[#F5F2FA] hover:text-[#181523] transition-colors cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">{palette.comments.length}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(palette.id)}
              aria-label={
                palette.bookmarkedByMe
                  ? `Remove ${palette.name} from bookmarks`
                  : `Bookmark ${palette.name}`
              }
              aria-pressed={!!palette.bookmarkedByMe}
              className={`inline-flex items-center justify-center p-1.5 rounded-lg transition-colors cursor-pointer ${
                palette.bookmarkedByMe
                  ? 'bg-amber-500/15 text-amber-800'
                  : 'text-[#5C5470] hover:bg-[#F5F2FA] hover:text-[#181523]'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${palette.bookmarkedByMe ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Utility actions */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onInspect(palette, cardTheme)}
              title="Live Preview & Audit"
              aria-label={`Inspect ${palette.name}`}
              className="p-1.5 rounded-lg border border-[#E7E3F0] bg-[#FAF9FC] text-[#4C465C] hover:bg-[#F0ECF8] hover:text-[#181523] transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onAddToCollection(palette)}
              title="Save to Collection"
              aria-label={`Save ${palette.name} to collection`}
              className="p-1.5 rounded-lg border border-[#E7E3F0] bg-[#FAF9FC] text-[#4C465C] hover:bg-[#F0ECF8] hover:text-[#181523] transition-colors cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onEdit(palette)}
              title={palette.isOwned ? 'Edit Palette' : 'Remix in Studio'}
              aria-label={palette.isOwned ? `Edit ${palette.name}` : `Remix ${palette.name}`}
              className="p-1.5 rounded-lg border border-[#E7E3F0] bg-[#FAF9FC] text-[#4C465C] hover:bg-[#F0ECF8] hover:text-[#181523] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onShare(palette)}
              title="Share Palette"
              aria-label={`Share ${palette.name}`}
              className="p-1.5 rounded-lg border border-[#E7E3F0] bg-[#FAF9FC] text-[#4C465C] hover:bg-[#F0ECF8] hover:text-[#181523] transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});
