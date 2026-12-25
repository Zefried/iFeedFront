import { useEffect, useRef, useState } from "react";
import { Clock, Trash2 } from "lucide-react";
import api from "../../../api/axios";
import {
  clearReadHistory,
  loadReadHistory,
  removeHistoryItem,
  type HistoryEntry,
} from "../hooks/useReadingHistory";
import { getReaderComponent } from "../Templates/templateRegistry";
import { getItemBadgeRef, type FeedItem } from "../Templates/types";
import "./HistoryScreen.css";

function formatReadTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

const HISTORY_PAGE_SIZE = 15;

export const HistoryScreen = () => {
  const [entries, setEntries] = useState<HistoryEntry[]>(() => loadReadHistory());
  const [visibleCount, setVisibleCount] = useState(HISTORY_PAGE_SIZE);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [activeReader, setActiveReader] = useState<FeedItem | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const visibleEntries = entries.slice(0, visibleCount);
  const hasMore = visibleCount < entries.length;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      (items) => {
        if (items[0]?.isIntersecting) {
          setVisibleCount((cur) => Math.min(cur + HISTORY_PAGE_SIZE, entries.length));
        }
      },
      { rootMargin: "120px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, entries.length]);

  useEffect(() => {
    setEntries(loadReadHistory());
    if (!localStorage.getItem("token")) return;
    let cancelled = false;
    api
      .get<{ success: boolean; data?: { ids?: string[] } }>("/v1/saved")
      .then(({ data }) => {
        if (cancelled || !Array.isArray(data?.data?.ids)) return;
        const map: Record<string, boolean> = {};
        for (const id of data.data.ids) map[id] = true;
        setSavedIds(map);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleSave = async (contentId: string) => {
    const prev = Boolean(savedIds[contentId]);
    setSavedIds((cur) => ({ ...cur, [contentId]: !prev }));
    if (!localStorage.getItem("token")) return;
    try {
      const { data } = await api.post<{ success: boolean; data?: { saved?: boolean } }>(
        `/v1/saved/${encodeURIComponent(contentId)}`
      );
      if (typeof data?.data?.saved === "boolean") {
        setSavedIds((cur) => ({ ...cur, [contentId]: data.data!.saved! }));
      }
    } catch {
      setSavedIds((cur) => ({ ...cur, [contentId]: prev }));
    }
  };

  const handleRemove = (contentId: string) => {
    const next = removeHistoryItem(contentId);
    setEntries(next);
    if (activeReader?.id === contentId) setActiveReader(null);
  };

  const handleClearAll = () => {
    clearReadHistory();
    setEntries([]);
    setActiveReader(null);
  };

  const handleShare = (item: FeedItem) => {
    const text = `${item.title} (${getItemBadgeRef(item)})`;
    if (navigator.share) {
      navigator.share({ title: getItemBadgeRef(item), text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
  };

  const ReaderComponent = activeReader ? getReaderComponent(activeReader.category) : null;

  return (
    <section className="hist-screen">
      <div className="hist-header">
        <div className="hist-title-wrap">
          <h1 className="hist-title">History</h1>
          <span className="hist-count">{entries.length}</span>
        </div>
        {entries.length > 0 && (
          <button type="button" className="hist-clear-btn" onClick={handleClearAll}>
            Clear all
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="hist-empty-card">
          <Clock size={22} className="hist-empty-icon" />
          <h2 className="hist-empty-heading">No reading history yet</h2>
          <p className="hist-empty-copy">
            Cards you open and read automatically move here so you can revisit them anytime.
          </p>
        </div>
      ) : (
        <div className="hist-list">
          {visibleEntries.map(({ item, readAt, action }) => (
            <article key={item.id} className="hist-item-card">
              <div className="hist-item-body" onClick={() => setActiveReader(item)}>
                <div className="hist-item-meta">
                  <span className="hist-item-badge">{getItemBadgeRef(item)}</span>
                  <div className="hist-item-right">
                    <span
                      className={`hist-action-tag ${
                        action === "swiped" ? "is-swiped" : "is-read"
                      }`}
                    >
                      {action === "swiped" ? "Swiped" : "Read"}
                    </span>
                    <span className="hist-item-time">{formatReadTime(readAt)}</span>
                  </div>
                </div>
                <h2 className="hist-item-title">{item.title}</h2>
                {item.quickSummary && (
                  <p className="hist-item-summary">{item.quickSummary}</p>
                )}
              </div>
              <button
                type="button"
                className="hist-remove-btn"
                aria-label="Remove from history"
                onClick={() => handleRemove(item.id)}
              >
                <Trash2 size={15} />
              </button>
            </article>
          ))}
          {hasMore && <div ref={sentinelRef} style={{ height: 1 }} aria-hidden="true" />}
        </div>
      )}

      {activeReader && ReaderComponent && (
        <ReaderComponent
          item={activeReader}
          saved={Boolean(savedIds[activeReader.id])}
          onToggleSave={() => void toggleSave(activeReader.id)}
          onShare={() => handleShare(activeReader)}
          onClose={() => setActiveReader(null)}
        />
      )}
    </section>
  );
};

export default HistoryScreen;
