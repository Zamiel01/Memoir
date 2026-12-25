import type { MediaItem } from "../types";
import {
  SEMANTIC_INDEX_VERSION,
} from "../lib/semanticSearchConfig";
import { rankSemanticMedia } from "../lib/semanticRanking";
import {
  deleteSemanticEmbeddings,
  getEventSemanticEmbeddings,
  saveSemanticEmbedding,
  semanticMediaFingerprint,
  type SemanticEmbeddingRecord,
} from "./semanticIndex";
import type {
  SemanticWorkerCommand,
  SemanticWorkerRequest,
  SemanticWorkerResponse,
  SemanticWorkerResult,
} from "./semanticSearchProtocol";

export type SemanticSearchProgress =
  | { phase: "model"; message: string; percent?: number }
  | { phase: "index"; completed: number; total: number }
  | { phase: "search"; message: string };

export interface SemanticSearchResult {
  items: MediaItem[];
  skippedImages: number;
  firstImageError?: string;
}

interface PendingRequest {
  resolve: (response: SemanticWorkerResult) => void;
  reject: (error: Error) => void;
  onProgress?: (stage: string, progress: Extract<SemanticWorkerResponse, { type: "progress" }>["progress"]) => void;
}

export class SemanticSearchClient {
  private worker: Worker | undefined;
  private nextRequestId = 0;
  private pending = new Map<number, PendingRequest>();
  private disposed = false;

  async search(
    eventId: string,
    media: MediaItem[],
    query: string,
    onProgress: (progress: SemanticSearchProgress) => void
  ): Promise<SemanticSearchResult> {
    this.assertActive();
    const eligible = media.filter(
      (item) => item.status === "ready" && item.thumb.length > 0
    );
    if (eligible.length === 0) {
      return { items: [], skippedImages: 0 };
    }

    const currentById = new Map(
      eligible.map((item) => [
        item.id,
        semanticMediaFingerprint(item.thumb, item.kind),
      ])
    );
    const cached = await getEventSemanticEmbeddings(eventId);
    this.assertActive();
    const stale = cached.filter(
      (record) =>
        record.modelVersion !== SEMANTIC_INDEX_VERSION ||
        currentById.get(record.mediaId) !== record.fingerprint
    );
    await deleteSemanticEmbeddings(stale);

    const validCached = new Map<string, SemanticEmbeddingRecord>(
      cached
        .filter((record) => !stale.includes(record))
        .map((record) => [record.mediaId, record])
    );
    const missing = eligible.filter((item) => !validCached.has(item.id));
    let skippedImages = 0;
    let firstImageError: string | undefined;

    onProgress({ phase: "model", message: "Loading the on-device search model" });
    await this.request({ type: "initialize" }, (stage, progress) => {
      onProgress({
        phase: "model",
        message: stage,
        ...(progress.status === "progress" || progress.status === "progress_total"
          ? { percent: progress.progress }
          : {}),
      });
    });
    this.assertActive();

    for (let index = 0; index < missing.length; index++) {
      const item = missing[index];
      if (!item) continue;
      try {
        const response = await this.request({
          type: "embed-image",
          url: item.thumb,
        });
        if (response.type !== "embedding") {
          throw new Error("The image model returned an unexpected response.");
        }
        const record: SemanticEmbeddingRecord = {
          eventId,
          mediaId: item.id,
          fingerprint: semanticMediaFingerprint(item.thumb, item.kind),
          modelVersion: SEMANTIC_INDEX_VERSION,
          embedding: response.embedding,
          indexedAt: Date.now(),
        };
        await saveSemanticEmbedding(record);
        validCached.set(item.id, record);
      } catch (error) {
        if (this.disposed) throw new DOMException("Search cancelled.", "AbortError");
        skippedImages++;
        firstImageError ??= error instanceof Error ? error.message : String(error);
      }
      onProgress({
        phase: "index",
        completed: index + 1,
        total: missing.length,
      });
      this.assertActive();
    }

    onProgress({ phase: "search", message: "Matching your description to memories" });
    const textResponse = await this.request({ type: "embed-text", text: query });
    this.assertActive();
    if (textResponse.type !== "embedding") {
      throw new Error("The text model returned an unexpected response.");
    }

    return {
      items: rankSemanticMedia(eligible, validCached, textResponse.embedding),
      skippedImages,
      ...(firstImageError ? { firstImageError } : {}),
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.worker?.terminate();
    this.worker = undefined;
    for (const pending of this.pending.values()) {
      pending.reject(new DOMException("Search cancelled.", "AbortError"));
    }
    this.pending.clear();
  }

  private assertActive(): void {
    if (this.disposed) throw new DOMException("Search cancelled.", "AbortError");
  }

  private request(
    command: SemanticWorkerCommand,
    onProgress?: PendingRequest["onProgress"]
  ): Promise<SemanticWorkerResult> {
    this.assertActive();
    const worker = this.getWorker();
    const id = ++this.nextRequestId;
    const request = { ...command, id } as SemanticWorkerRequest;

    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, onProgress });
      worker.postMessage(request);
    });
  }

  private getWorker(): Worker {
    if (this.worker) return this.worker;
    if (typeof Worker === "undefined") {
      throw new Error("This browser does not support on-device AI workers.");
    }

    const worker = new Worker(
      new URL("../workers/semanticSearch.worker.ts", import.meta.url),
      { type: "module" }
    );
    worker.onmessage = (event: MessageEvent<SemanticWorkerResponse>) => {
      const response = event.data;
      const pending = this.pending.get(response.id);
      if (!pending) return;
      if (response.type === "progress") {
        pending.onProgress?.(response.stage, response.progress);
        return;
      }

      this.pending.delete(response.id);
      if (response.type === "error") {
        pending.reject(new Error(response.error));
      } else {
        pending.resolve(response);
      }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      const error = new Error(event.message || "The on-device AI worker stopped unexpectedly.");
      for (const pending of this.pending.values()) pending.reject(error);
      this.pending.clear();
      worker.terminate();
      this.worker = undefined;
    };
    this.worker = worker;
    return worker;
  }
}
