import type { Session, Settings } from './types';
import type { SessionMode } from './types';

export type BackgroundMessage =
  | {
      type: 'SUBMIT_TRANSCRIPT';
      transcript: string;
      durationMs: number;
      source: 'tab' | 'mic';
      sessionMode: SessionMode;
    }
  | { type: 'REGENERATE_SUMMARY'; sessionId: string }
  | { type: 'GET_STATE' }
  | { type: 'GET_SETTINGS' }
  | { type: 'SAVE_SETTINGS'; settings: Settings }
  | { type: 'DELETE_SESSION'; sessionId: string }
  | { type: 'TOGGLE_ACTION_ITEM'; sessionId: string; actionItemId: string }
  | { type: 'CHECK_OLLAMA' };

export type BackgroundResponse =
  | { type: 'STATE_UPDATE'; payload: StatePayload }
  | { type: 'OLLAMA_STATUS'; connected: boolean; models: string[]; corsReady: boolean }
  | { type: 'ERROR'; message: string }
  | { type: 'OK' };

export interface StatePayload {
  processingStage: 'idle' | 'summarizing' | 'complete' | 'error';
  processingMessage: string;
  currentSession: Session | null;
  sessions: Session[];
  settings: Settings;
}

export function sendToBackground(
  message: BackgroundMessage,
): Promise<BackgroundResponse | StatePayload | undefined> {
  return browser.runtime.sendMessage(message);
}

export function onBackgroundMessage(
  handler: (message: BackgroundResponse | StatePayload) => void,
): () => void {
  const listener = (message: BackgroundResponse | StatePayload) => {
    handler(message);
    return false;
  };
  browser.runtime.onMessage.addListener(listener);
  return () => browser.runtime.onMessage.removeListener(listener);
}
