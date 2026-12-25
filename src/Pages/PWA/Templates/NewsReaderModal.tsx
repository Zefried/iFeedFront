import React, { useState } from "react";
import { createPortal } from "react-dom";
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  Share2,
  X,
} from "lucide-react";
import { useModalHistory } from "../hooks/useModalHistory";
import { usePwaInstall } from "../hooks/usePwaInstall";
import type { ReaderViewProps } from "./types";
import "./NewsReaderModal.css";

export const NewsReaderModal: React.FC<ReaderViewProps> = ({
  item,
  saved,
  onToggleSave,
  onShare,
  onClose,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);
  const [showInstallHint, setShowInstallHint] = useState(false);

  useModalHistory(true, onClose, "news-reader");
  const { isInstalled, isIOS, canPrompt, promptInstall } = usePwaInstall();

  const heroImg = item.media?.images?.[0] || "";
  const isCommunity = item.category.trim().toLowerCase() === "community";
  const paragraphs = (item.longSummary || "").split(/\n{2,}/).filter(Boolean);
  const whyItMatters = item.metadata?.why_it_matters?.trim() || "";
  const faqs = Array.isArray(item.metadata?.faqs) ? item.metadata!.faqs : [];
  const sources = Array.isArray(item.metadata?.sources)
    ? item.metadata!.sources.filter((s) => Boolean(s?.url))
    : [];
  const wordCount = (item.longSummary || item.quickSummary || "")
    .split(/\s+/)
    .filter(Boolean).length;
  const readMins = Math.max(1, Math.round(wordCount / 180));

  const handleInstall = async () => {
    if (isIOS || !canPrompt) {
      setShowInstallHint((v) => !v);
      return;
    }
    await promptInstall();
  };

  return createPortal(
    <div className="nr-backdrop" onClick={onClose}>
      <div
        className={`nr-modal ${isCommunity ? "is-community" : ""}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <header className="nr-header">
          <div className="nr-kicker-wrap">
            <span className="nr-kicker">{item.category}</span>
            {item.subCategory && (
              <>
                <span className="nr-kicker-dot">·</span>
                <span className="nr-sub">{item.subCategory}</span>
              </>
            )}
          </div>

          <div className="nr-header-actions">
            <button
              type="button"
              className={`nr-icon-btn ${saved ? "is-active" : ""}`}
              aria-label={saved ? "Saved" : "Save"}
              onClick={onToggleSave}
            >
              <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
            </button>
            <button type="button" className="nr-icon-btn" aria-label="Share" onClick={onShare}>
              <Share2 size={18} />
            </button>
            <button type="button" className="nr-icon-btn" aria-label="Close" onClick={onClose}>
              <X size={19} />
            </button>
          </div>
        </header>

        <div className="nr-scroll">
          {heroImg && (
            <img
              src={heroImg}
              alt={item.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="nr-hero-img"
            />
          )}

          <div className="nr-meta-row">
            {item.label && <span className="nr-label-pill">#{item.label}</span>}
            <span className="nr-read-time">
              <Clock size={12} />
              <span>{readMins} min read</span>
            </span>
          </div>

          <h1 className="nr-title">{item.title}</h1>

          {item.quickSummary && <p className="nr-lead">{item.quickSummary}</p>}

          {whyItMatters && (
            <section className="nr-why-box">
              <span className="nr-why-label">Why it matters</span>
              <p className="nr-why-text">{whyItMatters}</p>
            </section>
          )}

          <div className="nr-body">
            {paragraphs.map((p, idx) => (
              <p key={idx} className="nr-para">
                {p}
              </p>
            ))}
          </div>

          {faqs.length > 0 && (
            <section className="nr-section">
              <h2 className="nr-section-title">Quick Questions</h2>
              <div className="nr-faq-list">
                {faqs.map((faq, idx) => {
                  const open = openFaqIdx === idx;
                  return (
                    <div key={idx} className="nr-faq-item">
                      <button
                        type="button"
                        className="nr-faq-q"
                        onClick={() => setOpenFaqIdx(open ? null : idx)}
                      >
                        <span>{faq.question}</span>
                        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                      {open && <p className="nr-faq-a">{faq.answer}</p>}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {sources.length > 0 && (
            <section className="nr-section">
              <h2 className="nr-section-title">Sources</h2>
              <div className="nr-source-list">
                {sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nr-source-link"
                  >
                    <ExternalLink size={13} />
                    <span>{src.publisher || src.title || src.url}</span>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        {!isInstalled && (
          <div className="nr-install-wrap">
            <button type="button" className="nr-install-bar" onClick={() => void handleInstall()}>
              <Download size={15} />
              <span className="nr-install-text">
                <strong>Install iFeed App</strong> · Less than 1 MB
              </span>
              <span className="nr-install-cta">Install</span>
            </button>
            {showInstallHint && (
              <p className="nr-install-hint">
                {isIOS
                  ? "In Safari, tap Share (↑) → Add to Home Screen."
                  : "Open browser menu (⋮) → Install app / Add to Home Screen."}
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default NewsReaderModal;
