import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  Languages,
  Upload,
  AlertCircle,
  Keyboard,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { ACCENT_PRESETS } from '../data/seedData';
import { AppSettings, WorkspaceData } from '../types/omnisave';
import {
  createFullZipBackup,
  importBackupFile,
  triggerBlobDownload,
} from '../utils/zipBackup';
import { FloppyLogo } from './FloppyLogo';

interface SettingsViewProps {
  workspace: WorkspaceData;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportWorkspace: (data: WorkspaceData) => void;
  onResetDemoData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  workspace,
  onUpdateSettings,
  onImportWorkspace,
  onResetDemoData,
}) => {
  const { settings } = workspace;
  const isDark = settings.themeMode === 'dark';
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleFullZipBackup = async () => {
    setExporting(true);
    setBackupFeedback(null);
    try {
      const blob = await createFullZipBackup(workspace);
      const stamp = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(blob, `OmniSave-Backup-${stamp}.zip`);
      setBackupFeedback({
        type: 'success',
        message: `Bundled ${workspace.items.length} entries & attachments into OmniSave-Backup-${stamp}.zip`,
      });
    } catch {
      setBackupFeedback({
        type: 'error',
        message: 'Failed to create ZIP archive. Please try again.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleImportRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImporting(true);
    setBackupFeedback(null);
    try {
      const restored = await importBackupFile(file);
      onImportWorkspace(restored);
      setBackupFeedback({
        type: 'success',
        message: `Restored ${restored.items.length} entries across ${restored.folders.length} folders from ${file.name}.`,
      });
    } catch (err) {
      setBackupFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Could not parse backup file. Ensure it is a valid .zip or .json OmniSave backup.',
      });
    } finally {
      setImporting(false);
    }
  };

  const totalAttachments = workspace.items.filter((i) => i.attachment).length;

  return (
    <div
      className={`min-h-[calc(100vh-110px)] py-8 px-4 sm:px-6 ${
        isDark ? 'bg-zinc-950 text-zinc-100' : 'bg-stone-100 text-zinc-900'
      }`}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header Card */}
        <div
          className={`rounded-2xl border p-6 flex flex-wrap items-center justify-between gap-4 ${
            isDark
              ? 'bg-zinc-900 border-zinc-800'
              : 'bg-white border-stone-200 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-4">
            <FloppyLogo size={56} />
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                OmniSave Workspace Settings
              </h1>
              <p className="text-xs opacity-70 mt-0.5">
                Configure theme, pinboard textures, OCR automation, UTF-8 language
                processing, and full ZIP export or restore.
              </p>
            </div>
          </div>
          <div className="text-right text-xs opacity-75 font-mono tabular-nums">
            <p className="font-semibold">{workspace.items.length} Saved Entries</p>
            <p>
              {workspace.folders.length} Folders · {totalAttachments} Binary Files
            </p>
          </div>
        </div>

        {/* One-Click Full Data ZIP Backup & Restore */}
        <section
          className={`rounded-2xl border p-6 ${
            isDark
              ? 'bg-zinc-900 border-zinc-800'
              : 'bg-white border-stone-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-lg">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Archive className="w-4 h-4 text-emerald-500" />
                Full Data Backup & Restore (.ZIP / .JSON)
              </h2>
              <p className="text-xs opacity-75 mt-1 leading-relaxed">
                Bundle all saved notes, AI chats, prompts, Markdown files, external
                links, OCR metadata, uploaded images, PDFs, and documents into a UTF-8{' '}
                <code>.zip</code> archive—or import a saved backup to restore your workspace.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold border cursor-pointer transition whitespace-nowrap ${
                  isDark
                    ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700'
                    : 'bg-stone-50 border-stone-300 hover:bg-stone-100'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>{importing ? 'Restoring...' : 'Import Backup (.zip / .json)'}</span>
                <input
                  type="file"
                  accept=".zip,.json"
                  onChange={handleImportRestore}
                  disabled={importing}
                  className="sr-only"
                />
              </label>

              <button
                onClick={handleFullZipBackup}
                disabled={exporting}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow transition hover:brightness-110 disabled:opacity-60 whitespace-nowrap"
                style={{ backgroundColor: settings.accentColor }}
              >
                <Download className="w-4 h-4" />
                {exporting ? 'Packaging .ZIP...' : 'Download Full Backup (.zip)'}
              </button>
            </div>
          </div>

          {backupFeedback && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                backupFeedback.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-500/15 text-red-700 dark:text-red-300'
              }`}
            >
              {backupFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{backupFeedback.message}</span>
            </div>
          )}
        </section>

        {/* Theme & Pinboard Appearance */}
        <section
          className={`rounded-2xl border p-6 space-y-5 ${
            isDark
              ? 'bg-zinc-900 border-zinc-800'
              : 'bg-white border-stone-200 shadow-sm'
          }`}
        >
          <h2 className="text-base font-bold flex items-center gap-2">
            <Palette className="w-4 h-4" /> Theme & Visual Pinboard Surface
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-2">Theme Mode</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onUpdateSettings({ themeMode: 'daylight' })}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium border ${
                    settings.themeMode === 'daylight'
                      ? 'border-zinc-900 bg-amber-50 text-zinc-900'
                      : 'border-current/15'
                  }`}
                >
                  <Sun className="w-4 h-4" /> Daylight
                </button>
                <button
                  onClick={() => onUpdateSettings({ themeMode: 'dark' })}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium border ${
                    settings.themeMode === 'dark'
                      ? 'border-white bg-zinc-800 text-white'
                      : 'border-current/15'
                  }`}
                >
                  <Moon className="w-4 h-4" /> High-Contrast Dark
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2">
                Pinboard Background Surface
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onUpdateSettings({ boardStyle: 'cork' })}
                  className={`rounded-xl py-2.5 px-3 text-xs font-medium border text-left transition ${
                    settings.boardStyle === 'cork'
                      ? 'border-amber-600 bg-amber-500/15 font-semibold'
                      : 'border-current/15 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {isDark ? 'Dark Pegboard' : 'Warm Corkboard'}
                </button>
                <button
                  onClick={() => onUpdateSettings({ boardStyle: 'grid' })}
                  className={`rounded-xl py-2.5 px-3 text-xs font-medium border text-left transition ${
                    settings.boardStyle === 'grid'
                      ? 'border-blue-600 bg-blue-500/15 font-semibold'
                      : 'border-current/15 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  Studio Grid
                </button>
                <button
                  onClick={() => onUpdateSettings({ boardStyle: 'transparent' })}
                  className={`rounded-xl py-2.5 px-3 text-xs font-medium border text-left transition ${
                    settings.boardStyle === 'transparent'
                      ? 'border-emerald-600 bg-emerald-500/15 font-semibold'
                      : 'border-current/15 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  Transparent
                </button>
                <label
                  className={`flex items-center justify-between gap-2 rounded-xl py-2.5 px-3 text-xs font-medium border cursor-pointer transition ${
                    settings.boardStyle === 'custom'
                      ? 'border-violet-600 bg-violet-500/15 font-semibold'
                      : 'border-dashed border-current/30 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{settings.customBoardImage ? 'Change Image' : '+ Upload Image'}</span>
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const dataUrl = String(reader.result || '');
                        if (dataUrl) {
                          onUpdateSettings({
                            boardStyle: 'custom',
                            customBoardImage: dataUrl,
                          });
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              {settings.customBoardImage && (
                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-current/15 p-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ boardStyle: 'custom' })}
                    className="flex items-center gap-2.5 min-w-0 text-left"
                  >
                    <img
                      src={settings.customBoardImage}
                      alt="Custom pinboard wallpaper"
                      className="w-12 h-8 rounded-lg object-cover border border-black/10 shrink-0"
                    />
                    <span className="text-xs font-medium truncate">
                      {settings.boardStyle === 'custom'
                        ? 'Custom Wallpaper Active'
                        : 'Click to apply saved wallpaper'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        customBoardImage: undefined,
                        boardStyle: settings.boardStyle === 'custom' ? 'cork' : settings.boardStyle,
                      })
                    }
                    className="p-1.5 rounded-lg opacity-65 hover:opacity-100 hover:text-red-500"
                    title="Remove custom wallpaper"
                    aria-label="Remove custom wallpaper"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">Accent Palette</label>
            <div className="flex flex-wrap items-center gap-3">
              {ACCENT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onUpdateSettings({ accentColor: p.hex })}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium border ${
                    settings.accentColor.toLowerCase() === p.hex.toLowerCase()
                      ? 'border-current font-bold'
                      : 'border-current/15 opacity-80'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: p.hex }}
                  />
                  {p.name}
                </button>
              ))}
              <label className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium border border-dashed border-current/30 cursor-pointer">
                <input
                  type="color"
                  value={settings.accentColor}
                  onChange={(e) => onUpdateSettings({ accentColor: e.target.value })}
                  className="w-4 h-4 rounded cursor-pointer bg-transparent"
                />
                Custom Hex
              </label>
            </div>
          </div>
        </section>

        {/* Intelligence, OCR & Multi-Language UTF-8 Settings */}
        <section
          className={`rounded-2xl border p-6 space-y-4 ${
            isDark
              ? 'bg-zinc-900 border-zinc-800'
              : 'bg-white border-stone-200 shadow-sm'
          }`}
        >
          <h2 className="text-base font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Automated OCR, Red Threads & UTF-8 Language Processing
          </h2>

          <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
            <div>
              <p className="text-xs font-semibold">
                Background OCR & Content Tagging
              </p>
              <p className="text-[11px] opacity-65">
                Automatically scan uploaded images, PDFs, and documents to attach
                searchable metadata tags.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoOcrEnabled}
              onChange={(e) => onUpdateSettings({ autoOcrEnabled: e.target.checked })}
              className="w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
            <div>
              <p className="text-xs font-semibold">
                Automatic Folder Categorization
              </p>
              <p className="text-[11px] opacity-65">
                Match keywords (English & বাংলা) to route new entries into matching
                project folders.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoCategorizeEnabled}
              onChange={(e) =>
                onUpdateSettings({ autoCategorizeEnabled: e.target.checked })
              }
              className="w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
            <div>
              <p className="text-xs font-semibold">
                Show Visual Red Threads on Pinboard
              </p>
              <p className="text-[11px] opacity-65">
                Render realistic crimson threads connecting pinned items from merged
                projects.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.showRedThreads}
              onChange={(e) => onUpdateSettings({ showRedThreads: e.target.checked })}
              className="w-4 h-4"
            />
          </label>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 dark:border-white/10">
            <div className="flex items-center gap-2 text-xs">
              <Languages className="w-4 h-4 opacity-70" />
              <span className="font-semibold">Text & OCR Script Priority:</span>
            </div>
            <select
              value={settings.languageHint}
              onChange={(e) =>
                onUpdateSettings({
                  languageHint: e.target.value as AppSettings['languageHint'],
                })
              }
              className={`rounded-xl border px-3 py-1.5 text-xs outline-none ${
                isDark
                  ? 'bg-zinc-800 border-zinc-700'
                  : 'bg-white border-stone-300'
              }`}
            >
              <option value="auto">UTF-8 Bilingual (English + বাংলা)</option>
              <option value="en">English Primary</option>
              <option value="bn">বাংলা (Bangla Primary)</option>
            </select>
          </div>
        </section>

        {/* Keyboard Shortcuts Reference */}
        <section
          className={`rounded-2xl border p-6 space-y-3 ${
            isDark
              ? 'bg-zinc-900 border-zinc-800'
              : 'bg-white border-stone-200 shadow-sm'
          }`}
        >
          <h2 className="text-base font-bold flex items-center gap-2">
            <Keyboard className="w-4 h-4" /> Keyboard Shortcuts
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-current/10 px-3 py-2">
              <span className="opacity-75">Focus Search</span>
              <kbd className="font-mono font-semibold">/ or ⌘K</kbd>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-current/10 px-3 py-2">
              <span className="opacity-75">New Entry</span>
              <kbd className="font-mono font-semibold">N</kbd>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-current/10 px-3 py-2">
              <span className="opacity-75">Close Modal</span>
              <kbd className="font-mono font-semibold">Esc</kbd>
            </div>
          </div>
        </section>

        {/* Workspace Maintenance */}
        <section
          className={`rounded-2xl border p-6 flex flex-wrap items-center justify-between gap-4 ${
            isDark
              ? 'bg-zinc-900 border-zinc-800'
              : 'bg-white border-stone-200 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs opacity-75">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            All data is persisted locally in IndexedDB with full UTF-8 fidelity.
          </div>
          <button
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium border border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Restore Default Sample Archive
          </button>
        </section>
      </div>
    </div>
  );
};
