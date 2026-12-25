import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Clock, RotateCcw, Undo2 } from "lucide-react";
import api from "../../../api/axios";
import { useCardSwipe } from "../hooks/useCardSwipe";
import {
  getReadHistoryIds,
  recordCardRead,
  removeHistoryItem,
} from "../hooks/useReadingHistory";
import { getCardComponent, getReaderComponent } from "../Templates/templateRegistry";
import {
  dismissUmmahMessage,
  isUmmahMessageDismissed,
  UMMAH_MESSAGE_LABEL,
  UMMAH_PINNED_ITEM,
} from "../Templates/UmmahMessageCard";
import type { FeedItem } from "../Templates/types";
import "./HomeScreen.css";
import "./HomeScreen.response.css";

function getBadgeRef(item: FeedItem): string {
  const isQuran = item.category.trim().toLowerCase() === "quran";
  if (isQuran) {
    const surah = item.metadata?.surah?.trim() || item.subCategory || item.category;
    const verseRef = item.metadata?.verse_ref?.trim();
    if (verseRef) return `${surah} · ${verseRef}`;
    if (item.metadata?.chapter && item.metadata?.ayah) {
      return `${surah} · ${item.metadata.chapter}:${item.metadata.ayah}`;
    }
    return surah;
  }
  return item.label || item.subCategory || item.category;
}

interface HomeScreenProps {
  category?: string;
  excludeCategory?: string;
}

