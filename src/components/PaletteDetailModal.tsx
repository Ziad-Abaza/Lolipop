import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  FolderPlus,
  Globe,
  Heart,
  LayoutDashboard,
  MessageCircle,
  Pencil,
  Plus,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type { PaletteItem, PreviewMode, ThemeMode } from '../types/palette';
import { CURRENT_USER, UI_TIMINGS } from '../config/appConfig';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { useTransientValue } from '../hooks/useTransientValue';
import { formatRelativeTime } from '../utils/validation';
import {
  exportAsCss,
  exportAsJson,
  exportAsTailwind,
  getDistributionLabel,
  getDistributionPolicySummary,
  getHarmonyLabel,
  getHarmonyPolicySummary,
} from '../utils/color';
import { MiniUiPreview } from './MiniUiPreview';
import { WcagAuditPanel } from './WcagAuditPanel';

interface PaletteDetailModalProps {
  palette: PaletteItem | null;
  initialThemeMode: ThemeMode;
  initialPreviewMode: PreviewMode;
  isExternalShared?: boolean;
  onClose: () => void;
  onToggleLike: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onAddComment: (id: string, text: string) => void;
  onDeleteComment?: (paletteId: string, commentId: string) => void;
  onEdit: (palette: PaletteItem) => void;
  onDelete?: (id: string) => void;
  onSaveShared?: (palette: PaletteItem) => void;
  onAddToCollection: (palette: PaletteItem) => void;
  onShare: (palette: PaletteItem) => void;
  onCopyText: (text: string, label?: string) => void;
}

