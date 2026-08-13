import { useState } from 'react';
import type { Settings } from '@/lib/types';
import { SESSION_MODES } from '@/lib/types';
import { normalizeTranscriptionModel } from '@/lib/models';

interface Props {
  settings: Settings;
  ollamaConnected: boolean | null;
  ollamaCorsReady: boolean | null;
  ollamaModels: string[];
  onSave: (settings: Settings) => void;
  onCheckOllama: () => void;
  onClose: () => void;
}

const TRANSCRIPTION_MODELS = [
  { id: 'Xenova/whisper-tiny.en', label: 'Tiny (fastest, ~40MB)' },
  { id: 'Xenova/whisper-base.en', label: 'Base (recommended, ~75MB)' },
  { id: 'Xenova/whisper-small.en', label: 'Small (best quality, ~150MB)' },
];

export function SettingsPanel({
  settings,
  ollamaConnected,
  ollamaCorsReady,
  ollamaModels,
  onSave,
  onCheckOllama,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<Settings>(settings);

  const llmOptions =
    ollamaModels.length > 0
      ? ollamaModels
      : [draft.llmModel].filter(Boolean);

  return (
    <div className="settings-overlay">
      <div className="settings-backdrop" onClick={onClose} />
      <div className="settings-panel">
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="icon-btn" onClick={onClose} type="button" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="setup-steps">
          <strong>Ollama setup</strong>
          <ol>
            <li>
              Install from{' '}
              <a href="https://ollama.com" target="_blank" rel="noreferrer">
                ollama.com
              </a>{' '}
              and run <code>ollama pull llama3.2</code>
            </li>
            <li>
              Run <code>.\scripts\setup-ollama.ps1</code> to fix Chrome CORS (Windows)
            </li>
          </ol>
        </div>

        <div className="field">
          <label htmlFor="ollama-url">Ollama URL</label>
          <input
            id="ollama-url"
            value={draft.ollamaUrl}
            onChange={(e) => setDraft({ ...draft, ollamaUrl: e.target.value })}
            placeholder="http://127.0.0.1:11434"
          />
        </div>

        <div className="field">
          <label htmlFor="llm-model">Summary model</label>
          {llmOptions.length > 0 ? (
            <select
              id="llm-model"
              value={draft.llmModel}
              onChange={(e) => setDraft({ ...draft, llmModel: e.target.value })}
            >
              {!llmOptions.includes(draft.llmModel) && (
                <option value={draft.llmModel}>{draft.llmModel}</option>
              )}
              {llmOptions.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="llm-model"
              value={draft.llmModel}
              onChange={(e) => setDraft({ ...draft, llmModel: e.target.value })}
              placeholder="llama3.2"
            />
          )}
        </div>

        <div className="field">
          <label htmlFor="transcription-model">Transcription model</label>
          <select
            id="transcription-model"
            value={draft.transcriptionModel}
            onChange={(e) => setDraft({ ...draft, transcriptionModel: e.target.value })}
          >
            {!TRANSCRIPTION_MODELS.some((m) => m.id === draft.transcriptionModel) && (
              <option value={draft.transcriptionModel}>{draft.transcriptionModel}</option>
            )}
            {TRANSCRIPTION_MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Default session type</label>
          <div className="mode-grid compact">
            {SESSION_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                className={`mode-card ${draft.sessionMode === mode.id ? 'active' : ''}`}
                onClick={() => setDraft({ ...draft, sessionMode: mode.id })}
              >
                <strong>{mode.label}</strong>
                <span>{mode.description}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="status-bar">
          <span
            className={`status-dot ${
              ollamaConnected && ollamaCorsReady
                ? 'online'
                : ollamaConnected === false || ollamaCorsReady === false
                  ? 'offline'
                  : ''
            }`}
          />
          {!ollamaConnected
            ? 'Ollama offline'
            : ollamaCorsReady === false
              ? 'CORS blocked — run setup script'
              : 'Ready for summaries'}
          <button className="btn btn-secondary btn-sm" onClick={onCheckOllama} type="button">
            Test
          </button>
        </div>

        <div className="btn-row settings-actions">
          <button
            className="btn btn-primary"
            type="button"
            onClick={() =>
              onSave({
                ...draft,
                transcriptionModel: normalizeTranscriptionModel(draft.transcriptionModel),
              })
            }
          >
            Save
          </button>
          <button className="btn btn-secondary" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
