const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';

function normalizeBaseUrl(rawUrl: string | undefined): string {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return DEFAULT_API_BASE_URL;
  }
  return trimmed.replace(/\/+$/, '');
}

export const env = {
  API_BASE_URL: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL),
};
