import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Upload, Link2, Sparkles, Pin, Tag, Plus } from 'lucide-react';
import { Folder, ItemType, StickyColor } from '../types/omnisave';
import { fetchLinkPreview } from '../utils/linkPreview';
import { extractAutoTags } from '../utils/scanner';

interface AddEntryModalProps {
  folders: Folder[];
  existingTags: string[];
  defaultFolderId: string;
  isDark: boolean;
  accentColor: string;
  autoCategorizeEnabled: boolean;
  onClose: () => void;
  onCreate: (payload: {
    type: ItemType;
    title: string;
    content: string;
    url?: string;
    linkPreview?: Awaited<ReturnType<typeof fetchLinkPreview>>;
    attachment?: {
      name: string;
      mimeType: string;
      size: number;
      dataUrl: string;
    };
    tags: string[];
    folderId: string;
    pinned: boolean;
    stickyColor: StickyColor;
    autoCategorize: boolean;
  }) => void;
}

const ENTRY_TYPES: { id: ItemType; label: string }[] = [
  { id: 'ai-chat', label: 'AI Chat' },
  { id: 'prompt', label: 'Text Prompt' },
  { id: 'link', label: 'Web / Video Link' },
  { id: 'markdown', label: 'Markdown' },
  { id: 'image', label: 'Image' },
  { id: 'pdf', label: 'PDF' },
  { id: 'document', label: 'Document' },
];

const TYPE_CONTEXT_TAGS: Record<ItemType, string[]> = {
  'ai-chat': ['ai-chat', 'llm', 'conversation'],
  prompt: ['prompt', 'system-prompt', 'workflow'],
  link: ['bookmark', 'reference', 'web'],
  markdown: ['markdown', 'notes', 'docs'],
  image: ['image', 'visual', 'moodboard'],
  pdf: ['pdf', 'paper', 'reading'],
  document: ['document', 'spec', 'archive'],
};

