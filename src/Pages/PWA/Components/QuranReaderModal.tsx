import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Bookmark, Clock, Download, Leaf, Share2, X } from "lucide-react";
import { useModalHistory } from "../hooks/useModalHistory";
import { usePwaInstall } from "../hooks/usePwaInstall";
import "./QuranReaderModal.css";

const QURAN_READER_BG = "/images/quran-reader-bg.jpg";
const LAST_QURAN_POS_KEY = "ifeed_last_quran_pos_v1";

export interface QuranReaderItem {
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
}

interface QuranReaderModalProps {
  item: QuranReaderItem;
  saved: boolean;
  onToggleSave: () => void;
  onShare: () => void;
  onClose: () => void;
}

function parseReflection(longContent: string, shortContent: string) {
  const blocks = (longContent || "")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const startIdx = blocks[0]?.toLowerCase() === "the message" ? 1 : 0;
  const contentBlocks = blocks.slice(startIdx);

  const importantBlock = contentBlocks.find((b) => /^important:/i.test(b)) || "";
  const bodyBlocks = contentBlocks.filter((b) => !/^important:/i.test(b));

  const rawVerse = bodyBlocks[0] || shortContent || "";
  const verse = rawVerse.replace(/^["“]|["”]$/g, "").trim();

  const remaining = bodyBlocks.slice(1);
  let question = "";
  let reflectionBlocks: string[] = [];

  if (remaining.length > 0 && remaining[remaining.length - 1].includes("?")) {
    question = remaining[remaining.length - 1];
    reflectionBlocks = remaining.slice(0, -1);
  } else {
    const qIdx = remaining.findIndex((b) => b.includes("?"));
    if (qIdx !== -1) {
      question = remaining[qIdx];
      reflectionBlocks = remaining.filter((_, i) => i !== qIdx);
    } else {
      reflectionBlocks = remaining;
    }
  }

  return { verse, reflectionBlocks, question, importantBlock };
}

