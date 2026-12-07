import React, { useState } from 'react';
import { X, Upload, Link2, Sparkles, Pin } from 'lucide-react';
import { Folder, ItemType, StickyColor } from '../types/omnisave';
import { fetchLinkPreview } from '../utils/linkPreview';

interface AddEntryModalProps {
  folders: Folder[];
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

export const AddEntryModal: React.FC<AddEntryModalProps> = ({
  folders,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-6">
      <div
        className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${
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
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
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

          {/* Folder, Tags, Sticky Color, Pin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Folder</label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                disabled={autoCat}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none disabled:opacity-60 ${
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
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="ai, design, বাংলা"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                  isDark
                    ? 'bg-zinc-800 border-zinc-700'
                    : 'bg-white border-stone-300'
                }`}
              />
            </div>
          </div>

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
