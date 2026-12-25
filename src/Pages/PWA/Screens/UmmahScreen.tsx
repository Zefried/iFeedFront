import { useState } from "react";
import { Check, Download, HeartHandshake, Share2 } from "lucide-react";
import { usePwaInstall } from "../hooks/usePwaInstall";
import "./UmmahScreen.css";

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

export const UmmahScreen = () => {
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
    <section className="um-screen">
      <article className="um-card">
        <div className="um-kicker">
          <HeartHandshake size={15} />
          <span>UMMAH</span>
        </div>

        <h1 className="um-heading">{UMMAH_MESSAGE.heading}</h1>

        {UMMAH_MESSAGE.paragraphs.map((text, idx) => (
          <p key={idx} className="um-para">
            {text}
          </p>
        ))}

        <div className="um-highlight">{UMMAH_MESSAGE.highlight}</div>

        {UMMAH_MESSAGE.closing.map((text, idx) => (
          <p key={idx} className="um-para">
            {text}
          </p>
        ))}

        <button type="button" className="um-share-btn" onClick={() => void handleShare()}>
          {copied ? <Check size={16} /> : <Share2 size={16} />}
          <span>{copied ? "Link copied — share with family" : "Share with friends & family"}</span>
        </button>

        {!isInstalled && (
          <div className="um-install-wrap">
            <button type="button" className="um-install-btn" onClick={() => void handleInstall()}>
              <Download size={15} />
              <span>Install iFeed App · Less than 1 MB</span>
            </button>
            {showHint && (
              <p className="um-install-hint">
                {isIOS
                  ? "In Safari, tap Share (↑) → Add to Home Screen."
                  : "Open browser menu (⋮) → Install app / Add to Home Screen."}
              </p>
            )}
          </div>
        )}
      </article>
    </section>
  );
};

export default UmmahScreen;
