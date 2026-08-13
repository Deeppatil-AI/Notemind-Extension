export interface ActionItem {
  id: string;
  text: string;
  assignee?: string;
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
}

export interface Summary {
  executiveSummary: string;
  keyPoints: string[];
  decisions: string[];
  topics?: string[];
}

export type SessionMode = 'meeting' | 'lecture' | 'interview' | 'general';

export interface Session {
  id: string;
  title: string;
  createdAt: number;
  durationMs: number;
  source: 'tab' | 'mic';
  sessionMode: SessionMode;
  transcript: string;
  summary: Summary;
  actionItems: ActionItem[];
}

export interface Settings {
  ollamaUrl: string;
  transcriptionModel: string;
  llmModel: string;
  sessionMode: SessionMode;
}

export type ProcessingStage =
  | 'idle'
  | 'transcribing'
  | 'summarizing'
  | 'complete'
  | 'error';

export const SESSION_MODES: Array<{ id: SessionMode; label: string; description: string }> = [
  { id: 'meeting', label: 'Meeting', description: 'Decisions, owners, and follow-ups' },
  { id: 'lecture', label: 'Lecture', description: 'Concepts, definitions, and study notes' },
  { id: 'interview', label: 'Interview', description: 'Questions, answers, and highlights' },
  { id: 'general', label: 'General', description: 'Balanced notes for any audio' },
];

export const DEFAULT_SETTINGS: Settings = {
  ollamaUrl: 'http://127.0.0.1:11434',
  transcriptionModel: 'Xenova/whisper-base.en',
  llmModel: 'llama3.2',
  sessionMode: 'meeting',
};

export interface SummaryResponse {
  title: string;
  executiveSummary: string;
  keyPoints: string[];
  decisions: string[];
  topics?: string[];
  actionItems: Array<{
    text: string;
    assignee?: string | null;
    dueDate?: string | null;
    priority?: 'low' | 'medium' | 'high' | null;
  }>;
}

export interface PartialSummaryResponse {
  keyPoints: string[];
  decisions: string[];
  topics: string[];
  actionItems: SummaryResponse['actionItems'];
}