export const QuranReaderModal: React.FC<QuranReaderModalProps> = ({
  item,
  saved,
  onToggleSave,
  onShare,
  onClose,
}) => {
  const navigate = useNavigate();
  useModalHistory(true, onClose, "quran-reader");
  const { isInstalled, isIOS, canPrompt, promptInstall } = usePwaInstall();
  const [showInstallHint, setShowInstallHint] = useState(false);

  const handleInstall = async () => {
    if (isIOS || !canPrompt) {
      setShowInstallHint((v) => !v);
      return;
    }
    await promptInstall();
  };

  const parsed = useMemo(
    () => parseReflection(item.longSummary, item.quickSummary),
    [item.longSummary, item.quickSummary]
  );

  const surahName = item.metadata?.surah?.trim() || item.subCategory || "Quran";
  const ayahNum = item.metadata?.ayah;
  const verseLabel =
    ayahNum && ayahNum > 0
      ? `VERSE ${String(ayahNum).padStart(2, "0")}`
      : item.metadata?.verse_ref?.trim()
        ? `VERSE ${item.metadata.verse_ref.trim()}`
        : "";

  const chapterNum = useMemo(() => {
    const ch = Number(item.metadata?.chapter);
    if (ch > 0) return ch;
    const ref = item.metadata?.verse_ref?.trim() || "";
    const first = Number(ref.split(":")[0]);
    return first > 0 ? first : 0;
  }, [item.metadata?.chapter, item.metadata?.verse_ref]);

  const handleStartChapter = () => {
    if (!chapterNum) return;
    try {
      localStorage.setItem(
        LAST_QURAN_POS_KEY,
        JSON.stringify({ chapter: chapterNum, verse: 1, surah: surahName })
      );
    } catch {
      // Ignore storage errors
    }
    onClose();
    navigate(`/home?chapter=${chapterNum}&verse=1&surah=${encodeURIComponent(surahName)}`, {
      state: { refreshDeck: Date.now() },
    });
  };

  const footerRef = (() => {
    const ref = item.metadata?.verse_ref?.trim();
    if (ref) return `Quran · ${ref}`;
    const ch = item.metadata?.chapter;
    if (ch && ch > 0 && ayahNum && ayahNum > 0) return `Quran · ${ch}:${ayahNum}`;
    return `Quran · ${surahName}`;
  })();

  const wordCount = (item.longSummary || "").split(/\s+/).filter(Boolean).length;
  const readMins = Math.max(1, Math.round(wordCount / 160));
  const questionText = parsed.question || item.metadata?.core_question?.question?.trim() || "";

  return createPortal(
    <div className="qr-backdrop" onClick={onClose}>
      <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
        <img src={QURAN_READER_BG} alt="" aria-hidden="true" className="qr-bg-img" />
        <div className="qr-bg-veil" />

        <div className="qr-inner">
          <header className="qr-header">
            <span className="qr-brand-kicker">REFLECTION</span>
            <div className="qr-header-actions">
              <button
                type="button"
                className={`qr-icon-btn ${saved ? "is-active" : ""}`}
                onClick={onToggleSave}
                aria-label={saved ? "Saved" : "Save"}
              >
                <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
              </button>
              <button
                type="button"
                className="qr-icon-btn"
                onClick={onShare}
                aria-label="Share"
              >
                <Share2 size={18} />
              </button>
              <button
                type="button"
                className="qr-icon-btn"
                onClick={onClose}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>
          </header>

          <div className="qr-progress-track">
            <span className="qr-progress-fill" />
          </div>

          <div className="qr-scroll">
            <div className="qr-eyebrow">
              <div className="qr-eyebrow-left">
                <span className="qr-eyebrow-surah">{surahName.toUpperCase()}</span>
                {verseLabel && (
                  <>
                    <span className="qr-eyebrow-slash">/</span>
                    <span className="qr-eyebrow-verse">{verseLabel}</span>
                  </>
                )}
              </div>

              {chapterNum > 0 && (
                <button
                  type="button"
                  className="qr-start-chapter-btn"
                  onClick={handleStartChapter}
                >
                  <span>Start chapter</span>
                  <ArrowRight size={12} />
                </button>
              )}
            </div>

            <h1 className="qr-title">{item.title}</h1>

            {parsed.verse && (
              <section className="qr-message-box">
                <span className="qr-message-label">The Message</span>
                <div className="qr-quote-row">
                  <span className="qr-quote-mark" aria-hidden="true">&ldquo;</span>
                  <blockquote className="qr-quote-text">&ldquo;{parsed.verse}&rdquo;</blockquote>
                </div>
              </section>
            )}

            {parsed.reflectionBlocks.length > 0 && (
              <div className="qr-reflection">
                {parsed.reflectionBlocks.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            )}

            {parsed.importantBlock && (
              <p className="qr-important">{parsed.importantBlock}</p>
            )}

            {questionText && (
              <section className="qr-moment">
                <div className="qr-moment-label">
                  <Leaf size={14} />
                  <span>TAKE A MOMENT</span>
                </div>
                <p className="qr-moment-question">{questionText}</p>
              </section>
            )}
          </div>

          <footer className="qr-footer">
            <span className="qr-footer-ref">
              <BookOpen size={14} />
              <span>{footerRef}</span>
            </span>
            <span className="qr-read-pill">
              <Clock size={13} />
              <span>{readMins} min read</span>
            </span>
          </footer>

          {!isInstalled && (
            <div className="qr-install-wrap">
              <button type="button" className="qr-install-bar" onClick={() => void handleInstall()}>
                <Download size={15} />
                <span className="qr-install-text">
                  <strong>Install iFeed App</strong> · Less than 1 MB
                </span>
                <span className="qr-install-cta">Install</span>
              </button>
              {showInstallHint && (
                <p className="qr-install-hint">
                  {isIOS
                    ? "In Safari, tap Share (↑) → Add to Home Screen."
                    : "Open browser menu (⋮) → Install app / Add to Home Screen."}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default QuranReaderModal;
