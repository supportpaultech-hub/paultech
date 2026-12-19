const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_ATTEMPTS_PER_ACCOUNT = 5;
const MAX_FAILED_ATTEMPTS_PER_IP = 25;
const MAX_TRACKED_KEYS = 5000;

const accountStore = new Map();
const ipStore = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function getIdentifier(req) {
  const raw = req.body?.username || req.body?.email || req.path || 'auth';
  return String(raw).trim().toLowerCase();
}

function pruneStore(store, now) {
  for (const [key, entry] of store.entries()) {
    const expiredLock = entry.blockedUntil && entry.blockedUntil <= now;
    const expiredWindow = now - entry.firstAttemptAt > LOCK_DURATION_MS;
    if (expiredLock || (!entry.blockedUntil && expiredWindow)) {
      store.delete(key);
    }
  }
  if (store.size > MAX_TRACKED_KEYS) {
    const excess = store.size - MAX_TRACKED_KEYS;
    const keys = store.keys();
    for (let i = 0; i < excess; i++) {
      const oldest = keys.next().value;
      if (oldest !== undefined) store.delete(oldest);
    }
  }
}

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  pruneStore(accountStore, now);
  pruneStore(ipStore, now);
}, LOCK_DURATION_MS);

if (typeof cleanupTimer.unref === 'function') {
  cleanupTimer.unref();
}

function getActiveBlock(store, key, now) {
  const entry = store.get(key);
  if (!entry) return null;

  if (entry.blockedUntil) {
    if (entry.blockedUntil > now) {
      return entry.blockedUntil;
    }
    store.delete(key);
    return null;
  }

  if (now - entry.firstAttemptAt > LOCK_DURATION_MS) {
    store.delete(key);
    return null;
  }

  return null;
}

function recordFailure(store, key, limit, now) {
  const existing = store.get(key);
  if (!existing || now - existing.firstAttemptAt > LOCK_DURATION_MS) {
    const next = { count: 1, firstAttemptAt: now, blockedUntil: 0 };
    if (limit <= 1) next.blockedUntil = now + LOCK_DURATION_MS;
    store.set(key, next);
    return;
  }

  existing.count += 1;
  if (existing.count >= limit) {
    existing.blockedUntil = now + LOCK_DURATION_MS;
  }
  store.set(key, existing);
}

/**
 * Middleware enforcing a 15-minute lockout after repeated failed login/password attempts.
 * Applied to Admin ERP, Employee ERP, and Student/Internship ERP authentication routes.
 */
const loginRateLimiter = (req, res, next) => {
  const now = Date.now();
  const clientIp = getClientIp(req);
  const identifier = getIdentifier(req);
  const accountKey = `${clientIp}::${identifier}`;
  const ipKey = `ip::${clientIp}`;

  const blockedUntil =
    getActiveBlock(ipStore, ipKey, now) ||
    getActiveBlock(accountStore, accountKey, now);

  if (blockedUntil) {
    const retryAfterSeconds = Math.max(1, Math.ceil((blockedUntil - now) / 1000));
    const retryMinutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    res.set('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      error: `Too many failed attempts. Login locked for 15 minutes. Please try again in ${retryMinutes} minute${retryMinutes > 1 ? 's' : ''}.`,
      retryAfterSeconds
    });
  }

  res.on('finish', () => {
    const finishedAt = Date.now();
    if (res.statusCode >= 200 && res.statusCode < 300) {
      accountStore.delete(accountKey);
      return;
    }

    if (res.statusCode === 400 || res.statusCode === 401 || res.statusCode === 403) {
      recordFailure(accountStore, accountKey, MAX_FAILED_ATTEMPTS_PER_ACCOUNT, finishedAt);
      recordFailure(ipStore, ipKey, MAX_FAILED_ATTEMPTS_PER_IP, finishedAt);
    }
  });

  next();
};

module.exports = loginRateLimiter;
