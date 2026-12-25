import type { ProgressInfo } from "@huggingface/transformers";

export type SemanticWorkerCommand =
  | { type: "initialize" }
  | { type: "embed-image"; url: string }
  | { type: "embed-text"; text: string };

export type SemanticWorkerRequest = SemanticWorkerCommand & { id: number };

export type SemanticWorkerResponse =
  | { id: number; type: "progress"; stage: string; progress: ProgressInfo }
  | { id: number; type: "ready"; backend: "webgpu" | "wasm" }
  | { id: number; type: "embedding"; embedding: Float32Array }
  | { id: number; type: "error"; error: string };

export type SemanticWorkerResult = Extract<
  SemanticWorkerResponse,
  { type: "ready" | "embedding" }
>;
