import { useEffect, useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import api from "../../../api/axios";
import { getReaderComponent } from "../Templates/templateRegistry";
import type { FeedItem } from "../Templates/types";
import "./SavedScreen.css";
import "./SavedScreen.response.css";

function getItemBadge(item: FeedItem): string {
  const isQuran = item.category.trim().toLowerCase() === "quran";
  if (isQuran) {
    const surah = item.metadata?.surah?.trim() || item.subCategory || item.category;
    const ref = item.metadata?.verse_ref?.trim();
    if (ref) return `${surah} · ${ref}`;
    if (item.metadata?.chapter && item.metadata?.ayah) {
      return `${surah} · ${item.metadata.chapter}:${item.metadata.ayah}`;
    }
    return surah;
  }
  return item.label || item.subCategory || item.category;
}

export const SavedScreen = () => {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeReader, setActiveReader] = useState<FeedItem | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      setLoading(false);
      setError("Sign in with your phone number to view saved cards.");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get<{ success: boolean; data?: { items?: FeedItem[] } }>("/v1/saved")
      .then(({ data }) => {
        if (cancelled) return;
        setItems(Array.isArray(data?.data?.items) ? data.data.items : []);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load saved cards.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUnsave = async (contentId: string) => {
    const prev = items;
    setItems((cur) => cur.filter((it) => it.id !== contentId));
    if (activeReader?.id === contentId) setActiveReader(null);
    try {
      await api.delete(`/v1/saved/${encodeURIComponent(contentId)}`);
    } catch {
      setItems(prev);
    }
  };

  const handleShare = (item: FeedItem) => {
    const text = `${item.title} (${getItemBadge(item)})`;
    if (navigator.share) {
      navigator.share({ title: getItemBadge(item), text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
  };

  const ReaderComponent = activeReader ? getReaderComponent(activeReader.category) : null;

  return (
    <section className="saved-screen">
      <div className="saved-header">
        <h1 className="saved-title">Saved</h1>
        <span className="saved-count">{items.length}</span>
      </div>

      {loading ? (
        <div className="saved-placeholder-card">
          <p className="saved-copy">Loading saved cards...</p>
        </div>
      ) : error ? (
        <div className="saved-placeholder-card">
          <p className="saved-copy">{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="saved-placeholder-card">
          <Bookmark size={22} className="saved-empty-icon" />
          <h2 className="saved-heading">No saved cards yet</h2>
          <p className="saved-copy">Tap the bookmark icon on any card to keep it here.</p>
        </div>
      ) : (
        <div className="saved-list">
          {items.map((item) => (
            <article key={item.id} className="saved-item-card">
              <div className="saved-item-body" onClick={() => setActiveReader(item)}>
                <span className="saved-item-badge">{getItemBadge(item)}</span>
                <h2 className="saved-item-title">{item.title}</h2>
                {item.quickSummary && (
                  <p className="saved-item-summary">{item.quickSummary}</p>
                )}
              </div>
              <button
                type="button"
                className="saved-remove-btn"
                aria-label="Remove saved card"
                onClick={() => void handleUnsave(item.id)}
              >
                <Trash2 size={15} />
              </button>
            </article>
          ))}
        </div>
      )}

      {activeReader && ReaderComponent && (
        <ReaderComponent
          item={activeReader}
          saved={true}
          onToggleSave={() => void handleUnsave(activeReader.id)}
          onShare={() => handleShare(activeReader)}
          onClose={() => setActiveReader(null)}
        />
      )}
    </section>
  );
};

export default SavedScreen;
