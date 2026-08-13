export const DEFAULT_TRANSCRIPTION_MODEL = 'Xenova/whisper-tiny.en';

export function normalizeTranscriptionModel(model: string | undefined): string {
  if (!model || model === 'whisper' || !model.includes('/')) {
    return DEFAULT_TRANSCRIPTION_MODEL;
  }
  return model;
}
