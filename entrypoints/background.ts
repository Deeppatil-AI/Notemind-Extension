import type { StatePayload } from '@/lib/messaging';
import { checkOllamaConnection, summarizeTranscript } from '@/lib/ollama';
import { isCapturableUrl } from '@/lib/tabs';
import {
  deleteSession,
  generateId,
  loadSessions,
  loadSettings,
  saveSession,
  saveSettings,
  updateSession,
} from '@/lib/storage';
import type { ActionItem, Session, SessionMode, Settings, SummaryResponse } from '@/lib/types';

let state: StatePayload = {
  processingStage: 'idle',
  processingMessage: '',
  currentSession: null,
  sessions: [],
  settings: {
    ollamaUrl: 'http://127.0.0.1:11434',
    transcriptionModel: 'Xenova/whisper-base.en',
    llmModel: 'llama3.2',
    sessionMode: 'meeting',
  },
};

function broadcastState(): void {
  void browser.runtime.sendMessage({ type: 'STATE_UPDATE', payload: state }).catch(() => {
    // Side panel closed
  });
}

async function refreshState(): Promise<void> {
  state.settings = await loadSettings();
  state.sessions = await loadSessions();
}

function buildSession(
  summary: SummaryResponse,
  transcript: string,
  durationMs: number,
  source: 'tab' | 'mic',
  sessionMode: SessionMode,
  existingId?: string,
): Session {
  const actionItems: ActionItem[] = (summary.actionItems ?? []).map((item) => ({
    id: generateId(),
    text: item.text,
    assignee: item.assignee ?? undefined,
    dueDate: item.dueDate ?? undefined,
    priority: item.priority ?? 'medium',
    completed: false,
  }));

  return {
    id: existingId ?? generateId(),
    title: summary.title || 'Untitled Session',
    createdAt: existing?.createdAt ?? Date.now(),
    durationMs,
    source,
    sessionMode,
    transcript,
    summary: {
      executiveSummary: summary.executiveSummary,
      keyPoints: summary.keyPoints ?? [],
      decisions: summary.decisions ?? [],
      topics: summary.topics ?? [],
    },
    actionItems,
  };
}

async function summarizeAndSave(
  transcript: string,
  durationMs: number,
  source: 'tab' | 'mic',
  sessionMode: SessionMode,
  existingSessionId?: string,
): Promise<void> {
  try {
    state.processingStage = 'summarizing';
    state.processingMessage = 'Analyzing transcript and extracting notes…';
    broadcastState();

    const summary = await summarizeTranscript(transcript, state.settings, sessionMode);

    const existing = existingSessionId
      ? state.sessions.find((s) => s.id === existingSessionId)
      : undefined;

    const session = buildSession(
      summary,
      transcript,
      existing?.durationMs ?? durationMs,
      existing?.source ?? source,
      existing?.sessionMode ?? sessionMode,
      existingSessionId,
    );

    if (existing) {
      session.createdAt = existing.createdAt;
    }

    await saveSession(session);
    state.sessions = await loadSessions();
    state.currentSession = session;
    state.processingStage = 'idle';
    state.processingMessage = '';
    broadcastState();
  } catch (error) {
    state.processingStage = 'error';
    state.processingMessage =
      error instanceof Error ? error.message : 'Summarization failed unexpectedly.';
    broadcastState();
  }
}

export default defineBackground(() => {
  void refreshState().then(broadcastState);

  void browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

  browser.tabs.onActivated.addListener(async (info) => {
    try {
      const tab = await browser.tabs.get(info.tabId);
      if (tab.id && isCapturableUrl(tab.url)) {
        await browser.storage.session.set({ lastCapturableTabId: tab.id });
      }
    } catch {
      // Tab may have closed before we read it.
    }
  });

  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    void (async () => {
      try {
        await refreshState();

        switch (message.type) {
          case 'GET_STATE':
          case 'GET_SETTINGS':
            sendResponse(state);
            return;

          case 'SUBMIT_TRANSCRIPT':
            void summarizeAndSave(
              message.transcript,
              message.durationMs,
              message.source,
              message.sessionMode,
            );
            sendResponse({ type: 'OK' });
            return;

          case 'REGENERATE_SUMMARY': {
            const session = state.sessions.find((s) => s.id === message.sessionId);
            if (!session) {
              sendResponse({ type: 'ERROR', message: 'Session not found.' });
              return;
            }
            void summarizeAndSave(
              session.transcript,
              session.durationMs,
              session.source,
              session.sessionMode,
              session.id,
            );
            sendResponse({ type: 'OK' });
            return;
          }

          case 'SAVE_SETTINGS':
            await saveSettings(message.settings as Settings);
            state.settings = message.settings as Settings;
            sendResponse({ type: 'OK' });
            broadcastState();
            return;

          case 'DELETE_SESSION': {
            state.sessions = await deleteSession(message.sessionId);
            if (state.currentSession?.id === message.sessionId) {
              state.currentSession = state.sessions[0] ?? null;
            }
            sendResponse({ type: 'OK' });
            broadcastState();
            return;
          }

          case 'TOGGLE_ACTION_ITEM': {
            const session = state.sessions.find((s) => s.id === message.sessionId);
            if (session) {
              const item = session.actionItems.find((a) => a.id === message.actionItemId);
              if (item) {
                item.completed = !item.completed;
                await updateSession(session);
                if (state.currentSession?.id === session.id) {
                  state.currentSession = session;
                }
              }
            }
            sendResponse({ type: 'OK' });
            broadcastState();
            return;
          }

          case 'CHECK_OLLAMA': {
            const result = await checkOllamaConnection(state.settings.ollamaUrl);
            sendResponse({ type: 'OLLAMA_STATUS', ...result });
            return;
          }

          default:
            sendResponse({ type: 'ERROR', message: 'Unknown message type' });
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        state.processingStage = 'error';
        state.processingMessage = errorMessage;
        broadcastState();
        sendResponse({ type: 'ERROR', message: errorMessage });
      }
    })();

    return true;
  });
});
