import { useCallback, useEffect, useRef, useState } from "react";
import type React from "react";

interface UseCardSwipeOptions {
  index: number;
  total: number;
  onIndexChange: (next: number) => void;
  onTapRead: () => void;
  thresholdPx?: number;
  flickDistancePx?: number;
  flickDurationMs?: number;
  exitDurationMs?: number;
}

/**
 * Clean, GPU-accelerated swipe engine for stacked card decks.
 * - First swipe locks the user's preferred forward direction (left or right).
 * - Opposite direction always moves backward.
 * - Works anywhere on the card (including over the title) except action buttons.
 * - Clean taps on the top 45% of the card or on `[data-tap-read]` open the reader.
 */
export function useCardSwipe({
  index,
  total,
  onIndexChange,
  onTapRead,
  thresholdPx = 42,
  flickDistancePx = 20,
  flickDurationMs = 240,
  exitDurationMs = 360,
}: UseCardSwipeOptions) {
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const topCardRef = useRef<HTMLDivElement | null>(null);

  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const startRelYRef = useRef<number>(1);
  const tapReadTargetRef = useRef<boolean>(false);
  const dragXRef = useRef<number>(0);
  const dragYRef = useRef<number>(0);
  const draggingRef = useRef<boolean>(false);
  const startTimeRef = useRef<number>(0);
  const forwardDirRef = useRef<"left" | "right" | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const resetCardPosition = useCallback((smooth = true) => {
    const el = topCardRef.current;
    if (!el) return;
    el.style.transition = smooth
      ? "transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease"
      : "none";
    el.style.transform = "translate3d(0px, 0px, 0px) scale(1) rotate(0deg)";
    el.style.opacity = "1";
  }, []);

  const finishDrag = useCallback(() => {
    draggingRef.current = false;
    startXRef.current = null;
    startYRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const commitSwipe = useCallback(
    (dir: "left" | "right") => {
      if (exitDir || total === 0) return;

      if (forwardDirRef.current === null) {
        forwardDirRef.current = dir;
      }
      const isForward = dir === forwardDirRef.current;

      if ((!isForward && index <= 0) || (isForward && index >= total)) {
        dragXRef.current = 0;
        dragYRef.current = 0;
        resetCardPosition(true);
        return;
      }

      setExitDir(dir);
      draggingRef.current = false;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        onIndexChange(isForward ? index + 1 : Math.max(0, index - 1));
        dragXRef.current = 0;
        dragYRef.current = 0;
        setExitDir(null);
      }, exitDurationMs);
    },
    [exitDir, exitDurationMs, index, onIndexChange, resetCardPosition, total]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (exitDir) return;
      const target = e.target as HTMLElement;
      if (target.closest("button")) return;

      const rect = e.currentTarget.getBoundingClientRect();
      startXRef.current = e.clientX;
      startYRef.current = e.clientY;
      startRelYRef.current = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 1;
      tapReadTargetRef.current = Boolean(target.closest("[data-tap-read]"));
      dragXRef.current = 0;
      dragYRef.current = 0;
      startTimeRef.current = performance.now();
      draggingRef.current = true;

      if (topCardRef.current) {
        topCardRef.current.style.transition = "none";
      }
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [exitDir]
  );

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || startXRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    const dy = startYRef.current !== null ? e.clientY - startYRef.current : 0;
    dragXRef.current = dx;
    dragYRef.current = dy;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = topCardRef.current;
      if (!el) return;
      const rot = dx * 0.025;
      const fade = Math.max(0.72, 1 - Math.abs(dx) / 950);
      el.style.transform = `translate3d(${dx}px, 0px, 0px) scale(1) rotate(${rot}deg)`;
      el.style.opacity = String(fade);
    });
  }, []);

  const onPointerUp = useCallback(() => {
    if (!draggingRef.current) return;
    finishDrag();

    const dx = dragXRef.current;
    const dy = dragYRef.current;
    const elapsed = performance.now() - startTimeRef.current;
    const isCleanTap = Math.abs(dx) < 10 && Math.abs(dy) < 10 && elapsed < 300;

    if (isCleanTap && (tapReadTargetRef.current || startRelYRef.current <= 0.45)) {
      dragXRef.current = 0;
      dragYRef.current = 0;
      resetCardPosition(true);
      onTapRead();
      return;
    }

    const isQuickFlick = Math.abs(dx) >= flickDistancePx && elapsed < flickDurationMs;
    if (Math.abs(dx) >= thresholdPx || isQuickFlick) {
      commitSwipe(dx > 0 ? "right" : "left");
    } else {
      dragXRef.current = 0;
      dragYRef.current = 0;
      resetCardPosition(true);
    }
  }, [commitSwipe, finishDrag, flickDistancePx, flickDurationMs, onTapRead, resetCardPosition, thresholdPx]);

  const onPointerCancel = useCallback(() => {
    if (!draggingRef.current) return;
    finishDrag();
    dragXRef.current = 0;
    dragYRef.current = 0;
    resetCardPosition(true);
  }, [finishDrag, resetCardPosition]);

  return {
    exitDir,
    topCardRef,
    swipeHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
    },
  };
}