export const AddEntryModal: React.FC<AddEntryModalProps> = ({
  folders,
  existingTags,
  defaultFolderId,
  isDark,
  accentColor,
  autoCategorizeEnabled,
  onClose,
  onCreate,
}) => {
  const [type, setType] = useState<ItemType>('ai-chat');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [tagsFocused, setTagsFocused] = useState(false);
  const [folderId, setFolderId] = useState(defaultFolderId || folders[0]?.id || '');
  const [autoCat, setAutoCat] = useState(autoCategorizeEnabled);
  const [pinned, setPinned] = useState(true);
  const [stickyColor, setStickyColor] = useState<StickyColor>('butter');
  const [attachment, setAttachment] = useState<{
    name: string;
    mimeType: string;
    size: number;
    dataUrl: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const tagsInputRef = useRef<HTMLInputElement | null>(null);

  // Keep selected folderId valid if folders change
  useEffect(() => {
    if (folders.length > 0 && !folders.some((f) => f.id === folderId)) {
      setFolderId(folders[0].id);
    }
  }, [folders, folderId]);

  const selectedFolder = useMemo(
    () => folders.find((f) => f.id === folderId) || null,
    [folders, folderId]
  );

  // Parse active comma-separated token and committed tags
  const { committedTags, activeToken } = useMemo(() => {
    const endsWithComma = /,\s*$/.test(tagsInput);
    const parts = tagsInput.split(',');
    if (endsWithComma) {
      const committed = parts
        .map((p) => p.trim().toLowerCase())
        .filter(Boolean);
      return { committedTags: committed, activeToken: '' };
    }
    const last = (parts.pop() || '').trim().toLowerCase();
    const committed = parts
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
    return { committedTags: committed, activeToken: last };
  }, [tagsInput]);

  // Dynamic list of previously used tags matching current input
  const matchingExistingTags = useMemo(() => {
    const committedSet = new Set(committedTags);
    const candidates = existingTags.filter(
      (tag) => !committedSet.has(tag.toLowerCase())
    );
    if (!activeToken) {
      return candidates.slice(0, 6);
    }
    const prefix: string[] = [];
    const substring: string[] = [];
    for (const tag of candidates) {
      const lower = tag.toLowerCase();
      if (lower.startsWith(activeToken)) prefix.push(tag);
      else if (lower.includes(activeToken)) substring.push(tag);
    }
    return [...prefix, ...substring].slice(0, 6);
  }, [existingTags, committedTags, activeToken]);

  // Context-aware suggestions from selected folder, entry type, URL, and live draft text
  const contextSuggestions = useMemo(() => {
    const committedSet = new Set(committedTags);
    const historyShownSet = new Set(matchingExistingTags.map((t) => t.toLowerCase()));
    const pool: string[] = [];

    if (selectedFolder) {
      pool.push(...selectedFolder.autoKeywords);
      const folderSlug = selectedFolder.name.trim().toLowerCase().replace(/\s+/g, '-');
      if (folderSlug.length >= 2) pool.push(folderSlug);
    }

    pool.push(...(TYPE_CONTEXT_TAGS[type] || []));

    if (url.trim()) {
      const lowerUrl = url.toLowerCase();
      if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) pool.push('youtube', 'video');
      else if (lowerUrl.includes('github.com')) pool.push('github', 'code');
      else if (lowerUrl.includes('pinterest.')) pool.push('pinterest', 'inspiration');
    }

    if (title.trim() || content.trim()) {
      pool.push(...extractAutoTags(`${title} ${content}`));
    }

    const deduped: string[] = [];
    const seen = new Set<string>();
    for (const raw of pool) {
      const clean = raw.trim().toLowerCase();
      if (!clean || committedSet.has(clean) || historyShownSet.has(clean) || seen.has(clean)) {
        continue;
      }
      if (activeToken && !clean.includes(activeToken)) continue;
      seen.add(clean);
      deduped.push(raw.trim());
    }
    return deduped.slice(0, 6);
  }, [
    selectedFolder,
    type,
    url,
    title,
    content,
    committedTags,
    matchingExistingTags,
    activeToken,
  ]);

  const applySuggestedTag = (tagToAdd: string) => {
    const existingRaw = tagsInput
      .split(',')
      .slice(0, /,\s*$/.test(tagsInput) ? undefined : -1)
      .map((t) => t.trim())
      .filter(Boolean);

    const nextList = Array.from(new Set([...existingRaw, tagToAdd]));
    setTagsInput(`${nextList.join(', ')}, `);
    tagsInputRef.current?.focus();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!title) setTitle(file.name);

    if (file.type.startsWith('image/')) setType('image');
    else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) setType('pdf');
    else if (file.name.endsWith('.md') || file.name.endsWith('.markdown')) {
      setType('markdown');
      const text = await file.text();
      setContent(text);
    } else if (file.type.startsWith('text/')) {
      setType('document');
      const text = await file.text();
      setContent(text);
    } else {
      setType('document');
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    let linkPreview: Awaited<ReturnType<typeof fetchLinkPreview>> | undefined;
    if (type === 'link' && url.trim()) {
      linkPreview = await fetchLinkPreview(url.trim());
    }

    const finalTitle =
      title.trim() ||
      linkPreview?.title ||
      attachment?.name ||
      'Untitled Archive Entry';

    const tags = Array.from(
      new Set(
        tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );

    onCreate({
      type,
      title: finalTitle,
      content,
      url: url.trim() || undefined,
      linkPreview,
      attachment: attachment || undefined,
      tags,
      folderId,
      pinned,
      stickyColor,
      autoCategorize: autoCat,
    });
    setSubmitting(false);
    onClose();
  };

  const showSuggestions =
    tagsFocused ||
    activeToken.length > 0 ||
    matchingExistingTags.length > 0 ||
    contextSuggestions.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-6">
      <div
        className={`relative z-50 w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${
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
          <h2 className="font-bold text-base">Add Entry to OmniSave</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Type Selector */}
          <div>
            <label className="block text-xs font-semibold mb-1.5">Entry Type</label>
            <div className="flex flex-wrap gap-1.5">
              {ENTRY_TYPES.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setType(t.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition whitespace-nowrap ${
                    type === t.id
                      ? 'text-white border-transparent'
                      : isDark
                      ? 'bg-zinc-800 border-zinc-700 text-zinc-300'
                      : 'bg-stone-50 border-stone-200 text-zinc-700'
                  }`}
                  style={type === t.id ? { backgroundColor: accentColor } : undefined}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* File Upload Dropzone */}
          <div>
            <label
              className={`flex items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-3 text-xs cursor-pointer transition ${
                isDark
                  ? 'border-zinc-700 hover:border-zinc-500 bg-zinc-950/40'
                  : 'border-stone-300 hover:border-stone-400 bg-stone-50'
              }`}
            >
              <Upload className="w-4 h-4 opacity-70" />
              <span>
                {attachment
                  ? `Attached: ${attachment.name} (${(attachment.size / 1024).toFixed(1)} KB)`
                  : 'Upload Image, PDF, Markdown (.md), or Document for OCR & archive'}
              </span>
              <input
                type="file"
                accept="image/*,.pdf,.md,.markdown,.txt,.json,.csv,.doc,.docx"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {/* URL Field for Links */}
          {type === 'link' && (
            <div>
              <label className="block text-xs font-semibold mb-1 flex items-center gap-1">
                <Link2 className="w-3.5 h-3.5" /> External URL (Auto-fetches OG Preview)
              </label>
              <input
                type="url"
                required={type === 'link'}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or Pinterest / website"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDark
                    ? 'bg-zinc-800 border-zinc-700'
                    : 'bg-white border-stone-300'
                }`}
              />
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold mb-1">
              Title (Supports UTF-8: English, বাংলা, etc.)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'link'
                  ? 'Optional — auto-filled from Open Graph metadata'
                  : 'e.g., Claude Prompt / বাংলা প্রজেক্ট নোট'
              }
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                isDark
                  ? 'bg-zinc-800 border-zinc-700'
                  : 'bg-white border-stone-300'
              }`}
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-xs font-semibold mb-1">
              Content / AI Transcript / Markdown Notes
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste AI chat, custom prompt, Markdown, or notes here..."
              className={`w-full rounded-xl border px-3 py-2 font-mono text-xs outline-none ${
                isDark
                  ? 'bg-zinc-800 border-zinc-700'
                  : 'bg-white border-stone-300'
              }`}
            />
          </div>

          {/* Folder Selector (always enabled) & Intelligent Tag Input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="add-entry-folder-select"
                className="block text-xs font-semibold mb-1"
              >
                Folder {autoCat && <span className="opacity-60 font-normal">(auto-pick on save)</span>}
              </label>
              <select
                id="add-entry-folder-select"
                value={folderId}
                onChange={(e) => {
                  setFolderId(e.target.value);
                  setAutoCat(false);
                }}
                className={`relative z-10 w-full rounded-xl border px-3 py-2 text-sm outline-none cursor-pointer ${
                  isDark
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
                    : 'bg-white border-stone-300 text-zinc-900'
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
              <label
                htmlFor="add-entry-tags-input"
                className="block text-xs font-semibold mb-1"
              >
                Tags (comma-separated)
              </label>
              <input
                id="add-entry-tags-input"
                ref={tagsInputRef}
                type="text"
                value={tagsInput}
                onFocus={() => setTagsFocused(true)}
                onBlur={() => setTimeout(() => setTagsFocused(false), 150)}
                onChange={(e) => setTagsInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Tab' && activeToken && matchingExistingTags[0]) {
                    e.preventDefault();
                    applySuggestedTag(matchingExistingTags[0]);
                  }
                }}
                placeholder="ai, design, বাংলা"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDark
                    ? 'bg-zinc-800 border-zinc-700'
                    : 'bg-white border-stone-300'
                }`}
              />
            </div>
          </div>

          {/* Intelligent Tag Suggestions Panel */}
          {showSuggestions &&
            (matchingExistingTags.length > 0 || contextSuggestions.length > 0) && (
              <div
                className={`rounded-xl border p-3 space-y-2 ${
                  isDark
                    ? 'bg-zinc-950/60 border-zinc-800'
                    : 'bg-stone-50 border-stone-200'
                }`}
              >
                {matchingExistingTags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-65 mr-1">
                      <Tag className="w-3 h-3" />
                      {activeToken ? `Matching "${activeToken}":` : 'Previously used:'}
                    </span>
                    {matchingExistingTags.map((tag) => (
                      <button
                        type="button"
                        key={`hist-${tag}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applySuggestedTag(tag);
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-mono border transition ${
                          isDark
                            ? 'bg-zinc-900 border-zinc-700 hover:border-zinc-500 text-zinc-200'
                            : 'bg-white border-stone-200 hover:border-stone-400 text-zinc-800'
                        }`}
                      >
                        <Plus className="w-2.5 h-2.5 opacity-60" />
                        <span>#{tag}</span>
                      </button>
                    ))}
                  </div>
                )}

                {contextSuggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-65 mr-1">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      Suggested for {selectedFolder?.name || type}:
                    </span>
                    {contextSuggestions.map((tag) => (
                      <button
                        type="button"
                        key={`ctx-${tag}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applySuggestedTag(tag);
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-mono border transition ${
                          isDark
                            ? 'bg-zinc-900 border-zinc-700 hover:border-amber-500/60 text-amber-200'
                            : 'bg-white border-stone-200 hover:border-amber-500/60 text-zinc-800'
                        }`}
                      >
                        <Plus className="w-2.5 h-2.5 opacity-60" />
                        <span>#{tag}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={autoCat}
                onChange={(e) => setAutoCat(e.target.checked)}
                className="rounded"
              />
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Auto-categorize folder
            </label>

            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="rounded"
              />
              <Pin className="w-3.5 h-3.5 text-red-500" />
              Pin directly to Pinboard
            </label>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
            <div className="flex items-center gap-1.5">
              <span className="text-xs opacity-70 mr-1">Sticky:</span>
              {(
                ['butter', 'mint', 'sky', 'blush', 'lavender', 'paper'] as StickyColor[]
              ).map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setStickyColor(c)}
                  className={`w-5 h-5 rounded-full border ${
                    stickyColor === c
                      ? 'ring-2 ring-offset-1 ring-zinc-900 dark:ring-white'
                      : 'border-black/20'
                  }`}
                  style={{
                    backgroundColor:
                      c === 'butter'
                        ? '#fef3a6'
                        : c === 'mint'
                        ? '#ccf5dc'
                        : c === 'sky'
                        ? '#d4ecff'
                        : c === 'blush'
                        ? '#ffd9de'
                        : c === 'lavender'
                        ? '#e6dbff'
                        : '#fffdf8',
                  }}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-white shadow disabled:opacity-60"
              style={{ backgroundColor: accentColor }}
            >
              {submitting ? 'Saving & Fetching...' : 'Save to OmniSave'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
