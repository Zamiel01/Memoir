import Dexie, { type Table } from "dexie";
import { SEMANTIC_INDEX_VERSION } from "../lib/semanticSearchConfig";

export interface SemanticEmbeddingRecord {
  eventId: string;
  mediaId: string;
  fingerprint: string;
  modelVersion: string;
  embedding: Float32Array;
  indexedAt: number;
}

class SemanticIndexDatabase extends Dexie {
  embeddings!: Table<SemanticEmbeddingRecord, [string, string]>;

  constructor() {
    super("event-memory-semantic-index");
    this.version(1).stores({
      embeddings: "[eventId+mediaId], eventId",
    });
  }
}

const db = new SemanticIndexDatabase();

export function semanticMediaFingerprint(thumb: string, kind: string): string {
  return `${kind}:${thumb}`;
}

export async function getEventSemanticEmbeddings(
  eventId: string
): Promise<SemanticEmbeddingRecord[]> {
  return db.embeddings.where("eventId").equals(eventId).toArray();
}

export function saveSemanticEmbedding(
  record: Omit<SemanticEmbeddingRecord, "modelVersion" | "indexedAt">
): Promise<[string, string]> {
  return db.embeddings.put({
    ...record,
    modelVersion: SEMANTIC_INDEX_VERSION,
    indexedAt: Date.now(),
  });
}

export async function deleteSemanticEmbeddings(
  records: Pick<SemanticEmbeddingRecord, "eventId" | "mediaId">[]
): Promise<void> {
  if (records.length === 0) return;
  await db.embeddings.bulkDelete(
    records.map((record) => [record.eventId, record.mediaId] as [string, string])
  );
}
