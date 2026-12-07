import { ArchiveItem, Folder } from '../types/omnisave';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'you', 'your', 'can', 'will', 'into',
  'about', 'more', 'some', 'when', 'what', 'which', 'their', 'there', 'been',
  'এটি', 'এবং', 'করে', 'করা', 'হয়', 'থেকে', 'জন্য', 'একটি', 'সাথে', 'তার',
]);

/**
 * Extracts high-signal English and Bangla keywords for automated metadata tagging.
 */
export function extractAutoTags(text: string, extraHints: string[] = []): string[] {
  const combined = `${text} ${extraHints.join(' ')}`.trim();
  if (!combined) return [];

  // Match English alphanumeric tokens & Bangla Unicode words (\u0980-\u09FF)
  const matches = combined.match(/[\u0980-\u09FF]{2,}|[a-zA-Z][a-zA-Z0-9_-]{2,}/g) || [];
  const freq = new Map<string, number>();

  for (const raw of matches) {
    const token = raw.toLowerCase();
    if (STOP_WORDS.has(token) || token.length > 26) continue;
    freq.set(token, (freq.get(token) || 0) + 1);
  }

  const sorted = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);

  // Add contextual semantic tags
  const contextual: string[] = [];
  if (/[\u0980-\u09FF]/.test(combined)) contextual.push('বাংলা');
  if (/(system prompt|assistant:|user:|chatgpt|claude|llm|gpt)/i.test(combined)) {
    contextual.push('ai-prompt');
  }
  if (/(invoice|receipt|total|\$|৳|payment)/i.test(combined)) contextual.push('finance');
  if (/(figma|wireframe|typography|color|css|tailwind|ui)/i.test(combined)) {
    contextual.push('design');
  }
  if (/(function |const |import |interface |export |def |class )/i.test(combined)) {
    contextual.push('code');
  }

  return Array.from(new Set([...contextual, ...sorted])).slice(0, 7);
}

/**
 * Suggests the best folder automatically based on folder keywords and content.
 */
export function suggestFolderId(
  text: string,
  folders: Folder[],
  fallbackId: string
): string {
  const lower = text.toLowerCase();
  let bestId = fallbackId;
  let bestScore = 0;

  for (const folder of folders) {
    let score = 0;
    for (const kw of folder.autoKeywords) {
      if (lower.includes(kw.toLowerCase())) score += 2;
    }
    if (lower.includes(folder.name.toLowerCase())) score += 3;
    if (score > bestScore) {
      bestScore = score;
      bestId = folder.id;
    }
  }
  return bestId;
}

/**
 * Lightweight client-side PDF UTF-8 / ASCII text stream extractor.
 */
export async function extractTextFromPdfDataUrl(dataUrl: string): Promise<string> {
  try {
    const base64 = dataUrl.split(',')[1] || '';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const rawText = new TextDecoder('utf-8', { fatal: false }).decode(bytes);

    // Extract text inside PDF text operators (...) TJ / Tj
    const chunks: string[] = [];
    const regex = /\(([^()\\]{2,140})\)/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(rawText)) !== null && chunks.length < 300) {
      const cleaned = m[1].replace(/[^\x20-\x7E\u0980-\u09FF\s]/g, ' ').trim();
      if (cleaned.length >= 2 && /[a-zA-Z\u0980-\u09FF]/.test(cleaned)) {
        chunks.push(cleaned);
      }
    }
    return chunks.join(' ').slice(0, 4000);
  } catch {
    return '';
  }
}

/**
 * Background OCR + text scanner for images, PDFs, and text documents.
 * Uses Tesseract.js (eng+ben) dynamically for images with clean fallback.
 */
export async function runBackgroundScan(
  item: ArchiveItem,
  languageHint: 'auto' | 'en' | 'bn' = 'auto'
): Promise<{ ocrText: string; autoTags: string[] }> {
  let extracted = '';

  try {
    if (item.type === 'image' && item.attachment?.dataUrl) {
      try {
        const Tesseract = await import('tesseract.js');
        const lang =
          languageHint === 'en' ? 'eng' : languageHint === 'bn' ? 'ben' : 'eng+ben';
        const result = await Tesseract.recognize(item.attachment.dataUrl, lang);
        extracted = (result?.data?.text || '').trim();
      } catch {
        extracted = `Image asset: ${item.attachment.name}`;
      }
    } else if (item.type === 'pdf' && item.attachment?.dataUrl) {
      extracted = await extractTextFromPdfDataUrl(item.attachment.dataUrl);
      if (!extracted) {
        extracted = `PDF Document: ${item.attachment.name}`;
      }
    } else {
      extracted = [
        item.title,
        item.content,
        item.linkPreview?.title || '',
        item.linkPreview?.description || '',
      ]
        .filter(Boolean)
        .join(' ');
    }
  } catch {
    extracted = item.title;
  }

  const autoTags = extractAutoTags(`${item.title} ${item.content} ${extracted}`, [
    item.attachment?.name || '',
    item.linkPreview?.siteName || '',
  ]);

  return {
    ocrText: extracted.slice(0, 5000),
    autoTags,
  };
}
