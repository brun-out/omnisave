import React, { useState } from 'react';
import {
  Folder as FolderIcon,
  FolderPlus,
  GitMerge,
  Link2,
  Check,
  X,
  Trash2,
  Layers,
} from 'lucide-react';
import { Folder, ProjectMergeLink } from '../types/omnisave';

interface FolderDrawerProps {
  open: boolean;
  onClose: () => void;
  folders: Folder[];
  selectedFolderId: string | 'all';
  onSelectFolder: (id: string | 'all') => void;
  onCreateFolder: (name: string, color: string) => void;
  onDeleteFolder: (folderId: string, deleteItems: boolean) => void;
  onOpenMergeModal: () => void;
  mergeLinks: ProjectMergeLink[];
  itemCountsByFolder: Record<string, number>;
  totalItemsCount: number;
  accentColor: string;
  isDark: boolean;
}

const FOLDER_COLORS = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2'];

export const FolderDrawer: React.FC<FolderDrawerProps> = ({
  open,
  onClose,
  folders,
  selectedFolderId,
  onSelectFolder,
  onCreateFolder,
  onDeleteFolder,
  onOpenMergeModal,
  mergeLinks,
  itemCountsByFolder,
  totalItemsCount,
  accentColor,
  isDark,
}) => {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(FOLDER_COLORS[0]);
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null);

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

  const deleteTargetCount = folderToDelete
    ? itemCountsByFolder[folderToDelete.id] || 0
    : 0;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden={!open}
        className={`fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity duration-200 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Left Slide-Out Drawer (~half screen width on desktop) */}
      <aside
        aria-label="Project Folders Drawer"
        className={`fixed inset-y-0 left-0 z-50 w-[88vw] md:w-[50vw] max-w-2xl flex flex-col border-r shadow-2xl transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${
          isDark
            ? 'bg-zinc-950 border-zinc-800 text-zinc-100'
            : 'bg-white border-stone-200 text-zinc-900'
        }`}
      >
        {/* Drawer Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between gap-3 ${
            isDark ? 'border-zinc-800' : 'border-stone-200'
          }`}
        >
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              <Layers className="w-4 h-4" style={{ color: accentColor }} />
              <span>Folders &amp; Projects</span>
            </h2>
            <p className="text-xs opacity-65 mt-0.5 font-mono tabular-nums">
              {folders.length} folders · {totalItemsCount} total entries
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Close folders drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Actions Bar: Merge Projects & New Folder */}
        <div
          className={`px-6 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
            isDark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-stone-50 border-stone-200'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMergeModal();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition whitespace-nowrap ${
              mergeLinks.length > 0
                ? 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20'
                : isDark
                ? 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800'
                : 'border-stone-300 bg-white hover:bg-stone-100'
            }`}
          >
            <GitMerge className="w-3.5 h-3.5" />
            <span>Merge Projects</span>
            {mergeLinks.length > 0 && (
              <span className="font-mono tabular-nums">({mergeLinks.length})</span>
            )}
          </button>

          {!creating && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 whitespace-nowrap"
              style={{ backgroundColor: accentColor }}
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New Folder</span>
            </button>
          )}
        </div>

        {/* Inline New Folder Creator */}
        {creating && (
          <form
            onSubmit={submitFolder}
            className={`px-6 py-3 border-b flex items-center gap-2 ${
              isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-amber-50/50 border-stone-200'
            }`}
          >
            <input
              type="text"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Enter folder name..."
              className={`flex-1 rounded-xl px-3 py-2 text-xs border outline-none ${
                isDark
                  ? 'bg-zinc-800 border-zinc-700 text-white'
                  : 'bg-white border-stone-300 text-zinc-900'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                const idx = FOLDER_COLORS.indexOf(newColor);
                setNewColor(FOLDER_COLORS[(idx + 1) % FOLDER_COLORS.length]);
              }}
              className="w-7 h-7 rounded-full border-2 border-white/70 shrink-0 shadow-sm"
              style={{ backgroundColor: newColor }}
              title="Cycle folder color"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2 bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
            >
              <Check className="w-3.5 h-3.5" /> Create
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="p-2 rounded-xl opacity-60 hover:opacity-100"
              aria-label="Cancel folder creation"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Folder List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2">
          <button
            type="button"
            onClick={() => {
              onSelectFolder('all');
              onClose();
            }}
            className={`w-full flex items-center justify-between rounded-xl px-4 py-3 text-left border transition ${
              selectedFolderId === 'all'
                ? 'text-white border-transparent shadow-sm'
                : isDark
                ? 'bg-zinc-900 border-zinc-800 hover:bg-zinc-800/80'
                : 'bg-stone-50 border-stone-200 hover:bg-stone-100'
            }`}
            style={
              selectedFolderId === 'all' ? { backgroundColor: accentColor } : undefined
            }
          >
            <div>
              <p className="text-sm font-semibold">All Folders</p>
              <p className="text-xs opacity-75 mt-0.5">
                Show entries across every project folder
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums font-semibold">
              {totalItemsCount}
            </span>
          </button>

          {folders.map((folder) => {
            const isSelected = selectedFolderId === folder.id;
            const isMerged = mergedFolderIds.has(folder.id);
            const count = itemCountsByFolder[folder.id] || 0;

            return (
              <div
                key={folder.id}
                className={`flex items-center justify-between gap-2 rounded-xl border transition ${
                  isSelected
                    ? 'text-white border-transparent shadow-sm'
                    : isDark
                    ? 'bg-zinc-900 border-zinc-800 hover:bg-zinc-800/80'
                    : 'bg-white border-stone-200 hover:bg-stone-50'
                }`}
                style={isSelected ? { backgroundColor: folder.color } : undefined}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectFolder(folder.id);
                    onClose();
                  }}
                  className="flex-1 flex items-center justify-between gap-3 px-4 py-3 text-left min-w-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FolderIcon
                      className="w-4 h-4 shrink-0"
                      style={{ color: isSelected ? '#ffffff' : folder.color }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold truncate">
                          {folder.name}
                        </span>
                        {isMerged && (
                          <Link2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isSelected ? 'text-white' : 'text-red-500'
                            }`}
                            aria-label="Linked with Red Thread"
                          />
                        )}
                      </div>
                      {folder.description && (
                        <p className="text-xs opacity-70 truncate mt-0.5">
                          {folder.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold shrink-0">
                    {count}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFolderToDelete(folder);
                  }}
                  className={`mr-2 p-2 rounded-lg transition shrink-0 ${
                    isSelected
                      ? 'text-white/80 hover:text-white hover:bg-white/15'
                      : 'opacity-55 hover:opacity-100 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10'
                  }`}
                  title={`Delete folder "${folder.name}"`}
                  aria-label={`Delete folder ${folder.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Delete Folder Confirmation Modal */}
      {folderToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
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
                  Delete Folder Only (Keep Notes &amp; Links in Inbox)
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
