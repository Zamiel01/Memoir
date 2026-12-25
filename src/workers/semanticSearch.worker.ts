import {
  AutoProcessor,
  AutoTokenizer,
  CLIPTextModelWithProjection,
  CLIPVisionModelWithProjection,
  env,
  RawImage,
  type ProgressInfo,
} from "@huggingface/transformers";
import {
  SEMANTIC_MODEL_DTYPE,
  SEMANTIC_MODEL_ID,
  SEMANTIC_MODEL_REVISION,
} from "../lib/semanticSearchConfig";
import type {
  SemanticWorkerRequest,
  SemanticWorkerResponse,
  SemanticWorkerResult,
} from "../services/semanticSearchProtocol";

type TextModel = Awaited<ReturnType<typeof CLIPTextModelWithProjection.from_pretrained>>;
type VisionModel = Awaited<ReturnType<typeof CLIPVisionModelWithProjection.from_pretrained>>;
type Tokenizer = Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>;
type Processor = Awaited<ReturnType<typeof AutoProcessor.from_pretrained>>;
type Backend = "webgpu" | "wasm";

interface WorkerScope {
  onmessage: ((event: MessageEvent<SemanticWorkerRequest>) => void) | null;
  postMessage(message: SemanticWorkerResponse): void;
}

const workerScope = self as unknown as WorkerScope;

env.useBrowserCache = true;
env.allowLocalModels = false;
env.allowRemoteModels = true;

let tokenizer: Tokenizer | undefined;
let processor: Processor | undefined;
let textModel: TextModel | undefined;
let visionModel: VisionModel | undefined;
let activeBackend: Backend | undefined;
let initialization: Promise<Backend> | undefined;

function sendProgress(id: number, stage: string, progress: ProgressInfo): void {
  workerScope.postMessage({ id, type: "progress", stage, progress });
}

function progressCallback(id: number, stage: string) {
  return (progress: ProgressInfo) => sendProgress(id, stage, progress);
}

async function loadEncoders(id: number, backend: Backend): Promise<void> {
  let nextTextModel: TextModel | undefined;
  let nextVisionModel: VisionModel | undefined;
  try {
    nextTextModel = await CLIPTextModelWithProjection.from_pretrained(
      SEMANTIC_MODEL_ID,
      {
        revision: SEMANTIC_MODEL_REVISION,
        device: backend,
        dtype: SEMANTIC_MODEL_DTYPE,
        progress_callback: progressCallback(id, "Loading text encoder"),
      }
    );
    nextVisionModel = await CLIPVisionModelWithProjection.from_pretrained(
      SEMANTIC_MODEL_ID,
      {
        revision: SEMANTIC_MODEL_REVISION,
        device: backend,
        dtype: SEMANTIC_MODEL_DTYPE,
        progress_callback: progressCallback(id, "Loading image encoder"),
      }
    );
    textModel = nextTextModel;
    visionModel = nextVisionModel;
    activeBackend = backend;
  } catch (error) {
    if (nextTextModel) await nextTextModel.dispose();
    if (nextVisionModel) await nextVisionModel.dispose();
    throw error;
  }
}

async function initialize(id: number): Promise<Backend> {
  if (activeBackend) return activeBackend;
  if (initialization) return initialization;

  initialization = (async () => {
    env.useBrowserCache = true;
    tokenizer = await AutoTokenizer.from_pretrained(SEMANTIC_MODEL_ID, {
      revision: SEMANTIC_MODEL_REVISION,
      progress_callback: progressCallback(id, "Preparing text tokenizer"),
    });
    processor = await AutoProcessor.from_pretrained(SEMANTIC_MODEL_ID, {
      revision: SEMANTIC_MODEL_REVISION,
      progress_callback: progressCallback(id, "Preparing image processor"),
    });

    const devices: Backend[] =
      typeof navigator !== "undefined" && "gpu" in navigator
        ? ["webgpu", "wasm"]
        : ["wasm"];
    let webGpuError: unknown;
    for (const backend of devices) {
      try {
        await loadEncoders(id, backend);
        return backend;
      } catch (error) {
        if (backend === "wasm") throw error;
        webGpuError = error;
        sendProgress(id, "WebGPU unavailable, switching to WASM", {
          status: "initiate",
          name: SEMANTIC_MODEL_ID,
          file: "WASM fallback",
        });
      }
    }

    throw webGpuError instanceof Error
      ? webGpuError
      : new Error("The on-device model could not be initialized.");
  })();

  try {
    return await initialization;
  } catch (error) {
    initialization = undefined;
    tokenizer = undefined;
    processor = undefined;
    throw error;
  }
}

function normalizeEmbedding(values: ArrayLike<number>): Float32Array {
  const embedding = Float32Array.from(values);
  let magnitude = 0;
  for (const value of embedding) {
    if (!Number.isFinite(value)) {
      throw new Error("The model returned an invalid embedding.");
    }
    magnitude += value * value;
  }
  const norm = Math.sqrt(magnitude);
  if (norm === 0) throw new Error("The model returned an empty embedding.");
  for (let i = 0; i < embedding.length; i++) {
    embedding[i] = (embedding[i] ?? 0) / norm;
  }
  return embedding;
}

async function embedImage(url: string): Promise<Float32Array> {
  if (!processor || !visionModel) {
    throw new Error("The on-device image model is not ready.");
  }
  const image = await RawImage.fromURL(url);
  const inputs = await processor(image);
  const output = await visionModel(inputs);
  if (!output.image_embeds) {
    throw new Error("The image model did not return an image embedding.");
  }
  return normalizeEmbedding(output.image_embeds.data);
}

async function embedText(text: string): Promise<Float32Array> {
  if (!tokenizer || !textModel) {
    throw new Error("The on-device text model is not ready.");
  }
  const inputs = tokenizer(text, { padding: true, truncation: true });
  const output = await textModel(inputs);
  if (!output.text_embeds) {
    throw new Error("The text model did not return a text embedding.");
  }
  return normalizeEmbedding(output.text_embeds.data);
}

async function handleRequest(request: SemanticWorkerRequest): Promise<void> {
  try {
    let result: SemanticWorkerResult;
    if (request.type === "initialize") {
      const backend = await initialize(request.id);
      result = { id: request.id, type: "ready", backend };
    } else {
      await initialize(request.id);
      if (request.type === "embed-image") {
        result = {
          id: request.id,
          type: "embedding",
          embedding: await embedImage(request.url),
        };
      } else {
        result = {
          id: request.id,
          type: "embedding",
          embedding: await embedText(request.text),
        };
      }
    }
    workerScope.postMessage(result);
  } catch (error) {
    workerScope.postMessage({
      id: request.id,
      type: "error",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

workerScope.onmessage = (event) => {
  void handleRequest(event.data);
};
