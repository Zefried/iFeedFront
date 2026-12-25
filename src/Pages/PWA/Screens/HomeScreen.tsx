import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, Bookmark, Eye, Hexagon, RotateCcw, Share2 } from "lucide-react";
import api from "../../../api/axios";
import { QuranReaderModal } from "../Components/QuranReaderModal";
import { UmmahIntroModal } from "../Components/UmmahIntroModal";
import { useCardSwipe } from "../hooks/useCardSwipe";
import "./HomeScreen.css";
import "./HomeScreen.response.css";

const DEFAULT_QURAN_BG = "/images/quran-card-bg.jpg";

interface FeedItem {
  id: string;
  category: string;
  subCategory: string;
  label: string;
  title: string;
  quickSummary: string;
  longSummary: string;
  metadata?: {
    surah?: string;
    chapter?: number;
    ayah?: number;
    verse_ref?: string;
    core_question?: { question?: string };
  };
  media?: {
    images?: string[];
  };
}

function getBadgeRef(item: FeedItem): { surah: string; ref: string } {
  const surah = item.metadata?.surah?.trim() || item.subCategory || item.category;
  const verseRef = item.metadata?.verse_ref?.trim();
  if (verseRef) return { surah, ref: `${surah} · ${verseRef}` };
  if (item.metadata?.chapter && item.metadata?.ayah) {
    return { surah, ref: `${surah} · ${item.metadata.chapter}:${item.metadata.ayah}` };
  }
  return { surah, ref: item.label || surah };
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
    const { ref } = getBadgeRef(item);
    const text = `${item.title} (${ref})`;
    if (navigator.share) {
      navigator.share({ title: ref, text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
  };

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
            const { surah, ref } = getBadgeRef(item);
            const isQuran = item.category.trim().toLowerCase() === "quran";
            const bgUrl = isQuran
              ? DEFAULT_QURAN_BG
              : item.media?.images?.[0] || DEFAULT_QURAN_BG;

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
                <article className="mf-card">
                  <img src={bgUrl} alt="" className="mf-card-bg" />
                  <div className="mf-card-scrim" />

                  <div className="mf-card-top">
                    <span className="mf-surah-pill">
                      <Hexagon size={13} strokeWidth={2.2} className="mf-gold-icon" />
                      <span>{surah}</span>
                    </span>
                  </div>

                  <div className="mf-card-body">
                    <span className="mf-ref-pill">
                      <BookOpen size={13} className="mf-gold-icon" />
                      <span>{ref}</span>
                    </span>

                    <h2 className="mf-card-title" data-tap-read="true">
                      {item.title}
                    </h2>
                    <span className="mf-accent-bar" />
                  </div>

                  <div className="mf-card-footer">
                    <span className="mf-views-pill">
                      <Eye size={14} />
                      <span>
                        {index + 1}/{items.length}
                      </span>
                    </span>

                    <div className="mf-actions">
                      <button
                        type="button"
                        className="mf-icon-btn"
                        aria-label="Share"
                        onClick={() => handleShare(item)}
                      >
                        <Share2 size={14} />
                      </button>

                      <button
                        type="button"
                        className={`mf-icon-btn ${isSaved ? "is-active" : ""}`}
                        aria-label={isSaved ? "Saved" : "Save"}
                        onClick={() => void toggleSave(item.id)}
                      >
                        <Bookmark size={14} fill={isSaved ? "currentColor" : "none"} />
                      </button>

                      <div className="mf-open-wrap">
                        <button
                          type="button"
                          className="mf-open-btn"
                          aria-label="Read more"
                          onClick={() => setActiveReader(item)}
                        >
                          <ArrowUpRight size={22} strokeWidth={2.2} />
                        </button>
                        <span
                          className="mf-open-label"
                          data-tap-read="true"
                        >
                          Read more
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            );
          })
        )}
      </div>

      {activeReader && (
        <QuranReaderModal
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
