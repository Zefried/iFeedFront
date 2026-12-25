import React from "react";
import { ArrowUpRight, BookOpen, Bookmark, Eye, Hexagon, Share2 } from "lucide-react";
import type { CardViewProps } from "./types";

const DEFAULT_QURAN_BG = "/images/quran-card-bg.jpg";

export const QuranCard: React.FC<CardViewProps> = ({
  item,
  positionLabel,
  isSaved,
  onToggleSave,
  onShare,
  onOpenReader,
}) => {
  const surah = item.metadata?.surah?.trim() || item.subCategory || item.category;
  const verseRef = item.metadata?.verse_ref?.trim();
  const ref = verseRef
    ? `${surah} · ${verseRef}`
    : item.metadata?.chapter && item.metadata?.ayah
      ? `${surah} · ${item.metadata.chapter}:${item.metadata.ayah}`
      : item.label || surah;

  return (
    <article className="mf-card">
      <img src={DEFAULT_QURAN_BG} alt="" decoding="async" className="mf-card-bg" />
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
          <span>{positionLabel}</span>
        </span>

        <div className="mf-actions">
          <button type="button" className="mf-icon-btn" aria-label="Share" onClick={onShare}>
            <Share2 size={14} />
          </button>

          <button
            type="button"
            className={`mf-icon-btn ${isSaved ? "is-active" : ""}`}
            aria-label={isSaved ? "Saved" : "Save"}
            onClick={onToggleSave}
          >
            <Bookmark size={14} fill={isSaved ? "currentColor" : "none"} />
          </button>

          <div className="mf-open-wrap">
            <button
              type="button"
              className="mf-open-btn"
              aria-label="Read more"
              onClick={onOpenReader}
            >
              <ArrowUpRight size={22} strokeWidth={2.2} />
            </button>
            <span className="mf-open-label" data-tap-read="true">
              Read more
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};

export default QuranCard;
