import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Compass,
  FolderHeart,
  Globe,
  LayoutDashboard,
  Plus,
  Search,
} from 'lucide-react';
import { CollectionPickerModal } from './components/CollectionPickerModal';
import { CollectionsView } from './components/CollectionsView';
import { LolipopLogo } from './components/LolipopLogo';
import { PaletteCard } from './components/PaletteCard';
import { PaletteDetailModal } from './components/PaletteDetailModal';
import { PaletteStudioModal } from './components/PaletteStudioModal';
import {
  COLLECTION_ACCENT_COLORS,
  CURRENT_USER,
  STORAGE_KEYS,
  UI_TIMINGS,
  createId,
} from './config/appConfig';
import { SEED_COLLECTIONS, SEED_PALETTES } from './data/seedPalettes';
import type {
  ColorDistribution,
  ColorHarmony,
  PaletteCollection,
  PaletteItem,
  PreviewMode,
  ThemeMode,
} from './types/palette';
import {
  COLOR_DISTRIBUTIONS,
  COLOR_HARMONIES,
  decodePaletteFromUrlParam,
  encodePaletteToUrlParam,
} from './utils/color';
import {
  isValidColorDistribution,
  isValidColorHarmony,
  isValidPaletteCollection,
  isValidPaletteItem,
  migratePaletteItem,
  parseStoredList,
  safeTimestamp,
} from './utils/validation';

type NavTab = 'explore' | 'collections' | 'saved';
type SortOption = 'trending' | 'newest' | 'discussed';

function isSortOption(value: string): value is SortOption {
  return value === 'trending' || value === 'newest' || value === 'discussed';
}

function readInitialUrlShare(): {
  externalShared: PaletteItem | null;
  inspect: { paletteId: string; themeMode: ThemeMode } | null;
  invalidShare: boolean;
} {
  const params = new URLSearchParams(window.location.search);
  const encoded = params.get('p');
  if (encoded) {
    const decoded = decodePaletteFromUrlParam(encoded);
    if (decoded) {
      return {
        externalShared: decoded,
        inspect: { paletteId: decoded.id, themeMode: 'light' },
        invalidShare: false,
      };
    }
    return { externalShared: null, inspect: null, invalidShare: true };
  }
  const sharedId = params.get('palette');
  if (sharedId) {
    return {
      externalShared: null,
      inspect: { paletteId: sharedId, themeMode: 'light' },
      invalidShare: false,
    };
  }
  return { externalShared: null, inspect: null, invalidShare: false };
}

