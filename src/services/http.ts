import { getApiConfig } from "./config";

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { baseUrl, apiKey } = getApiConfig();
  const headers = new Headers(init.headers);
  if (apiKey) headers.set("Authorization", `Bearer ${apiKey}`);
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, { ...init, headers });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()) as T;
}

export function apiUrl(path: string) {
  return `${getApiConfig().baseUrl.replace(/\/$/, "")}${path}`;
}

export async function pingApi(
  baseUrl: string,
): Promise<{ ok: boolean; ms: number; message: string }> {
  const t0 = performance.now();
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/health`);
    return { ok: res.ok, ms: Math.round(performance.now() - t0), message: `HTTP ${res.status}` };
  } catch (e) {
    return {
      ok: false,
      ms: Math.round(performance.now() - t0),
      message: e instanceof Error ? e.message : "error",
    };
  }
}
