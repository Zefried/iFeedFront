import React, { useMemo, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Bookmark, Eye, Hexagon, RotateCcw, Share2 } from "lucide-react";
import "./HomeScreen.css";
import "./HomeScreen.response.css";

interface FeedCardItem {
  id: string;
  surah: string;
  ref: string;
  title: string;
  views: number;
  bg: string;
}

const SAMPLE_DECK: FeedCardItem[] = [
  {
    id: "1",
    surah: "Al-Fatihah",
    ref: "Al-Fatihah · 1:7",
    title: "Choose the company that brings you closer to goodness.",
    views: 81,
    bg: "/images/quran-card-bg.jpg",
  },
  {
    id: "2",
    surah: "Al-Fatihah",
    ref: "Al-Fatihah · 1:1",
    title: "Begin with the One whose mercy never runs out.",
    views: 94,
    bg: "/images/quran-card-bg.jpg",
  },
  {
    id: "3",
    surah: "Al-Fatihah",
    ref: "Al-Fatihah · 1:2",
    title: "There is more to be grateful for than we realise.",
    views: 67,
    bg: "/images/quran-card-bg.jpg",
  },
];

export const HomeScreen = () => {
  const [index, setIndex] = useState(0);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const startXRef = useRef<number | null>(null);

  const visible = useMemo(() => SAMPLE_DECK.slice(index, index + 3), [index]);

  const advance = (dir: "left" | "right") => {
    if (exitDir || index >= SAMPLE_DECK.length) return;
    setExitDir(dir);
    setDragging(false);
    window.setTimeout(() => {
      setIndex((i) => i + 1);
      setDragX(0);
      setExitDir(null);
    }, 220);
  };

  const handleShare = (item: FeedCardItem) => {
    const text = `${item.title} (${item.ref})`;
    if (navigator.share) {
      navigator.share({ title: item.ref, text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
  };

  return (
    <section className="home-screen">
      <div className="mf-deck-stage">
        {index >= SAMPLE_DECK.length ? (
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
                  : dragX
              : stackPos === 1
                ? 22
                : -22;
            const ty = stackPos === 0 ? 0 : 12;
            const rot = isTop
              ? exitDir === "right"
                ? 14
                : exitDir === "left"
                  ? -14
                  : dragX * 0.04
              : stackPos === 1
                ? 5
                : -5;
            const scale = stackPos === 0 ? 1 : 0.94;
            const isSaved = Boolean(savedIds[item.id]);

            return (
              <div
                key={item.id}
                className={`mf-deck-slot ${isTop ? "is-top" : "is-back"}`}
                style={{
                  zIndex: 10 - stackPos,
                  transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale}) rotate(${rot}deg)`,
                  transition: isTop && dragging ? "none" : "transform 0.24s ease, opacity 0.24s ease",
                  opacity: isTop && exitDir ? 0 : stackPos === 0 ? 1 : 0.72,
                }}
                onPointerDown={
                  isTop
                    ? (e: React.PointerEvent<HTMLDivElement>) => {
                        if ((e.target as HTMLElement).closest("button")) return;
                        startXRef.current = e.clientX;
                        setDragging(true);
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }
                    : undefined
                }
                onPointerMove={
                  isTop
                    ? (e) => {
                        if (!dragging || startXRef.current === null) return;
                        setDragX(e.clientX - startXRef.current);
                      }
                    : undefined
                }
                onPointerUp={
                  isTop
                    ? () => {
                        if (!dragging) return;
                        setDragging(false);
                        startXRef.current = null;
                        if (Math.abs(dragX) > 85) {
                          advance(dragX > 0 ? "right" : "left");
                        } else {
                          setDragX(0);
                        }
                      }
                    : undefined
                }
                onPointerCancel={
                  isTop
                    ? () => {
                        setDragging(false);
                        startXRef.current = null;
                        setDragX(0);
                      }
                    : undefined
                }
              >
                <article className="mf-card">
                  <img src={item.bg} alt="" className="mf-card-bg" />
                  <div className="mf-card-scrim" />

                  <div className="mf-card-top">
                    <span className="mf-surah-pill">
                      <Hexagon size={13} strokeWidth={2.2} className="mf-gold-icon" />
                      <span>{item.surah}</span>
                    </span>
                  </div>

                  <div className="mf-card-body">
                    <span className="mf-ref-pill">
                      <BookOpen size={13} className="mf-gold-icon" />
                      <span>{item.ref}</span>
                    </span>

                    <h2 className="mf-card-title">{item.title}</h2>
                    <span className="mf-accent-bar" />
                  </div>

                  <div className="mf-card-footer">
                    <span className="mf-views-pill">
                      <Eye size={14} />
                      <span>{item.views} views</span>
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
                        aria-label="Open card"
                        onClick={() => advance("right")}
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
    </section>
  );
};

export default HomeScreen;