export function App() {
  const [palettes, setPalettes] = useState<PaletteItem[]>(() => {
    try {
      return parseStoredList(
        localStorage.getItem(STORAGE_KEYS.palettes),
        isValidPaletteItem,
        SEED_PALETTES,
        'palettes'
      ).map(migratePaletteItem);
    } catch (err) {
      console.warn('[Lolipop] Unable to access localStorage for palettes:', err);
      return SEED_PALETTES;
    }
  });

  const [collections, setCollections] = useState<PaletteCollection[]>(() => {
    try {
      return parseStoredList(
        localStorage.getItem(STORAGE_KEYS.collections),
        isValidPaletteCollection,
        SEED_COLLECTIONS,
        'collections'
      );
    } catch (err) {
      console.warn('[Lolipop] Unable to access localStorage for collections:', err);
      return SEED_COLLECTIONS;
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('explore');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [selectedHarmony, setSelectedHarmony] = useState<ColorHarmony | 'All'>('All');
  const [selectedDistribution, setSelectedDistribution] = useState<ColorDistribution | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('trending');

  // Modals
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioSessionKey, setStudioSessionKey] = useState(0);
  const [editingPalette, setEditingPalette] = useState<PaletteItem | null>(null);
  const [initialUrlShare] = useState(readInitialUrlShare);
  const [externalSharedPalette, setExternalSharedPalette] = useState<PaletteItem | null>(
    initialUrlShare.externalShared
  );
  const initialMissingPaletteId =
    initialUrlShare.inspect !== null &&
    !initialUrlShare.externalShared &&
    !palettes.some((p) => p.id === initialUrlShare.inspect?.paletteId);
  const initialShareInvalid = initialUrlShare.invalidShare || initialMissingPaletteId;

  const [inspectState, setInspectState] = useState<{
    paletteId: string;
    themeMode: ThemeMode;
  } | null>(() => (initialShareInvalid ? null : initialUrlShare.inspect));
  const [collectionPickerPalette, setCollectionPickerPalette] =
    useState<PaletteItem | null>(null);

  const handleInspect = useCallback((p: PaletteItem, tm: ThemeMode) => {
    setInspectState({ paletteId: p.id, themeMode: tm });
  }, []);

  const handleOpenCollectionPicker = useCallback((p: PaletteItem) => {
    setCollectionPickerPalette(p);
  }, []);

  const [toast, setToast] = useState<string | null>(
    initialShareInvalid ? 'Shared palette link is invalid or could not be found.' : null
  );
  const toastTimerRef = useRef<number | null>(null);
  const storageWarnedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
      toastTimerRef.current = null;
    }, UI_TIMINGS.toastDurationMs);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.palettes, JSON.stringify(palettes));
    } catch (err) {
      console.warn('[Lolipop] Failed to persist palettes to localStorage:', err);
      if (!storageWarnedRef.current) {
        storageWarnedRef.current = true;
        showToast('Storage full or unavailable — changes may not persist.');
      }
    }
  }, [palettes, showToast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.collections, JSON.stringify(collections));
    } catch (err) {
      console.warn('[Lolipop] Failed to persist collections to localStorage:', err);
      if (!storageWarnedRef.current) {
        storageWarnedRef.current = true;
        showToast('Storage full or unavailable — changes may not persist.');
      }
    }
  }, [collections, showToast]);

  const copyToClipboard = useCallback(
    async (text: string, successMsg: string) => {
      if (!navigator.clipboard?.writeText) {
        showToast('Clipboard access is unavailable in this browser context.');
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
      } catch (err) {
        console.warn('[Lolipop] Clipboard write failed:', err);
        showToast('Could not copy to clipboard. Check browser permissions.');
      }
    },
    [showToast]
  );

  const handleCopyText = useCallback(
    (text: string, label?: string) => {
      void copyToClipboard(
        text,
        label ? `Copied ${label} to clipboard` : `Copied ${text}`
      );
    },
    [copyToClipboard]
  );

  const handleCopyHex = useCallback(
    (hex: string) => {
      handleCopyText(hex);
    },
    [handleCopyText]
  );

  const handleShare = useCallback(
    (palette: PaletteItem) => {
      const url = new URL(window.location.href);
      url.searchParams.delete('palette');
      url.searchParams.set('p', encodePaletteToUrlParam(palette));
      void copyToClipboard(url.toString(), `Share link copied for "${palette.name}"`);
    },
    [copyToClipboard]
  );

  const openStudio = useCallback((palette: PaletteItem | null) => {
    setEditingPalette(palette);
    setStudioSessionKey((k) => k + 1);
    setStudioOpen(true);
  }, []);

  const handleToggleLike = useCallback((id: string) => {
    setPalettes((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextLiked = !p.likedByMe;
        return {
          ...p,
          likedByMe: nextLiked,
          likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
        };
      })
    );
  }, []);

  const handleToggleBookmark = useCallback(
    (id: string) => {
      const target = palettes.find((p) => p.id === id);
      if (!target) return;
      const nextSaved = !target.bookmarkedByMe;
      setPalettes((prev) =>
        prev.map((p) => (p.id === id ? { ...p, bookmarkedByMe: !p.bookmarkedByMe } : p))
      );
      showToast(
        nextSaved ? `Bookmarked "${target.name}"` : `Removed "${target.name}" from bookmarks`
      );
    },
    [palettes, showToast]
  );

  const handleAddComment = useCallback(
    (id: string, text: string) => {
      const createdAt = new Date().toISOString();
      setPalettes((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          return {
            ...p,
            comments: [
              ...p.comments,
              {
                id: createId('c'),
                author: CURRENT_USER.name,
                handle: CURRENT_USER.handle,
                text,
                createdAt,
              },
            ],
          };
        })
      );
      showToast('Comment posted');
    },
    [showToast]
  );

  const handleDeleteComment = (paletteId: string, commentId: string) => {
    setPalettes((prev) =>
      prev.map((p) => {
        if (p.id !== paletteId) return p;
        return {
          ...p,
          comments: p.comments.filter((c) => c.id !== commentId),
        };
      })
    );
    showToast('Comment removed');
  };

  const handleDeletePalette = (id: string) => {
    setPalettes((prev) => prev.filter((p) => p.id !== id));
    setCollections((prev) =>
      prev.map((col) => ({
        ...col,
        paletteIds: col.paletteIds.filter((pid) => pid !== id),
      }))
    );
    setStudioOpen(false);
    setEditingPalette(null);
    setInspectState(null);
    showToast('Palette deleted');
  };

  const handleSaveSharedPalette = (shared: PaletteItem) => {
    const savedCopy: PaletteItem = {
      ...shared,
      id: createId('pal'),
      isOwned: true,
      isPublished: false,
      bookmarkedByMe: true,
      badge: 'Saved',
      createdAt: new Date().toISOString(),
    };
    setPalettes((prev) => [savedCopy, ...prev]);
    setExternalSharedPalette(null);
    setInspectState({ paletteId: savedCopy.id, themeMode: 'light' });
    showToast(`Saved "${savedCopy.name}" to your library`);
  };

  const handleSavePalette = (savedPalette: PaletteItem, publish: boolean) => {
    setPalettes((prev) => {
      const exists = prev.some((p) => p.id === savedPalette.id);
      if (exists) {
        return prev.map((p) => (p.id === savedPalette.id ? savedPalette : p));
      }
      return [savedPalette, ...prev];
    });
    setStudioOpen(false);
    setEditingPalette(null);
    showToast(
      publish
        ? `Published "${savedPalette.name}" to Explore Gallery!`
        : `Saved "${savedPalette.name}" as draft`
    );
    if (!publish) {
      setActiveTab('saved');
    } else {
      setActiveTab('explore');
    }
  };

  const handleTogglePaletteInCollection = (collectionId: string, paletteId: string) => {
    setCollections((prev) =>
      prev.map((col) => {
        if (col.id !== collectionId) return col;
        const exists = col.paletteIds.includes(paletteId);
        return {
          ...col,
          paletteIds: exists
            ? col.paletteIds.filter((id) => id !== paletteId)
            : [...col.paletteIds, paletteId],
        };
      })
    );
  };

  const addCollection = (
    name: string,
    description: string,
    paletteIds: string[],
    toastMsg: string
  ) => {
    setCollections((prev) => {
      const newCol: PaletteCollection = {
        id: createId('col'),
        name,
        description,
        accentColor: COLLECTION_ACCENT_COLORS[prev.length % COLLECTION_ACCENT_COLORS.length],
        paletteIds,
        createdAt: new Date().toISOString(),
      };
      return [newCol, ...prev];
    });
    showToast(toastMsg);
  };

  const handleCreateCollection = (name: string, description: string) => {
    addCollection(name, description, [], `Created collection "${name}"`);
  };

  const handleCreateCollectionAndAdd = (name: string, paletteId: string) => {
    addCollection(
      name,
      'Custom curated palette collection.',
      [paletteId],
      `Added to new collection "${name}"`
    );
  };

  const handleDeleteCollection = (id: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== id));
    showToast('Collection deleted');
  };

  const allTags = useMemo(() => {
    const tagSet = new Set<string>(['All']);
    palettes.forEach((p) => {
      if (p.isPublished) p.tags.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).slice(0, 10);
  }, [palettes]);

  const filteredExplorePalettes = useMemo(() => {
    return palettes
      .filter((p) => p.isPublished)
      .filter((p) => {
        if (selectedTag !== 'All' && !p.tags.includes(selectedTag)) return false;
        if (selectedHarmony !== 'All' && p.harmony !== selectedHarmony) return false;
        if (
          selectedDistribution !== 'All' &&
          (p.distribution ?? '60-30-10') !== selectedDistribution
        ) {
          return false;
        }
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        const hexMatches =
          Object.values(p.light).some((v) => v.toLowerCase().includes(q)) ||
          Object.values(p.dark).some((v) => v.toLowerCase().includes(q));
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          p.author.toLowerCase().includes(q) ||
          hexMatches
        );
      })
      .sort((a, b) => {
        if (sortBy === 'trending') return b.likes - a.likes;
        if (sortBy === 'discussed') return b.comments.length - a.comments.length;
        return safeTimestamp(b.createdAt) - safeTimestamp(a.createdAt);
      });
  }, [palettes, selectedTag, selectedHarmony, selectedDistribution, searchQuery, sortBy]);

  const savedAndOwnedPalettes = useMemo(() => {
    return palettes.filter((p) => p.bookmarkedByMe || p.isOwned);
  }, [palettes]);

  const matchedPalette = inspectState
    ? palettes.find((p) => p.id === inspectState.paletteId) ?? null
    : null;
  const isExternalShared =
    !matchedPalette &&
    !!externalSharedPalette &&
    inspectState?.paletteId === externalSharedPalette.id;
  const inspectedPalette = matchedPalette ?? (isExternalShared ? externalSharedPalette : null);

  const urlCheckedRef = useRef(false);
  useEffect(() => {
    if (urlCheckedRef.current) return;
    urlCheckedRef.current = true;

    if (initialShareInvalid) {
      const url = new URL(window.location.href);
      if (url.searchParams.has('p') || url.searchParams.has('palette')) {
        url.searchParams.delete('p');
        url.searchParams.delete('palette');
        window.history.replaceState({}, '', url.toString());
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, UI_TIMINGS.toastDurationMs);
    }
  }, [initialShareInvalid]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9FC] text-[#181523]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#FF3B7F] focus:text-white focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#E7E2F0] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <LolipopLogo size={32} className="group-hover:rotate-12 transition-transform" />
              <span className="font-display text-xl font-extrabold tracking-tight text-[#181523]">
                Lolipop
              </span>
            </button>
          </div>

          {/* Primary Nav */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 bg-[#F4F1FA] p-1 rounded-xl border border-[#E7E2F0]">
            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'explore'
                  ? 'bg-white text-[#181523] shadow-xs'
                  : 'text-[#5C5470] hover:text-[#181523]'
              }`}
            >
              <Compass
                className={`w-3.5 h-3.5 ${activeTab === 'explore' ? 'text-[#D91B5C]' : 'text-[#645E75]'}`}
                aria-hidden="true"
              />
              Explore Gallery
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('collections')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'collections'
                  ? 'bg-white text-[#181523] shadow-xs'
                  : 'text-[#5C5470] hover:text-[#181523]'
              }`}
            >
              <FolderHeart
                className={`w-3.5 h-3.5 ${activeTab === 'collections' ? 'text-[#D91B5C]' : 'text-[#645E75]'}`}
                aria-hidden="true"
              />
              Collections ({collections.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'saved'
                  ? 'bg-white text-[#181523] shadow-xs'
                  : 'text-[#5C5470] hover:text-[#181523]'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${activeTab === 'saved' ? 'text-[#D91B5C]' : 'text-[#645E75]'}`}
                aria-hidden="true"
              />
              Saved &amp; Mine ({savedAndOwnedPalettes.length})
            </button>
          </nav>

          {/* Right Controls: Global Preview Switcher + Create CTA */}
          <div className="flex items-center gap-2.5">
            <div
              role="group"
              aria-label="Global card preview mode"
              className="inline-flex items-center rounded-xl border border-[#E5E0EF] bg-[#FAF9FC] p-1"
            >
              <button
                type="button"
                onClick={() => setPreviewMode('dashboard')}
                aria-pressed={previewMode === 'dashboard'}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  previewMode === 'dashboard'
                    ? 'bg-[#181523] text-white shadow-xs'
                    : 'text-[#5C5470] hover:text-[#181523]'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Dashboard</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('landing')}
                aria-pressed={previewMode === 'landing'}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  previewMode === 'landing'
                    ? 'bg-[#181523] text-white shadow-xs'
                    : 'text-[#5C5470] hover:text-[#181523]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Landing Page</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => openStudio(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D91B5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#B8144B] shadow-sm transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Create</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Bar */}
        <div className="flex md:hidden border-t border-[#EFEBF7] px-4 py-2 gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              activeTab === 'explore' ? 'bg-[#181523] text-white' : 'text-[#645E75]'
            }`}
          >
            Explore Gallery
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('collections')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              activeTab === 'collections' ? 'bg-[#181523] text-white' : 'text-[#645E75]'
            }`}
          >
            Collections ({collections.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
              activeTab === 'saved' ? 'bg-[#181523] text-white' : 'text-[#645E75]'
            }`}
          >
            Saved &amp; Mine ({savedAndOwnedPalettes.length})
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {activeTab === 'explore' && (
          <>
            {/* Compact Hero & Filter Bar */}
            <section className="mb-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-5">
                <div>
                  <h1 className="font-display text-3xl sm:text-[34px] font-extrabold tracking-[-0.025em] leading-[1.12] text-[#181523]">
                    Test color palettes on real interfaces.
                  </h1>
                  <p className="text-[15px] text-[#5C5470] mt-2 max-w-2xl leading-relaxed">
                    Switch between <strong className="font-semibold text-[#181523]">Dashboard</strong> and{' '}
                    <strong className="font-semibold text-[#181523]">Landing Page</strong> modes to see how
                    every palette handles typography, surfaces, buttons, and WCAG contrast.
                  </p>
                </div>

                {/* Search & Sort */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 sm:w-64">
                    <Search
                      className="w-4 h-4 text-[#645E75] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search palettes, tags..."
                      aria-label="Search palettes"
                      className="w-full h-9.5 pl-9 pr-3 rounded-xl border border-[#DFD9EC] bg-white text-sm text-[#181523] placeholder:text-[#645E75] hover:border-[#C9C0DE] transition-colors"
                    />
                  </div>
                  <div className="relative">
                    <select
                      aria-label="Filter by color harmony"
                      value={selectedHarmony}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedHarmony(
                          val === 'All' || isValidColorHarmony(val) ? val : 'All'
                        );
                      }}
                      className="appearance-none h-9.5 pl-3 pr-8 rounded-xl border border-[#DFD9EC] bg-white text-sm font-medium text-[#181523] hover:border-[#C9C0DE] transition-colors cursor-pointer"
                    >
                      <option value="All">All Harmonies</option>
                      {COLOR_HARMONIES.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="w-3.5 h-3.5 text-[#5C5470] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="relative">
                    <select
                      aria-label="Filter by color distribution"
                      value={selectedDistribution}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedDistribution(
                          val === 'All' || isValidColorDistribution(val) ? val : 'All'
                        );
                      }}
                      className="appearance-none h-9.5 pl-3 pr-8 rounded-xl border border-[#DFD9EC] bg-white text-sm font-medium text-[#181523] hover:border-[#C9C0DE] transition-colors cursor-pointer"
                    >
                      <option value="All">All Ratios</option>
                      {COLOR_DISTRIBUTIONS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.shortLabel}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="w-3.5 h-3.5 text-[#5C5470] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="relative">
                    <select
                      aria-label="Sort palettes"
                      value={sortBy}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (isSortOption(val)) setSortBy(val);
                      }}
                      className="appearance-none h-9.5 pl-3 pr-8 rounded-xl border border-[#DFD9EC] bg-white text-sm font-medium text-[#181523] hover:border-[#C9C0DE] transition-colors cursor-pointer"
                    >
                      <option value="trending">Most Liked</option>
                      <option value="newest">Newest</option>
                      <option value="discussed">Most Discussed</option>
                    </select>
                    <ChevronDown
                      className="w-3.5 h-3.5 text-[#5C5470] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              {/* Tag Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedTag === tag
                        ? 'bg-[#181523] text-white'
                        : 'bg-white border border-[#E5E0EF] text-[#5C5470] hover:border-[#CFC6E3] hover:text-[#181523]'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </section>

            {/* Palette Grid */}
            {filteredExplorePalettes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D9D2E9] bg-white p-12 text-center">
                <p className="text-sm font-medium text-[#645E75] mb-3">
                  No palettes matched your search.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedTag('All');
                    setSelectedHarmony('All');
                    setSelectedDistribution('All');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#181523] text-white text-xs font-semibold hover:bg-[#2B263D] transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredExplorePalettes.map((palette) => (
                  <PaletteCard
                    key={palette.id}
                    palette={palette}
                    previewMode={previewMode}
                    onInspect={handleInspect}
                    onEdit={openStudio}
                    onToggleLike={handleToggleLike}
                    onToggleBookmark={handleToggleBookmark}
                    onAddToCollection={handleOpenCollectionPicker}
                    onShare={handleShare}
                    onCopyHex={handleCopyHex}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'collections' && (
          <CollectionsView
            collections={collections}
            palettes={palettes}
            previewMode={previewMode}
            onCreateCollection={handleCreateCollection}
            onDeleteCollection={handleDeleteCollection}
            onRemoveFromCollection={handleTogglePaletteInCollection}
            onInspect={handleInspect}
            onEdit={openStudio}
            onToggleLike={handleToggleLike}
            onToggleBookmark={handleToggleBookmark}
            onAddToCollection={handleOpenCollectionPicker}
            onShare={handleShare}
            onCopyHex={handleCopyHex}
          />
        )}

        {activeTab === 'saved' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#181523]">
                  Saved &amp; Created Palettes
                </h2>
                <p className="text-sm text-[#645E75]">
                  Your bookmarked inspirations, drafts, and published studio creations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openStudio(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D91B5C] text-white text-sm font-semibold hover:bg-[#B8144B] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                New Palette
              </button>
            </div>

            {savedAndOwnedPalettes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D9D2E9] bg-white p-10 text-center">
                <p className="text-sm font-medium text-[#645E75] mb-4">
                  Bookmark any palette in Explore or create your own in Lolipop Studio.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="px-4 py-2 rounded-xl border border-[#DED8EC] bg-white text-xs font-semibold text-[#181523] hover:bg-[#FAF9FC] cursor-pointer"
                  >
                    Browse Explore Gallery
                  </button>
                  <button
                    type="button"
                    onClick={() => openStudio(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D91B5C] text-white text-xs font-semibold hover:bg-[#B8144B] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Create in Studio
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {savedAndOwnedPalettes.map((palette) => (
                  <PaletteCard
                    key={palette.id}
                    palette={palette}
                    previewMode={previewMode}
                    onInspect={handleInspect}
                    onEdit={openStudio}
                    onToggleLike={handleToggleLike}
                    onToggleBookmark={handleToggleBookmark}
                    onAddToCollection={handleOpenCollectionPicker}
                    onShare={handleShare}
                    onCopyHex={handleCopyHex}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      <PaletteStudioModal
        key={studioSessionKey}
        isOpen={studioOpen}
        initialPalette={editingPalette}
        onClose={() => {
          setStudioOpen(false);
          setEditingPalette(null);
        }}
        onSave={handleSavePalette}
        onDelete={handleDeletePalette}
      />

      <PaletteDetailModal
        key={inspectedPalette?.id ?? 'none'}
        palette={inspectedPalette}
        initialThemeMode={inspectState?.themeMode ?? 'light'}
        initialPreviewMode={previewMode}
        isExternalShared={isExternalShared}
        onClose={() => {
          setInspectState(null);
          setExternalSharedPalette(null);
          const url = new URL(window.location.href);
          if (url.searchParams.has('p') || url.searchParams.has('palette')) {
            url.searchParams.delete('p');
            url.searchParams.delete('palette');
            window.history.replaceState({}, '', url.toString());
          }
        }}
        onToggleLike={handleToggleLike}
        onToggleBookmark={handleToggleBookmark}
        onAddComment={handleAddComment}
        onDeleteComment={handleDeleteComment}
        onEdit={openStudio}
        onDelete={handleDeletePalette}
        onSaveShared={handleSaveSharedPalette}
        onAddToCollection={(p) => setCollectionPickerPalette(p)}
        onShare={handleShare}
        onCopyText={handleCopyText}
      />

      <CollectionPickerModal
        key={collectionPickerPalette?.id ?? 'none'}
        palette={collectionPickerPalette}
        collections={collections}
        onClose={() => setCollectionPickerPalette(null)}
        onTogglePaletteInCollection={handleTogglePaletteInCollection}
        onCreateCollectionAndAdd={handleCreateCollectionAndAdd}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#181523] text-white text-xs font-semibold shadow-xl border border-white/10"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
