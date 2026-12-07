import React, { useState } from 'react';
import {
  Copy,
  Check,
  Share2,
  X,
  Pin,
  Star,
  History,
  RotateCcw,
  ExternalLink,
  Trash2,
  FileText,
  Sparkles,
  Download,
  Edit3,
  Eye,
} from 'lucide-react';
import { ArchiveItem, Folder, ItemVersion, StickyColor } from '../types/omnisave';
import { MarkdownContent } from '../utils/markdown';
import { buildFallbackPreviewSvg } from '../utils/linkPreview';

interface NoteDetailModalProps {
  item: ArchiveItem;
  folders: Folder[];
  isDark: boolean;
  accentColor: string;
  onClose: () => void;
  onSaveEdit: (
    id: string,
    updates: {
      title: string;
      content: string;
      tags: string[];
      folderId: string;
      stickyColor: StickyColor;
    }
  ) => void;
  onRestoreVersion: (id: string, version: ItemVersion) => void;
  onTogglePin: (id: string) => void;
  onToggleStar: (id: string) => void;
  onDelete: (id: string) => void;
}

const STICKY_COLORS: StickyColor[] = [
  'butter',
  'mint',
  'sky',
  'blush',
  'lavender',
  'paper',
];

export const NoteDetailModal: React.FC<NoteDetailModalProps> = ({
  item,
  folders,
  isDark,
  accentColor,
  onClose,
  onSaveEdit,
  onRestoreVersion,
  onTogglePin,
  onToggleStar,
  onDelete,
}) => {
  const [tab, setTab] = useState<'view' | 'edit' | 'history' | 'ocr'>('view');
  const [title, setTitle] = useState(item.title);
  const [content, setContent] = useState(item.content);
  const [tagsText, setTagsText] = useState(item.tags.join(', '));
  const [folderId, setFolderId] = useState(item.folderId);
  const [stickyColor, setStickyColor] = useState<StickyColor>(item.stickyColor);

  const [copied, setCopied] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState<ItemVersion | null>(null);
  const [thumbFailed, setThumbFailed] = useState(false);

  const handleCopy = async () => {
    const payload = [
      item.title,
      item.url ? `URL: ${item.url}` : '',
      item.content,
      item.ocrText && !item.content ? `Extracted Text:\n${item.ocrText}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setShareToast('Clipboard unavailable in this browser context.');
      setTimeout(() => setShareToast(null), 2200);
    }
  };

  const handleShare = async () => {
    try {
      if (item.attachment?.dataUrl && navigator.canShare) {
        const res = await fetch(item.attachment.dataUrl);
        const blob = await res.blob();
        const file = new File([blob], item.attachment.name, {
          type: item.attachment.mimeType,
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: item.title,
            text: item.content || item.title,
            files: [file],
          });
          return;
        }
      }

      if (navigator.share) {
        await navigator.share({
          title: item.title,
          text: item.content || item.title,
          url: item.url,
        });
        return;
      }

      const fallbackText = item.url
        ? `${item.title}\n${item.url}`
        : `${item.title}\n\n${item.content}`;
      await navigator.clipboard.writeText(fallbackText);
      setShareToast('Share link / content copied to clipboard!');
      setTimeout(() => setShareToast(null), 2200);
    } catch {
      setShareToast('Share cancelled or copied to clipboard.');
      setTimeout(() => setShareToast(null), 2200);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTags = Array.from(
      new Set(
        tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );

    onSaveEdit(item.id, {
      title: title.trim() || 'Untitled Note',
      content,
      tags: parsedTags,
      folderId,
      stickyColor,
    });
    setTab('view');
  };

  const handleDownloadAttachment = () => {
    if (!item.attachment?.dataUrl) return;
    const a = document.createElement('a');
    a.href = item.attachment.dataUrl;
    a.download = item.attachment.name;
    a.click();
  };

  const linkThumbSrc =
    thumbFailed || !item.linkPreview?.image
      ? item.linkPreview?.fallbackImage ||
        buildFallbackPreviewSvg(
          item.linkPreview?.title || item.title,
          item.linkPreview?.siteName || 'web',
          item.linkPreview?.platform
        )
      : item.linkPreview.image;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-6">
      <div
        className={`relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
            : 'bg-white border-stone-200 text-zinc-900'
        }`}
      >
        {/* Top Modal Header with Compact Corner Copy & Share Toolbar */}
        <div
          className={`flex items-start justify-between gap-3 px-5 py-4 border-b ${
            isDark ? 'border-zinc-800' : 'border-stone-200'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs opacity-65 mb-1 font-mono tabular-nums">
              <span className="font-semibold">{item.type}</span>
              <span aria-hidden="true">·</span>
              <span>Updated {new Date(item.updatedAt).toLocaleString()}</span>
            </div>
            <h2 className="text-lg font-bold leading-snug break-words">
              {item.title}
            </h2>
          </div>

          {/* Compact Corner Toolbar: Copy, Share, Star, Pin, Close */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`inline-flex items-center rounded-xl border p-0.5 ${
                isDark
                  ? 'bg-zinc-800 border-zinc-700'
                  : 'bg-stone-100 border-stone-200'
              }`}
            >
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 transition whitespace-nowrap"
                title="Copy note text / link"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <div className="w-px h-4 bg-current opacity-15" />
              <button
                onClick={handleShare}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 transition whitespace-nowrap"
                title="Share note, link, image or PDF"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>

            <button
              onClick={() => onToggleStar(item.id)}
              className="p-2 rounded-xl border border-transparent hover:bg-black/5 dark:hover:bg-white/10"
              title="Star favorite"
            >
              <Star
                className={`w-4 h-4 ${
                  item.starred ? 'fill-amber-400 text-amber-500' : 'opacity-60'
                }`}
              />
            </button>
            <button
              onClick={() => onTogglePin(item.id)}
              className="p-2 rounded-xl border border-transparent hover:bg-black/5 dark:hover:bg-white/10"
              title={item.pinned ? 'Unpin' : 'Pin to board'}
            >
              <Pin
                className={`w-4 h-4 ${
                  item.pinned ? 'fill-current text-red-600' : 'opacity-60'
                }`}
              />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {shareToast && (
          <div className="bg-emerald-600 text-white text-xs font-medium px-4 py-1.5 text-center">
            {shareToast}
          </div>
        )}

        {/* Sub-Navigation Tabs */}
        <div
          className={`flex items-center gap-1 px-5 py-2 border-b text-xs overflow-x-auto no-scrollbar ${
            isDark
              ? 'bg-zinc-950/40 border-zinc-800'
              : 'bg-stone-50 border-stone-200'
          }`}
        >
          <button
            onClick={() => setTab('view')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'view' ? 'text-white' : 'opacity-70 hover:opacity-100'
            }`}
            style={tab === 'view' ? { backgroundColor: accentColor } : undefined}
          >
            <Eye className="w-3.5 h-3.5" /> View
          </button>
          <button
            onClick={() => setTab('edit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'edit' ? 'text-white' : 'opacity-70 hover:opacity-100'
            }`}
            style={tab === 'edit' ? { backgroundColor: accentColor } : undefined}
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
          <button
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium whitespace-nowrap font-mono tabular-nums ${
              tab === 'history' ? 'text-white' : 'opacity-70 hover:opacity-100'
            }`}
            style={tab === 'history' ? { backgroundColor: accentColor } : undefined}
          >
            <History className="w-3.5 h-3.5" /> History ({item.versions.length})
          </button>
          <button
            onClick={() => setTab('ocr')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'ocr' ? 'text-white' : 'opacity-70 hover:opacity-100'
            }`}
            style={tab === 'ocr' ? { backgroundColor: accentColor } : undefined}
          >
            <Sparkles className="w-3.5 h-3.5" /> OCR & Auto-Tags
          </button>

          <button
            onClick={() => {
              onDelete(item.id);
              onClose();
            }}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-red-600 dark:text-red-400 hover:bg-red-500/10 font-medium whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'view' && (
            <>
              {/* External URL Preview Bar (Opens in new window) */}
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                    isDark
                      ? 'bg-zinc-800/70 border-zinc-700 hover:border-zinc-500'
                      : 'bg-stone-50 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={linkThumbSrc}
                      alt={item.linkPreview?.title || item.title}
                      referrerPolicy="no-referrer"
                      onError={() => setThumbFailed(true)}
                      className="w-16 h-12 rounded-lg object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {item.linkPreview?.title || item.url}
                      </p>
                      <p className="text-[11px] opacity-65 truncate">{item.url}</p>
                    </div>
                  </div>
                  <span
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    Open <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </a>
              )}

              {/* Image Preview */}
              {item.type === 'image' && item.attachment?.dataUrl && (
                <div className="space-y-2">
                  <img
                    src={item.attachment.dataUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="max-h-96 rounded-xl border border-black/10 dark:border-white/10 mx-auto object-contain"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={handleDownloadAttachment}
                      className="inline-flex items-center gap-1.5 text-xs font-medium underline opacity-80 hover:opacity-100"
                    >
                      <Download className="w-3.5 h-3.5" /> Download {item.attachment.name}
                    </button>
                  </div>
                </div>
              )}

              {/* PDF / Document Embed Preview */}
              {(item.type === 'pdf' || item.type === 'document') && item.attachment && (
                <div
                  className={`rounded-xl border p-3 flex items-center justify-between ${
                    isDark
                      ? 'bg-zinc-800/60 border-zinc-700'
                      : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-5 h-5 text-red-500" />
                    <div>
                      <p className="text-xs font-semibold">{item.attachment.name}</p>
                      <p className="text-[11px] opacity-60 font-mono tabular-nums">
                        {(item.attachment.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleDownloadAttachment}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border border-current/20 hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <Download className="w-3.5 h-3.5" /> Download File
                  </button>
                </div>
              )}

              {/* Rendered UTF-8 Markdown / Note Content */}
              {item.content ? (
                <div
                  className={`rounded-xl border p-4 ${
                    isDark
                      ? 'bg-zinc-950/60 border-zinc-800'
                      : 'bg-stone-50/70 border-stone-200'
                  }`}
                >
                  <MarkdownContent content={item.content} />
                </div>
              ) : (
                <p className="text-sm opacity-60 italic">No text notes attached.</p>
              )}

              {/* Unboxed Metadata Tags */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-2 text-xs font-mono opacity-75">
                {Array.from(new Set(item.tags)).map((t) => (
                  <span key={`tag-${t}`}>#{t}</span>
                ))}
                {Array.from(new Set(item.autoTags))
                  .filter((t) => !item.tags.includes(t))
                  .map((t) => (
                    <span
                      key={`auto-${t}`}
                      className="opacity-80"
                      title="Auto-generated via background OCR/content scanner"
                    >
                      ✦ #{t}
                    </span>
                  ))}
              </div>
            </>
          )}

          {tab === 'edit' && (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Title (UTF-8 / English / বাংলা)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                    isDark
                      ? 'bg-zinc-800 border-zinc-700'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Folder</label>
                  <select
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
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
                    Sticky Note Color
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    {STICKY_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setStickyColor(c)}
                        className={`w-7 h-7 rounded-lg border-2 capitalize text-[10px] ${
                          stickyColor === c
                            ? 'border-zinc-900 dark:border-white scale-110'
                            : 'border-black/15'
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
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                    isDark
                      ? 'bg-zinc-800 border-zinc-700'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Markdown / Prompt / Notes
                </label>
                <textarea
                  rows={8}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 font-mono text-xs outline-none ${
                    isDark
                      ? 'bg-zinc-800 border-zinc-700'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTab('view')}
                  className="rounded-xl px-4 py-2 text-xs font-medium border border-current/20"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  Save Revision
                </button>
              </div>
            </form>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              {item.versions.length === 0 ? (
                <p className="text-sm opacity-60 py-6 text-center">
                  No previous revisions yet. Editing this entry automatically creates a
                  restore point.
                </p>
              ) : (
                <>
                  <p className="text-xs opacity-70">
                    Preview earlier revisions and restore any previous state with one
                    click.
                  </p>
                  {item.versions.map((ver) => (
                    <div
                      key={ver.id}
                      className={`rounded-xl border p-3.5 ${
                        isDark
                          ? 'bg-zinc-800/50 border-zinc-700'
                          : 'bg-stone-50 border-stone-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold">{ver.title}</p>
                          <p className="text-[11px] opacity-65 font-mono tabular-nums">
                            {new Date(ver.timestamp).toLocaleString()} · {ver.summary}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              setPreviewVersion(
                                previewVersion?.id === ver.id ? null : ver
                              )
                            }
                            className="rounded-lg px-2.5 py-1 text-xs font-medium border border-current/20 hover:bg-black/5 dark:hover:bg-white/10"
                          >
                            {previewVersion?.id === ver.id ? 'Hide' : 'Preview'}
                          </button>
                          <button
                            onClick={() => {
                              onRestoreVersion(item.id, ver);
                              setTab('view');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-white"
                            style={{ backgroundColor: accentColor }}
                          >
                            <RotateCcw className="w-3 h-3" /> Restore
                          </button>
                        </div>
                      </div>
                      {previewVersion?.id === ver.id && (
                        <pre className="mt-3 rounded-lg bg-black/5 dark:bg-black/40 p-3 text-xs font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">
                          {ver.content}
                        </pre>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {tab === 'ocr' && (
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-3.5 ${
                  isDark
                    ? 'bg-zinc-800/50 border-zinc-700'
                    : 'bg-stone-50 border-stone-200'
                }`}
              >
                <p className="text-xs font-bold mb-1">
                  Auto-Generated Metadata Tags (OCR & Context Scanner)
                </p>
                <div className="flex flex-wrap gap-2 mt-2 font-mono text-xs">
                  {item.autoTags.length > 0 ? (
                    Array.from(new Set(item.autoTags)).map((t) => (
                      <span
                        key={t}
                        className="text-amber-700 dark:text-amber-300 font-medium"
                      >
                        ✦ #{t}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs opacity-60">No auto-tags generated.</span>
                  )}
                </div>
              </div>

              <div
                className={`rounded-xl border p-3.5 ${
                  isDark
                    ? 'bg-zinc-800/50 border-zinc-700'
                    : 'bg-stone-50 border-stone-200'
                }`}
              >
                <p className="text-xs font-bold mb-1">
                  Extracted OCR / Document Text Index
                </p>
                <p className="text-xs font-mono whitespace-pre-wrap opacity-80 mt-1">
                  {item.ocrText || 'No extracted OCR text recorded for this entry.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
