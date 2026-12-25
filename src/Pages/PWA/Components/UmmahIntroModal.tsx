import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Check, Download, HeartHandshake, Share2, X } from "lucide-react";
import { useModalHistory } from "../hooks/useModalHistory";
import { usePwaInstall } from "../hooks/usePwaInstall";
import "./UmmahIntroModal.css";

const UMMAH_MESSAGE = {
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

interface UmmahIntroModalProps {
  open: boolean;
  onClose: () => void;
}

export const UmmahIntroModal: React.FC<UmmahIntroModalProps> = ({ open, onClose }) => {
  const { isInstalled, isIOS, canPrompt, promptInstall } = usePwaInstall();
  const [copied, setCopied] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useModalHistory(open, onClose, "ummah-intro");

  if (!open) return null;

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

  return createPortal(
    <div className="um-backdrop" onClick={onClose}>
      <article
        className="um-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="um-head">
          <span className="um-kicker">
            <HeartHandshake size={14} />
            <span>UMMAH</span>
          </span>
          <button type="button" className="um-close-btn" aria-label="Close message" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="um-scroll">
          <h1 className="um-heading">{UMMAH_MESSAGE.heading}</h1>

          {UMMAH_MESSAGE.paragraphs.map((text, idx) => (
            <p key={idx} className="um-para">{text}</p>
          ))}

          <div className="um-highlight">{UMMAH_MESSAGE.highlight}</div>

          {UMMAH_MESSAGE.closing.map((text, idx) => (
            <p key={idx} className="um-para">{text}</p>
          ))}
        </div>

        <div className="um-actions">
          <button type="button" className="um-continue-btn" onClick={onClose}>
            <span>Explore Stories</span>
          </button>

          <button type="button" className="um-share-btn" onClick={() => void handleShare()}>
            {copied ? <Check size={15} /> : <Share2 size={15} />}
            <span>{copied ? "Link copied" : "Share with friends & family"}</span>
          </button>

          {!isInstalled && (
            <>
              <button type="button" className="um-install-btn" onClick={() => void handleInstall()}>
                <Download size={14} />
                <span>Install iFeed App · Less than 1 MB</span>
              </button>
              {showHint && (
                <p className="um-install-hint">
                  {isIOS
                    ? "In Safari, tap Share (↑) → Add to Home Screen."
                    : "Open browser menu (⋮) → Install app / Add to Home Screen."}
                </p>
              )}
            </>
          )}
        </div>
      </article>
    </div>,
    document.body
  );
};

export default UmmahIntroModal;
