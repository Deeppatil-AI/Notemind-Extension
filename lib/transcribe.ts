import { pipeline, env } from '@xenova/transformers';
import { DEFAULT_TRANSCRIPTION_MODEL, normalizeTranscriptionModel } from './models';

env.allowLocalModels = false;
env.useBrowserCache = true;

const DEFAULT_MODEL = DEFAULT_TRANSCRIPTION_MODEL;

type Transcriber = Awaited<ReturnType<typeof pipeline>>;

let transcriber: Transcriber | null = null;
let loadedModel = '';

export async function transcribeAudioBlob(blob: Blob, model: string): Promise<string> {
  const modelId = normalizeTranscriptionModel(model);

  if (!transcriber || loadedModel !== modelId) {
    transcriber = await pipeline('automatic-speech-recognition', modelId);
    loadedModel = modelId;
  }

  const objectUrl = URL.createObjectURL(blob);

  try {
    const transcriberFn = transcriber as (
      audio: string,
      options?: { chunk_length_s?: number; stride_length_s?: number },
    ) => Promise<{ text?: string }>;

    const output = await transcriberFn(objectUrl, {
      chunk_length_s: 30,
      stride_length_s: 5,
    });

    const text = output.text?.trim();
    if (!text) {
      throw new Error(
        'Transcription returned empty text. Try recording longer or speaking louder.',
      );
    }
    return text;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
