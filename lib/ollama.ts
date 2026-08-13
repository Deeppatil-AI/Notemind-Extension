import type {
  PartialSummaryResponse,
  SessionMode,
  Settings,
  SummaryResponse,
} from './types';

const CHUNK_SIZE = 5000;
const CHUNK_THRESHOLD = 9000;

function ollama403Help(): string {
  return [
    'Ollama blocked summarization (403 CORS). Restart Ollama after setting OLLAMA_ORIGINS.',
    'Quick fix: in PowerShell run: .\\scripts\\setup-ollama.ps1',
  ].join(' ');
}

const MODE_GUIDANCE: Record<SessionMode, string> = {
  meeting:
    'Focus on decisions, commitments, blockers, and who owns what. Attribute action items to named people when mentioned.',
  lecture:
    'Focus on core concepts, definitions, examples, and exam-worthy takeaways. Use clear educational language.',
  interview:
    'Focus on questions asked, notable answers, candidate strengths, and follow-up topics.',
  general:
    'Balance overview, important details, and any tasks or follow-ups mentioned.',
};

function buildSystemPrompt(mode: SessionMode): string {
  return [
    'You are NoteMind, an expert note-taking assistant.',
    'You produce accurate, structured notes from speech transcripts.',
    'Transcripts may contain errors — infer meaning from context.',
    'Never invent facts, names, or dates not supported by the transcript.',
    'Return ONLY valid JSON. No markdown fences or commentary.',
    MODE_GUIDANCE[mode],
  ].join(' ');
}

function buildSummaryPrompt(mode: SessionMode, transcript: string, isMerge = false): string {
  const modeLabel = mode.charAt(0).toUpperCase() + mode.slice(1);

  if (isMerge) {
    return `You are merging partial notes from a long ${modeLabel.toLowerCase()} recording into one final summary.

Combine overlapping points, deduplicate action items, and produce ONE cohesive result.

Return ONLY valid JSON:
{
  "title": "short descriptive title",
  "executiveSummary": "3-5 sentence overview",
  "topics": ["main theme 1", "main theme 2"],
  "keyPoints": ["5-10 specific, substantive bullet points"],
  "decisions": ["explicit decisions or agreements"],
  "actionItems": [
    {
      "text": "specific actionable task",
      "assignee": "person name or null",
      "dueDate": "YYYY-MM-DD or null",
      "priority": "low|medium|high"
    }
  ]
}

PARTIAL NOTES (JSON):
${transcript}`;
  }

  return `Analyze this ${modeLabel.toLowerCase()} transcript and return ONLY valid JSON:
{
  "title": "short descriptive title (max 80 chars)",
  "executiveSummary": "3-5 sentence overview capturing the main purpose and outcome",
  "topics": ["3-6 main themes or subject areas discussed"],
  "keyPoints": ["5-10 specific, substantive bullet points — not vague summaries"],
  "decisions": ["explicit decisions, agreements, or conclusions — empty array if none"],
  "actionItems": [
    {
      "text": "specific actionable task starting with a verb",
      "assignee": "person name or null",
      "dueDate": "YYYY-MM-DD or null",
      "priority": "low|medium|high"
    }
  ]
}

Quality rules:
- Extract EVERY task, todo, assignment, and follow-up
- Key points should be concrete (names, numbers, dates when present)
- Skip filler, small talk, and transcription noise
- If speakers are named, include names in relevant points
- Use empty arrays where nothing applies

TRANSCRIPT:
${transcript}`;
}

function buildPartialPrompt(transcript: string): string {
  return `Extract notes from this transcript segment. Return ONLY valid JSON:
{
  "topics": ["theme"],
  "keyPoints": ["specific point"],
  "decisions": ["decision if any"],
  "actionItems": [
    { "text": "task", "assignee": null, "dueDate": null, "priority": "medium" }
  ]
}

TRANSCRIPT SEGMENT:
${transcript}`;
}

function splitTranscript(text: string): string[] {
  if (text.length <= CHUNK_THRESHOLD) return [text];

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + CHUNK_SIZE, text.length);
    if (end < text.length) {
      const slice = text.slice(start, end);
      const breakAt = Math.max(slice.lastIndexOf('\n'), slice.lastIndexOf('. '));
      if (breakAt > CHUNK_SIZE * 0.5) {
        end = start + breakAt + 1;
      }
    }
    chunks.push(text.slice(start, end).trim());
    start = end;
  }

  return chunks.filter(Boolean);
}

function normalizePriority(value: unknown): 'low' | 'medium' | 'high' {
  if (value === 'low' || value === 'high') return value;
  return 'medium';
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(String).map((s) => s.trim()).filter(Boolean);
}

