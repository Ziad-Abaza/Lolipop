import React, { useMemo, useState } from 'react';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import type { PaletteCollection, PaletteItem, PreviewMode, ThemeMode } from '../types/palette';
import { PaletteCard } from './PaletteCard';

interface CollectionsViewProps {
  collections: PaletteCollection[];
  palettes: PaletteItem[];
  previewMode: PreviewMode;
  onCreateCollection: (name: string, description: string) => void;
  onDeleteCollection: (id: string) => void;
  onRemoveFromCollection: (collectionId: string, paletteId: string) => void;
  onInspect: (palette: PaletteItem, themeMode: ThemeMode) => void;
  onEdit: (palette: PaletteItem) => void;
  onToggleLike: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onAddToCollection: (palette: PaletteItem) => void;
  onShare: (palette: PaletteItem) => void;
  onCopyHex: (hex: string) => void;
}

export const CollectionsView: React.FC<CollectionsViewProps> = ({
  collections,
  palettes,
  previewMode,
  onCreateCollection,
  onDeleteCollection,
  onRemoveFromCollection,
  onInspect,
  onEdit,
  onToggleLike,
  onToggleBookmark,
  onAddToCollection,
  onShare,
  onCopyHex,
}) => {
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const paletteMap = useMemo(
    () => new Map(palettes.map((p) => [p.id, p])),
    [palettes]
  );

  const selectedCollection = collections.find((c) => c.id === selectedCollectionId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateCollection(newName.trim(), newDesc.trim() || 'Custom curated palette collection.');
    setNewName('');
    setNewDesc('');
    setShowCreateForm(false);
  };

  if (selectedCollection) {
    const items = selectedCollection.paletteIds
      .map((id) => paletteMap.get(id))
      .filter((p): p is PaletteItem => p !== undefined);
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedCollectionId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5E0EF] bg-white text-sm font-medium text-[#181523] hover:bg-[#F5F2FA] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              All Collections
            </button>
            <div>
              <h2 className="font-display text-xl font-bold text-[#181523]">
                {selectedCollection.name}
              </h2>
              <p className="text-sm text-[#645E75]">{selectedCollection.description}</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F3EFFA] text-[#5C5470]">
            {items.length} {items.length === 1 ? 'palette' : 'palettes'}
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9D2E9] bg-white p-12 text-center">
            <p className="text-sm font-medium text-[#645E75]">
              This collection is empty. Click the folder icon on any palette card to add it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {items.map((palette) => (
              <div key={palette.id} className="relative flex flex-col">
                <PaletteCard
                  palette={palette}
                  previewMode={previewMode}
                  onInspect={onInspect}
                  onEdit={onEdit}
                  onToggleLike={onToggleLike}
                  onToggleBookmark={onToggleBookmark}
                  onAddToCollection={onAddToCollection}
                  onShare={onShare}
                  onCopyHex={onCopyHex}
                />
                <button
                  type="button"
                  onClick={() => onRemoveFromCollection(selectedCollection.id, palette.id)}
                  className="mt-2 self-end inline-flex items-center gap-1 text-xs font-medium text-[#7A738C] hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Remove from collection
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#181523]">
            Your Collections
          </h2>
          <p className="text-sm text-[#645E75]">
            Organize palettes by client, product area, or visual mood.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#181523] text-white text-sm font-semibold hover:bg-[#2B263D] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Collection
        </button>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="mb-6 rounded-2xl border border-[#E5E0EF] bg-white p-5 shadow-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="col-name" className="block text-xs font-semibold text-[#181523] mb-1.5">
                Collection Name
              </label>
              <input
                id="col-name"
                type="text"
                required
                maxLength={80}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Healthcare Portals"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DED8EC] bg-[#FAF9FC] text-sm text-[#181523]"
              />
            </div>
            <div>
              <label htmlFor="col-desc" className="block text-xs font-semibold text-[#181523] mb-1.5">
                Description
              </label>
              <input
                id="col-desc"
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Optional note about where these palettes belong"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DED8EC] bg-[#FAF9FC] text-sm text-[#181523]"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-3.5 py-2 rounded-xl text-sm font-medium text-[#645E75] hover:bg-[#F5F2FA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!newName.trim()}
              className="px-4 py-2 rounded-xl bg-[#D91B5C] text-white text-sm font-semibold hover:bg-[#B8144B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Create Collection
            </button>
          </div>
        </form>
      )}

      {collections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D9D2E9] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#645E75] mb-3">
            You don&apos;t have any collections yet. Create one to group palettes by project or mood.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181523] text-white text-xs font-semibold hover:bg-[#2B263D] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Create Your First Collection
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {collections.map((col) => {
          const colPalettes = col.paletteIds
            .map((id) => paletteMap.get(id))
            .filter((p): p is PaletteItem => p !== undefined);
          return (
            <div
              key={col.id}
              className="group rounded-2xl border border-[#E5E0EF] bg-white p-5 hover:border-[#D0C6E5] hover:shadow-md transition-all flex flex-col"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: col.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5470]">
                    {colPalettes.length} {colPalettes.length === 1 ? 'palette' : 'palettes'}
                  </span>
                </div>
                {confirmDeleteId === col.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCollection(col.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-semibold hover:bg-rose-700 cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 rounded-lg text-[10px] font-medium text-[#5C5470] hover:bg-[#F5F2FA] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(col.id)}
                    aria-label={`Delete collection ${col.name}`}
                    className="p-1.5 rounded-lg text-[#645E75] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <h3 className="font-display text-lg font-bold text-[#181523] mb-1">
                {col.name}
              </h3>
              <p className="text-xs text-[#5C5470] leading-relaxed mb-4 flex-1">
                {col.description}
              </p>

              {/* Mini color strip preview of contained palettes */}
              <div className="flex items-center gap-1.5 mb-4 h-6">
                {colPalettes.length === 0 ? (
                  <span className="text-xs text-[#645E75] italic">No palettes yet</span>
                ) : (
                  colPalettes.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="flex -space-x-1 rounded-full bg-[#FAF9FC] border border-[#E7E3F0] px-1.5 py-1"
                      title={p.name}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white"
                        style={{ backgroundColor: p.light.primary }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-white"
                        style={{ backgroundColor: p.light.accent }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-white"
                        style={{ backgroundColor: p.light.background }}
                      />
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedCollectionId(col.id)}
                className="w-full py-2.5 rounded-xl border border-[#E5E0EF] bg-[#FAF9FC] text-sm font-semibold text-[#181523] hover:bg-[#181523] hover:text-white hover:border-[#181523] transition-colors cursor-pointer"
              >
                Open Collection ({colPalettes.length})
              </button>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
};
