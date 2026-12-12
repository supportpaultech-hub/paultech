import axios from 'axios';

const cache = new Map();
const inflight = new Map();

/**
 * Coalesces concurrent identical GET requests and caches recent responses in memory
 * for short TTLs to eliminate waterfall duplicates across Layout, Sidebar, Topbar, and Pages.
 */
export const dedupedGet = async (url, { ttlMs = 15000, config } = {}) => {
  const authHeader = config?.headers?.Authorization || '';
  const cacheKey = `${url}::${authHeader}`;
  const now = Date.now();

  if (ttlMs > 0) {
    const entry = cache.get(cacheKey);
    if (entry && entry.expiresAt > now) {
      return entry.response;
    }
  }

  if (inflight.has(cacheKey)) {
    return inflight.get(cacheKey);
  }

  const reqPromise = axios
    .get(url, config)
    .then((response) => {
      if (ttlMs > 0) {
        cache.set(cacheKey, {
          response,
          expiresAt: Date.now() + ttlMs
        });
      }
      return response;
    })
    .finally(() => {
      inflight.delete(cacheKey);
    });

  inflight.set(cacheKey, reqPromise);
  return reqPromise;
};

/**
 * Invalidate cached entries matching a URL substring (e.g. '/api/projects', '/api/jobs/applications').
 */
export const invalidateApiCache = (...urlSubstrings) => {
  for (const key of cache.keys()) {
    if (urlSubstrings.some((sub) => key.includes(sub))) {
      cache.delete(key);
    }
  }
};
