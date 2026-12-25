import type React from "react";
import { QuranCard } from "./QuranCard";
import { NewsCard } from "./NewsCard";
import { NewsReaderModal } from "./NewsReaderModal";
import { UmmahMessageCard, UMMAH_MESSAGE_LABEL } from "./UmmahMessageCard";
import { QuranReaderModal } from "../Components/QuranReaderModal";
import type { CardViewProps, ReaderViewProps } from "./types";

const CARD_REGISTRY: Record<string, React.FC<CardViewProps>> = {
  quran: QuranCard,
  default: NewsCard,
};

const READER_REGISTRY: Record<string, React.FC<ReaderViewProps>> = {
  quran: QuranReaderModal,
  default: NewsReaderModal,
};

export function getCardComponent(category?: string | null, label?: string | null): React.FC<CardViewProps> {
  if ((label || "").trim().toLowerCase() === UMMAH_MESSAGE_LABEL) {
    return UmmahMessageCard;
  }
  const key = (category || "").trim().toLowerCase();
  return CARD_REGISTRY[key] || CARD_REGISTRY.default;
}

export function getReaderComponent(category?: string | null): React.FC<ReaderViewProps> {
  const key = (category || "").trim().toLowerCase();
  return READER_REGISTRY[key] || READER_REGISTRY.default;
}
