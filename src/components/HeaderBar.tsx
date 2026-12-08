import React, { useState } from 'react';
import {
  Search,
  Plus,
  Settings,
  Sun,
  Moon,
  Palette,
  Star,
  X,
  LayoutGrid,
  FolderPlus,
  Image as ImageIcon,
  Check,
} from 'lucide-react';
import { FloppyLogo } from './FloppyLogo';
import { ACCENT_PRESETS } from '../data/seedData';
import { AppSettings, ItemType } from '../types/omnisave';

export type FilterType = 'all' | ItemType | 'starred';

interface HeaderBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  activeFilter: FilterType;
  onFilterChange: (f: FilterType) => void;
  activeView: 'pinboard' | 'settings';
  onViewChange: (v: 'pinboard' | 'settings') => void;
  onOpenAdd: () => void;
  onCreateFolder: (name: string, color: string) => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  counts: {
    pinned: number;
    total: number;
    scanning: number;
  };
}

const FILTER_CHIPS: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ai-chat', label: 'AI Chats' },
  { id: 'prompt', label: 'Prompts' },
  { id: 'link', label: 'Links' },
  { id: 'image', label: 'Images' },
  { id: 'pdf', label: 'PDFs' },
  { id: 'markdown', label: 'Markdown' },
  { id: 'document', label: 'Docs' },
  { id: 'starred', label: 'Starred' },
];

const FOLDER_COLORS = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2'];

