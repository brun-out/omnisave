import React, { useState } from 'react';
import { GitMerge, Link2, Trash2, X } from 'lucide-react';
import { Folder, ProjectMergeLink } from '../types/omnisave';

interface MergeProjectsModalProps {
  folders: Folder[];
  mergeLinks: ProjectMergeLink[];
  isDark: boolean;
  accentColor: string;
  onClose: () => void;
  onCreateThreadLink: (sourceId: string, targetId: string, label: string) => void;
  onRemoveThreadLink: (linkId: string) => void;
  onCombineFolders: (sourceId: string, targetId: string) => void;
}

export const MergeProjectsModal: React.FC<MergeProjectsModalProps> = ({
  folders,
  mergeLinks,
  isDark,
  accentColor,
  onClose,
  onCreateThreadLink,
  onRemoveThreadLink,
  onCombineFolders,
}) => {
  const [sourceId, setSourceId] = useState(folders[0]?.id || '');
  const [targetId, setTargetId] = useState(folders[1]?.id || folders[0]?.id || '');
  const [label, setLabel] = useState('');
  const [mode, setMode] = useState<'thread' | 'combine'>('thread');

  const folderMap = new Map(folders.map((f) => [f.id, f]));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceId || !targetId || sourceId === targetId) return;
    if (mode === 'thread') {
      onCreateThreadLink(
        sourceId,
        targetId,
        label.trim() ||
          `${folderMap.get(sourceId)?.name} ↔ ${folderMap.get(targetId)?.name}`
      );
      setLabel('');
    } else {
      onCombineFolders(sourceId, targetId);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div
        className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
            : 'bg-white border-stone-200 text-zinc-900'
        }`}
      >
        <div
          className={`flex items-center justify-between px-5 py-3.5 border-b ${
            isDark ? 'border-zinc-800' : 'border-stone-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <GitMerge className="w-4 h-4 text-red-500" />
            <h2 className="font-bold text-base">Merge & Link Project Folders</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Mode Switch */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('thread')}
              className={`rounded-xl p-2.5 text-left border transition ${
                mode === 'thread'
                  ? 'border-red-500 bg-red-500/10'
                  : 'border-current/15 opacity-75'
              }`}
            >
              <p className="text-xs font-bold flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-red-500" /> Red Thread Link
              </p>
              <p className="text-[11px] opacity-75 mt-0.5">
                Visually connect pinned items between two projects with red string.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('combine')}
              className={`rounded-xl p-2.5 text-left border transition ${
                mode === 'combine'
                  ? 'border-blue-500 bg-blue-500/10'
                  : 'border-current/15 opacity-75'
              }`}
            >
              <p className="text-xs font-bold flex items-center gap-1.5">
                <GitMerge className="w-3.5 h-3.5 text-blue-500" /> Hard Merge Folders
              </p>
              <p className="text-[11px] opacity-75 mt-0.5">
                Move all entries from Source folder into Target folder.
              </p>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Source Project Folder
                </label>
                <select
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                    isDark
                      ? 'bg-zinc-800 border-zinc-700'
                      : 'bg-white border-stone-300'
                  }`}
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Target Project Folder
                </label>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                    isDark
                      ? 'bg-zinc-800 border-zinc-700'
                      : 'bg-white border-stone-300'
                  }`}
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {mode === 'thread' && (
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Red Thread Label (optional)
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g., AI + UI Research Thread"
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                    isDark
                      ? 'bg-zinc-800 border-zinc-700'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>
            )}

            {sourceId === targetId && (
              <p className="text-xs text-red-500">
                Please choose two different folders.
              </p>
            )}

            <button
              type="submit"
              disabled={sourceId === targetId || folders.length < 2}
              className="w-full rounded-xl py-2 text-xs font-semibold text-white disabled:opacity-50"
              style={{
                backgroundColor: mode === 'thread' ? '#dc2626' : accentColor,
              }}
            >
              {mode === 'thread'
                ? 'Connect with Red Thread on Pinboard'
                : 'Merge Source Folder into Target'}
            </button>
          </form>

          {/* Existing Red Thread Links */}
          <div>
            <p className="text-xs font-bold mb-2">Active Red Thread Links</p>
            {mergeLinks.length === 0 ? (
              <p className="text-xs opacity-60">No active red thread links yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {mergeLinks.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                      isDark
                        ? 'bg-zinc-800/60 border-zinc-700'
                        : 'bg-stone-50 border-stone-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Link2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      <span className="truncate font-medium">
                        {folderMap.get(m.sourceFolderId)?.name || 'Deleted'} ↔{' '}
                        {folderMap.get(m.targetFolderId)?.name || 'Deleted'}
                      </span>
                    </div>
                    <button
                      onClick={() => onRemoveThreadLink(m.id)}
                      className="p-1 text-red-500 hover:bg-red-500/10 rounded"
                      title="Remove thread"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
