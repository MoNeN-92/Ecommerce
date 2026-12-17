const WINDOW_MS = 60_000;

type Entry = {
  count: number;
  resetAt: number;
};

const store = new Map<string, Entry>();
let lastPrune = 0;

function prune(now: number) {
  if (now - lastPrune < WINDOW_MS) return;
  lastPrune = now;
  for (const [key, entry] of store) {
    if (entry.resetAt < now) store.delete(key);
  }
}

/**
 * Client IP behind the reverse proxy (Coolify/Traefik).
 * The first X-Forwarded-For entry is sent by the client and can be forged, so prefer
 * X-Real-IP (set by the proxy), then the last X-Forwarded-For entry (appended by the proxy).
 */
export function getClientIp(forwardedFor: string | null | undefined, realIp?: string | null) {
  if (realIp?.trim()) return realIp.trim();
  const parts = forwardedFor?.split(",").map((part) => part.trim()).filter(Boolean) ?? [];
  return parts[parts.length - 1] || "local";
}

export function getRequestIp(headers: Headers | Record<string, string | string[] | undefined> | undefined) {
  if (!headers) return "local";
  const read = (name: string) => {
    if (headers instanceof Headers) return headers.get(name);
    const value = headers[name] ?? headers[name.toLowerCase()];
    return Array.isArray(value) ? value.join(",") : value ?? null;
  };
  return getClientIp(read("x-forwarded-for"), read("x-real-ip"));
}

export function rateLimit(key: string, limit: number, windowMs = WINDOW_MS) {
  const now = Date.now();
  prune(now);
  const current = store.get(key);

  if (!current || current.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1 };
  }

  if (current.count >= limit) {
    return { success: false, remaining: 0 };
  }

  current.count += 1;
  return { success: true, remaining: limit - current.count };
}
