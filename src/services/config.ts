// Runtime API config, stored in the browser so it can be changed from the Settings page.
const KEY = "vibedesk.api-config";

export interface ApiConfig {
  baseUrl: string; // e.g. http://localhost:8000 — empty = use mock data
  apiKey: string;
  pollIntervalMs: number;
}

export const defaultConfig: ApiConfig = { baseUrl: "", apiKey: "", pollIntervalMs: 2000 };

export function getApiConfig(): ApiConfig {
  if (typeof window === "undefined") return defaultConfig;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...defaultConfig, ...(JSON.parse(raw) as Partial<ApiConfig>) } : defaultConfig;
  } catch {
    return defaultConfig;
  }
}

export function saveApiConfig(cfg: ApiConfig) {
  window.localStorage.setItem(KEY, JSON.stringify(cfg));
}

export function isMockMode() {
  return getApiConfig().baseUrl.trim() === "";
}
