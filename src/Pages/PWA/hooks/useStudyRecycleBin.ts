const RECYCLE_KEY = "ifeed_study_recycle_v1";
export const RECYCLE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type RecycleItemType = "subject" | "chapter" | "skill" | "problem";

export interface RecycleEntry {
  id: string;
  type: RecycleItemType;
  title: string;
  parentId?: string | null;
  payload: Record<string, unknown>;
  deletedAt: number;
}

function getRecycleStorageKey(): string {
  try {
    const raw = localStorage.getItem("user");
    const user = raw ? (JSON.parse(raw) as { id?: string }) : null;
    if (user?.id) return `${RECYCLE_KEY}_${user.id}`;
  } catch {
    // Ignore
  }
  return RECYCLE_KEY;
}

export function loadRecycleBin(): RecycleEntry[] {
  try {
    const key = getRecycleStorageKey();
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    const fresh = parsed.filter(
      (e): e is RecycleEntry =>
        Boolean(e?.id) &&
        typeof e?.deletedAt === "number" &&
        now - e.deletedAt < RECYCLE_TTL_MS
    );
    if (fresh.length !== parsed.length) {
      localStorage.setItem(key, JSON.stringify(fresh));
    }
    return fresh;
  } catch {
    return [];
  }
}

function saveRecycleBin(entries: RecycleEntry[]): void {
  try {
    localStorage.setItem(getRecycleStorageKey(), JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function moveToRecycleBin(entry: Omit<RecycleEntry, "deletedAt">): RecycleEntry[] {
  const next: RecycleEntry[] = [
    { ...entry, deletedAt: Date.now() },
    ...loadRecycleBin().filter((e) => e.id !== entry.id),
  ];
  saveRecycleBin(next);
  return next;
}

export function removeFromRecycleBin(id: string): RecycleEntry[] {
  const next = loadRecycleBin().filter((e) => e.id !== id);
  saveRecycleBin(next);
  return next;
}

export function emptyRecycleBin(): void {
  try {
    localStorage.removeItem(getRecycleStorageKey());
  } catch {
    // Ignore
  }
}

export function getDaysRemaining(deletedAt: number): number {
  const remaining = RECYCLE_TTL_MS - (Date.now() - deletedAt);
  return Math.max(0, Math.ceil(remaining / (24 * 60 * 60 * 1000)));
}
