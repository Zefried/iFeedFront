import React, { useEffect } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

/**
 * Material Design 3 Modal Bottom Sheet.
 * Slides up cleanly on mobile/tablet with drag handle and backdrop dismiss.
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="md-sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="md-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="md-sheet-handle" />
        {title && (
          <div className="md-sheet-header">
            <h3 className="md-sheet-title">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                background: "transparent",
                border: "none",
                color: "var(--mono-text-muted)",
                cursor: "pointer",
                padding: "6px",
              }}
            >
              <X size={18} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
