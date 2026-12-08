const memoryFallback = new Map<string, unknown>();

function getStorageBridge() {
  return (window as unknown as { pillowfort?: { storage?: {
    get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
    set<T>(key: string, value: T): Promise<T>;
    onAutoSave?(cb: (reason: string) => Record<string, unknown> | void, opts?: { intervalMs?: number }): () => void;
  } } }).pillowfort?.storage;
}

export async function loadSetting<T>(key: string, defaultValue: T): Promise<T> {
  const storage = getStorageBridge();
  if (storage) {
    try {
      const val = await Promise.race([
        storage.get<T>(key, defaultValue),
        new Promise<T>((resolve) => setTimeout(() => resolve(defaultValue), 800)),
      ]);
      return val !== null && val !== undefined ? val : defaultValue;
    } catch {
      return defaultValue;
    }
  }
  try {
    const raw = window.localStorage.getItem(`river_cruise_${key}`);
    if (raw !== null) return JSON.parse(raw) as T;
  } catch {
    // Sandboxed iframe without pillowfort bridge
  }
  return memoryFallback.has(key) ? (memoryFallback.get(key) as T) : defaultValue;
}

export async function saveSetting<T>(key: string, value: T): Promise<void> {
  memoryFallback.set(key, value);
  const storage = getStorageBridge();
  if (storage) {
    try {
      await storage.set(key, value);
    } catch {
      // Ignore transient storage errors
    }
    return;
  }
  try {
    window.localStorage.setItem(`river_cruise_${key}`, JSON.stringify(value));
  } catch {
    // Ignore sandbox SecurityError
  }
}

export function registerAutoSave(getPayload: () => Record<string, unknown>): () => void {
  const storage = getStorageBridge();
  if (storage?.onAutoSave) {
    return storage.onAutoSave(getPayload, { intervalMs: 10000 });
  }
  return () => {};
}
