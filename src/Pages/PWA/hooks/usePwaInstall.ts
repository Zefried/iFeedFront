import { useCallback, useEffect, useState } from "react";
import api from "../../../api/axios";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const REPORTED_KEY = "ifeed_pwa_reported";

export function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const matchStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  return Boolean(matchStandalone || iosStandalone);
}

export function checkIsIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isClassicIOS =
    /iPad|iPhone|iPod/.test(ua) &&
    !(window as Window & { MSStream?: unknown }).MSStream;
  // iPadOS 13+ reports Macintosh in userAgent but exposes multi-touch points.
  const isIPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

function reportInstallToBackend() {
  if (typeof window === "undefined") return;
  if (!localStorage.getItem("token")) return;
  if (localStorage.getItem(REPORTED_KEY) === "1") return;
  api
    .post("/v1/system/pwa-installed")
    .then(() => {
      localStorage.setItem(REPORTED_KEY, "1");
    })
    .catch(() => {});
}

// Module-level singleton state so modals mounted AFTER page load still receive `beforeinstallprompt`.
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalIsInstalled: boolean = checkIsStandalone();
let listenersAttached = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((fn) => fn());
}

function ensureGlobalListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;

  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener("appinstalled", () => {
    globalIsInstalled = true;
    globalDeferredPrompt = null;
    reportInstallToBackend();
    notifySubscribers();
  });
}

// Attach immediately at module evaluation so we never miss early `beforeinstallprompt`.
ensureGlobalListeners();

export function usePwaInstall() {
  const [, setTick] = useState(0);
  const isIOS = checkIsIOS();

  useEffect(() => {
    ensureGlobalListeners();
    const rerender = () => setTick((t) => t + 1);
    subscribers.add(rerender);
    if (globalIsInstalled) {
      reportInstallToBackend();
    }
    return () => {
      subscribers.delete(rerender);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "unavailable"
  > => {
    if (!globalDeferredPrompt) return "unavailable";
    const promptEvent = globalDeferredPrompt;
    globalDeferredPrompt = null;
    notifySubscribers();
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === "accepted") {
      globalIsInstalled = true;
      reportInstallToBackend();
      notifySubscribers();
    }
    return outcome;
  }, []);

  return {
    isInstalled: globalIsInstalled,
    isIOS,
    canPrompt: Boolean(globalDeferredPrompt),
    promptInstall,
  };
}
