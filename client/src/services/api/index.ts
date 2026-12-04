import { storage, tokenStore, refreshStore } from "./storage";
export const base =
  process.env.EXPO_PUBLIC_API_URL ||
  "https://ietisjrbwvqnfszrekpx.supabase.co/functions/v1/motel-api";
let refreshing: Promise<boolean> | null = null;
async function refreshSession() {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const refresh_token = await refreshStore.get();
    if (!refresh_token) return false;
    try {
      const r = await fetch(base + "/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token }),
      });
      if (!r.ok) return false;
      const d = await r.json();
      await tokenStore.set(d.token);
      await refreshStore.set(d.refresh_token);
      return true;
    } catch {
      return false;
    }
  })();
  try {
    return await refreshing;
  } finally {
    refreshing = null;
  }
}
let online = true,
  expired: () => void = () => {};
export function setOnline(value: boolean) {
  online = value;
}
export function onSessionExpired(fn: () => void) {
  expired = fn;
}
export async function clearPrivateCache() {
  const keys = await storage.getAllKeys();
  await storage.multiRemove(keys.filter((k) => k.startsWith("motel.private.")));
}
export async function api<T = any>(
  path: string,
  method = "GET",
  body?: unknown,
  retry = true,
): Promise<T> {
  const token = await tokenStore.get();
  const cacheKey = (token ? "motel.private." : "motel.public.") + path;
  const cacheable =
    method === "GET" &&
    (path === "/auth/me" ||
      path === "/reservaciones" ||
      path.startsWith("/habitaciones") ||
      path === "/promociones");
  if (!online) {
    if (method !== "GET")
      throw new Error(
        "Se requiere conexión para verificar la disponibilidad y guardar cambios.",
      );
    if (cacheable) {
      const saved = await storage.getItem(cacheKey);
      if (saved) return JSON.parse(saved);
    }
    throw new Error(
      "Sin conexión. Abre esta sección con conexión para guardarla.",
    );
  }
  let response: Response;
  try {
    response = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    if (cacheable) {
      const saved = await storage.getItem(cacheKey);
      if (saved) return JSON.parse(saved);
    }
    throw new Error(
      "No se pudo conectar con la API. Revisa tu conexión y la dirección del servidor.",
    );
  }
  if (response.status === 401 && token) {
    if (retry && (await refreshSession()))
      return api<T>(path, method, body, false);
    await tokenStore.remove();
    await refreshStore.remove();
    await clearPrivateCache();
    expired();
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "No se pudo completar la operación");
  if (cacheable) await storage.setItem(cacheKey, JSON.stringify(data));
  return data;
}