function normalizeActionItems(value: unknown): SummaryResponse['actionItems'] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const record = item as Record<string, unknown>;
      const text = String(record.text ?? '').trim();
      if (!text) return null;
      return {
        text,
        assignee: record.assignee ? String(record.assignee).trim() : null,
        dueDate: record.dueDate ? String(record.dueDate).trim() : null,
        priority: normalizePriority(record.priority),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export function normalizeSummary(raw: unknown): SummaryResponse {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const title = String(obj.title ?? 'Untitled Session').trim() || 'Untitled Session';

  return {
    title: title.slice(0, 120),
    executiveSummary: String(obj.executiveSummary ?? '').trim() || 'No summary generated.',
    topics: normalizeStringArray(obj.topics),
    keyPoints: normalizeStringArray(obj.keyPoints),
    decisions: normalizeStringArray(obj.decisions),
    actionItems: normalizeActionItems(obj.actionItems),
  };
}

function normalizePartial(raw: unknown): PartialSummaryResponse {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    topics: normalizeStringArray(obj.topics),
    keyPoints: normalizeStringArray(obj.keyPoints),
    decisions: normalizeStringArray(obj.decisions),
    actionItems: normalizeActionItems(obj.actionItems),
  };
}

function parseJsonContent<T>(content: string, normalize: (raw: unknown) => T): T {
  try {
    return normalize(JSON.parse(content));
  } catch {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse summary JSON from Ollama response.');
    }
    return normalize(JSON.parse(jsonMatch[0]));
  }
}

async function requestChat(
  ollamaUrl: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  useJsonFormat: boolean,
): Promise<Response> {
  return fetch(`${ollamaUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      stream: false,
      options: {
        temperature: 0.2,
        num_predict: 4096,
      },
      ...(useJsonFormat ? { format: 'json' } : {}),
    }),
    signal: AbortSignal.timeout(600_000),
  });
}

async function callOllama<T>(
  settings: Settings,
  systemPrompt: string,
  userPrompt: string,
  normalize: (raw: unknown) => T,
): Promise<T> {
  let response = await requestChat(
    settings.ollamaUrl,
    settings.llmModel,
    systemPrompt,
    userPrompt,
    true,
  );

  if (!response.ok && response.status === 404) {
    throw new Error(
      `Model "${settings.llmModel}" not found. Run: ollama pull ${settings.llmModel}`,
    );
  }

  if (!response.ok && response.status >= 400 && response.status < 500) {
    response = await requestChat(
      settings.ollamaUrl,
      settings.llmModel,
      systemPrompt,
      userPrompt,
      false,
    );
  }

  if (!response.ok) {
    const errorText = await response.text();
    if (response.status === 403) {
      throw new Error(ollama403Help());
    }
    throw new Error(
      `Summarization failed (${response.status}). Run: ollama pull ${settings.llmModel}. ${errorText}`,
    );
  }

  const data = (await response.json()) as { message?: { content?: string } };
  const content = data.message?.content;
  if (!content) {
    throw new Error('Summarization returned empty response.');
  }

  return parseJsonContent(content, normalize);
}

export async function checkOllamaConnection(
  ollamaUrl: string,
): Promise<{ connected: boolean; models: string[]; corsReady: boolean }> {
  try {
    const response = await fetch(`${ollamaUrl}/api/tags`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      return { connected: false, models: [], corsReady: false };
    }
    const data = (await response.json()) as { models?: Array<{ name: string }> };
    const models = (data.models ?? []).map((m) => m.name);

    let corsReady = false;
    try {
      const corsProbe = await fetch(`${ollamaUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: '__cors_probe__',
          messages: [{ role: 'user', content: 'x' }],
          stream: false,
        }),
        signal: AbortSignal.timeout(5000),
      });
      corsReady = corsProbe.status !== 403;
    } catch {
      corsReady = false;
    }

    return { connected: true, models, corsReady };
  } catch {
    return { connected: false, models: [], corsReady: false };
  }
}

export async function summarizeTranscript(
  transcript: string,
  settings: Settings,
  sessionMode: SessionMode = settings.sessionMode,
): Promise<SummaryResponse> {
  const trimmed = transcript.trim();
  if (!trimmed) {
    throw new Error('Transcript is empty — nothing to summarize.');
  }

  const systemPrompt = buildSystemPrompt(sessionMode);
  const chunks = splitTranscript(trimmed);

  if (chunks.length === 1) {
    const prompt = buildSummaryPrompt(sessionMode, chunks[0]);
    return callOllama(settings, systemPrompt, prompt, normalizeSummary);
  }

  const partials: PartialSummaryResponse[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const partial = await callOllama(
      settings,
      systemPrompt,
      buildPartialPrompt(chunks[i]),
      normalizePartial,
    );
    partials.push(partial);
  }

  const mergeInput = JSON.stringify(partials, null, 2);
  const mergePrompt = buildSummaryPrompt(sessionMode, mergeInput, true);
  return callOllama(settings, systemPrompt, mergePrompt, normalizeSummary);
}
