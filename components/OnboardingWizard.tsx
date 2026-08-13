import { useState } from 'react';

interface Props {
  ollamaConnected: boolean | null;
  ollamaCorsReady: boolean | null;
  ollamaModels: string[];
  onTest: () => void;
  onComplete: () => void;
  onSkip: () => void;
}

type Platform = 'windows' | 'mac' | 'linux';

function detectPlatform(): Platform {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('mac')) return 'mac';
  return 'linux';
}

async function copyCommand(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export function OnboardingWizard({
  ollamaConnected,
  ollamaCorsReady,
  ollamaModels,
  onTest,
  onComplete,
  onSkip,
}: Props) {
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState('');
  const platform = detectPlatform();

  const hasModel =
    ollamaModels.some((m) => m.startsWith('llama3.2')) ||
    ollamaModels.some((m) => m.includes('llama'));

  const allReady = ollamaConnected && ollamaCorsReady && hasModel;

  const handleCopy = async (label: string, text: string) => {
    await copyCommand(text);
    setCopied(label);
    window.setTimeout(() => setCopied(''), 2000);
  };

  const corsInstructions: Record<Platform, { title: string; steps: string[]; command: string }> = {
    windows: {
      title: 'Windows',
      steps: [
        'Install Ollama from ollama.com if you have not already.',
        'Open PowerShell and run the command below (sets CORS for Chrome).',
        'Quit Ollama from the system tray completely, then reopen it.',
      ],
      command:
        '[Environment]::SetEnvironmentVariable(\'OLLAMA_ORIGINS\', \'chrome-extension://*\', \'User\')',
    },
    mac: {
      title: 'macOS',
      steps: [
        'Install Ollama from ollama.com if you have not already.',
        'Add this line to ~/.zshrc (or ~/.bash_profile), then restart Ollama from the menu bar.',
      ],
      command: 'export OLLAMA_ORIGINS="chrome-extension://*"',
    },
    linux: {
      title: 'Linux',
      steps: [
        'Install Ollama from ollama.com if you have not already.',
        'Add this line to ~/.bashrc, then restart the Ollama service.',
      ],
      command: 'export OLLAMA_ORIGINS="chrome-extension://*"',
    },
  };

  const cors = corsInstructions[platform];
  const steps = ['Welcome', 'Ollama', 'Model', 'Connect', 'Done'];

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-panel">
        <div className="onboarding-header">
          <h2>Setup NoteMind</h2>
          <p className="muted">One-time setup · about 5 minutes · free & local</p>
        </div>

        <div className="onboarding-steps">
          {steps.map((label, i) => (
            <span key={label} className={`onboarding-step ${i === step ? 'active' : i < step ? 'done' : ''}`}>
              {label}
            </span>
          ))}
        </div>

        <div className="onboarding-body">
          {step === 0 && (
            <>
              <h3>Turn meetings & lectures into notes</h3>
              <ul className="onboarding-list">
                <li>Record tab audio or your microphone</li>
                <li>Transcribe locally in Chrome (no cloud, no API keys)</li>
                <li>Summarize with Ollama on your computer</li>
              </ul>
              <p className="muted">
                Recording works immediately. Summaries need Ollama installed (free).
              </p>
            </>
          )}

          {step === 1 && (
            <>
              <h3>Step 1 — Install Ollama</h3>
              <p>Ollama runs AI models locally on your machine for summaries.</p>
              <a
                className="btn btn-primary onboarding-link"
                href="https://ollama.com/download"
                target="_blank"
                rel="noreferrer"
              >
                Download Ollama
              </a>
              <p className="muted">After installing, make sure Ollama is running (system tray / menu bar).</p>
              <div className="check-row">
                <span className={`check-icon ${ollamaConnected ? 'ok' : ''}`} />
                {ollamaConnected ? 'Ollama is running' : 'Waiting for Ollama…'}
                <button className="chip-btn" type="button" onClick={onTest}>
                  Test
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h3>Step 2 — Download the AI model</h3>
              <p>Open Terminal (Mac/Linux) or PowerShell (Windows) and run:</p>
              <div className="code-block">
                <code>ollama pull llama3.2</code>
                <button
                  className="chip-btn"
                  type="button"
                  onClick={() => handleCopy('model', 'ollama pull llama3.2')}
                >
                  {copied === 'model' ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <p className="muted">One-time ~2GB download. Required for summaries only.</p>
              {ollamaModels.length > 0 && (
                <p className="check-row ok-text">Installed: {ollamaModels.join(', ')}</p>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <h3>Step 3 — Allow Chrome to connect ({cors.title})</h3>
              <ol className="onboarding-ordered">
                {cors.steps.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ol>
              <div className="code-block">
                <code>{cors.command}</code>
                <button
                  className="chip-btn"
                  type="button"
                  onClick={() => handleCopy('cors', cors.command)}
                >
                  {copied === 'cors' ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <p className="muted">Then fully quit and reopen Ollama.</p>
              <div className="check-row">
                <span className={`check-icon ${ollamaCorsReady ? 'ok' : ''}`} />
                {ollamaCorsReady ? 'Chrome connection OK' : 'Connection blocked — complete step above'}
                <button className="chip-btn" type="button" onClick={onTest}>
                  Test
                </button>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h3>{allReady ? "You're all set!" : 'Almost there'}</h3>
              {allReady ? (
                <p>Record a tab or meeting and NoteMind will transcribe and summarize it locally.</p>
              ) : (
                <p className="muted">
                  Some setup steps are incomplete. You can still record and transcribe — fix Ollama
                  later for summaries.
                </p>
              )}
              <ul className="onboarding-checklist">
                <li className={ollamaConnected ? 'ok' : ''}>Ollama running</li>
                <li className={hasModel ? 'ok' : ''}>AI model installed</li>
                <li className={ollamaCorsReady ? 'ok' : ''}>Chrome connection enabled</li>
              </ul>
            </>
          )}
        </div>

        <div className="onboarding-footer">
          {step > 0 && (
            <button className="btn btn-secondary" type="button" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step < 4 ? (
            <button className="btn btn-primary" type="button" onClick={() => setStep(step + 1)}>
              Next
            </button>
          ) : (
            <button className="btn btn-primary" type="button" onClick={onComplete}>
              Start using NoteMind
            </button>
          )}
          <button className="btn btn-text" type="button" onClick={onSkip}>
            Skip setup
          </button>
        </div>
      </div>
    </div>
  );
}
