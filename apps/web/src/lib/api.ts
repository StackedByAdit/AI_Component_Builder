// apps/web/src/lib/api.ts
// purpose: centralized API base URL configured via environment variable with local fallback

export const resolveApiBaseUrl = (viteValue?: string, nodeValue?: string): string => {
  const configured = viteValue?.trim() || nodeValue?.trim();
  return configured ? configured.replace(/\/+$/, '') : 'http://localhost:3001';
};

// Reference import.meta.env.VITE_API_URL directly so Vite replaces it statically in production builds.
const viteApiUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_URL
    : undefined;

const nodeApiUrl =
  typeof process !== 'undefined' && process.env
    ? process.env.VITE_API_URL
    : undefined;

export const API_BASE_URL = resolveApiBaseUrl(viteApiUrl, nodeApiUrl);

const NETWORK_ERROR_PATTERNS = [
  'failed to fetch',
  'networkerror',
  'load failed',
  'fetch failed',
];

export const formatApiError = (
  err: unknown,
  fallback: string,
  apiBaseUrl: string = API_BASE_URL,
): string => {
  if (!(err instanceof Error)) return fallback;
  const normalized = err.message.trim().toLowerCase();
  if (NETWORK_ERROR_PATTERNS.some((pattern) => normalized.includes(pattern))) {
    return `Cannot reach the API server at ${apiBaseUrl}. Ensure the backend is running, VITE_API_URL is configured, and CORS allows this origin.`;
  }
  return err.message || fallback;
};
