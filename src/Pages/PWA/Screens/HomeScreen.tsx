import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, Bookmark, Eye, Hexagon, RotateCcw, Share2 } from "lucide-react";
import api from "../../../api/axios";
import { QuranReaderModal } from "../Components/QuranReaderModal";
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

export const HomeScreen = () => {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [activeReader, setActiveReader] = useState<FeedItem | null>(null);
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const startRelYRef = useRef<number>(1);
  const dragXRef = useRef<number>(0);
  const dragYRef = useRef<number>(0);
  const draggingRef = useRef<boolean>(false);
  const startTimeRef = useRef<number>(0);
  const forwardDirRef = useRef<"left" | "right" | null>(null);
  const topCardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get<{ success: boolean; data?: { items?: FeedItem[] } }>("/v1/feed")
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
  }, []);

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

  const visible = useMemo(() => items.slice(index, index + 3), [items, index]);

  const resetTopTransform = (smooth = true) => {
    const el = topCardRef.current;
    if (!el) return;
    el.style.transition = smooth
      ? "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease"
      : "none";
    el.style.transform = "translate3d(0px, 0px, 0px) scale(1) rotate(0deg)";
    el.style.opacity = "1";
  };

  const triggerSwipe = (dir: "left" | "right") => {
    if (exitDir || items.length === 0) return;

    // First swipe sets user's preferred forward direction; opposite goes backward
    if (forwardDirRef.current === null) {
      forwardDirRef.current = dir;
    }
    const isForward = dir === forwardDirRef.current;

    if (!isForward && index <= 0) {
      dragXRef.current = 0;
      resetTopTransform(true);
      return;
    }
    if (isForward && index >= items.length) {
      dragXRef.current = 0;
      resetTopTransform(true);
      return;
    }

    setExitDir(dir);
    draggingRef.current = false;
    window.setTimeout(() => {
      setIndex((i) => (isForward ? i + 1 : Math.max(0, i - 1)));
      dragXRef.current = 0;
      setExitDir(null);
    }, 240);
  };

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
      </section>
    );
  }

  if (error || items.length === 0) {
    return (
      <section className="home-screen">
        <div className="mf-deck-done">
          <p className="mf-done-text">{error || "No cards published yet."}</p>
        </div>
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
                ? 12
                : exitDir === "left"
                  ? -12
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
                  transition: "transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease",
                  opacity: isTop && exitDir ? 0 : stackPos === 0 ? 1 : stackPos === 1 ? 0.82 : 0.6,
                }}
                onPointerDown={
                  isTop
                    ? (e: React.PointerEvent<HTMLDivElement>) => {
                        if ((e.target as HTMLElement).closest("button")) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        startXRef.current = e.clientX;
                        startYRef.current = e.clientY;
                        startRelYRef.current = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 1;
                        dragXRef.current = 0;
                        dragYRef.current = 0;
                        startTimeRef.current = performance.now();
                        draggingRef.current = true;
                        if (topCardRef.current) {
                          topCardRef.current.style.transition = "none";
                        }
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }
                    : undefined
                }
                onPointerMove={
                  isTop
                    ? (e) => {
                        if (!draggingRef.current || startXRef.current === null) return;
                        const dx = e.clientX - startXRef.current;
                        const dy = startYRef.current !== null ? e.clientY - startYRef.current : 0;
                        dragXRef.current = dx;
                        dragYRef.current = dy;
                        if (rafRef.current) cancelAnimationFrame(rafRef.current);
                        rafRef.current = requestAnimationFrame(() => {
                          const el = topCardRef.current;
                          if (!el) return;
                          const rotDeg = dx * 0.032;
                          const fade = Math.max(0.75, 1 - Math.abs(dx) / 900);
                          el.style.transform = `translate3d(${dx}px, 0px, 0px) scale(1) rotate(${rotDeg}deg)`;
                          el.style.opacity = String(fade);
                        });
                      }
                    : undefined
                }
                onPointerUp={
                  isTop
                    ? () => {
                        if (!draggingRef.current) return;
                        draggingRef.current = false;
                        startXRef.current = null;
                        startYRef.current = null;
                        if (rafRef.current) {
                          cancelAnimationFrame(rafRef.current);
                          rafRef.current = null;
                        }
                        const dx = dragXRef.current;
                        const dy = dragYRef.current;
                        const elapsed = performance.now() - startTimeRef.current;
                        const isTap = Math.abs(dx) < 10 && Math.abs(dy) < 10 && elapsed < 300;
                        if (isTap && startRelYRef.current <= 0.45) {
                          dragXRef.current = 0;
                          dragYRef.current = 0;
                          resetTopTransform(true);
                          setActiveReader(item);
                          return;
                        }
                        const isQuickFlick = Math.abs(dx) >= 18 && elapsed < 220;
                        if (Math.abs(dx) >= 38 || isQuickFlick) {
                          triggerSwipe(dx > 0 ? "right" : "left");
                        } else {
                          dragXRef.current = 0;
                          dragYRef.current = 0;
                          resetTopTransform(true);
                        }
                      }
                    : undefined
                }
                onPointerCancel={
                  isTop
                    ? () => {
                        draggingRef.current = false;
                        startXRef.current = null;
                        dragXRef.current = 0;
                        if (rafRef.current) {
                          cancelAnimationFrame(rafRef.current);
                          rafRef.current = null;
                        }
                        resetTopTransform(true);
                      }
                    : undefined
                }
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

                    <h2
                      className="mf-card-title"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => setActiveReader(item)}
                    >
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
                        onClick={() =>
                          setSavedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                      >
                        <Bookmark size={14} fill={isSaved ? "currentColor" : "none"} />
                      </button>

                      <button
                        type="button"
                        className="mf-open-btn"
                        aria-label="Read full card"
                        onClick={() => setActiveReader(item)}
                      >
                        <ArrowUpRight size={22} strokeWidth={2.2} />
                      </button>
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
          onToggleSave={() =>
            setSavedIds((prev) => ({ ...prev, [activeReader.id]: !prev[activeReader.id] }))
          }
          onShare={() => handleShare(activeReader)}
          onClose={() => setActiveReader(null)}
        />
      )}
    </section>
  );
};

export default HomeScreen;
