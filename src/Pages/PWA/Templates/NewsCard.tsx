import React from "react";
import { ArrowUpRight, Bookmark, Eye, Layers, MapPin, Share2 } from "lucide-react";
import type { CardViewProps } from "./types";
import "./NewsCard.css";

export const NewsCard: React.FC<CardViewProps> = ({
  item,
  positionLabel,
  isSaved,
  onToggleSave,
  onShare,
  onOpenReader,
}) => {
  const heroImg = item.media?.images?.[0] || "";
  const isCommunity = item.category.trim().toLowerCase() === "community";
  const topBadge = [item.city, item.state].filter(Boolean).join(", ") || item.subCategory || item.category;
  const labelBadge = item.label || item.subCategory || item.category;

  return (
    <article className={`nc-card ${isCommunity ? "is-community" : ""}`}>
      {heroImg ? (
        <img
          src={heroImg}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          className="nc-bg-img"
        />
      ) : (
        <div className="nc-bg-fallback" />
      )}

      <div className="nc-scrim" />

      <div className="nc-top">
        <span className="nc-top-pill">
          <MapPin size={13} className="nc-accent-icon" />
          <span>{topBadge}</span>
        </span>
      </div>

      <div className="nc-body">
        <span className="nc-label-pill">
          <Layers size={12} className="nc-accent-icon" />
          <span>{labelBadge}</span>
        </span>

        <h2 className="nc-title" data-tap-read="true">
          {item.title}
        </h2>

        <span className="nc-accent-bar" />
      </div>

      <div className="nc-footer">
        <span className="nc-views-pill">
          <Eye size={13} className="nc-accent-icon" />
          <span>{positionLabel}</span>
        </span>

        <div className="nc-actions">
          <button type="button" className="nc-icon-btn" aria-label="Share" onClick={onShare}>
            <Share2 size={14} />
          </button>

          <button
            type="button"
            className={`nc-icon-btn ${isSaved ? "is-active" : ""}`}
            aria-label={isSaved ? "Saved" : "Save"}
            onClick={onToggleSave}
          >
            <Bookmark size={14} fill={isSaved ? "currentColor" : "none"} />
          </button>

          <div className="nc-open-wrap">
            <button
              type="button"
              className="nc-open-btn"
              aria-label="Read more"
              onClick={onOpenReader}
            >
              <ArrowUpRight size={22} strokeWidth={2.2} />
            </button>
            <span className="nc-open-label" data-tap-read="true">
              Read more
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};

export default NewsCard;
