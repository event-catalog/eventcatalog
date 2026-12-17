// Each loader owns its cache for the lifetime of the catalog module. Store the promise
// before awaiting it so concurrent renders share work, but allow retries after failure.
export function createCollectionCache<T>() {
  const entries = new Map<string, Promise<T>>();
  return (key: string, load: () => Promise<T>): Promise<T> => {
    if (process.env.DISABLE_EVENTCATALOG_CACHE === 'true') return load();
    const cached = entries.get(key);
    if (cached) return cached;

    const pending = load().catch((error) => {
      entries.delete(key);
      throw error;
    });
    entries.set(key, pending);
    return pending;
  };
}
