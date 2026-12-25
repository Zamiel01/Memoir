import type { MediaItem } from "../types";

const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "with",
  "in",
  "on",
  "at",
  "show",
  "me",
  "find",
  "pictures",
  "picture",
  "photos",
  "photo",
  "some",
  "please",
  "to",
  "for",
  "and",
  "is",
  "are",
  "that",
  "this",
  "there",
  "who",
  "what",
]);

export function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

function scoreItem(item: MediaItem, tokens: string[]): number {
  let score = 0;
  const tags = item.tags.join(" ").toLowerCase();
  const caption = (item.caption ?? "").toLowerCase();
  const uploader = item.uploader.toLowerCase();

  for (const token of tokens) {
    if (tags.includes(token)) score += 3;
    if (caption.includes(token)) score += 2;
    if (uploader.includes(token)) score += 1;
    // Light stem tolerance: "dances" ~ "dance", "wedding" ~ "weddings"
    if (score === 0 && token.length > 4) {
      const stem = token.replace(/(ing|ed|es|s)$/, "");
      if (stem.length > 3 && (tags.includes(stem) || caption.includes(stem))) score += 2;
    }
  }
  return score;
}

/** Fast keyword fallback that remains available if on-device AI is disabled. */
export function searchMedia(items: MediaItem[], query: string): MediaItem[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return items;
  return items
    .map((item) => ({ item, score: scoreItem(item, tokens) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.item.takenAt - a.item.takenAt)
    .map((r) => r.item);
}

export const SEARCH_SUGGESTIONS = [
  "the bride dancing",
  "cake cutting",
  "people in blue",
  "evening",
  "reception hall",
  "family portraits",
];