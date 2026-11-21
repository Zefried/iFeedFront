const rawApiBase = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

/**
 * Universal Image URL Normalizer
 *
 * Ensures all image paths (relative /storage paths, legacy localhost strings,
 * external CDNs, blob previews, data URIs) resolve accurately in any environment.
 */
export const formatImageUrl = (url?: string | null): string => {
  if (!url || typeof url !== "string") {
    return "";
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return "";
  }

  // 1. Data URIs and Blob URLs (user uploads in chat/modal)
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return trimmed;
  }

  // 2. Localhost / 127.0.0.1 replacement with active API base
  let resolved = trimmed;
  if (resolved.startsWith("http://localhost") || resolved.startsWith("http://127.0.0.1")) {
    resolved = resolved.replace(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, rawApiBase);
  }

  // 2b. Redirect frontend SPA /storage/ calls to backend storage domain
  if (resolved.includes("o1labs.in/storage/") && !resolved.includes("backend.o1labs.in")) {
    const apiTarget = rawApiBase || "https://backend.o1labs.in";
    resolved = resolved.replace(/https?:\/\/(www\.)?o1labs\.in\/storage\//i, `${apiTarget}/storage/`);
  }

  // 2c. Normalize misplaced /public/ in storage paths (e.g. backend.o1labs.in/public/storage/ -> /storage/)
  resolved = resolved.replace(/\/public\/storage\//g, "/storage/");

  // 3. Relative storage paths: e.g. "/storage/portfolios/abc.jpg" or "storage/portfolios/abc.jpg"
  if (!resolved.startsWith("http://") && !resolved.startsWith("https://")) {
    const normalizedPath = resolved.startsWith("/") ? resolved : `/${resolved}`;
    resolved = rawApiBase ? `${rawApiBase}${normalizedPath}` : normalizedPath;
  }

  // 4. Mixed-Content Prevention: If current browser page is HTTPS, force https on API images
  if (typeof window !== "undefined" && window.location.protocol === "https:" && resolved.startsWith("http://")) {
    try {
      const parsed = new URL(resolved);
      const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      if (!isLocal) {
        resolved = resolved.replace(/^http:\/\//i, "https://");
      }
    } catch {
      // Keep as-is if URL parsing fails
    }
  }

  return resolved;
};

export const getPortfolioImageUrl = formatImageUrl;
export default formatImageUrl;
