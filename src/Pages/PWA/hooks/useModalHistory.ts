import { useEffect, useRef } from "react";

/**
 * Keeps browser / Android hardware Back button synced with an open modal:
 * - Opening pushes a lightweight history entry.
 * - Pressing Back closes the modal instead of leaving the page.
 * - Closing via X / backdrop pops that entry cleanly if still active.
 */
export function useModalHistory(open: boolean, onClose: () => void, key: string) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const marker = { pwaModal: key };
    window.history.pushState(marker, "");
    let closedByPop = false;

    const handlePopState = () => {
      closedByPop = true;
      onCloseRef.current();
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (!closedByPop && window.history.state?.pwaModal === key) {
        window.history.back();
      }
    };
  }, [open, key]);
}
