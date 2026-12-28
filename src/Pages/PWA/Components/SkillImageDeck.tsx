import React, { useMemo, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { useCardSwipe } from "../hooks/useCardSwipe";
import "./SkillImageDeck.css";

export interface SkillImageItem {
  id: string;
  url: string;
  caption?: string;
}

const IMG_POS_PREFIX = "ifeed_skill_img_pos_";

function loadLastImageIndex(skillId: string, total: number): number {
  if (total <= 0) return 0;
  try {
    const raw = localStorage.getItem(`${IMG_POS_PREFIX}${skillId}`);
    const idx = Number(raw);
    if (Number.isInteger(idx) && idx >= 0 && idx < total) return idx;
  } catch {
    // Ignore storage errors
  }
  return 0;
}

function saveLastImageIndex(skillId: string, index: number): void {
  try {
    localStorage.setItem(`${IMG_POS_PREFIX}${skillId}`, String(index));
  } catch {
    // Ignore storage errors
  }
}

interface SkillImageDeckProps {
  skillId: string;
  images: SkillImageItem[];
}

/**
 * Swipeable image card deck reusing the exact shared `useCardSwipe` engine.
 * - Does NOT record images into History.
 * - Persists `lastSeen` index per skill so reopening resumes cleanly.
 */
export const SkillImageDeck: React.FC<SkillImageDeckProps> = ({ skillId, images }) => {
  const [index, setIndex] = useState<number>(() =>
    loadLastImageIndex(skillId, images.length)
  );
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);

  const safeIndex = Math.min(index, Math.max(0, images.length - 1));
  const current = images[safeIndex] || null;

  const handleIndexChange = (next: number) => {
    const clamped = Math.max(0, Math.min(next, images.length));
    setIndex(clamped);
    if (clamped < images.length) {
      saveLastImageIndex(skillId, clamped);
    }
  };

  const { exitDir, topCardRef, swipeHandlers } = useCardSwipe({
    index,
    total: images.length,
    onIndexChange: handleIndexChange,
    onTapRead: () => {
      if (current?.url) setZoomUrl(current.url);
    },
  });

  const visible = useMemo(() => images.slice(index, index + 3), [images, index]);

  if (images.length === 0) return null;

  return (
    <div className="sid-wrap">
      <div className="sid-head">
        <span className="sid-label">
          Visual Cards ({Math.min(index + 1, images.length)}/{images.length})
        </span>
        {index >= images.length && (
          <button
            type="button"
            className="sid-reset-btn"
            onClick={() => handleIndexChange(0)}
          >
            <RotateCcw size={12} />
            <span>Restart</span>
          </button>
        )}
      </div>

      <div className="sid-stage">
        {index >= images.length ? (
          <div className="sid-done">
            <p>All {images.length} images viewed.</p>
            <button
              type="button"
              className="sid-reset-btn"
              onClick={() => handleIndexChange(0)}
            >
              <RotateCcw size={13} />
              <span>View from start</span>
            </button>
          </div>
        ) : (
          [...visible].reverse().map((img, revIdx) => {
            const stackPos = visible.length - 1 - revIdx;
            const isTop = stackPos === 0;
            const tx = isTop
              ? exitDir === "right"
                ? 360
                : exitDir === "left"
                  ? -360
                  : 0
              : stackPos === 1
                ? 14
                : -14;
            const ty = stackPos === 0 ? 0 : 8;
            const rot = isTop
              ? exitDir === "right"
                ? 9
                : exitDir === "left"
                  ? -9
                  : 0
              : stackPos === 1
                ? 3
                : -3;
            const scale = stackPos === 0 ? 1 : stackPos === 1 ? 0.96 : 0.92;

            return (
              <div
                key={img.id}
                ref={isTop ? topCardRef : undefined}
                className={`sid-slot ${isTop ? "is-top" : "is-back"}`}
                style={{
                  zIndex: 10 - stackPos,
                  transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale}) rotate(${rot}deg)`,
                  transition:
                    "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease",
                  opacity: isTop && exitDir ? 0 : stackPos === 0 ? 1 : stackPos === 1 ? 0.85 : 0.65,
                }}
                {...(isTop ? swipeHandlers : {})}
              >
                <figure className="sid-card">
                  <img
                    src={img.url}
                    alt={img.caption || `Skill image ${index + 1}`}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="sid-img"
                  />
                  {img.caption && <figcaption className="sid-caption">{img.caption}</figcaption>}
                </figure>
              </div>
            );
          })
        )}
      </div>

      {zoomUrl && (
        <div className="sid-zoom-backdrop" onClick={() => setZoomUrl(null)}>
          <button
            type="button"
            className="sid-zoom-close"
            aria-label="Close zoom"
            onClick={() => setZoomUrl(null)}
          >
            <X size={20} />
          </button>
          <img
            src={zoomUrl}
            alt=""
            className="sid-zoom-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default SkillImageDeck;
