/**
 * Pure backend endpoint resolver shared between browser runtime and unit tests.
 * Uses VITE_WS_URL for WebSocket connections and VITE_API_URL for HTTP requests.
 * On Vercel deployments without explicit env vars, falls back to the standalone
 * Render backend rather than ever targeting wss://<vercel-host>/ws.
 */

export interface BackendEnv {
  VITE_WS_URL?: string;
  VITE_API_URL?: string;
}

export interface LocationLike {
  protocol: string;
  host: string;
  hostname: string;
}

export interface ResolvedBackendEndpoints {
  wsUrl: string | null;
  apiBaseUrl: string; // empty string => same-origin relative /api/*
  isExternal: boolean;
  usedProductionFallback: boolean;
  configError: string | null;
}

export const PRODUCTION_BACKEND_API_URL = 'https://imposterguess.onrender.com';
export const PRODUCTION_BACKEND_WS_URL = 'wss://imposterguess.onrender.com/ws';

export const MAX_RECONNECT_ATTEMPTS = 8;
export const BASE_RECONNECT_DELAY_MS = 1000;
export const MAX_RECONNECT_DELAY_MS = 15_000;

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

function normalizeWsUrl(raw: string, pageProtocol: string): { wsUrl: string; derivedApiUrl: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (/^https:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^https:\/\//i, 'wss://');
  } else if (/^http:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^http:\/\//i, 'ws://');
  } else if (!/^wss?:\/\//i.test(candidate)) {
    const scheme = pageProtocol === 'https:' ? 'wss://' : 'ws://';
    candidate = `${scheme}${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  // Upgrade ws:// to wss:// on HTTPS pages to avoid mixed-content blocks.
  if (pageProtocol === 'https:' && parsed.protocol === 'ws:') {
    parsed.protocol = 'wss:';
  }

  const cleanPath = stripTrailingSlash(parsed.pathname);
  const wsPath = cleanPath.endsWith('/ws') ? cleanPath : `${cleanPath}/ws`;
  const wsUrl = `${parsed.protocol}//${parsed.host}${wsPath}`;

  const httpProto = parsed.protocol === 'wss:' ? 'https:' : 'http:';
  const apiPath = cleanPath.endsWith('/ws') ? cleanPath.slice(0, -3) : cleanPath;
  const derivedApiUrl = stripTrailingSlash(`${httpProto}//${parsed.host}${apiPath}`);

  return { wsUrl, derivedApiUrl };
}

function normalizeApiUrl(raw: string, pageProtocol: string): { apiBaseUrl: string; derivedWsUrl: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (/^wss:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^wss:\/\//i, 'https://');
  } else if (/^ws:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^ws:\/\//i, 'http://');
  } else if (!/^https?:\/\//i.test(candidate)) {
    const scheme = pageProtocol === 'https:' ? 'https://' : 'http://';
    candidate = `${scheme}${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (pageProtocol === 'https:' && parsed.protocol === 'http:') {
    parsed.protocol = 'https:';
  }

  const cleanPath = stripTrailingSlash(parsed.pathname).replace(/\/ws$/, '');
  const apiBaseUrl = stripTrailingSlash(`${parsed.protocol}//${parsed.host}${cleanPath}`);
  const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
  const derivedWsUrl = `${wsProto}//${parsed.host}${cleanPath}/ws`;

  return { apiBaseUrl, derivedWsUrl };
}

export function resolveBackendEndpoints(
  env: BackendEnv,
  location: LocationLike,
): ResolvedBackendEndpoints {
  const rawWs = (env.VITE_WS_URL ?? '').trim();
  const rawApi = (env.VITE_API_URL ?? '').trim();

  const parsedWs = rawWs ? normalizeWsUrl(rawWs, location.protocol) : null;
  const parsedApi = rawApi ? normalizeApiUrl(rawApi, location.protocol) : null;

  if (rawWs && !parsedWs) {
    return {
      wsUrl: null,
      apiBaseUrl: '',
      isExternal: true,
      usedProductionFallback: false,
      configError: `Invalid VITE_WS_URL ("${rawWs}"). Expected ${PRODUCTION_BACKEND_WS_URL}.`,
    };
  }

  if (rawApi && !parsedApi) {
    return {
      wsUrl: null,
      apiBaseUrl: '',
      isExternal: true,
      usedProductionFallback: false,
      configError: `Invalid VITE_API_URL ("${rawApi}"). Expected ${PRODUCTION_BACKEND_API_URL}.`,
    };
  }

  if (parsedWs || parsedApi) {
    return {
      wsUrl: parsedWs?.wsUrl ?? parsedApi!.derivedWsUrl,
      apiBaseUrl: parsedApi?.apiBaseUrl ?? parsedWs!.derivedApiUrl,
      isExternal: true,
      usedProductionFallback: false,
      configError: null,
    };
  }

  // Never attempt wss://<vercel-host>/ws — Vercel does not host persistent WebSockets.
  const host = location.hostname.toLowerCase();
  if (host.endsWith('.vercel.app')) {
    return {
      wsUrl: PRODUCTION_BACKEND_WS_URL,
      apiBaseUrl: PRODUCTION_BACKEND_API_URL,
      isExternal: true,
      usedProductionFallback: true,
      configError: null,
    };
  }

  // Local development and same-origin full-stack deployments (Render, AI Studio).
  const wsProto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return {
    wsUrl: `${wsProto}//${location.host}/ws`,
    apiBaseUrl: '',
    isExternal: false,
    usedProductionFallback: false,
    configError: null,
  };
}

export function getBackendEndpoints(): ResolvedBackendEndpoints {
  const viteEnv: BackendEnv = {
    VITE_WS_URL: import.meta.env?.VITE_WS_URL,
    VITE_API_URL: import.meta.env?.VITE_API_URL,
  };
  return resolveBackendEndpoints(viteEnv, window.location);
}

export function buildApiUrl(path: string, apiBaseUrl?: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = apiBaseUrl !== undefined ? apiBaseUrl : getBackendEndpoints().apiBaseUrl;
  return base ? `${stripTrailingSlash(base)}${cleanPath}` : cleanPath;
}

/**
 * Exponential backoff with light jitter to prevent rapid reconnect storms.
 */
export function computeReconnectDelayMs(attempt: number, randomFactor = Math.random()): number {
  const exp = Math.max(0, attempt - 1);
  const raw = Math.min(MAX_RECONNECT_DELAY_MS, BASE_RECONNECT_DELAY_MS * Math.pow(1.8, exp));
  const jitterMultiplier = 0.85 + Math.min(1, Math.max(0, randomFactor)) * 0.3;
  return Math.round(Math.min(MAX_RECONNECT_DELAY_MS, raw * jitterMultiplier));
}
