import React, { useRef, useState } from 'react';
import { Check, FolderPlus, Plus, X } from 'lucide-react';
import type { PaletteCollection, PaletteItem } from '../types/palette';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

interface CollectionPickerModalProps {
  palette: PaletteItem | null;
  collections: PaletteCollection[];
  onClose: () => void;
  onTogglePaletteInCollection: (collectionId: string, paletteId: string) => void;
  onCreateCollectionAndAdd: (name: string, paletteId: string) => void;
}

export const CollectionPickerModal: React.FC<CollectionPickerModalProps> = ({
  palette,
  collections,
  onClose,
  onTogglePaletteInCollection,
  onCreateCollectionAndAdd,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalAccessibility(!!palette, onClose, dialogRef);
  const [newColName, setNewColName] = useState('');

  if (!palette) return null;

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    onCreateCollectionAndAdd(newColName.trim(), palette.id);
    setNewColName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181523]/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md rounded-2xl border border-[#E5E0EF] bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFEBF7]">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[#D91B5C]" aria-hidden="true" />
            <h3 id="picker-title" className="font-display text-base font-bold text-[#181523]">
              Save to Collection
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close collection picker"
            className="p-1.5 rounded-lg text-[#645E75] hover:text-[#181523] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="text-xs text-[#645E75]">
            Choose collections for <strong className="text-[#181523]">{palette.name}</strong>:
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {collections.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DED8EC] bg-[#FAF9FC] px-4 py-5 text-center text-xs text-[#645E75]">
                No collections yet. Create one below to organize this palette.
              </div>
            ) : (
              collections.map((col) => {
                const isIncluded = col.paletteIds.includes(palette.id);
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => onTogglePaletteInCollection(col.id, palette.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isIncluded
                        ? 'border-[#D91B5C]/40 bg-[#D91B5C]/6'
                        : 'border-[#E7E3F0] bg-[#FAF9FC] hover:bg-[#F3EFFA]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#181523]">{col.name}</div>
                      <div className="text-[11px] text-[#645E75]">
                        {col.paletteIds.length} {col.paletteIds.length === 1 ? 'palette' : 'palettes'}
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        isIncluded
                          ? 'bg-[#D91B5C] border-[#D91B5C] text-white'
                          : 'border-[#CFC8DF] bg-white'
                      }`}
                    >
                      {isIncluded && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <form onSubmit={handleQuickCreate} className="pt-3 border-t border-[#EFEBF7] flex gap-2">
            <input
              type="text"
              value={newColName}
              maxLength={80}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="New collection name..."
              aria-label="New collection name"
              className="flex-1 px-3 py-2 rounded-xl border border-[#DED8EC] bg-[#FAF9FC] text-xs text-[#181523]"
            />
            <button
              type="submit"
              disabled={!newColName.trim()}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#181523] text-white text-xs font-semibold hover:bg-[#2C2740] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
