import JSZip from 'jszip';
import { DEFAULT_SETTINGS, INITIAL_FOLDERS, INITIAL_MERGE_LINKS } from '../data/seedData';
import { ArchiveItem, Folder, ItemType, StickyColor, WorkspaceData } from '../types/omnisave';

function sanitizeFileName(name: string): string {
  return (
    name
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
      .replace(/\s+/g, '_')
      .slice(0, 80) || 'untitled'
  );
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',');
  const base64 = parts[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function guessMimeFromExt(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'text/markdown';
  if (lower.endsWith('.json')) return 'application/json';
  return 'text/plain';
}

export async function createFullZipBackup(workspace: WorkspaceData): Promise<Blob> {
  const zip = new JSZip();
  const folderMap = new Map(workspace.folders.map((f) => [f.id, f]));

  // 1. Full JSON workspace manifest (UTF-8)
  zip.file(
    'omnisave-manifest.json',
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'OmniSave',
        encoding: 'UTF-8',
        ...workspace,
      },
      null,
      2
    )
  );

  // 2. Export every entry cleanly organized by folder
  const itemsRoot = zip.folder('entries');
  const assetsRoot = zip.folder('attachments');

  for (const item of workspace.items) {
    const folder = folderMap.get(item.folderId);
    const folderSlug = sanitizeFileName(folder?.name || 'Uncategorized');
    const itemSlug = sanitizeFileName(item.title);
    const targetFolder = itemsRoot?.folder(folderSlug);

    const frontmatter = [
      '---',
      `id: ${item.id}`,
      `title: "${item.title.replace(/"/g, '\\"')}"`,
      `type: ${item.type}`,
      `folder: "${(folder?.name || 'Uncategorized').replace(/"/g, '\\"')}"`,
      `pinned: ${item.pinned}`,
      `starred: ${item.starred}`,
      `tags: [${[...item.tags, ...item.autoTags].map((t) => `"${t}"`).join(', ')}]`,
      item.url ? `url: ${item.url}` : null,
      `updatedAt: ${new Date(item.updatedAt).toISOString()}`,
      '---',
      '',
    ]
      .filter((line) => line !== null)
      .join('\n');

    const body = [
      frontmatter,
      item.content || '',
      item.ocrText ? `\n\n## Extracted OCR / Scan Text\n\n${item.ocrText}` : '',
    ].join('');

    targetFolder?.file(`${itemSlug}_${item.id.slice(-4)}.md`, body);

    if (item.attachment?.dataUrl) {
      const bytes = dataUrlToUint8Array(item.attachment.dataUrl);
      const assetName = sanitizeFileName(item.attachment.name);
      assetsRoot?.file(`${folderSlug}/${item.id.slice(-4)}_${assetName}`, bytes);
    }
  }

  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

function validateWorkspaceShape(raw: unknown): WorkspaceData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<WorkspaceData>;
  if (!Array.isArray(obj.items)) return null;

  return {
    items: obj.items,
    folders: Array.isArray(obj.folders) && obj.folders.length > 0 ? obj.folders : INITIAL_FOLDERS,
    mergeLinks: Array.isArray(obj.mergeLinks) ? obj.mergeLinks : INITIAL_MERGE_LINKS,
    settings: { ...DEFAULT_SETTINGS, ...(obj.settings || {}) },
  };
}

/**
 * Restores a full OmniSave workspace from either a .zip archive (with manifest or standalone files)
 * or a .json workspace backup file.
 */
export async function importBackupFile(file: File): Promise<WorkspaceData> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.json')) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const validated = validateWorkspaceShape(parsed);
    if (!validated) {
      throw new Error('Invalid OmniSave JSON backup format.');
    }
    return validated;
  }

  if (lower.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    const manifestEntry = zip.file('omnisave-manifest.json');
    if (manifestEntry) {
      const jsonText = await manifestEntry.async('string');
      const parsed = JSON.parse(jsonText);
      const validated = validateWorkspaceShape(parsed);
      if (validated) {
        return validated;
      }
    }

    // Fallback: import arbitrary ZIP containing Markdown/text/image/PDF files
    const importedFolder: Folder = {
      id: `folder-import-${Date.now()}`,
      name: 'Imported Archive',
      color: '#2563eb',
      description: `Restored from ${file.name}`,
      autoKeywords: ['imported'],
      createdAt: Date.now(),
    };
    const items: ArchiveItem[] = [];
    const stickyColors: StickyColor[] = ['butter', 'mint', 'sky', 'blush', 'lavender', 'paper'];
    let idx = 0;

    const entries = Object.values(zip.files).filter((f) => !f.dir);
    for (const entry of entries) {
      const baseName = entry.name.split('/').pop() || entry.name;
      if (baseName.startsWith('.')) continue;

      const extLower = baseName.toLowerCase();
      const mimeType = guessMimeFromExt(baseName);
      let itemType: ItemType = 'document';
      let content = '';
      let attachment: ArchiveItem['attachment'] = undefined;

      if (extLower.endsWith('.md') || extLower.endsWith('.txt')) {
        itemType = extLower.endsWith('.md') ? 'markdown' : 'document';
        content = await entry.async('string');
      } else {
        const bytes = await entry.async('uint8array');
        const base64 = uint8ArrayToBase64(bytes);
        if (mimeType.startsWith('image/')) itemType = 'image';
        else if (mimeType === 'application/pdf') itemType = 'pdf';
        attachment = {
          name: baseName,
          mimeType,
          size: bytes.byteLength,
          dataUrl: `data:${mimeType};base64,${base64}`,
        };
      }

      const col = idx % 3;
      const row = Math.floor(idx / 3);
      items.push({
        id: `item-imp-${Date.now()}-${idx}`,
        type: itemType,
        title: baseName,
        content,
        attachment,
        tags: ['imported'],
        autoTags: [],
        folderId: importedFolder.id,
        pinned: idx < 6,
        starred: false,
        stickyColor: stickyColors[idx % stickyColors.length],
        boardPos: {
          x: 48 + col * 315,
          y: 48 + row * 290,
          rotation: (idx % 2 === 0 ? -1 : 1) * 1.4,
        },
        versions: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      idx++;
    }

    if (items.length === 0) {
      throw new Error('The ZIP archive did not contain any recognizable OmniSave entries.');
    }

    return {
      items,
      folders: [...INITIAL_FOLDERS, importedFolder],
      mergeLinks: [],
      settings: DEFAULT_SETTINGS,
    };
  }

  throw new Error('Please choose a .zip or .json OmniSave backup file.');
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
