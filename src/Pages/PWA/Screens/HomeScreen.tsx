import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import api from "../../../api/axios";
import { UmmahIntroModal } from "../Components/UmmahIntroModal";
import { useCardSwipe } from "../hooks/useCardSwipe";
import { getCardComponent, getReaderComponent } from "../Templates/templateRegistry";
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
}

export const HomeScreen = ({ category }: HomeScreenProps) => {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [activeReader, setActiveReader] = useState<FeedItem | null>(null);
  const isUmmah = category?.trim().toLowerCase() === "community";
  const [ummahIntroOpen, setUmmahIntroOpen] = useState(isUmmah);

  useEffect(() => {
    setUmmahIntroOpen(isUmmah);
  }, [isUmmah]);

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

    const endpoint = category
      ? `/v1/feed?category=${encodeURIComponent(category)}`
      : "/v1/feed";

    api
      .get<{ success: boolean; data?: { items?: FeedItem[] } }>(endpoint)
      .then(({ data }) => {
        if (cancelled) return;
        const list = Array.isArray(data?.data?.items) ? data.data.items : [];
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
  }, [category]);

  // Jump to selected chapter/verse from FindMore modal
  useEffect(() => {
    if (items.length === 0) return;
    const ch = Number(searchParams.get("chapter"));
    const vs = Number(searchParams.get("verse"));
    if (!ch || !vs) return;

    const targetRef = `${ch}:${vs}`;
    const foundIdx = items.findIndex((it) => {
      if (it.metadata?.verse_ref?.trim() === targetRef) return true;
      return Number(it.metadata?.chapter) === ch && Number(it.metadata?.ayah) === vs;
    });
    if (foundIdx !== -1) {
      setIndex(foundIdx);
    }
  }, [searchParams, items]);

  const currentItem = items[index] || null;
  const { exitDir, topCardRef, swipeHandlers } = useCardSwipe({
    index,
    total: items.length,
    onIndexChange: setIndex,
    onTapRead: () => {
      if (currentItem) setActiveReader(currentItem);
    },
  });

  const visible = useMemo(() => items.slice(index, index + 3), [items, index]);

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
        <UmmahIntroModal open={ummahIntroOpen} onClose={() => setUmmahIntroOpen(false)} />
      </section>
    );
  }

  if (error || items.length === 0) {
    return (
      <section className="home-screen">
        <div className="mf-deck-done">
          <p className="mf-done-text">
            {error || (isUmmah ? "No Ummah stories published yet." : "No cards published yet.")}
          </p>
          {isUmmah && (
            <button
              type="button"
              className="mf-restart-btn"
              onClick={() => setUmmahIntroOpen(true)}
            >
              <span>Read Ummah Message</span>
            </button>
          )}
        </div>
        <UmmahIntroModal open={ummahIntroOpen} onClose={() => setUmmahIntroOpen(false)} />
      </section>
    );
  }

  return (
    <section className="home-screen">
      <div className="mf-deck-stage">
        {index >= items.length ? (
          <div className="mf-deck-done">
            <p className="mf-done-text">You&apos;re all caught up for now.</p>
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
            const CardComponent = getCardComponent(item.category);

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
                  positionLabel={`${index + 1}/${items.length}`}
                  isSaved={isSaved}
                  onToggleSave={() => void toggleSave(item.id)}
                  onShare={() => handleShare(item)}
                  onOpenReader={() => setActiveReader(item)}
                />
              </div>
            );
          })
        )}
      </div>

      {activeReader && ReaderComponent && (
        <ReaderComponent
          item={activeReader}
          saved={Boolean(savedIds[activeReader.id])}
          onToggleSave={() => void toggleSave(activeReader.id)}
          onShare={() => handleShare(activeReader)}
          onClose={() => setActiveReader(null)}
        />
      )}

      <UmmahIntroModal
        open={ummahIntroOpen}
        onClose={() => setUmmahIntroOpen(false)}
      />
    </section>
  );
};

export default HomeScreen;
