const store = new Map();

/**
 * Returns a cached value while it's fresh, otherwise runs loader() and stores it.
 * Concurrent calls with the same key share one request. Errors are not cached.
 */
export function cached(key, ttlMs, loader) {
  const now = Date.now();
  const hit = store.get(key);

  if (hit && hit.expires > now) return hit.promise;

  const promise = loader().catch((error) => {
    store.delete(key);
    throw error;
  });

  store.set(key, { promise, expires: now + ttlMs });

  return promise;
}

export function invalidate(key) {
  store.delete(key);
}