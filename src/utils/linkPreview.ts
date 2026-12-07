import { LinkPreviewMeta } from '../types/omnisave';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildFallbackPreviewSvg(
  title: string,
  domain: string,
  platform: LinkPreviewMeta['platform'] = 'web'
): string {
  const safeTitle = escapeXml((title || domain || 'Saved Link').slice(0, 32));
  const safeDomain = escapeXml((domain || 'web').slice(0, 28));

  if (platform === 'pinterest') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="340" viewBox="0 0 600 340"><rect width="600" height="340" fill="#18181b"/><rect x="30" y="30" width="540" height="280" rx="16" fill="#27272a"/><rect x="195" y="55" width="210" height="230" rx="12" fill="#fafafa"/><rect x="235" y="55" width="130" height="72" fill="#a1a1aa"/><rect x="260" y="65" width="34" height="52" fill="#18181b"/><rect x="220" y="155" width="160" height="105" rx="4" fill="#dc2626"/><text x="300" y="212" font-family="monospace" font-size="20" font-weight="bold" fill="#fff" text-anchor="middle">${safeTitle}</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  const palette =
    platform === 'youtube'
      ? { bg: '#18181b', card: '#27272a', accent: '#dc2626', badge: 'VIDEO' }
      : platform === 'github'
      ? { bg: '#0f172a', card: '#1e293b', accent: '#7c3aed', badge: 'REPO' }
      : { bg: '#1c1917', card: '#292524', accent: '#2563eb', badge: 'WEB' };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="340" viewBox="0 0 600 340">
    <rect width="600" height="340" fill="${palette.bg}"/>
    <rect x="28" y="28" width="544" height="284" rx="14" fill="${palette.card}" stroke="rgba(255,255,255,0.1)"/>
    <rect x="52" y="56" width="84" height="26" rx="6" fill="${palette.accent}"/>
    <text x="94" y="73" font-family="monospace" font-size="12" font-weight="bold" fill="#ffffff" text-anchor="middle">${palette.badge}</text>
    <text x="52" y="150" font-family="sans-serif" font-size="24" font-weight="bold" fill="#fafafa">${safeTitle}</text>
    <text x="52" y="186" font-family="monospace" font-size="15" fill="#a1a1aa">${safeDomain}</text>
    <line x1="52" y1="246" x2="548" y2="246" stroke="rgba(255,255,255,0.1)"/>
    <text x="52" y="276" font-family="monospace" font-size="12" fill="#71717a">OmniSave Offline Preview Card</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.slice(1).split('/')[0] || null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const parts = u.pathname.split('/');
      const idx = parts.findIndex((p) => p === 'shorts' || p === 'embed');
      if (idx !== -1 && parts[idx + 1]) return parts[idx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

function detectPlatform(url: string): LinkPreviewMeta['platform'] {
  const lower = url.toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('pinterest.')) return 'pinterest';
  if (lower.includes('github.com')) return 'github';
  return 'web';
}

export function normalizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function openExternalLink(url: string): void {
  const normalized = normalizeExternalUrl(url);
  if (!normalized) return;
  const anchor = document.createElement('a');
  anchor.href = normalized;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export async function fetchLinkPreview(rawUrl: string): Promise<LinkPreviewMeta> {
  const normalized = normalizeExternalUrl(rawUrl);

  let hostname = normalized;
  try {
    hostname = new URL(normalized).hostname.replace(/^www\./, '');
  } catch {
    // keep raw
  }

  const platform = detectPlatform(normalized);
  const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
  const fallbackImage = buildFallbackPreviewSvg(hostname, hostname, platform);

  // 1. Fast & reliable YouTube oEmbed + HQ thumbnail
  const ytId = extractYouTubeId(normalized);
  if (ytId) {
    const ytThumb = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(normalized)}&format=json`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        return {
          url: normalized,
          title: data.title || 'YouTube Video',
          description: data.author_name ? `Channel: ${data.author_name}` : 'YouTube Video',
          siteName: 'YouTube',
          favicon: 'https://www.youtube.com/favicon.ico',
          image: data.thumbnail_url || ytThumb,
          fallbackImage: buildFallbackPreviewSvg(
            data.title || 'YouTube Video',
            'youtube.com',
            'youtube'
          ),
          platform: 'youtube',
          fetchedAt: Date.now(),
        };
      }
    } catch {
      // Fallback below
    }
    return {
      url: normalized,
      title: `YouTube Video (${ytId})`,
      description: 'Saved YouTube video reference',
      siteName: 'YouTube',
      favicon: 'https://www.youtube.com/favicon.ico',
      image: ytThumb,
      fallbackImage: buildFallbackPreviewSvg(`YouTube (${ytId})`, 'youtube.com', 'youtube'),
      platform: 'youtube',
      fetchedAt: Date.now(),
    };
  }

  // 2. GitHub OpenGraph deterministic preview
  if (platform === 'github') {
    try {
      const u = new URL(normalized);
      const segs = u.pathname.split('/').filter(Boolean);
      if (segs.length >= 2) {
        const repoSlug = `${segs[0]}/${segs[1]}`;
        return {
          url: normalized,
          title: repoSlug,
          description: `GitHub repository — ${repoSlug}`,
          siteName: 'GitHub',
          favicon,
          image: `https://opengraph.githubassets.com/1/${repoSlug}`,
          fallbackImage: buildFallbackPreviewSvg(repoSlug, 'github.com', 'github'),
          platform: 'github',
          fetchedAt: Date.now(),
        };
      }
    } catch {
      // ignore
    }
  }

  // 3. General Open Graph metadata via Microlink public API (with graceful fallback)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://api.microlink.io/?url=${encodeURIComponent(normalized)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      const d = json?.data;
      if (d) {
        const resolvedTitle = d.title || hostname;
        return {
          url: normalized,
          title: resolvedTitle,
          description: d.description || undefined,
          siteName: d.publisher || hostname,
          favicon: d.logo?.url || favicon,
          image: d.image?.url || buildFallbackPreviewSvg(resolvedTitle, hostname, platform),
          fallbackImage: buildFallbackPreviewSvg(resolvedTitle, hostname, platform),
          platform,
          fetchedAt: Date.now(),
        };
      }
    }
  } catch {
    // Graceful offline / CORS fallback
  }

  return {
    url: normalized,
    title: hostname,
    description: `Saved web link from ${hostname}`,
    siteName: hostname,
    favicon,
    image: fallbackImage,
    fallbackImage,
    platform,
    fetchedAt: Date.now(),
  };
}