export const PaletteDetailModal: React.FC<PaletteDetailModalProps> = ({
  palette,
  initialThemeMode,
  initialPreviewMode,
  isExternalShared = false,
  onClose,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onDeleteComment,
  onEdit,
  onDelete,
  onSaveShared,
  onAddToCollection,
  onShare,
  onCopyText,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalAccessibility(!!palette, onClose, dialogRef);

  const [themeMode, setThemeMode] = useState<ThemeMode>(initialThemeMode);
  const [previewMode, setPreviewMode] = useState<PreviewMode>(initialPreviewMode);
  const [exportFormat, setExportFormat] = useState<'css' | 'tailwind' | 'json'>('css');
  const [commentText, setCommentText] = useState('');
  const [copiedCode, triggerCopiedCode] = useTransientValue<boolean>(UI_TIMINGS.copyFeedbackMs);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!palette) return null;

  const tokens = themeMode === 'light' ? palette.light : palette.dark;
  const exportCode =
    exportFormat === 'css'
      ? exportAsCss(palette)
      : exportFormat === 'tailwind'
        ? exportAsTailwind(palette)
        : exportAsJson(palette);

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(palette.id, commentText.trim());
    setCommentText('');
  };

  const handleCopyCode = () => {
    onCopyText(exportCode, exportFormat.toUpperCase());
    triggerCopiedCode(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181523]/55 backdrop-blur-sm p-2.5 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-5xl rounded-3xl border border-[#E5E0EF] bg-[#FAF9FC] shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-white border-b border-[#E5E0EF]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 id="detail-title" className="font-display text-xl font-bold text-[#181523]">
                {palette.name}
              </h2>
              {palette.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F4F1FA] text-[#5C5470]"
                >
                  #{tag}
                </span>
              ))}
            </div>
            <p className="text-xs text-[#645E75] mt-0.5">
              Created by <span className="font-semibold text-[#181523]">{palette.author}</span>{' '}
              ({palette.authorHandle})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isExternalShared && onSaveShared && (
              <button
                type="button"
                onClick={() => onSaveShared(palette)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D91B5C] text-white text-xs font-semibold hover:bg-[#B8144B] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Save to My Palettes
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleLike(palette.id)}
              aria-label={palette.likedByMe ? `Unlike ${palette.name}` : `Like ${palette.name}`}
              aria-pressed={!!palette.likedByMe}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                palette.likedByMe
                  ? 'border-[#D91B5C]/30 bg-[#D91B5C]/10 text-[#C81E5D]'
                  : 'border-[#E5E0EF] bg-white text-[#4C465C] hover:bg-[#FAF9FC]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${palette.likedByMe ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{palette.likes}</span>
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                palette.bookmarkedByMe
                  ? 'border-amber-500/30 bg-amber-500/12 text-amber-700'
                  : 'border-[#E5E0EF] bg-white text-[#4C465C] hover:bg-[#FAF9FC]'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${palette.bookmarkedByMe ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{palette.bookmarkedByMe ? 'Saved' : 'Bookmark'}</span>
            </button>

            <button
              type="button"
              onClick={() => onAddToCollection(palette)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E0EF] bg-white text-xs font-semibold text-[#4C465C] hover:bg-[#FAF9FC] cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Collect</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(palette);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E0EF] bg-white text-xs font-semibold text-[#181523] hover:bg-[#FAF9FC] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{palette.isOwned ? 'Edit' : 'Remix'}</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(palette)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181523] text-white text-xs font-semibold hover:bg-[#2C2740] cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>

            {palette.isOwned && onDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDelete(palette.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1.5 rounded-xl border border-[#E5E0EF] text-xs font-medium text-[#5C5470] hover:bg-[#FAF9FC] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label={`Delete ${palette.name}`}
                  title="Delete palette"
                  className="p-2 rounded-xl border border-[#E5E0EF] text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail modal"
              className="p-2 rounded-xl border border-[#E5E0EF] text-[#645E75] hover:text-[#181523] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Live Theme Preview & Accessibility Verification */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-[#5C5470]">
                    Live UI Preview &amp; Verification
                  </span>
                  {palette.harmony && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F4F1FA] text-[#5C5470]">
                      {getHarmonyLabel(palette.harmony)}
                    </span>
                  )}
                  {palette.distribution && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#FAF9FC] border border-[#E5E0EF] text-[#5C5470]">
                      {getDistributionLabel(palette.distribution)}
                    </span>
                  )}
                  {palette.tokenMode === 'custom' && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#181523]/8 text-[#181523]">
                      Custom Tokens
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#645E75] mt-0.5">
                  {getHarmonyPolicySummary(palette.harmony)}
                </p>
                {palette.distribution && (
                  <p className="text-[11px] text-[#645E75]">
                    Distribution: {getDistributionPolicySummary(palette.distribution)}
                  </p>
                )}
              </div>
              <div className="inline-flex items-center rounded-xl bg-white border border-[#E5E0EF] p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('dashboard')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    previewMode === 'dashboard'
                      ? 'bg-[#181523] text-white'
                      : 'text-[#645E75] hover:text-[#181523]'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('landing')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    previewMode === 'landing'
                      ? 'bg-[#181523] text-white'
                      : 'text-[#645E75] hover:text-[#181523]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  Landing Page
                </button>
              </div>
            </div>

            <MiniUiPreview
              palette={palette}
              previewMode={previewMode}
              themeMode={themeMode}
              onToggleTheme={setThemeMode}
              size="expanded"
            />
          </section>

          <WcagAuditPanel tokens={tokens} themeMode={themeMode} />

          {/* Export + Comments */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Export Tokens */}
            <div className="rounded-2xl border border-[#E5E0EF] bg-white p-4 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setExportFormat('css')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      exportFormat === 'css'
                        ? 'bg-[#181523] text-white'
                        : 'text-[#645E75] hover:bg-[#F5F2FA]'
                    }`}
                  >
                    CSS Variables
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportFormat('tailwind')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      exportFormat === 'tailwind'
                        ? 'bg-[#181523] text-white'
                        : 'text-[#645E75] hover:bg-[#F5F2FA]'
                    }`}
                  >
                    Tailwind CSS
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportFormat('json')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      exportFormat === 'json'
                        ? 'bg-[#181523] text-white'
                        : 'text-[#645E75] hover:bg-[#F5F2FA]'
                    }`}
                  >
                    JSON Tokens
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E5E0EF] bg-[#FAF9FC] text-xs font-semibold text-[#181523] hover:bg-[#F0ECF8] cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <pre className="flex-1 rounded-xl bg-[#181523] text-[#F1EFF7] p-3.5 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-56">
                <code>{exportCode}</code>
              </pre>
            </div>

            {/* Community Comments */}
            <div className="rounded-2xl border border-[#E5E0EF] bg-white p-4 flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                <MessageCircle className="w-4 h-4 text-[#D91B5C]" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-[#181523]">
                  Community Comments ({palette.comments.length})
                </h3>
              </div>

              <div className="flex-1 space-y-2.5 max-h-44 overflow-y-auto mb-3 pr-1">
                {palette.comments.length === 0 ? (
                  <p className="text-xs text-[#645E75] py-6 text-center">
                    No comments yet. Share your thoughts on this palette!
                  </p>
                ) : (
                  palette.comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-[#F0ECF8] bg-[#FAF9FC] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-xs font-semibold text-[#181523]">
                          {c.author}{' '}
                          <span className="font-normal text-[#645E75]">{c.handle}</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-[#645E75]">
                            {formatRelativeTime(c.createdAt)}
                          </span>
                          {c.handle === CURRENT_USER.handle && onDeleteComment && (
                            <button
                              type="button"
                              onClick={() => onDeleteComment(palette.id, c.id)}
                              aria-label="Delete your comment"
                              className="text-[#645E75] hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[#4C465C] leading-relaxed">{c.text}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleCommentSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentText}
                  maxLength={500}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  aria-label="Write a comment"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#DED8EC] bg-[#FAF9FC] text-xs text-[#181523]"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#D91B5C] text-white text-xs font-semibold hover:bg-[#B8144B] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  Post
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
