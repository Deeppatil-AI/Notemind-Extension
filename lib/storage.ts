import type { Session, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';
import { normalizeTranscriptionModel } from './models';

const SETTINGS_KEY = 'notemind_settings';
const SESSIONS_KEY = 'notemind_sessions';

export async function loadSettings(): Promise<Settings> {
  const result = await browser.storage.local.get(SETTINGS_KEY);
  const stored = result[SETTINGS_KEY] as
    | (Partial<Settings> & { whisperModel?: string })
    | undefined;

  const settings = { ...DEFAULT_SETTINGS, ...stored };
  settings.transcriptionModel = normalizeTranscriptionModel(
    stored?.transcriptionModel ?? stored?.whisperModel,
  );
  if (!stored?.sessionMode) {
    settings.sessionMode = DEFAULT_SETTINGS.sessionMode;
  }
  return settings;
}

export async function saveSettings(settings: Settings): Promise<void> {
  await browser.storage.local.set({ [SETTINGS_KEY]: settings });
}

export async function loadSessions(): Promise<Session[]> {
  const result = await browser.storage.local.get(SESSIONS_KEY);
  const sessions = result[SESSIONS_KEY] as Session[] | undefined;
  return (sessions ?? []).map((session) => ({
    ...session,
    sessionMode: session.sessionMode ?? 'general',
    summary: {
      ...session.summary,
      topics: session.summary.topics ?? [],
    },
  }));
}

export async function saveSession(session: Session): Promise<void> {
  const sessions = await loadSessions();
  const index = sessions.findIndex((s) => s.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
  } else {
    sessions.unshift(session);
  }
  await browser.storage.local.set({ [SESSIONS_KEY]: sessions.slice(0, 50) });
}

export async function deleteSession(sessionId: string): Promise<Session[]> {
  const sessions = (await loadSessions()).filter((s) => s.id !== sessionId);
  await browser.storage.local.set({ [SESSIONS_KEY]: sessions });
  return sessions;
}

export async function updateSession(session: Session): Promise<Session[]> {
  const sessions = await loadSessions();
  const index = sessions.findIndex((s) => s.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
    await browser.storage.local.set({ [SESSIONS_KEY]: sessions });
  }
  return sessions;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
