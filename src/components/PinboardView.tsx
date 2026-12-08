import React, { useMemo, useRef, useState } from 'react';
import {
  Pin,
  Star,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Bot,
  Sparkles,
  FileCode,
  Link2,
  Maximize2,
  Move,
  Folder as FolderIcon,
  LayoutGrid,
  Trash2,
  PanelLeft,
} from 'lucide-react';
import {
  AppSettings,
  ArchiveItem,
  Folder,
  ProjectMergeLink,
  StickyColor,
} from '../types/omnisave';
import { buildFallbackPreviewSvg, openExternalLink } from '../utils/linkPreview';
import { MarkdownContent } from '../utils/markdown';

interface PinboardViewProps {
  items: ArchiveItem[];
  folders: Folder[];
  selectedFolderId: string | 'all';
  onOpenFolderDrawer: () => void;
  mergeLinks: ProjectMergeLink[];
  settings: AppSettings;
  onMoveItem: (id: string, x: number, y: number) => void;
  onTogglePin: (id: string) => void;
  onToggleStar: (id: string) => void;
  onOpenNote: (item: ArchiveItem) => void;
  onDeleteItem: (id: string) => void;
  onAutoArrange: () => void;
}

const STICKY_THEMES: Record<
  StickyColor,
  { bg: string; darkBg: string; border: string; pin: string }
> = {
  butter: {
    bg: 'bg-[#fef3a6] text-zinc-900',
    darkBg: 'bg-[#3b3416] text-amber-50',
    border: 'border-amber-300/70 dark:border-amber-500/40',
    pin: '#dc2626',
  },
  mint: {
    bg: 'bg-[#ccf5dc] text-zinc-900',
    darkBg: 'bg-[#123526] text-emerald-50',
    border: 'border-emerald-300/70 dark:border-emerald-500/40',
    pin: '#059669',
  },
  sky: {
    bg: 'bg-[#d4ecff] text-zinc-900',
    darkBg: 'bg-[#142b42] text-sky-50',
    border: 'border-sky-300/70 dark:border-sky-500/40',
    pin: '#2563eb',
  },
  blush: {
    bg: 'bg-[#ffd9de] text-zinc-900',
    darkBg: 'bg-[#3e1a22] text-rose-50',
    border: 'border-rose-300/70 dark:border-rose-500/40',
    pin: '#e11d48',
  },
  lavender: {
    bg: 'bg-[#e6dbff] text-zinc-900',
    darkBg: 'bg-[#2a1d47] text-violet-50',
    border: 'border-violet-300/70 dark:border-violet-500/40',
    pin: '#7c3aed',
  },
  paper: {
    bg: 'bg-[#fffdf8] text-zinc-900',
    darkBg: 'bg-zinc-900 text-zinc-100',
    border: 'border-stone-300 dark:border-zinc-700',
    pin: '#dc2626',
  },
};

function TypeLabel({ type }: { type: ArchiveItem['type'] }) {
  const icons: Record<ArchiveItem['type'], React.ReactNode> = {
    'ai-chat': <Bot className="w-3 h-3" />,
    prompt: <Sparkles className="w-3 h-3" />,
    markdown: <FileCode className="w-3 h-3" />,
    link: <Link2 className="w-3 h-3" />,
    image: <ImageIcon className="w-3 h-3" />,
    pdf: <FileText className="w-3 h-3" />,
    document: <FileText className="w-3 h-3" />,
  };
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold opacity-75">
      {icons[type]}
      <span>{type}</span>
    </span>
  );
}

const CARD_WIDTH = 286;
const PIN_OFFSET_X = CARD_WIDTH / 2;
const PIN_OFFSET_Y = 12;

