/**
 * Lightweight in-process TTL + in-flight coalescing cache for read-heavy endpoints.
 * Mutations immediately invalidate affected keys so admin writes reflect instantaneously.
 */
const store = new Map();
const inflight = new Map();

const DEFAULT_TTL_MS = 30 * 1000;

const getOrSetCache = async (key, fetcher, ttlMs = DEFAULT_TTL_MS) => {
  const now = Date.now();
  const cached = store.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  // Coalesce concurrent requests for the same key into a single DB query
  if (inflight.has(key)) {
    return inflight.get(key);
  }

  const promise = (async () => {
    try {
      const value = await fetcher();
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  return promise;
};

const invalidateCache = (...keys) => {
  for (const key of keys) {
    if (!key) continue;
    store.delete(key);
  }
};

module.exports = { getOrSetCache, invalidateCache };
