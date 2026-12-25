// Minimal lightweight service worker for iFeed PWA installability (< 1 KB)
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Pass-through: keeps network content always fresh with zero stale-cache issues.
});