export const HomeScreen = ({ category, excludeCategory }: HomeScreenProps) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadHistoryIds());
  const [showReadDeck, setShowReadDeck] = useState(false);
  const [ummahDismissed, setUmmahDismissed] = useState<boolean>(() => isUmmahMessageDismissed());
  const [activeReader, setActiveReader] = useState<FeedItem | null>(null);
  const isUmmah =
    category?.trim().toLowerCase() === "community" ||
    excludeCategory?.trim().toLowerCase() === "quran";

  // Load user's saved card IDs from DB when authenticated
  useEffect(() => {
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

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setIndex(0);
    setShowReadDeck(false);
    setReadIds(getReadHistoryIds());
    setUmmahDismissed(isUmmahMessageDismissed());

    const endpoint = category
      ? `/v1/feed?category=${encodeURIComponent(category)}`
      : "/v1/feed";

    api
      .get<{ success: boolean; data?: { items?: FeedItem[] } }>(endpoint)
      .then(({ data }) => {
        if (cancelled) return;
        const rawList = Array.isArray(data?.data?.items) ? data.data.items : [];
        const excluded = excludeCategory?.trim().toLowerCase();
        const list = excluded
          ? rawList.filter((it) => it.category.trim().toLowerCase() !== excluded)
          : rawList;
        setItems(list);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load feed right now.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [category, excludeCategory]);

  const jumpChapter = Number(searchParams.get("chapter"));
  const jumpVerse = Number(searchParams.get("verse"));
  const jumpTargetId = useMemo(() => {
    if (!jumpChapter || !jumpVerse) return null;
    const targetRef = `${jumpChapter}:${jumpVerse}`;
    const found = items.find((it) => {
      if (it.metadata?.verse_ref?.trim() === targetRef) return true;
      return (
        Number(it.metadata?.chapter) === jumpChapter &&
        Number(it.metadata?.ayah) === jumpVerse
      );
    });
    return found?.id ?? null;
  }, [items, jumpChapter, jumpVerse]);

  const displayItems = useMemo(() => {
    const unread = showReadDeck
      ? items
      : items.filter(
          (it) =>
            !readIds.has(it.id) ||
            it.id === activeReader?.id ||
            it.id === jumpTargetId
        );
    if (isUmmah && !ummahDismissed) {
      return [UMMAH_PINNED_ITEM, ...unread];
    }
    return unread;
  }, [isUmmah, ummahDismissed, items, readIds, showReadDeck, activeReader?.id, jumpTargetId]);

  const openReader = (item: FeedItem) => {
    if (item.label === UMMAH_MESSAGE_LABEL) return;
    recordCardRead(item);
    setActiveReader(item);
  };

  const closeReader = () => {
    if (activeReader && activeReader.label !== UMMAH_MESSAGE_LABEL) {
      const finishedId = activeReader.id;
      setReadIds((prev) => {
        if (prev.has(finishedId)) return prev;
        const next = new Set(prev);
        next.add(finishedId);
        return next;
      });
    }
    setActiveReader(null);
  };

  useEffect(() => {
    if (displayItems.length === 0) {
      setIndex(0);
      return;
    }
    setIndex((cur) => (cur >= displayItems.length ? displayItems.length - 1 : cur));
  }, [displayItems.length]);

  const handleDismissUmmah = () => {
    dismissUmmahMessage();
    setUmmahDismissed(true);
    setIndex(0);
  };

  // Jump to selected chapter/verse from FindMore modal
  useEffect(() => {
    if (displayItems.length === 0) return;
    const ch = Number(searchParams.get("chapter"));
    const vs = Number(searchParams.get("verse"));
    if (!ch || !vs) return;

    const targetRef = `${ch}:${vs}`;
    const foundIdx = displayItems.findIndex((it) => {
      if (it.metadata?.verse_ref?.trim() === targetRef) return true;
      return Number(it.metadata?.chapter) === ch && Number(it.metadata?.ayah) === vs;
    });
    if (foundIdx !== -1) {
      setIndex(foundIdx);
    }
  }, [searchParams, displayItems]);

  const [undoStack, setUndoStack] = useState<Array<{ item: FeedItem; index: number }>>([]);
  const currentItem = displayItems[index] || null;

  const handleIndexChange = (next: number) => {
    if (next > index && currentItem) {
      if (currentItem.label !== UMMAH_MESSAGE_LABEL) {
        const swipedId = currentItem.id;
        recordCardRead(currentItem, "swiped");
        setUndoStack((prev) => [{ item: currentItem, index }, ...prev].slice(0, 20));
        if (!showReadDeck && swipedId !== jumpTargetId) {
          setReadIds((prev) => {
            if (prev.has(swipedId)) return prev;
            const updated = new Set(prev);
            updated.add(swipedId);
            return updated;
          });
          // Current item leaves displayItems, so next unread item shifts into `index`.
          return;
        }
      } else {
        setUndoStack((prev) => [{ item: currentItem, index }, ...prev].slice(0, 20));
      }
    }
    setIndex(next);
  };

  const handleUndo = () => {
    if (undoStack.length > 0) {
      const [last, ...rest] = undoStack;
      setUndoStack(rest);
      if (last.item.label !== UMMAH_MESSAGE_LABEL) {
        removeHistoryItem(last.item.id);
        setReadIds((prev) => {
          if (!prev.has(last.item.id)) return prev;
          const updated = new Set(prev);
          updated.delete(last.item.id);
          return updated;
        });
      }
      setIndex(Math.max(0, Math.min(last.index, displayItems.length)));
      return;
    }
    if (index > 0) {
      setIndex(index - 1);
    }
  };

  const { exitDir, topCardRef, swipeHandlers } = useCardSwipe({
    index,
    total: displayItems.length,
    onIndexChange: handleIndexChange,
    onTapRead: () => {
      if (currentItem) openReader(currentItem);
    },
  });

  const visible = useMemo(() => displayItems.slice(index, index + 3), [displayItems, index]);

  const handleShare = (item: FeedItem) => {
    const ref = getBadgeRef(item);
    const text = `${item.title} (${ref})`;
    if (navigator.share) {
      navigator.share({ title: ref, text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
  };

  const ReaderComponent = activeReader ? getReaderComponent(activeReader.category) : null;

  if (loading) {
    return (
      <section className="home-screen">
        <div className="mf-deck-done">
          <p className="mf-done-text">Loading cards...</p>
        </div>
      </section>
    );
  }

  if (error && displayItems.length === 0) {
    return (
      <section className="home-screen">
        <div className="mf-deck-done">
          <p className="mf-done-text">{error}</p>
        </div>
      </section>
    );
  }

  if (displayItems.length === 0) {
    const hasReadSome = items.length > 0 && readIds.size > 0;
    return (
      <section className="home-screen">
        <div className="mf-deck-done">
          <p className="mf-done-text">
            {hasReadSome
              ? "All cards moved to History."
              : isUmmah
                ? "No new Ummah stories yet."
                : "No cards published yet."}
          </p>
          {hasReadSome && (
            <button
              type="button"
              className="mf-restart-btn"
              onClick={() => navigate("/history")}
            >
              <Clock size={15} />
              <span>View History</span>
            </button>
          )}
          {hasReadSome && (
            <button
              type="button"
              className="mf-restart-btn"
              onClick={() => {
                setShowReadDeck(true);
                setIndex(0);
              }}
            >
              <RotateCcw size={15} />
              <span>Browse all again</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="home-screen">
      <div className="mf-deck-stage">
        {index >= displayItems.length ? (
          <div className="mf-deck-done">
            <p className="mf-done-text">You&apos;re all caught up for now.</p>
            {(index > 0 || undoStack.length > 0) && (
              <button type="button" className="mf-restart-btn" onClick={handleUndo}>
                <Undo2 size={15} />
                <span>Undo last swipe</span>
              </button>
            )}
            <button type="button" className="mf-restart-btn" onClick={() => setIndex(0)}>
              <RotateCcw size={15} />
              <span>Restart deck</span>
            </button>
          </div>
        ) : (
          [...visible].reverse().map((item, revIdx) => {
            const stackPos = visible.length - 1 - revIdx;
            const isTop = stackPos === 0;
            const tx = isTop
              ? exitDir === "right"
                ? 420
                : exitDir === "left"
                  ? -420
                  : 0
              : stackPos === 1
                ? 18
                : -18;
            const ty = stackPos === 0 ? 0 : 10;
            const rot = isTop
              ? exitDir === "right"
                ? 11
                : exitDir === "left"
                  ? -11
                  : 0
              : stackPos === 1
                ? 4
                : -4;
            const scale = stackPos === 0 ? 1 : stackPos === 1 ? 0.955 : 0.92;
            const isSaved = Boolean(savedIds[item.id]);
            const CardComponent = getCardComponent(item.category, item.label);

            return (
              <div
                key={item.id}
                ref={isTop ? topCardRef : undefined}
                className={`mf-deck-slot ${isTop ? "is-top" : "is-back"}`}
                style={{
                  zIndex: 10 - stackPos,
                  transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale}) rotate(${rot}deg)`,
                  transition: "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease",
                  opacity: isTop && exitDir ? 0 : stackPos === 0 ? 1 : stackPos === 1 ? 0.82 : 0.6,
                }}
                {...(isTop ? swipeHandlers : {})}
              >
                <CardComponent
                  item={item}
                  positionLabel={`${index + 1}/${displayItems.length}`}
                  isSaved={isSaved}
                  onToggleSave={() => void toggleSave(item.id)}
                  onShare={() => handleShare(item)}
                  onOpenReader={() => openReader(item)}
                  onDismiss={
                    item.label === UMMAH_MESSAGE_LABEL ? handleDismissUmmah : undefined
                  }
                />
              </div>
            );
          })
        )}
      </div>

      {index < displayItems.length && (index > 0 || undoStack.length > 0) && (
        <button
          type="button"
          className="mf-undo-pill"
          aria-label="Undo last swipe"
          onClick={handleUndo}
        >
          <Undo2 size={14} />
          <span>Undo</span>
        </button>
      )}

      {activeReader && ReaderComponent && (
        <ReaderComponent
          item={activeReader}
          saved={Boolean(savedIds[activeReader.id])}
          onToggleSave={() => void toggleSave(activeReader.id)}
          onShare={() => handleShare(activeReader)}
          onClose={closeReader}
        />
      )}
    </section>
  );
};

export default HomeScreen;
