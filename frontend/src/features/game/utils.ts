import type { Locale } from './types';

export function isLocalHost() {
  return (
    typeof window !== 'undefined' &&
    (window.location.hostname.includes('localhost') || window.location.hostname === '127.0.0.1')
  );
}

export function getAuthApiBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    // (isLocalHost() ? 'http://localhost:3001/api' : 'https://server-nextjs-firm.onrender.com/api') // Old US Oregon
    (isLocalHost() ? 'http://localhost:3001/api' : 'https://server-nextjs-film.onrender.com/api') // New Singapore
  );
}

export function getSocketUrl() {
  let url = process.env.NEXT_PUBLIC_SOCKET_URL || '';
  if (!url) {
    if (isLocalHost()) {
      return 'http://localhost:8080';
    }
    url = typeof window !== 'undefined' ? window.location.origin : '';
  }
  if (typeof window !== 'undefined' && window.location.protocol === 'https:' && url.startsWith('http://')) {
    url = url.replace('http://', 'https://');
  }
  return url;
}

export function getGameApiUrl(path: string) {
  const baseUrl = getSocketUrl().replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

export function calculateLevelProgress(totalXp: number) {
  const safeTotalXp = Number.isFinite(totalXp)
    ? Math.max(0, Math.floor(totalXp))
    : 0;
  let level = Math.floor(
    (Math.sqrt(1 + (4 * safeTotalXp) / 25) - 1) / 2,
  );

  const cumulativeXpAtLevel = (value: number) => 25 * value * (value + 1);
  while (cumulativeXpAtLevel(level + 1) <= safeTotalXp) level += 1;
  while (level > 0 && cumulativeXpAtLevel(level) > safeTotalXp) level -= 1;

  return {
    totalXp: safeTotalXp,
    level,
    currentXp: safeTotalXp - cumulativeXpAtLevel(level),
    xpForNextLevel: 50 * (level + 1),
  };
}

const DEFAULT_MAIN_SITE_ORIGIN = 'https://entn.win';
const MAIN_SITE_ORIGIN_STORAGE_KEY = 'game_main_site_origin';
const KNOWN_MAIN_SITE_ORIGINS = new Set([
  'https://entn.win',
  'https://www.entn.win',
  'https://moviesaw.vercel.app',
  'https://enterntn.duckdns.org',
  'https://www.enterntn.duckdns.org',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

function extractKnownMainSiteOrigin(rawUrl: string | undefined | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (KNOWN_MAIN_SITE_ORIGINS.has(parsed.origin)) {
      return parsed.origin;
    }
  } catch {
    // Ignore malformed referrer or ancestor origin
  }
  return null;
}

/**
 * Resolve the parent movie-site origin for top-level navigation (e.g. register/home).
 * Preserves the active host when embedded on entn.win or legacy domains, defaulting to entn.win.
 */
export function resolveMainSiteOrigin(): string {
  const configuredOrigin = process.env.NEXT_PUBLIC_MAIN_SITE_URL?.trim().replace(/\/+$/, '');
  if (configuredOrigin) {
    return configuredOrigin;
  }

  if (isLocalHost()) {
    const localHost =
      typeof window !== 'undefined' && window.location.hostname === '127.0.0.1'
        ? '127.0.0.1'
        : 'localhost';
    return `http://${localHost}:3000`;
  }

  if (typeof window !== 'undefined') {
    const isEmbeddedFrame = window.parent !== window;
    if (isEmbeddedFrame) {
      const ancestors = window.location.ancestorOrigins;
      if (ancestors && ancestors.length > 0) {
        for (let i = 0; i < ancestors.length; i += 1) {
          const matched = extractKnownMainSiteOrigin(ancestors[i]);
          if (matched) {
            try {
              sessionStorage.setItem(MAIN_SITE_ORIGIN_STORAGE_KEY, matched);
            } catch {}
            return matched;
          }
        }
      }

      if (typeof document !== 'undefined' && document.referrer) {
        const matched = extractKnownMainSiteOrigin(document.referrer);
        if (matched) {
          try {
            sessionStorage.setItem(MAIN_SITE_ORIGIN_STORAGE_KEY, matched);
          } catch {}
          return matched;
        }
      }

      try {
        const cachedOrigin = sessionStorage.getItem(MAIN_SITE_ORIGIN_STORAGE_KEY);
        const matched = extractKnownMainSiteOrigin(cachedOrigin);
        if (matched) return matched;
      } catch {}
    }
  }

  return DEFAULT_MAIN_SITE_ORIGIN;
}

export function getMainSiteUrl(path = '', locale?: Locale) {
  const baseUrl = resolveMainSiteOrigin();
  const url = `${baseUrl}${path}`;

  let activeLocale = locale;
  if (!activeLocale && typeof window !== 'undefined') {
    const stored = localStorage.getItem('game_locale');
    if (stored === 'vi' || stored === 'en') {
      activeLocale = stored as Locale;
    }
  }

  if (activeLocale) {
    const separator = url.includes('?') ? '&' : '?';
    const langFull = activeLocale === 'vi' ? 'vi-VN' : 'en-US';
    return `${url}${separator}lang=${langFull}&locale=${activeLocale}`;
  }

  return url;
}

export function navigateTopWindow(targetUrl: string) {
  if (typeof window === 'undefined') return;
  if (window.top) {
    window.top.location.href = targetUrl;
    return;
  }
  window.location.href = targetUrl;
}

export function normalizeRoomId(value: string) {
  let normalized = value.trim().toUpperCase();
  if (!normalized) return null;
  if (/^G\d{6}$/.test(normalized)) {
    normalized = `G-${normalized.slice(1)}`;
  }
  if (!/^G-\d{6}$/.test(normalized) && !/^\d{6}$/.test(normalized)) {
    return null;
  }
  return normalized.startsWith('G-') ? normalized : `G-${normalized}`;
}

export function isUniqueFourDigitCode(value: string) {
  return /^\d{4}$/.test(value) && new Set(value).size === 4;
}

export function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds
    .toString()
    .padStart(2, '0')}`;
}

export function formatElapsedTime(timestamp: number | undefined, locale: Locale) {
  if (!timestamp) return locale === 'vi' ? 'Vừa xong' : 'Just now';
  const differenceInSeconds = Math.floor((Date.now() - timestamp) / 1000);
  if (differenceInSeconds < 60) return locale === 'vi' ? 'Vừa xong' : 'Just now';
  const minutes = Math.floor(differenceInSeconds / 60);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h`;
}
