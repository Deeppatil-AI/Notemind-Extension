import { useCallback, useEffect, useRef, useState } from 'react';
import type { StatePayload } from '@/lib/messaging';
import { onBackgroundMessage, sendToBackground } from '@/lib/messaging';
import { AudioRecorder } from '@/lib/recorder';
import { formatTimer, truncateText } from '@/lib/format';
import { DEFAULT_SETTINGS, SESSION_MODES, type Session, type SessionMode, type Settings } from '@/lib/types';
import { ActionItemList } from '@/components/ActionItemList';
import { OnboardingWizard } from '@/components/OnboardingWizard';
import { SessionView } from '@/components/SessionView';
import { SettingsPanel } from '@/components/SettingsPanel';

function emptyState(): StatePayload {
  return {
    processingStage: 'idle',
    processingMessage: '',
    currentSession: null,
    sessions: [],
    settings: DEFAULT_SETTINGS,
  };
}

export default function App() {
  const recorderRef = useRef(new AudioRecorder());
  const [state, setState] = useState<StatePayload>(emptyState);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSource, setRecordingSource] = useState<'tab' | 'mic' | null>(null);
  const [recordingStartedAt, setRecordingStartedAt] = useState<number | null>(null);
  const [localStage, setLocalStage] = useState<'idle' | 'transcribing'>('idle');
  const [localMessage, setLocalMessage] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [ollamaConnected, setOllamaConnected] = useState<boolean | null>(null);
  const [ollamaCorsReady, setOllamaCorsReady] = useState<boolean | null>(null);
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current');
  const [sessionMode, setSessionMode] = useState<SessionMode>(DEFAULT_SETTINGS.sessionMode);
  const [error, setError] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const finishOnboarding = useCallback(async () => {
    await browser.storage.local.set({ onboardingComplete: true });
    setShowOnboarding(false);
  }, []);

  const refreshState = useCallback(async () => {
    const payload = await sendToBackground({ type: 'GET_STATE' });
    if (payload && 'sessions' in payload) {
      setState(payload);
      setSessionMode(payload.settings.sessionMode);
    }
  }, []);

  const checkOllama = useCallback(async () => {
    const result = await sendToBackground({ type: 'CHECK_OLLAMA' });
    if (result && 'type' in result && result.type === 'OLLAMA_STATUS') {
      setOllamaConnected(result.connected);
      setOllamaCorsReady(result.corsReady);
      setOllamaModels(result.models);
    }
  }, []);

  useEffect(() => {
    void refreshState();
    void checkOllama();
    void browser.storage.local.get('onboardingComplete').then((result) => {
      if (!result.onboardingComplete) {
        setShowOnboarding(true);
      }
    });

    const unsubscribe = onBackgroundMessage((message) => {
      if ('payload' in message && message.type === 'STATE_UPDATE') {
        setState(message.payload);
        if (message.payload.processingStage === 'idle' && localStage === 'idle') {
          setError('');
        }
      }
    });

    return unsubscribe;
  }, [refreshState, checkOllama]);

  useEffect(() => {
    if (!isRecording || !recordingStartedAt) {
      setElapsed(0);
      return;
    }
    const tick = () => setElapsed(Date.now() - recordingStartedAt);
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [isRecording, recordingStartedAt]);

  const handleStart = async (source: 'tab' | 'mic') => {
    setError('');
    try {
      if (source === 'tab') {
        await recorderRef.current.startTabCapture();
      } else {
        await recorderRef.current.startMicCapture();
      }

      setIsRecording(true);
      setRecordingSource(source);
      setRecordingStartedAt(Date.now());
    } catch (err) {
      recorderRef.current.cleanup();
      setError(err instanceof Error ? err.message : 'Failed to start recording');
    }
  };

  const handleStop = async () => {
    setError('');
    const source = recordingSource ?? 'tab';

    try {
      const { blob, durationMs } = await recorderRef.current.stop();
      setIsRecording(false);
      setRecordingSource(null);
      setRecordingStartedAt(null);

      setLocalStage('transcribing');
      setLocalMessage('Transcribing audio locally…');

      const { transcribeAudioBlob } = await import('@/lib/transcribe');
      const transcript = await transcribeAudioBlob(blob, state.settings.transcriptionModel);

      setLocalStage('idle');
      setLocalMessage('');

      const result = await sendToBackground({
        type: 'SUBMIT_TRANSCRIPT',
        transcript,
        durationMs,
        source,
        sessionMode,
      });

      if (result && 'type' in result && result.type === 'ERROR') {
        setError(result.message);
      }

      await refreshState();
      setActiveTab('current');
    } catch (err) {
      recorderRef.current.cleanup();
      setIsRecording(false);
      setRecordingSource(null);
      setRecordingStartedAt(null);
      setLocalStage('idle');
      setLocalMessage('');
      setError(err instanceof Error ? err.message : 'Failed to process recording');
    }
  };

  const handleSaveSettings = async (settings: Settings) => {
    await sendToBackground({ type: 'SAVE_SETTINGS', settings });
    setSessionMode(settings.sessionMode);
    await refreshState();
    await checkOllama();
    setShowSettings(false);
  };

  const handleSelectSession = (session: Session) => {
    setState((prev) => ({ ...prev, currentSession: session }));
    setActiveTab('current');
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (deleteConfirmId !== sessionId) {
      setDeleteConfirmId(sessionId);
      return;
    }
    setDeleteConfirmId(null);
    await sendToBackground({ type: 'DELETE_SESSION', sessionId });
    await refreshState();
  };

  const handleRegenerate = async (sessionId: string) => {
    setError('');
    const result = await sendToBackground({ type: 'REGENERATE_SUMMARY', sessionId });
    if (result && 'type' in result && result.type === 'ERROR') {
      setError(result.message);
    }
    await refreshState();
  };

  const handleToggleActionItem = async (sessionId: string, actionItemId: string) => {
    await sendToBackground({ type: 'TOGGLE_ACTION_ITEM', sessionId, actionItemId });
    await refreshState();
  };

  const isProcessing = localStage === 'transcribing' || state.processingStage === 'summarizing';
  const ollamaReady = ollamaConnected && ollamaCorsReady;

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            NM
          </span>
          <div>
            <h1>NoteMind</h1>
            <p>AI Meeting & Lecture Summarizer</p>
          </div>
        </div>
        <div className="header-actions">
        <button
          className="icon-btn"
          onClick={() => setShowOnboarding(true)}
          title="Setup guide"
          type="button"
        >
          ?
        </button>
        <button
          className="icon-btn"
          onClick={() => setShowSettings(true)}
          title="Settings"
          type="button"
        >
          ⚙
        </button>
        </div>
      </header>

      <div className="status-bar">
        <span
          className={`status-dot ${
            ollamaReady ? 'online' : ollamaConnected === false || ollamaCorsReady === false ? 'offline' : ''
          }`}
        />
        {ollamaConnected === null
          ? 'Checking Ollama…'
          : !ollamaConnected
            ? 'Ollama offline — transcription still works locally'
            : ollamaCorsReady === false
              ? 'Summaries need setup — click ? for guide'
              : 'Ready to record & summarize'}
      </div>

      <section className="recorder">
        {isRecording ? (
          <div className="recording-active">
            <div className="pulse-ring" />
            <p className="recording-label">
              Recording {recordingSource === 'tab' ? 'tab audio' : 'microphone'}
            </p>
            <p className="timer">{formatTimer(elapsed)}</p>
            <button className="btn btn-danger" onClick={handleStop} type="button">
              Stop & Process
            </button>
          </div>
        ) : isProcessing ? (
          <div className="processing">
            <div className="spinner" />
            <p className="processing-title">
              {localStage === 'transcribing' ? 'Transcribing…' : 'Summarizing…'}
            </p>
            <p className="muted">{localMessage || state.processingMessage}</p>
          </div>
        ) : (
          <div className="recording-idle">
            <label className="field-label">Session type</label>
            <div className="mode-grid">
              {SESSION_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={`mode-card ${sessionMode === mode.id ? 'active' : ''}`}
                  onClick={() => setSessionMode(mode.id)}
                >
                  <strong>{mode.label}</strong>
                  <span>{mode.description}</span>
                </button>
              ))}
            </div>

            <p className="hint">
              Record Tab opens Chrome’s share dialog — pick your video/meeting tab and enable
              “Share tab audio”.
            </p>

            <div className="btn-row">
              <button className="btn btn-primary" onClick={() => handleStart('tab')} type="button">
                Record Tab
              </button>
              <button className="btn btn-secondary" onClick={() => handleStart('mic')} type="button">
                Record Mic
              </button>
            </div>
          </div>
        )}
      </section>

      {(error || state.processingStage === 'error') && (
        <div className="error-banner">{error || state.processingMessage}</div>
      )}

      <nav className="tabs">
        <button
          className={activeTab === 'current' ? 'active' : ''}
          onClick={() => setActiveTab('current')}
          type="button"
        >
          Current
        </button>
        <button
          className={activeTab === 'history' ? 'active' : ''}
          onClick={() => setActiveTab('history')}
          type="button"
        >
          History ({state.sessions.length})
        </button>
      </nav>

      <main className="content">
        {activeTab === 'current' ? (
          state.currentSession ? (
            <>
              <SessionView
                session={state.currentSession}
                isRegenerating={state.processingStage === 'summarizing'}
                onRegenerate={() => handleRegenerate(state.currentSession!.id)}
              />
              <ActionItemList
                session={state.currentSession}
                onToggle={handleToggleActionItem}
              />
            </>
          ) : (
            <div className="empty">
              <p>No session yet</p>
              <p className="muted">Record a meeting or lecture to generate structured notes.</p>
            </div>
          )
        ) : (
          <div className="history-list">
            {state.sessions.length === 0 ? (
              <p className="muted">No saved sessions.</p>
            ) : (
              state.sessions.map((session) => (
                <article key={session.id} className="history-item">
                  <button
                    className="history-select"
                    onClick={() => handleSelectSession(session)}
                    type="button"
                  >
                    <strong>{session.title}</strong>
                    <span className="history-preview">
                      {truncateText(session.summary.executiveSummary, 100)}
                    </span>
                    <span className="muted history-meta">
                      {new Date(session.createdAt).toLocaleDateString()} ·{' '}
                      {session.actionItems.length} tasks ·{' '}
                      {SESSION_MODES.find((m) => m.id === session.sessionMode)?.label ?? 'General'}
                    </span>
                  </button>
                  <button
                    className={`delete-btn ${deleteConfirmId === session.id ? 'confirm' : ''}`}
                    onClick={() => handleDeleteSession(session.id)}
                    title={deleteConfirmId === session.id ? 'Click again to confirm' : 'Delete'}
                    type="button"
                  >
                    {deleteConfirmId === session.id ? 'Confirm' : '✕'}
                  </button>
                </article>
              ))
            )}
          </div>
        )}
      </main>

      {showSettings && (
        <SettingsPanel
          settings={state.settings}
          ollamaConnected={ollamaConnected}
          ollamaCorsReady={ollamaCorsReady}
          ollamaModels={ollamaModels}
          onSave={handleSaveSettings}
          onCheckOllama={checkOllama}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showOnboarding && (
        <OnboardingWizard
          ollamaConnected={ollamaConnected}
          ollamaCorsReady={ollamaCorsReady}
          ollamaModels={ollamaModels}
          onTest={checkOllama}
          onComplete={finishOnboarding}
          onSkip={finishOnboarding}
        />
      )}
    </div>
  );
}
