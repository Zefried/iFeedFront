export interface FeedSourceLink {
  publisher?: string;
  title?: string;
  url?: string;
}

export interface FeedFaqItem {
  question: string;
  answer: string;
}

export interface FeedItem {
  id: string;
  category: string;
  subCategory: string;
  label: string;
  title: string;
  quickSummary: string;
  longSummary: string;
  city?: string | null;
  state?: string | null;
  sourceUrl?: string | null;
  createdAt?: string;
  metadata?: {
    surah?: string;
    chapter?: number;
    ayah?: number;
    verse_ref?: string;
    why_it_matters?: string;
    core_question?: { question?: string; explanation?: string };
    faqs?: FeedFaqItem[];
    sources?: FeedSourceLink[];
  };
  media?: {
    images?: string[];
    video?: string | null;
  };
}

export interface CardViewProps {
  item: FeedItem;
  positionLabel: string;
  isSaved: boolean;
  onToggleSave: () => void;
  onShare: () => void;
  onOpenReader: () => void;
  onDismiss?: () => void;
}

export interface ReaderViewProps {
  item: FeedItem;
  saved: boolean;
  onToggleSave: () => void;
  onShare: () => void;
  onClose: () => void;
}

export function getItemBadgeRef(item: FeedItem): string {
  const isQuran = item.category.trim().toLowerCase() === "quran";
  if (isQuran) {
    const surah = item.metadata?.surah?.trim() || item.subCategory || item.category;
    const verseRef = item.metadata?.verse_ref?.trim();
    if (verseRef) return `${surah} · ${verseRef}`;
    if (item.metadata?.chapter && item.metadata?.ayah) {
      return `${surah} · ${item.metadata.chapter}:${item.metadata.ayah}`;
    }
    return surah;
  }
  return item.label || item.subCategory || item.category;
}
