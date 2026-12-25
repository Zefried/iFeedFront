import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, ChevronLeft, HeartHandshake, Search, X } from "lucide-react";
import { SURAHS, type SurahMeta } from "../utils/surahs";
import { useModalHistory } from "../hooks/useModalHistory";
import "./FindmoreModal.css";

interface FindmoreModalProps {
  open: boolean;
  onClose: () => void;
  onSelectVerse: (selection: { chapter: number; surah: string; verse: number }) => void;
  onSelectUmmah: () => void;
}

type FinderTab = "quran" | "ummah";

export const FindmoreModal: React.FC<FindmoreModalProps> = ({
  open,
  onClose,
  onSelectVerse,
  onSelectUmmah,
}) => {
  const [tab, setTab] = useState<FinderTab>("quran");
  const [query, setQuery] = useState("");
  const [selectedSurah, setSelectedSurah] = useState<SurahMeta | null>(null);

  const resetAndClose = () => {
    setSelectedSurah(null);
    setQuery("");
    setTab("quran");
    onClose();
  };

  useModalHistory(open, resetAndClose, "findmore");

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) => s.name.toLowerCase().includes(q) || String(s.number).includes(q)
    );
  }, [query]);

  if (!open) return null;

  return createPortal(
    <div className="fm-backdrop" onClick={resetAndClose}>
      <div className="fm-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="fm-header">
          <div className="fm-header-left">
            {tab === "quran" && selectedSurah && (
              <button
                type="button"
                className="fm-back-btn"
                aria-label="Back to chapters"
                onClick={() => setSelectedSurah(null)}
              >
                <ChevronLeft size={18} />
              </button>
            )}
            <h2 className="fm-title">
              {tab === "ummah"
                ? "Ummah"
                : selectedSurah
                  ? `${selectedSurah.number}. ${selectedSurah.name}`
                  : "FindMore"}
            </h2>
          </div>

          <button type="button" className="fm-close-btn" aria-label="Close" onClick={resetAndClose}>
            <X size={18} />
          </button>
        </div>

        <div className="fm-tabs" role="tablist" aria-label="Content sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "quran"}
            className={`fm-tab ${tab === "quran" ? "is-active" : ""}`}
            onClick={() => setTab("quran")}
          >
            <BookOpen size={14} />
            <span>Quran</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "ummah"}
            className={`fm-tab ${tab === "ummah" ? "is-active" : ""}`}
            onClick={() => setTab("ummah")}
          >
            <HeartHandshake size={14} />
            <span>Ummah</span>
          </button>
        </div>

        {tab === "ummah" ? (
          <div className="fm-ummah-box">
            <p className="fm-ummah-copy">
              Positive impact, humanitarian drives, innovators, and verified milestones from the
              global Muslim community.
            </p>
            <button
              type="button"
              className="fm-ummah-btn"
              onClick={() => {
                onSelectUmmah();
                resetAndClose();
              }}
            >
              <HeartHandshake size={16} />
              <span>Open Ummah Feed</span>
            </button>
          </div>
        ) : !selectedSurah ? (
          <>
            <div className="fm-search-wrap">
              <Search size={15} className="fm-search-icon" />
              <input
                type="text"
                className="fm-search-input"
                placeholder="Search chapter (e.g. Al-Fatihah, 36)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="fm-chapter-list">
              {filteredSurahs.length === 0 ? (
                <p className="fm-empty">No matching chapter found.</p>
              ) : (
                filteredSurahs.map((s) => (
                  <button
                    key={s.number}
                    type="button"
                    className="fm-chapter-item"
                    onClick={() => setSelectedSurah(s)}
                  >
                    <span className="fm-chapter-num">{s.number}</span>
                    <span className="fm-chapter-name">{s.name}</span>
                    <span className="fm-chapter-count">{s.verses} verses</span>
                  </button>
                ))
              )}
            </div>
          </>
        ) : (
          <>
            <p className="fm-sub">Select a verse from {selectedSurah.name}:</p>
            <div className="fm-verse-grid">
              {Array.from({ length: selectedSurah.verses }, (_, i) => i + 1).map((verseNum) => (
                <button
                  key={verseNum}
                  type="button"
                  className="fm-verse-btn"
                  onClick={() => {
                    onSelectVerse({
                      chapter: selectedSurah.number,
                      surah: selectedSurah.name,
                      verse: verseNum,
                    });
                    resetAndClose();
                  }}
                >
                  {verseNum}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
};

export default FindmoreModal;
