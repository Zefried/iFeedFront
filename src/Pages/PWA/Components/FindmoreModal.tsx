import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, Search, X } from "lucide-react";
import { SURAHS, type SurahMeta } from "../utils/surahs";
import { useModalHistory } from "../hooks/useModalHistory";
import "./FindmoreModal.css";

interface FindmoreModalProps {
  open: boolean;
  onClose: () => void;
  onSelectVerse: (selection: { chapter: number; surah: string; verse: number }) => void;
}

export const FindmoreModal: React.FC<FindmoreModalProps> = ({
  open,
  onClose,
  onSelectVerse,
}) => {
  const [query, setQuery] = useState("");
  const [selectedSurah, setSelectedSurah] = useState<SurahMeta | null>(null);

  useModalHistory(open, () => {
    setSelectedSurah(null);
    setQuery("");
    onClose();
  }, "findmore");

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || String(s.number).includes(q)
    );
  }, [query]);

  if (!open) return null;

  const handleClose = () => {
    setSelectedSurah(null);
    setQuery("");
    onClose();
  };

  return createPortal(
    <div className="fm-backdrop" onClick={handleClose}>
      <div className="fm-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="fm-header">
          <div className="fm-header-left">
            {selectedSurah && (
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
              {selectedSurah ? `${selectedSurah.number}. ${selectedSurah.name}` : "Select Chapter"}
            </h2>
          </div>

          <button type="button" className="fm-close-btn" aria-label="Close" onClick={handleClose}>
            <X size={18} />
          </button>
        </div>

        {!selectedSurah ? (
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
                    handleClose();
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
