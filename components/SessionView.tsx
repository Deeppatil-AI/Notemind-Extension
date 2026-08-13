import { useState } from 'react';
import { copyText, sessionToMarkdown } from '@/lib/export';
import { formatDateTime, formatDuration } from '@/lib/format';
import { SESSION_MODES, type Session } from '@/lib/types';

interface Props {
  session: Session;
  isRegenerating?: boolean;
  onRegenerate?: () => void;
}

function modeLabel(mode: Session['sessionMode']): string {
  return SESSION_MODES.find((m) => m.id === mode)?.label ?? mode;
}

export function SessionView({ session, isRegenerating, onRegenerate }: Props) {
  const [copyFeedback, setCopyFeedback] = useState('');

  const showFeedback = (message: string) => {
    setCopyFeedback(message);
    window.setTimeout(() => setCopyFeedback(''), 2000);
  };

  const handleCopySummary = async () => {
    const text = [
      session.title,
      '',
      session.summary.executiveSummary,
      '',
      ...(session.summary.topics?.length
        ? ['Topics:', ...session.summary.topics.map((t) => `- ${t}`), '']
        : []),
      ...(session.summary.keyPoints.length
        ? ['Key Points:', ...session.summary.keyPoints.map((p) => `- ${p}`), '']
        : []),
      ...(session.summary.decisions.length
        ? ['Decisions:', ...session.summary.decisions.map((d) => `- ${d}`), '']
        : []),
    ].join('\n');
    await copyText(text);
    showFeedback('Summary copied');
  };

  const handleCopyMarkdown = async () => {
    await copyText(sessionToMarkdown(session));
    showFeedback('Markdown copied');
  };

  return (
    <div className="session-view">
      <div className="section session-header">
        <div className="session-header-top">
          <h2 className="session-title">{session.title}</h2>
          <div className="session-actions">
            <button className="chip-btn" onClick={handleCopySummary} type="button">
              Copy
            </button>
            <button className="chip-btn" onClick={handleCopyMarkdown} type="button">
              Markdown
            </button>
            {onRegenerate && (
              <button
                className="chip-btn"
                onClick={onRegenerate}
                disabled={isRegenerating}
                type="button"
              >
                {isRegenerating ? 'Regenerating…' : 'Regenerate'}
              </button>
            )}
          </div>
        </div>
        <div className="session-meta">
          <span className="meta-chip">{formatDateTime(session.createdAt)}</span>
          <span className="meta-chip">{formatDuration(session.durationMs)}</span>
          <span className="meta-chip">{session.source === 'tab' ? 'Tab audio' : 'Microphone'}</span>
          <span className="meta-chip accent">{modeLabel(session.sessionMode)}</span>
        </div>
        {copyFeedback && <p className="copy-feedback">{copyFeedback}</p>}
      </div>

      <div className="section highlight-section">
        <h2>Executive Summary</h2>
        <p className="summary-text">{session.summary.executiveSummary}</p>
      </div>

      {session.summary.topics && session.summary.topics.length > 0 && (
        <div className="section">
          <h2>Topics</h2>
          <div className="topic-list">
            {session.summary.topics.map((topic) => (
              <span key={topic} className="topic-chip">
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {session.summary.keyPoints.length > 0 && (
        <div className="section">
          <h2>Key Points</h2>
          <ul>
            {session.summary.keyPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      )}

      {session.summary.decisions.length > 0 && (
        <div className="section">
          <h2>Decisions</h2>
          <ul>
            {session.summary.decisions.map((decision) => (
              <li key={decision}>{decision}</li>
            ))}
          </ul>
        </div>
      )}

      <details className="section transcript-toggle">
        <summary>View full transcript ({session.transcript.length.toLocaleString()} chars)</summary>
        <div className="transcript-body">{session.transcript}</div>
      </details>
    </div>
  );
}
