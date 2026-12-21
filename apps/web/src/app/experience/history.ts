type HistoryRecord = { id: string; date: number };
type Store = Pick<Storage, "getItem" | "setItem">;
type Decoder<T> = (value: unknown) => T | null;
const LIMIT = 100;
const VERSION = 2;

export function asHistoryObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
export function finite(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function browserStore(): Store | undefined {
  try { return typeof window === "undefined" ? undefined : window.localStorage; }
  catch { return undefined; }
}
function parse(store: Store, key: string): unknown {
  try { return JSON.parse(store.getItem(key) ?? "null"); }
  catch { return null; }
}

/**
 * Read through each game's existing key; the first new result writes a bounded,
 * versioned copy. Legacy keys are never overwritten or deleted, and records
 * made by an older tab are still merged. Nothing leaves browser storage.
 */
export function createMatchHistory<T extends HistoryRecord>(game: string, legacyKey: string, decode: Decoder<T>) {
  const key = `bgh-match-history-v2:${game}`;
  function read(store: Store | undefined = browserStore()): T[] {
    if (!store) return [];
    const current = asHistoryObject(parse(store, key));
    const legacy = parse(store, legacyKey);
    const rows = [
      ...(current?.version === VERSION && Array.isArray(current.rows) ? current.rows : []),
      ...(Array.isArray(legacy) ? legacy : []),
    ];
    const distinct = new Map<string, T>();
    for (const raw of rows) {
      const next = decode(raw);
      if (next && !distinct.has(next.id)) distinct.set(next.id, next);
    }
    return Array.from(distinct.values()).sort((a, b) => b.date - a.date).slice(0, LIMIT);
  }

  function record(raw: T, store: Store | undefined = browserStore()): void {
    if (!store) return;
    const row = decode(raw);
    if (!row) return;
    const saved = read(store);
    if (saved.some(previous => previous.id === row.id)) return;
    // Do not replace an unknown envelope from a newer tab.
    const current = asHistoryObject(parse(store, key));
    if (current && current.version !== VERSION) return;
    try {
      store.setItem(key, JSON.stringify({ version: VERSION, rows: [row, ...saved].slice(0, LIMIT) }));
    } catch { /* Quota or disabled storage: legacy remains intact. */ }
  }

  return { read, record };
}
