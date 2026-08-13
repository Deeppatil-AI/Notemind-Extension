import { formatDateTime, formatDuration } from './format';
import type { Session } from './types';

export function sessionToMarkdown(session: Session): string {
  const lines: string[] = [
    `# ${session.title}`,
    '',
    `> ${formatDateTime(session.createdAt)} · ${formatDuration(session.durationMs)} · ${session.source === 'tab' ? 'Tab audio' : 'Microphone'}`,
    '',
    '## Executive Summary',
    '',
    session.summary.executiveSummary,
    '',
  ];

  if (session.summary.topics?.length) {
    lines.push('## Topics', '', session.summary.topics.map((t) => `- ${t}`).join('\n'), '');
  }

  if (session.summary.keyPoints.length) {
    lines.push('## Key Points', '', session.summary.keyPoints.map((p) => `- ${p}`).join('\n'), '');
  }

  if (session.summary.decisions.length) {
    lines.push('## Decisions', '', session.summary.decisions.map((d) => `- ${d}`).join('\n'), '');
  }

  if (session.actionItems.length) {
    lines.push('## Action Items', '');
    for (const item of session.actionItems) {
      const box = item.completed ? 'x' : ' ';
      const meta = [item.assignee, item.dueDate, item.priority !== 'medium' ? item.priority : '']
        .filter(Boolean)
        .join(' · ');
      lines.push(`- [${box}] ${item.text}${meta ? ` _(${meta})_` : ''}`);
    }
    lines.push('');
  }

  lines.push('## Transcript', '', session.transcript);
  return lines.join('\n');
}

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}
