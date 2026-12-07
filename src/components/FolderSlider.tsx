import React, { useEffect, useRef, useState } from 'react';
import {
  Folder as FolderIcon,
  FolderPlus,
  ChevronLeft,
  ChevronRight,
  GitMerge,
  Link2,
  Check,
  X,
  Trash2,
} from 'lucide-react';
import { Folder, ProjectMergeLink } from '../types/omnisave';

interface FolderSliderProps {
  folders: Folder[];
  selectedFolderId: string | 'all';
  onSelectFolder: (id: string | 'all') => void;
  onCreateFolder: (name: string, color: string) => void;
  onDeleteFolder: (folderId: string, deleteItems: boolean) => void;
  onOpenMergeModal: () => void;
  mergeLinks: ProjectMergeLink[];
  itemCountsByFolder: Record<string, number>;
  accentColor: string;
  isDark: boolean;
}

const FOLDER_COLORS = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2'];

export const FolderSlider: React.FC<FolderSliderProps> = ({
  folders,
  selectedFolderId,
  onSelectFolder,
  onCreateFolder,
  onDeleteFolder,
  onOpenMergeModal,
  mergeLinks,
  itemCountsByFolder,
  accentColor,
  isDark,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(FOLDER_COLORS[0]);
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null);

  useEffect(() => {
    const checkOverflow = () => {
      const el = scrollRef.current;
      if (!el) return;
      setHasOverflow(el.scrollWidth > el.clientWidth + 4 || folders.length > 5);
    };
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [folders]);

  const scrollSlider = (dir: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -240 : 240, behavior: 'smooth' });
  };

  const submitFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateFolder(newName.trim(), newColor);
    setNewName('');
    setCreating(false);
  };

  const mergedFolderIds = new Set<string>();
  mergeLinks.forEach((m) => {
    mergedFolderIds.add(m.sourceFolderId);
    mergedFolderIds.add(m.targetFolderId);
  });

  const selectedFolder =
    selectedFolderId !== 'all'
      ? folders.find((f) => f.id === selectedFolderId) || null
      : null;

  const deleteTargetCount = folderToDelete
    ? itemCountsByFolder[folderToDelete.id] || 0
    : 0;

  return (
    <>
      <div
        className={`border-b px-4 py-2 flex items-center gap-2 ${
          isDark
            ? 'bg-zinc-900/75 border-zinc-800 text-zinc-100'
            : 'bg-stone-50/95 border-stone-200 text-zinc-800'
        }`}
      >
        {/* Slider Left Arrow when overflow occurs */}
        {hasOverflow && (
          <button
            onClick={() => scrollSlider('left')}
            className={`p-1.5 rounded-lg border shrink-0 transition ${
              isDark
                ? 'border-zinc-700 bg-zinc-800 hover:bg-zinc-700'
                : 'border-stone-200 bg-white hover:bg-stone-100'
            }`}
            aria-label="Scroll folders left"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Horizontal Folder Slider */}
        <div
          ref={scrollRef}
          className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth"
        >
          <button
            onClick={() => onSelectFolder('all')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap border transition shrink-0 ${
              selectedFolderId === 'all'
                ? 'text-white border-transparent shadow-sm'
                : isDark
                ? 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                : 'bg-white border-stone-200 text-zinc-700 hover:bg-stone-100'
            }`}
            style={
              selectedFolderId === 'all' ? { backgroundColor: accentColor } : undefined
            }
          >
            All Folders
          </button>

          {folders.map((folder) => {
            const isSelected = selectedFolderId === folder.id;
            const isMerged = mergedFolderIds.has(folder.id);
            const count = itemCountsByFolder[folder.id] || 0;

            return (
              <div
                key={folder.id}
                className={`group/folder inline-flex items-center rounded-xl border transition shrink-0 ${
                  isSelected
                    ? 'text-white border-transparent shadow-sm'
                    : isDark
                    ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                    : 'bg-white border-stone-200 text-zinc-800 hover:bg-stone-100'
                }`}
                style={isSelected ? { backgroundColor: folder.color } : undefined}
              >
                <button
                  onClick={() => onSelectFolder(folder.id)}
                  className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 text-xs font-medium whitespace-nowrap"
                  title={folder.description || folder.name}
                >
                  <FolderIcon
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: isSelected ? '#ffffff' : folder.color }}
                  />
                  <span>{folder.name}</span>
                  <span
                    className={`text-xs font-mono tabular-nums opacity-70 ${
                      isSelected ? 'text-white' : ''
                    }`}
                  >
                    ({count})
                  </span>
                  {isMerged && (
                    <Link2
                      className={`w-3 h-3 shrink-0 ${
                        isSelected ? 'text-white' : 'text-red-500'
                      }`}
                      aria-label="Linked with Red Thread"
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFolderToDelete(folder);
                  }}
                  className={`pr-2 pl-1 py-1.5 rounded-r-xl transition ${
                    isSelected
                      ? 'text-white/80 hover:text-white'
                      : 'opacity-50 group-hover/folder:opacity-90 hover:text-red-500'
                  }`}
                  title={`Delete folder "${folder.name}"`}
                  aria-label={`Delete folder ${folder.name}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Slider Right Arrow */}
        {hasOverflow && (
          <button
            onClick={() => scrollSlider('right')}
            className={`p-1.5 rounded-lg border shrink-0 transition ${
              isDark
                ? 'border-zinc-700 bg-zinc-800 hover:bg-zinc-700'
                : 'border-stone-200 bg-white hover:bg-stone-100'
            }`}
            aria-label="Scroll folders right"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Quick Inline New Folder Creator */}
        {creating ? (
          <form onSubmit={submitFolder} className="flex items-center gap-1.5 shrink-0">
            <input
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Folder name..."
              className={`w-32 sm:w-40 rounded-lg px-2.5 py-1 text-xs border outline-none ${
                isDark
                  ? 'bg-zinc-800 border-zinc-600 text-white'
                  : 'bg-white border-stone-300 text-zinc-900'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                const idx = FOLDER_COLORS.indexOf(newColor);
                setNewColor(FOLDER_COLORS[(idx + 1) % FOLDER_COLORS.length]);
              }}
              className="w-5 h-5 rounded-full border border-white/60 shrink-0"
              style={{ backgroundColor: newColor }}
              title="Cycle folder color"
            />
            <button
              type="submit"
              className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
              title="Create Folder"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <button
            onClick={() => setCreating(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border shrink-0 whitespace-nowrap transition ${
              isDark
                ? 'border-zinc-700 bg-zinc-800/80 hover:bg-zinc-800'
                : 'border-stone-200 bg-white hover:bg-stone-100'
            }`}
            title="New Folder"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span className="hidden md:inline">New Folder</span>
          </button>
        )}

        {/* Explicit Delete Selected Folder button when a folder is active */}
        {selectedFolder && (
          <button
            type="button"
            onClick={() => setFolderToDelete(selectedFolder)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 shrink-0 whitespace-nowrap transition"
            title={`Delete "${selectedFolder.name}"`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Delete Folder</span>
          </button>
        )}

        {/* Merge Projects Trigger */}
        <button
          onClick={onOpenMergeModal}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border shrink-0 whitespace-nowrap transition ${
            mergeLinks.length > 0
              ? 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20'
              : isDark
              ? 'border-zinc-700 bg-zinc-800/80 hover:bg-zinc-800'
              : 'border-stone-200 bg-white hover:bg-stone-100'
          }`}
          title="Merge or Link Project Folders with Red Threads"
        >
          <GitMerge className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Merge Projects</span>
          {mergeLinks.length > 0 && (
            <span className="font-mono tabular-nums text-xs">({mergeLinks.length})</span>
          )}
        </button>
      </div>

      {/* Delete Folder Confirmation Modal */}
      {folderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 ${
              isDark
                ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
                : 'bg-white border-stone-200 text-zinc-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base">
                    Delete &ldquo;{folderToDelete.name}&rdquo;?
                  </h3>
                  <p className="text-xs opacity-70 mt-0.5 font-mono tabular-nums">
                    {deleteTargetCount === 0
                      ? 'This folder is empty.'
                      : `Contains ${deleteTargetCount} saved ${
                          deleteTargetCount === 1 ? 'entry' : 'entries'
                        }.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFolderToDelete(null)}
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteTargetCount > 0 ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteFolder(folderToDelete.id, false);
                    setFolderToDelete(null);
                  }}
                  className={`w-full rounded-xl px-4 py-2.5 text-xs font-semibold border text-left transition ${
                    isDark
                      ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700'
                      : 'bg-stone-50 border-stone-300 hover:bg-stone-100'
                  }`}
                >
                  Delete Folder Only (Keep Notes & Links in Inbox)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteFolder(folderToDelete.id, true);
                    setFolderToDelete(null);
                  }}
                  className="w-full rounded-xl px-4 py-2.5 text-xs font-semibold bg-red-600 text-white hover:bg-red-500 text-left transition"
                >
                  Delete Folder &amp; All {deleteTargetCount}{' '}
                  {deleteTargetCount === 1 ? 'Entry' : 'Entries'} Inside
                </button>
              </div>
            ) : (
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFolderToDelete(null)}
                  className="rounded-xl px-4 py-2 text-xs font-medium border border-current/20"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteFolder(folderToDelete.id, true);
                    setFolderToDelete(null);
                  }}
                  className="rounded-xl px-4 py-2 text-xs font-semibold bg-red-600 text-white hover:bg-red-500"
                >
                  Delete Folder
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