export const HeaderBar: React.FC<HeaderBarProps> = ({
  searchQuery,
  onSearchChange,
  searchInputRef,
  activeFilter,
  onFilterChange,
  activeView,
  onViewChange,
  onOpenAdd,
  onCreateFolder,
  settings,
  onUpdateSettings,
  counts,
}) => {
  const [themeOpen, setThemeOpen] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderColor, setFolderColor] = useState(FOLDER_COLORS[0]);
  const isDark = settings.themeMode === 'dark';

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    onCreateFolder(folderName.trim(), folderColor);
    setFolderName('');
    setNewFolderOpen(false);
  };

  const handleUploadBackgroundImage = (e: React.ChangeEvent<HTMLInputElement>) => {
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
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
        isDark
          ? 'bg-zinc-950/90 border-zinc-800 text-zinc-100'
          : 'bg-white/90 border-stone-200 text-zinc-900'
      }`}
    >
      <div className="mx-auto max-w-[1600px] px-4 py-2.5 flex flex-wrap items-center gap-4">
        {/* Brand Identity */}
        <button
          onClick={() => onViewChange('pinboard')}
          className="flex items-center gap-2.5 text-left group shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2"
          title="Return to Pinboard"
        >
          <FloppyLogo size={42} className="transition-transform group-hover:-rotate-3" />
          <div>
            <div className="font-bold tracking-tight text-lg leading-none">
              OmniSave
            </div>
            <div className="text-xs opacity-65 mt-1 flex items-center gap-1.5 font-mono tabular-nums">
              <span>{counts.pinned} pinned</span>
              <span aria-hidden="true">·</span>
              <span>{counts.total} total</span>
              {counts.scanning > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    OCR scanning ({counts.scanning})
                  </span>
                </>
              )}
            </div>
          </div>
        </button>

        {/* Global Instant Search Bar */}
        <div className="relative flex-1 min-w-[220px] max-w-xl">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes, OCR text, links, tags, বাংলা...  (/)"
            className={`w-full rounded-xl pl-9 pr-8 py-2 text-sm border outline-none transition ${
              isDark
                ? 'bg-zinc-900 border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500'
                : 'bg-stone-100/80 border-stone-200 text-zinc-900 placeholder:text-zinc-500 focus:bg-white focus:border-zinc-400'
            }`}
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Right Action Controls: Theme/Background, Settings, New Folder (+), + Add Entry */}
        <div className="flex items-center gap-2 ml-auto shrink-0">
          {/* Dynamic Theme & Pinboard Background Popover */}
          <div className="relative">
            <button
              onClick={() => {
                setThemeOpen((v) => !v);
                setNewFolderOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium border transition whitespace-nowrap shrink-0 ${
                isDark
                  ? 'bg-zinc-900 border-zinc-700 hover:bg-zinc-800'
                  : 'bg-white border-stone-200 hover:bg-stone-50'
              }`}
              title="Theme, Pinboard Background & Accent"
            >
              {isDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">Theme</span>
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/50"
                style={{ backgroundColor: settings.accentColor }}
              />
            </button>

            {themeOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setThemeOpen(false)}
                />
                <div
                  className={`absolute right-0 mt-2 w-72 rounded-2xl border p-4 shadow-xl z-50 space-y-3.5 ${
                    isDark
                      ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
                      : 'bg-white border-stone-200 text-zinc-900'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold opacity-65 mb-2">
                      Appearance Mode
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => onUpdateSettings({ themeMode: 'daylight' })}
                        className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium border ${
                          settings.themeMode === 'daylight'
                            ? 'border-zinc-900 bg-amber-50 text-zinc-900'
                            : 'border-transparent bg-black/5 dark:bg-white/5'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5" /> Daylight
                      </button>
                      <button
                        onClick={() => onUpdateSettings({ themeMode: 'dark' })}
                        className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium border ${
                          settings.themeMode === 'dark'
                            ? 'border-white bg-zinc-800 text-white'
                            : 'border-transparent bg-black/5 dark:bg-white/5'
                        }`}
                      >
                        <Moon className="w-3.5 h-3.5" /> Dark
                      </button>
                    </div>
                  </div>

                  {/* Pinboard Background Surface (Cork, Grid, Transparent, + Custom Image) */}
                  <div>
                    <p className="text-xs font-semibold opacity-65 mb-2 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" /> Pinboard Background
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ boardStyle: 'cork' })}
                        className={`rounded-xl py-2 px-2.5 text-xs font-medium border text-left transition ${
                          settings.boardStyle === 'cork'
                            ? 'border-amber-600 bg-amber-500/15 font-semibold'
                            : 'border-current/15 hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        {isDark ? 'Pegboard' : 'Corkboard'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ boardStyle: 'grid' })}
                        className={`rounded-xl py-2 px-2.5 text-xs font-medium border text-left transition ${
                          settings.boardStyle === 'grid'
                            ? 'border-blue-600 bg-blue-500/15 font-semibold'
                            : 'border-current/15 hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        Studio Grid
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ boardStyle: 'transparent' })}
                        className={`rounded-xl py-2 px-2.5 text-xs font-medium border text-left transition ${
                          settings.boardStyle === 'transparent'
                            ? 'border-emerald-600 bg-emerald-500/15 font-semibold'
                            : 'border-current/15 hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        Transparent
                      </button>
                      <label
                        className={`flex items-center gap-1.5 rounded-xl py-2 px-2.5 text-xs font-medium border cursor-pointer transition ${
                          settings.boardStyle === 'custom'
                            ? 'border-violet-600 bg-violet-500/15 font-semibold'
                            : 'border-dashed border-current/35 hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                        title="Upload custom pinboard background image"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {settings.customBoardImage ? 'Image' : 'Upload'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadBackgroundImage}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    {settings.customBoardImage && (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-current/15 p-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ boardStyle: 'custom' })}
                          className="flex items-center gap-2 min-w-0 text-left"
                        >
                          <img
                            src={settings.customBoardImage}
                            alt="Custom pinboard background"
                            className="w-9 h-6 rounded object-cover shrink-0"
                          />
                          <span className="text-[11px] font-medium truncate">
                            {settings.boardStyle === 'custom'
                              ? 'Wallpaper active'
                              : 'Apply wallpaper'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              customBoardImage: undefined,
                              boardStyle:
                                settings.boardStyle === 'custom'
                                  ? 'cork'
                                  : settings.boardStyle,
                            })
                          }
                          className="p-1 rounded hover:text-red-500 opacity-70 hover:opacity-100"
                          title="Clear custom image"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold opacity-65 mb-2 flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5" /> Accent Palette
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      {ACCENT_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => onUpdateSettings({ accentColor: p.hex })}
                          title={p.name}
                          className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                            settings.accentColor.toLowerCase() === p.hex.toLowerCase()
                              ? 'border-zinc-900 dark:border-white scale-110'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: p.hex }}
                        />
                      ))}
                      <label
                        className="w-6 h-6 rounded-full border border-dashed border-current/40 flex items-center justify-center cursor-pointer text-xs font-bold"
                        title="Custom Hex Color"
                      >
                        +
                        <input
                          type="color"
                          value={settings.accentColor}
                          onChange={(e) =>
                            onUpdateSettings({ accentColor: e.target.value })
                          }
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Pinboard / Settings Toggle */}
          <button
            onClick={() =>
              onViewChange(activeView === 'settings' ? 'pinboard' : 'settings')
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium border transition whitespace-nowrap shrink-0 ${
              activeView === 'settings'
                ? 'text-white border-transparent'
                : isDark
                ? 'bg-zinc-900 border-zinc-700 hover:bg-zinc-800'
                : 'bg-white border-stone-200 hover:bg-stone-50'
            }`}
            style={
              activeView === 'settings'
                ? { backgroundColor: settings.accentColor }
                : undefined
            }
          >
            {activeView === 'settings' ? (
              <>
                <LayoutGrid className="w-3.5 h-3.5" /> Pinboard
              </>
            ) : (
              <>
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Settings</span>
              </>
            )}
          </button>

          {/* Creation Actions Grouped Together: New Folder (+) & + Add Entry */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNewFolderOpen((v) => !v);
                setThemeOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium border transition whitespace-nowrap shrink-0 ${
                isDark
                  ? 'bg-zinc-900 border-zinc-700 hover:bg-zinc-800'
                  : 'bg-white border-stone-200 hover:bg-stone-50'
              }`}
              title="Create New Folder"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Folder</span>
              <Plus className="w-3 h-3 opacity-70" />
            </button>

            {newFolderOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNewFolderOpen(false)}
                />
                <form
                  onSubmit={handleCreateFolderSubmit}
                  className={`absolute right-0 mt-2 w-64 rounded-2xl border p-3.5 shadow-xl z-50 space-y-3 ${
                    isDark
                      ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
                      : 'bg-white border-stone-200 text-zinc-900'
                  }`}
                >
                  <p className="text-xs font-semibold">Create New Folder</p>
                  <input
                    type="text"
                    autoFocus
                    value={folderName}
                    onChange={(e) => setFolderName(e.target.value)}
                    placeholder="e.g., Reading List, বাংলা..."
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                      isDark
                        ? 'bg-zinc-800 border-zinc-700 text-white'
                        : 'bg-white border-stone-300 text-zinc-900'
                    }`}
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {FOLDER_COLORS.map((c) => (
                        <button
                          type="button"
                          key={c}
                          onClick={() => setFolderColor(c)}
                          className={`w-5 h-5 rounded-full border-2 ${
                            folderColor === c
                              ? 'border-zinc-900 dark:border-white scale-110'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: settings.accentColor }}
                    >
                      <Check className="w-3.5 h-3.5" /> Create
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>

          {/* + Add Entry CTA */}
          <button
            onClick={onOpenAdd}
            title="Add Entry (Shortcut: N)"
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0"
            style={{ backgroundColor: settings.accentColor }}
          >
            <Plus className="w-4 h-4" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      {/* Quick Filter Chips Bar */}
      {activeView === 'pinboard' && (
        <div
          className={`border-t px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
            isDark ? 'border-zinc-800/80' : 'border-stone-200/80'
          }`}
        >
          {FILTER_CHIPS.map((chip) => {
            const active = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                onClick={() => onFilterChange(chip.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'text-white shadow-sm'
                    : isDark
                    ? 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    : 'bg-stone-100 text-zinc-700 hover:bg-stone-200'
                }`}
                style={active ? { backgroundColor: settings.accentColor } : undefined}
              >
                {chip.id === 'starred' && (
                  <Star className="w-3 h-3 fill-current" />
                )}
                {chip.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
