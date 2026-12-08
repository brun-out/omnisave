export type ItemType =
  | 'ai-chat'
  | 'prompt'
  | 'markdown'
  | 'link'
  | 'image'
  | 'pdf'
  | 'document';

export type StickyColor =
  | 'butter'
  | 'mint'
  | 'sky'
  | 'blush'
  | 'lavender'
  | 'paper';

export interface LinkPreviewMeta {
  url: string;
  title: string;
  description?: string;
  siteName?: string;
  favicon?: string;
  image?: string;
  fallbackImage?: string;
  platform?: 'youtube' | 'pinterest' | 'github' | 'web';
  fetchedAt: number;
}

export interface ItemVersion {
  id: string;
  timestamp: number;
  title: string;
  content: string;
  tags: string[];
  summary: string;
}

export interface BoardPosition {
  x: number;
  y: number;
  rotation: number;
}

export interface FileAttachment {
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string; // Base64 UTF-8 / binary data URI stored safely in IndexedDB
}

export interface ArchiveItem {
  id: string;
  type: ItemType;
  title: string;
  content: string; // Markdown, prompt text, AI chat transcript, or notes
  url?: string;
  linkPreview?: LinkPreviewMeta;
  attachment?: FileAttachment;
  ocrText?: string; // Extracted by background OCR/content scanner
  ocrStatus?: 'idle' | 'scanning' | 'done' | 'error';
  tags: string[];
  autoTags: string[];
  folderId: string;
  pinned: boolean;
  starred: boolean;
  stickyColor: StickyColor;
  boardPos: BoardPosition;
  versions: ItemVersion[];
  createdAt: number;
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  color: string;
  description?: string;
  autoKeywords: string[];
  createdAt: number;
}

export interface ProjectMergeLink {
  id: string;
  sourceFolderId: string;
  targetFolderId: string;
  label?: string;
  createdAt: number;
}

export type ThemeMode = 'daylight' | 'dark';
export type BoardStyle = 'cork' | 'grid' | 'transparent' | 'custom';

export interface AccentPreset {
  id: string;
  name: string;
  hex: string;
}

export interface AppSettings {
  themeMode: ThemeMode;
  boardStyle: BoardStyle;
  customBoardImage?: string;
  accentColor: string;
  showRedThreads: boolean;
  autoOcrEnabled: boolean;
  autoCategorizeEnabled: boolean;
  languageHint: 'auto' | 'en' | 'bn';
}

export interface WorkspaceData {
  items: ArchiveItem[];
  folders: Folder[];
  mergeLinks: ProjectMergeLink[];
  settings: AppSettings;
}
