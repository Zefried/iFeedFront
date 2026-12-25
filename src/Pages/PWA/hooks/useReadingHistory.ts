import type { FeedItem } from "../Templates/types";

const HISTORY_STORAGE_KEY = "ifeed_read_history_v1";
const MAX_HISTORY_ITEMS = 100;

export interface HistoryEntry {
  item: FeedItem;
  readAt: number;
}

export function loadReadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is HistoryEntry =>
        Boolean(entry?.item?.id) && typeof entry?.readAt === "number"
    );
  } catch {
    return [];
  }
}

function saveReadHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function recordCardRead(item: FeedItem): HistoryEntry[] {
  if (!item?.id) return loadReadHistory();
  const current = loadReadHistory().filter((entry) => entry.item.id !== item.id);
  const next: HistoryEntry[] = [{ item, readAt: Date.now() }, ...current].slice(
    0,
    MAX_HISTORY_ITEMS
  );
  saveReadHistory(next);
  return next;
}

export function removeHistoryItem(contentId: string): HistoryEntry[] {
  const next = loadReadHistory().filter((entry) => entry.item.id !== contentId);
  saveReadHistory(next);
  return next;
}

export function clearReadHistory(): void {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getReadHistoryIds(): Set<string> {
  return new Set(loadReadHistory().map((entry) => entry.item.id));
}
