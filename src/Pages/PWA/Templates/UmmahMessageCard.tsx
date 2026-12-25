import React, { useState } from "react";
import { Check, Download, Eye, HeartHandshake, Share2, X } from "lucide-react";
import { usePwaInstall } from "../hooks/usePwaInstall";
import type { CardViewProps, FeedItem } from "./types";
import "./UmmahMessageCard.css";

export const UMMAH_MESSAGE_LABEL = "ummah-message";
export const UMMAH_DISMISS_STORAGE_KEY = "ifeed_ummah_msg_dismissed_at";
export const UMMAH_SNOOZE_MS = 4 * 60 * 60 * 1000; // 4 hours

export function isUmmahMessageDismissed(): boolean {
  try {
    const raw = localStorage.getItem(UMMAH_DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt) || dismissedAt <= 0) return false;
    return Date.now() - dismissedAt < UMMAH_SNOOZE_MS;
  } catch {
    return false;
  }
}

export function dismissUmmahMessage(): void {
  try {
    localStorage.setItem(UMMAH_DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors
  }
}

export const UMMAH_MESSAGE = {
  heading: "My brothers and sisters, this message is important.",
  paragraphs: [
    "The Play Store and Apple App Store won't let us publish our app on their platforms. Why? Because we want to preserve all the documentation of Palestine, including the raw files, while building a community where we can post what we want.",
  ],
  highlight: "ZERO restrictions. ZERO shadow banning.",
  closing: [
    "This is going to be something we control together, as a community.",
    "The only way we can grow is by sharing it with our friends and family. We cannot run ads for this app, so word of mouth is our only way forward.",
  ],
};

export const UMMAH_PINNED_ITEM: FeedItem = {
  id: "ummah-intro-card",
  category: "community",
  subCategory: "Islam",
  label: UMMAH_MESSAGE_LABEL,
  title: UMMAH_MESSAGE.heading,
  quickSummary: UMMAH_MESSAGE.highlight,
  longSummary: [
    ...UMMAH_MESSAGE.paragraphs,
    UMMAH_MESSAGE.highlight,
    ...UMMAH_MESSAGE.closing,
  ].join("\n\n"),
};

export const UmmahMessageCard: React.FC<CardViewProps> = ({ positionLabel, onDismiss }) => {
  const { isInstalled, isIOS, canPrompt, promptInstall } = usePwaInstall();
  const [copied, setCopied] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const handleShare = async () => {
    const shareUrl = window.location.origin;
    const shareText = `${UMMAH_MESSAGE.heading}\n\n${UMMAH_MESSAGE.highlight}\n\nJoin us at ${shareUrl}`;
    if (navigator.share) {
      await navigator.share({ title: "iFeed — Ummah", text: shareText, url: shareUrl }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(shareText).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleInstall = async () => {
    if (isIOS || !canPrompt) {
      setShowHint((v) => !v);
      return;
    }
    await promptInstall();
  };

  return (
    <article className="umc-card">
      <div className="umc-head">
        <span className="umc-kicker">
          <HeartHandshake size={14} />
          <span>UMMAH</span>
        </span>
        <div className="umc-head-right">
          <span className="umc-pos">
            <Eye size={13} />
            <span>{positionLabel}</span>
          </span>
          {onDismiss && (
            <button
              type="button"
              className="umc-close-btn"
              aria-label="Close message for 4 hours"
              title="Hide for 4 hours"
              onClick={onDismiss}
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="umc-scroll">
        <h2 className="umc-heading">{UMMAH_MESSAGE.heading}</h2>

        {UMMAH_MESSAGE.paragraphs.map((text, idx) => (
          <p key={idx} className="umc-para">{text}</p>
        ))}

        <div className="umc-highlight">{UMMAH_MESSAGE.highlight}</div>

        {UMMAH_MESSAGE.closing.map((text, idx) => (
          <p key={idx} className="umc-para">{text}</p>
        ))}
      </div>

      <div className="umc-actions">
        <button type="button" className="umc-share-btn" onClick={() => void handleShare()}>
          {copied ? <Check size={15} /> : <Share2 size={15} />}
          <span>{copied ? "Link copied" : "Share with friends & family"}</span>
        </button>

        {!isInstalled && (
          <>
            <button type="button" className="umc-install-btn" onClick={() => void handleInstall()}>
              <Download size={14} />
              <span>Install iFeed App · Less than 1 MB</span>
            </button>
            {showHint && (
              <p className="umc-install-hint">
                {isIOS
                  ? "In Safari, tap Share (↑) → Add to Home Screen."
                  : "Open browser menu (⋮) → Install app / Add to Home Screen."}
              </p>
            )}
          </>
        )}
      </div>
    </article>
  );
};

export default UmmahMessageCard;
