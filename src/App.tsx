import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_FOLDERS,
  INITIAL_ITEMS,
  INITIAL_MERGE_LINKS,
} from './data/seedData';
import {
  AppSettings,
  ArchiveItem,
  Folder,
  ItemVersion,
  ProjectMergeLink,
  StickyColor,
  WorkspaceData,
} from './types/omnisave';
import {
  clearWorkspaceStorage,
  loadSavedBoardBackground,
  loadWorkspace,
  saveWorkspace,
} from './utils/storage';
import { runBackgroundScan, suggestFolderId } from './utils/scanner';
import { HeaderBar, FilterType } from './components/HeaderBar';
import { FolderDrawer } from './components/FolderDrawer';
import { PinboardView } from './components/PinboardView';
import { NoteDetailModal } from './components/NoteDetailModal';
import { AddEntryModal } from './components/AddEntryModal';
import { MergeProjectsModal } from './components/MergeProjectsModal';
import { SettingsView } from './components/SettingsView';

export function App() {
  const [workspace, setWorkspace] = useState<WorkspaceData>(() => {
    const bgOverride = loadSavedBoardBackground();
    return {
      items: INITIAL_ITEMS,
      folders: INITIAL_FOLDERS,
      mergeLinks: INITIAL_MERGE_LINKS,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(bgOverride?.boardStyle ? { boardStyle: bgOverride.boardStyle } : {}),
        ...(bgOverride?.customBoardImage !== undefined
          ? { customBoardImage: bgOverride.customBoardImage }
          : {}),
      },
    };
  });
  const [hydrated, setHydrated] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [selectedFolderId, setSelectedFolderId] = useState<string | 'all'>('all');
  const [activeView, setActiveView] = useState<'pinboard' | 'settings'>('pinboard');

  const [folderDrawerOpen, setFolderDrawerOpen] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [mergeModalOpen, setMergeModalOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Hydrate workspace from IndexedDB
  useEffect(() => {
    let mounted = true;
    loadWorkspace().then((saved) => {
      if (mounted && saved) {
        setWorkspace({
          items: saved.items ?? INITIAL_ITEMS,
          folders: saved.folders ?? INITIAL_FOLDERS,
          mergeLinks: saved.mergeLinks ?? INITIAL_MERGE_LINKS,
          settings: { ...DEFAULT_SETTINGS, ...(saved.settings || {}) },
        });
      }
      if (mounted) setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist workspace changes
  useEffect(() => {
    if (!hydrated) return;
    saveWorkspace(workspace);
  }, [workspace, hydrated]);

  // Sync Tailwind dark class & CSS accent variable
  useEffect(() => {
    const root = document.documentElement;
    if (workspace.settings.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.setProperty('--accent-color', workspace.settings.accentColor);
  }, [workspace.settings.themeMode, workspace.settings.accentColor]);

  // Global keyboard shortcuts: / or Cmd/Ctrl+K (search), N (new entry), Esc (close modal/drawer)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (activeNoteId) setActiveNoteId(null);
        else if (addModalOpen) setAddModalOpen(false);
        else if (mergeModalOpen) setMergeModalOpen(false);
        else if (folderDrawerOpen) setFolderDrawerOpen(false);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveView('pinboard');
        setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 0);
        return;
      }

      if (isEditing) return;

      if (e.key === '/') {
        e.preventDefault();
        setActiveView('pinboard');
        setTimeout(() => searchInputRef.current?.focus(), 0);
      } else if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setAddModalOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeNoteId, addModalOpen, mergeModalOpen, folderDrawerOpen]);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setWorkspace((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  // Filtered items for Pinboard & Shelf (UTF-8 search across title, content, OCR, tags, URL)
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workspace.items.filter((item) => {
      if (selectedFolderId !== 'all' && item.folderId !== selectedFolderId) {
        return false;
      }
      if (activeFilter === 'starred' && !item.starred) return false;
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'starred' &&
        item.type !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        item.title,
        item.content,
        item.url || '',
        item.ocrText || '',
        item.linkPreview?.title || '',
        item.linkPreview?.description || '',
        ...item.tags,
        ...item.autoTags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [workspace.items, selectedFolderId, activeFilter, searchQuery]);

  // Frequency-sorted existing workspace tags for AddEntryModal suggestions
  const existingTags = useMemo(() => {
    const countsMap = new Map<string, number>();
    const displayMap = new Map<string, string>();
    for (const item of workspace.items) {
      for (const raw of [...item.tags, ...item.autoTags]) {
        const clean = raw.trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        countsMap.set(key, (countsMap.get(key) || 0) + 1);
        if (!displayMap.has(key)) displayMap.set(key, clean);
      }
    }
    return Array.from(countsMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([key]) => displayMap.get(key) || key);
  }, [workspace.items]);

  const itemCountsByFolder = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of workspace.items) {
      map[item.folderId] = (map[item.folderId] || 0) + 1;
    }
    return map;
  }, [workspace.items]);

  const counts = useMemo(
    () => ({
      pinned: workspace.items.filter((i) => i.pinned).length,
      total: workspace.items.length,
      scanning: workspace.items.filter((i) => i.ocrStatus === 'scanning').length,
    }),
    [workspace.items]
  );

  // Move sticky card position on pinboard
  const handleMoveItem = (id: string, x: number, y: number) => {
    setWorkspace((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id
          ? { ...item, boardPos: { ...item.boardPos, x, y } }
          : item
      ),
    }));
  };

  const handleTogglePin = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item
      ),
    }));
  };

  const handleToggleStar = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, starred: !item.starred } : item
      ),
    }));
  };

  // Auto-arrange pinned cards cleanly on the pinboard
  const handleAutoArrange = () => {
    setWorkspace((prev) => {
      let col = 0;
      let row = 0;
      const items = prev.items.map((item) => {
        if (!item.pinned) return item;
        const x = 44 + col * 320;
        const y = 40 + row * 305;
        col++;
        if (col >= 3) {
          col = 0;
          row++;
        }
        return {
          ...item,
          boardPos: {
            x,
            y,
            rotation: ((col + row) % 2 === 0 ? -1 : 1) * 1.4,
          },
        };
      });
      return { ...prev, items };
    });
  };

  // Create new entry + run background OCR & automated metadata tagging
  const handleCreateEntry: React.ComponentProps<typeof AddEntryModal>['onCreate'] = (
    payload
  ) => {
    const id = `item-${Date.now()}`;
    const pinnedCount = workspace.items.filter((i) => i.pinned).length;
    const col = pinnedCount % 3;
    const row = Math.floor(pinnedCount / 3);

    const targetFolderId = payload.autoCategorize
      ? suggestFolderId(
          `${payload.title} ${payload.content} ${payload.url || ''} ${payload.tags.join(' ')}`,
          workspace.folders,
          payload.folderId
        )
      : payload.folderId;

    const shouldScan = workspace.settings.autoOcrEnabled;

    const newItem: ArchiveItem = {
      id,
      type: payload.type,
      title: payload.title,
      content: payload.content,
      url: payload.url,
      linkPreview: payload.linkPreview,
      attachment: payload.attachment,
      ocrStatus: shouldScan ? 'scanning' : 'idle',
      tags: payload.tags,
      autoTags: [],
      folderId: targetFolderId,
      pinned: payload.pinned,
      starred: false,
      stickyColor: payload.stickyColor,
      boardPos: {
        x: 48 + col * 315,
        y: 48 + row * 290,
        rotation: (pinnedCount % 2 === 0 ? -1 : 1) * 1.5,
      },
      versions: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setWorkspace((prev) => ({
      ...prev,
      items: [newItem, ...prev.items],
    }));

    if (shouldScan) {
      runBackgroundScan(newItem, workspace.settings.languageHint)
        .then(({ ocrText, autoTags }) => {
          setWorkspace((prev) => ({
            ...prev,
            items: prev.items.map((it) =>
              it.id === id
                ? {
                    ...it,
                    ocrText,
                    autoTags: autoTags.filter((t) => !it.tags.includes(t)),
                    ocrStatus: 'done',
                  }
                : it
            ),
          }));
        })
        .catch(() => {
          setWorkspace((prev) => ({
            ...prev,
            items: prev.items.map((it) =>
              it.id === id ? { ...it, ocrStatus: 'error' } : it
            ),
          }));
        });
    }
  };

  // Save edit with automatic revision history tracking
  const handleSaveEdit = (
    id: string,
    updates: {
      title: string;
      content: string;
      tags: string[];
      folderId: string;
      stickyColor: StickyColor;
    }
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id !== id) return item;
        const snapshot: ItemVersion = {
          id: `ver-${Date.now()}`,
          timestamp: item.updatedAt,
          title: item.title,
          content: item.content,
          tags: item.tags,
          summary: 'Auto-saved before edit',
        };
        return {
          ...item,
          ...updates,
          versions: [snapshot, ...item.versions].slice(0, 20),
          updatedAt: Date.now(),
        };
      }),
    }));
  };

  // One-click restore of an earlier revision
  const handleRestoreVersion = (id: string, version: ItemVersion) => {
    setWorkspace((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id !== id) return item;
        const currentSnapshot: ItemVersion = {
          id: `ver-${Date.now()}`,
          timestamp: item.updatedAt,
          title: item.title,
          content: item.content,
          tags: item.tags,
          summary: 'Snapshot before restore',
        };
        return {
          ...item,
          title: version.title,
          content: version.content,
          tags: version.tags,
          versions: [currentSnapshot, ...item.versions].slice(0, 20),
          updatedAt: Date.now(),
        };
      }),
    }));
  };

  const handleDeleteItem = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
    }));
    if (activeNoteId === id) {
      setActiveNoteId(null);
    }
  };

  const handleCreateFolder = (name: string, color: string) => {
    const newFolder: Folder = {
      id: `folder-${Date.now()}`,
      name,
      color,
      autoKeywords: [name.toLowerCase()],
      createdAt: Date.now(),
    };
    setWorkspace((prev) => ({
      ...prev,
      folders: [...prev.folders, newFolder],
    }));
  };

  const handleDeleteFolder = (folderId: string, deleteItems: boolean) => {
    setWorkspace((prev) => {
      const remainingFolders = prev.folders.filter((f) => f.id !== folderId);
      let nextFolders = remainingFolders;
      let nextItems = prev.items;

      if (deleteItems) {
        nextItems = prev.items.filter((it) => it.folderId !== folderId);
      } else {
        const hasItemsToMove = prev.items.some((it) => it.folderId === folderId);
        let fallbackFolder =
          remainingFolders.find((f) => f.id === 'folder-archive') ||
          remainingFolders[0];

        if (hasItemsToMove && !fallbackFolder) {
          fallbackFolder = {
            id: `folder-inbox-${Date.now()}`,
            name: 'Quick Inbox',
            color: '#52525b',
            description: 'Uncategorized captures waiting for review',
            autoKeywords: [],
            createdAt: Date.now(),
          };
          nextFolders = [fallbackFolder];
        }

        if (fallbackFolder) {
          const targetId = fallbackFolder.id;
          nextItems = prev.items.map((it) =>
            it.folderId === folderId ? { ...it, folderId: targetId } : it
          );
        }
      }

      return {
        ...prev,
        folders: nextFolders,
        items: nextItems,
        mergeLinks: prev.mergeLinks.filter(
          (m) => m.sourceFolderId !== folderId && m.targetFolderId !== folderId
        ),
      };
    });

    if (selectedFolderId === folderId) {
      setSelectedFolderId('all');
    }
  };

  const handleCreateThreadLink = (
    sourceId: string,
    targetId: string,
    label: string
  ) => {
    const link: ProjectMergeLink = {
      id: `merge-${Date.now()}`,
      sourceFolderId: sourceId,
      targetFolderId: targetId,
      label,
      createdAt: Date.now(),
    };
    setWorkspace((prev) => ({
      ...prev,
      mergeLinks: [...prev.mergeLinks, link],
    }));
  };

  const handleRemoveThreadLink = (linkId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      mergeLinks: prev.mergeLinks.filter((m) => m.id !== linkId),
    }));
  };

  const handleCombineFolders = (sourceId: string, targetId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.folderId === sourceId ? { ...it, folderId: targetId } : it
      ),
      folders: prev.folders.filter((f) => f.id !== sourceId),
      mergeLinks: prev.mergeLinks.filter(
        (m) => m.sourceFolderId !== sourceId && m.targetFolderId !== sourceId
      ),
    }));
    if (selectedFolderId === sourceId) setSelectedFolderId(targetId);
  };

  const handleImportWorkspace = (restored: WorkspaceData) => {
    setWorkspace(restored);
    setSelectedFolderId('all');
    setActiveFilter('all');
    setSearchQuery('');
  };

  const handleResetDemoData = async () => {
    await clearWorkspaceStorage();
    setWorkspace({
      items: INITIAL_ITEMS,
      folders: INITIAL_FOLDERS,
      mergeLinks: INITIAL_MERGE_LINKS,
      settings: DEFAULT_SETTINGS,
    });
    setSelectedFolderId('all');
    setActiveFilter('all');
    setSearchQuery('');
  };

  const activeNote = workspace.items.find((i) => i.id === activeNoteId) || null;
  const isDark = workspace.settings.themeMode === 'dark';
  const isTransparentPinboard =
    activeView === 'pinboard' && workspace.settings.boardStyle === 'transparent';

  return (
    <div
      className={`min-h-screen flex flex-col font-sans ${
        isTransparentPinboard
          ? isDark
            ? 'bg-transparent text-zinc-100'
            : 'bg-transparent text-zinc-900'
          : isDark
          ? 'bg-zinc-950 text-zinc-100'
          : 'bg-stone-100 text-zinc-900'
      }`}
    >
      <HeaderBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchInputRef={searchInputRef}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        activeView={activeView}
        onViewChange={setActiveView}
        onOpenAdd={() => setAddModalOpen(true)}
        onCreateFolder={handleCreateFolder}
        settings={workspace.settings}
        onUpdateSettings={updateSettings}
        counts={counts}
      />

      {activeView === 'pinboard' ? (
        <>
          <FolderDrawer
            open={folderDrawerOpen}
            onClose={() => setFolderDrawerOpen(false)}
            folders={workspace.folders}
            selectedFolderId={selectedFolderId}
            onSelectFolder={setSelectedFolderId}
            onCreateFolder={handleCreateFolder}
            onDeleteFolder={handleDeleteFolder}
            onOpenMergeModal={() => setMergeModalOpen(true)}
            mergeLinks={workspace.mergeLinks}
            itemCountsByFolder={itemCountsByFolder}
            totalItemsCount={workspace.items.length}
            accentColor={workspace.settings.accentColor}
            isDark={isDark}
          />
          <PinboardView
            items={filteredItems}
            folders={workspace.folders}
            selectedFolderId={selectedFolderId}
            onOpenFolderDrawer={() => setFolderDrawerOpen(true)}
            mergeLinks={workspace.mergeLinks}
            settings={workspace.settings}
            onMoveItem={handleMoveItem}
            onTogglePin={handleTogglePin}
            onToggleStar={handleToggleStar}
            onOpenNote={(item) => setActiveNoteId(item.id)}
            onDeleteItem={handleDeleteItem}
            onAutoArrange={handleAutoArrange}
          />
        </>
      ) : (
        <SettingsView
          workspace={workspace}
          onUpdateSettings={updateSettings}
          onImportWorkspace={handleImportWorkspace}
          onResetDemoData={handleResetDemoData}
        />
      )}

      {activeNote && (
        <NoteDetailModal
          item={activeNote}
          folders={workspace.folders}
          isDark={isDark}
          accentColor={workspace.settings.accentColor}
          onClose={() => setActiveNoteId(null)}
          onSaveEdit={handleSaveEdit}
          onRestoreVersion={handleRestoreVersion}
          onTogglePin={handleTogglePin}
          onToggleStar={handleToggleStar}
          onDelete={handleDeleteItem}
        />
      )}

      {addModalOpen && (
        <AddEntryModal
          folders={workspace.folders}
          existingTags={existingTags}
          defaultFolderId={
            selectedFolderId === 'all'
              ? workspace.folders[0]?.id || ''
              : selectedFolderId
          }
          isDark={isDark}
          accentColor={workspace.settings.accentColor}
          autoCategorizeEnabled={workspace.settings.autoCategorizeEnabled}
          onClose={() => setAddModalOpen(false)}
          onCreate={handleCreateEntry}
        />
      )}

      {mergeModalOpen && (
        <MergeProjectsModal
          folders={workspace.folders}
          mergeLinks={workspace.mergeLinks}
          isDark={isDark}
          accentColor={workspace.settings.accentColor}
          onClose={() => setMergeModalOpen(false)}
          onCreateThreadLink={handleCreateThreadLink}
          onRemoveThreadLink={handleRemoveThreadLink}
          onCombineFolders={handleCombineFolders}
        />
      )}
    </div>
  );
}

export default App;