export const PinboardView: React.FC<PinboardViewProps> = ({
  items,
  folders,
  selectedFolderId,
  onOpenFolderDrawer,
  mergeLinks,
  settings,
  onMoveItem,
  onTogglePin,
  onToggleStar,
  onOpenNote,
  onDeleteItem,
  onAutoArrange,
}) => {
  const isDark = settings.themeMode === 'dark';
  const boardRef = useRef<HTMLDivElement>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [dragging, setDragging] = useState<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const folderMap = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);

  const pinnedItems = useMemo(() => items.filter((i) => i.pinned), [items]);
  const unpinnedItems = useMemo(() => items.filter((i) => !i.pinned), [items]);

  // Compute Red Thread connections between pinned items belonging to merged/linked project folders
  const threadConnections = useMemo(() => {
    if (!settings.showRedThreads || mergeLinks.length === 0) return [];
    const lines: {
      key: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      label?: string;
    }[] = [];

    for (const link of mergeLinks) {
      const sourceItems = pinnedItems.filter((i) => i.folderId === link.sourceFolderId);
      const targetItems = pinnedItems.filter((i) => i.folderId === link.targetFolderId);

      if (sourceItems.length === 0 || targetItems.length === 0) continue;

      const anchorA = sourceItems[0];
      targetItems.forEach((anchorB, idx) => {
        lines.push({
          key: `${link.id}-${anchorA.id}-${anchorB.id}`,
          x1: anchorA.boardPos.x + PIN_OFFSET_X,
          y1: anchorA.boardPos.y + PIN_OFFSET_Y,
          x2: anchorB.boardPos.x + PIN_OFFSET_X,
          y2: anchorB.boardPos.y + PIN_OFFSET_Y,
          label: idx === 0 ? link.label : undefined,
        });
      });
    }
    return lines;
  }, [pinnedItems, mergeLinks, settings.showRedThreads]);

  const boardHeight = useMemo(() => {
    const maxY = pinnedItems.reduce((acc, item) => Math.max(acc, item.boardPos.y + 340), 620);
    return Math.max(640, maxY);
  }, [pinnedItems]);

  const isTransparent = settings.boardStyle === 'transparent';
  const isCustomImage = settings.boardStyle === 'custom' && !!settings.customBoardImage;

  const boardSurfaceClass = isTransparent
    ? 'bg-transparent'
    : isCustomImage
    ? ''
    : settings.boardStyle === 'grid'
    ? isDark
      ? 'pinboard-surface-grid-dark'
      : 'pinboard-surface-grid-light'
    : isDark
    ? 'pinboard-surface-dark'
    : 'pinboard-surface-daylight';

  const activeFolder =
    selectedFolderId !== 'all' ? folderMap.get(selectedFolderId) || null : null;

  const handlePointerDown = (e: React.PointerEvent, item: ArchiveItem) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging({
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.boardPos.x,
      origY: item.boardPos.y,
      moved: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragging.startX;
    const dy = e.clientY - dragging.startY;
    const moved = dragging.moved || Math.abs(dx) > 4 || Math.abs(dy) > 4;
    if (!moved) return;

    if (!dragging.moved) {
      setDragging((prev) => (prev ? { ...prev, moved: true } : null));
    }

    const nextX = Math.max(16, dragging.origX + dx);
    const nextY = Math.max(16, dragging.origY + dy);
    onMoveItem(dragging.id, nextX, nextY);
  };

  const handlePointerUp = (item: ArchiveItem) => {
    if (dragging && dragging.id === item.id && !dragging.moved) {
      if (item.type === 'link' && item.url) {
        openExternalLink(item.url);
      } else {
        onOpenNote(item);
      }
    }
    setDragging(null);
  };

  return (
    <div className="flex flex-col">
      {/* Upper-Left Pinboard Controls Bar (Folders Drawer Trigger & Tidy Pinboard) */}
      <div
        className={`px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs border-b ${
          isTransparent
            ? isDark
              ? 'bg-zinc-950/60 border-zinc-800/70 text-zinc-300 backdrop-blur-sm'
              : 'bg-white/60 border-stone-200/70 text-zinc-700 backdrop-blur-sm'
            : isDark
            ? 'bg-zinc-950/75 border-zinc-800 text-zinc-300'
            : 'bg-stone-100/85 border-stone-200 text-zinc-700'
        }`}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenFolderDrawer}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold border transition whitespace-nowrap shrink-0 ${
              isDark
                ? 'bg-zinc-900 border-zinc-700 text-zinc-100 hover:bg-zinc-800'
                : 'bg-white border-stone-300 text-zinc-800 hover:bg-stone-50'
            }`}
            title="Open Folders & Merge Projects Drawer"
          >
            <PanelLeft className="w-3.5 h-3.5" style={{ color: activeFolder?.color || settings.accentColor }} />
            <span>{activeFolder ? `Folder: ${activeFolder.name}` : 'Folders'}</span>
            <span className="font-mono tabular-nums opacity-65">({folders.length})</span>
          </button>

          <button
            type="button"
            onClick={onAutoArrange}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium border transition whitespace-nowrap shrink-0 ${
              isDark
                ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                : 'bg-white border-stone-300 text-zinc-700 hover:bg-stone-50'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Tidy Pinboard</span>
          </button>

          {threadConnections.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium font-mono tabular-nums ml-1">
              <span className="w-3 h-0.5 bg-red-600 inline-block rounded" />
              {threadConnections.length} red thread link{threadConnections.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <span className="hidden md:inline-flex items-center gap-1.5 opacity-65">
          <Move className="w-3.5 h-3.5" />
          Drag pinned notes &amp; photos freely
        </span>
      </div>

      {/* Interactive Visual Pinboard */}
      <div
        ref={boardRef}
        className={`relative w-full overflow-x-auto overflow-y-hidden transition-colors ${boardSurfaceClass}`}
        style={{
          minHeight: `${boardHeight}px`,
          ...(isCustomImage
            ? {
                backgroundImage: `url("${settings.customBoardImage}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
              }
            : {}),
        }}
      >
        <div
          className="relative min-w-[1060px] w-full"
          style={{ height: `${boardHeight}px` }}
        >
          {/* Red Thread SVG Overlay linking merged project folders */}
          {threadConnections.length > 0 && (
            <svg
              className="pointer-events-none absolute inset-0 w-full h-full z-20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter id="thread-shadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow
                    dx="0"
                    dy="4"
                    stdDeviation="2.5"
                    floodColor="#000000"
                    floodOpacity="0.32"
                  />
                </filter>
              </defs>
              {threadConnections.map((conn) => {
                const midX = (conn.x1 + conn.x2) / 2;
                const dist = Math.hypot(conn.x2 - conn.x1, conn.y2 - conn.y1);
                const sag = Math.min(95, Math.max(28, dist * 0.14));
                const midY = (conn.y1 + conn.y2) / 2 + sag;
                const pathD = `M ${conn.x1} ${conn.y1} Q ${midX} ${midY} ${conn.x2} ${conn.y2}`;

                return (
                  <g key={conn.key} filter="url(#thread-shadow)">
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#fca5a5"
                      strokeWidth="0.7"
                      strokeDasharray="3 4"
                      opacity="0.7"
                    />
                    <circle cx={conn.x1} cy={conn.y1} r="4.5" fill="#991b1b" />
                    <circle cx={conn.x2} cy={conn.y2} r="4.5" fill="#991b1b" />
                    {conn.label && (
                      <g transform={`translate(${midX}, ${midY - sag * 0.45})`}>
                        <rect
                          x="-62"
                          y="-11"
                          width="124"
                          height="20"
                          rx="6"
                          fill="#991b1b"
                        />
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="9.5"
                          fontWeight="600"
                        >
                          {conn.label.slice(0, 22)}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          )}

          {/* Empty Pinboard State */}
          {pinnedItems.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center p-6">
              <div
                className={`rounded-2xl border p-8 text-center max-w-md shadow-sticky ${
                  isDark
                    ? 'bg-zinc-900/95 border-zinc-700 text-zinc-200'
                    : 'bg-white/95 border-stone-200 text-zinc-800'
                }`}
              >
                <Pin className="w-8 h-8 mx-auto mb-2 opacity-60" />
                <h3 className="font-bold text-base">No Pinned Items in This View</h3>
                <p className="text-xs opacity-70 mt-1">
                  Pin an item from the Archive Shelf below or click &ldquo;Add Entry&rdquo; to
                  stick a note, AI chat, link card, or image onto your pinboard.
                </p>
              </div>
            </div>
          )}

          {/* Pinned Physical Cards / Sticky Notes */}
          {pinnedItems.map((item) => {
            const theme = STICKY_THEMES[item.stickyColor] || STICKY_THEMES.butter;
            const folder = folderMap.get(item.folderId);
            const isDragging = dragging?.id === item.id;
            const fallbackSrc =
              item.linkPreview?.fallbackImage ||
              buildFallbackPreviewSvg(
                item.linkPreview?.title || item.title,
                item.linkPreview?.siteName || 'web',
                item.linkPreview?.platform
              );
            const previewSrc =
              failedImages[item.id] || !item.linkPreview?.image
                ? fallbackSrc
                : item.linkPreview.image;

            return (
              <article
                key={item.id}
                onPointerDown={(e) => handlePointerDown(e, item)}
                onPointerMove={handlePointerMove}
                onPointerUp={() => handlePointerUp(item)}
                style={{
                  width: `${CARD_WIDTH}px`,
                  transform: `translate3d(${item.boardPos.x}px, ${item.boardPos.y}px, 0) rotate(${
                    isDragging ? 0 : item.boardPos.rotation
                  }deg)`,
                  zIndex: isDragging ? 35 : 10,
                }}
                className={`absolute top-0 left-0 select-none cursor-grab active:cursor-grabbing rounded-xl border p-4 pt-6 transition-shadow sticky-paper ${
                  isDark ? theme.darkBg : theme.bg
                } ${theme.border} ${
                  isDragging
                    ? 'shadow-2xl ring-2 ring-blue-500/60 scale-[1.02]'
                    : item.type === 'image' || item.type === 'link'
                    ? 'shadow-photo hover:shadow-xl'
                    : 'shadow-sticky hover:shadow-xl'
                }`}
              >
                {/* Realistic 3D Pushpin Head */}
                <div
                  className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none"
                  aria-hidden="true"
                >
                  <div
                    className="w-5 h-5 rounded-full border-2 border-white/70 shadow-md relative"
                    style={{
                      background: `radial-gradient(circle at 32% 30%, #ffffff99, ${
                        folder?.color || theme.pin
                      } 60%)`,
                    }}
                  />
                  <div className="w-1.5 h-1.5 rounded-full bg-black/30 -mt-1 blur-[1px]" />
                </div>

                {/* Top Card Metadata Row (Unboxed clean metadata) */}
                <div className="flex items-center justify-between gap-1.5 mb-2">
                  <div className="flex items-center gap-1.5 min-w-0 text-[11px]">
                    <TypeLabel type={item.type} />
                    {folder && (
                      <>
                        <span aria-hidden="true" className="opacity-40">·</span>
                        <span className="inline-flex items-center gap-1 truncate max-w-[100px] font-medium opacity-80">
                          <FolderIcon
                            className="w-3 h-3 shrink-0"
                            style={{ color: folder.color }}
                          />
                          <span className="truncate">{folder.name}</span>
                        </span>
                      </>
                    )}
                  </div>

                  {/* Quick Priority & Inspect Controls */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStar(item.id);
                      }}
                      className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                      title={item.starred ? 'Unstar' : 'Star favorite'}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          item.starred
                            ? 'fill-amber-400 text-amber-500'
                            : 'opacity-50'
                        }`}
                      />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePin(item.id);
                      }}
                      className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                      title="Unpin from board"
                    >
                      <Pin className="w-3.5 h-3.5 fill-current text-red-600 dark:text-red-400" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenNote(item);
                      }}
                      className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                      title="Open Note View / Edit / History"
                    >
                      <Maximize2 className="w-3.5 h-3.5 opacity-70" />
                    </button>
                    {confirmDeleteId === item.id ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteItem(item.id);
                          setConfirmDeleteId(null);
                        }}
                        onMouseLeave={() => setConfirmDeleteId(null)}
                        className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-semibold hover:bg-red-500 whitespace-nowrap"
                        title="Click again to permanently delete"
                      >
                        Delete?
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(item.id);
                        }}
                        className="p-1 rounded hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                        title={`Delete ${item.type === 'link' ? 'link' : 'note'}`}
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Title */}
                <h3 className="font-bold text-sm leading-snug mb-1.5 line-clamp-2">
                  {item.title}
                </h3>

                {/* Rich Link Preview Card (YouTube / Pinterest / Web) — always opens in new window */}
                {item.type === 'link' && item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="group/link block mt-1.5 rounded-lg overflow-hidden border border-black/10 dark:border-white/15 bg-white/80 dark:bg-black/30"
                    title="Click to open link in a new window"
                  >
                    <div className="relative h-32 w-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">
                      <img
                        src={previewSrc}
                        alt={item.linkPreview?.title || item.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover/link:scale-105"
                        loading="lazy"
                      />
                      <span className="absolute top-2 right-2 rounded-md bg-black/75 text-white p-1.5 shadow">
                        <ExternalLink className="w-3 h-3" />
                      </span>
                      {item.linkPreview?.platform === 'youtube' && (
                        <span className="absolute bottom-2 left-2 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          YouTube
                        </span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] opacity-75 mb-0.5">
                        {item.linkPreview?.favicon && !failedImages[`fav-${item.id}`] && (
                          <img
                            src={item.linkPreview.favicon}
                            alt=""
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({
                                ...prev,
                                [`fav-${item.id}`]: true,
                              }))
                            }
                            className="w-3.5 h-3.5 rounded-sm shrink-0"
                          />
                        )}
                        <span className="truncate font-semibold">
                          {item.linkPreview?.siteName || 'External Link'}
                        </span>
                        <ExternalLink className="w-2.5 h-2.5 ml-auto shrink-0" />
                      </div>
                      <p className="text-xs font-semibold line-clamp-1">
                        {item.linkPreview?.title || item.url}
                      </p>
                      {item.linkPreview?.description && (
                        <p className="text-[11px] opacity-70 line-clamp-2 mt-0.5">
                          {item.linkPreview.description}
                        </p>
                      )}
                    </div>
                  </a>
                )}

                {/* Image Polaroid Preview */}
                {item.type === 'image' && item.attachment?.dataUrl && (
                  <div className="mt-1.5 rounded-lg overflow-hidden border-4 border-white dark:border-zinc-800 shadow-sm bg-zinc-100 dark:bg-zinc-800">
                    <img
                      src={item.attachment.dataUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-36 object-cover"
                    />
                  </div>
                )}

                {/* PDF / File Attachment Line */}
                {(item.type === 'pdf' || item.type === 'document') &&
                  item.attachment && (
                    <div className="my-1.5 flex items-center gap-2 rounded-lg bg-black/5 dark:bg-white/10 px-2.5 py-1.5 text-xs">
                      <FileText className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                      <span className="truncate font-medium">
                        {item.attachment.name}
                      </span>
                    </div>
                  )}

                {/* Note / Prompt / AI Chat Body Excerpt */}
                {item.type !== 'link' && item.content && (
                  <div className="mt-1 max-h-28 overflow-hidden relative opacity-90">
                    <MarkdownContent content={item.content} compact />
                  </div>
                )}

                {/* OCR Scan Status & Unboxed Metadata Tags */}
                <div className="mt-2.5 pt-2 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] opacity-75 font-mono">
                  {item.ocrStatus === 'scanning' && (
                    <span className="font-medium text-amber-700 dark:text-amber-300">
                      Scanning OCR...
                    </span>
                  )}
                  {Array.from(new Set([...item.tags, ...item.autoTags]))
                    .slice(0, 4)
                    .map((tag) => (
                      <span key={tag}>#{tag}</span>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Unpinned Archive Shelf (Always accessible) */}
      <section
        className={`border-t px-4 sm:px-6 py-5 ${
          isTransparent
            ? isDark
              ? 'bg-zinc-950/80 border-zinc-800/80 text-zinc-100 backdrop-blur-md'
              : 'bg-white/80 border-stone-200/80 text-zinc-900 backdrop-blur-md'
            : isDark
            ? 'bg-zinc-950 border-zinc-800 text-zinc-100'
            : 'bg-white border-stone-200 text-zinc-900'
        }`}
      >
        <div className="mx-auto max-w-[1600px]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span>Archive Shelf</span>
              <span className="font-mono tabular-nums text-xs opacity-65">
                ({unpinnedItems.length})
              </span>
            </h2>
            <p className="text-xs opacity-60">
              Click Pin to place items onto the visual pinboard
            </p>
          </div>

          {unpinnedItems.length === 0 ? (
            <p className="text-xs opacity-50 py-3">
              All matching entries are currently pinned on the board.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {unpinnedItems.map((item) => {
                const folder = folderMap.get(item.folderId);
                return (
                  <div
                    key={item.id}
                    onClick={() =>
                      item.type === 'link' && item.url
                        ? openExternalLink(item.url)
                        : onOpenNote(item)
                    }
                    className={`rounded-xl border p-3.5 cursor-pointer transition hover:shadow-md flex flex-col justify-between ${
                      isDark
                        ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                        : 'bg-stone-50 border-stone-200 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <TypeLabel type={item.type} />
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleStar(item.id);
                            }}
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                            title="Star"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                item.starred
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'opacity-40'
                              }`}
                            />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onTogglePin(item.id);
                            }}
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                            title="Pin to Pinboard"
                          >
                            <Pin className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenNote(item);
                            }}
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                            title="Open Note Details"
                          >
                            <Maximize2 className="w-3.5 h-3.5 opacity-60" />
                          </button>
                          {confirmDeleteId === item.id ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteItem(item.id);
                                setConfirmDeleteId(null);
                              }}
                              onMouseLeave={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-semibold hover:bg-red-500 whitespace-nowrap"
                              title="Click again to permanently delete"
                            >
                              Delete?
                            </button>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(item.id);
                              }}
                              className="p-1 rounded hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                              title={`Delete ${item.type === 'link' ? 'link' : 'note'}`}
                              aria-label={`Delete ${item.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
                            </button>
                          )}
                        </div>
                      </div>
                      <h3 className="font-semibold text-sm line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs opacity-65 line-clamp-2 mt-1">
                        {item.url || item.content || item.ocrText || 'Saved asset'}
                      </p>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-xs opacity-70">
                      <span>{folder?.name || 'Inbox'}</span>
                      <span>
                        {item.type === 'link' ? 'Opens in new tab' : 'View note'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
