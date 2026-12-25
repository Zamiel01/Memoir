import type { MediaItem } from "../types";
import type { SemanticEmbeddingRecord } from "../services/semanticIndex";

export function cosineSimilarity(left: Float32Array, right: Float32Array): number | null {
  if (left.length === 0 || left.length !== right.length) return null;

  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let i = 0; i < left.length; i++) {
    const leftValue = left[i];
    const rightValue = right[i];
    if (leftValue === undefined || rightValue === undefined) return null;
    dot += leftValue * rightValue;
    leftMagnitude += leftValue * leftValue;
    rightMagnitude += rightValue * rightValue;
  }

  const denominator = Math.sqrt(leftMagnitude * rightMagnitude);
  if (!Number.isFinite(denominator) || denominator === 0) return null;
  return dot / denominator;
}

export function rankSemanticMedia(
  items: MediaItem[],
  embeddings: Map<string, SemanticEmbeddingRecord>,
  queryEmbedding: Float32Array
): MediaItem[] {
  return items
    .flatMap((item) => {
      const record = embeddings.get(item.id);
      if (!record) return [];
      const score = cosineSimilarity(record.embedding, queryEmbedding);
      return score === null ? [] : [{ item, score }];
    })
    .sort(
      (left, right) =>
        right.score - left.score || right.item.takenAt - left.item.takenAt
    )
    .map(({ item }) => item);
}
