export type KbTemplateKind = 'reference-only' | 'theory-practice' | 'asset-3tab' | 'exam-hub';

export type KbRefType =
  | 'law'
  | 'decree'
  | 'circular'
  | 'standard'
  | 'principle'
  | 'formula'
  | 'symbol';

export type KbEffectiveStatus = 'active' | 'amended' | 'expired';

export type KbValuationApproach = 'general' | 'market' | 'cost' | 'income';

export type KbExerciseType = 'mcq' | 'essay' | 'table-fill' | 'audit-spot';

export type KbAssetType = 'bds' | 'may-thiet-bi' | 'tsvh' | 'doanh-nghiep';

export type KbTableName =
  | 'topics'
  | 'references'
  | 'lessons'
  | 'exercises'
  | 'models'
  | 'user_progress'
  | 'exam_sessions';

export interface KbBaseRecord {
  id: string;
  domainId: string;
  isSeed: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface KbTopic extends KbBaseRecord {
  slug: string;
  parentSlug?: string | null;
  tabGroup: string; // e.g. 'law' | 'foundation' | 'assets' | 'practice'
  templateKind: KbTemplateKind;
  assetType?: KbAssetType | null;
  title: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  meta?: {
    badge?: string;
    defaultApproach?: KbValuationApproach;
    methods?: Array<{ slug: string; label: string; approach: KbValuationApproach }>;
  };
}

export interface KbReference extends KbBaseRecord {
  code: string; // Human-readable ref_id, e.g. "tt32-chi-phi", "ct-hao-mon-tuoi-doi"
  refType: KbRefType;
  docNumber: string; // e.g. "32/2024/TT-BTC", "Luật Giá 16/2023/QH15"
  effectiveStatus: KbEffectiveStatus;
  symbolNotation: string; // e.g. "PV", "FV", "PMT", "IO", "VO", "R_e"
  title: string;
  summaryMd: string; // Formula or quick summary callout shown at top of Quick Drawer
  contentMd: string; // Full Markdown + LaTeX + Image details
  relatedRefCodes: string[];
  tags: string[];
  sortOrder: number;
}

export interface KbLesson extends KbBaseRecord {
  topicSlug: string;
  approach: KbValuationApproach;
  methodTag: string;
  title: string;
  summaryMd: string;
  contentMd: string;
  refIds: string[];
  sortOrder: number;
}

export type KbMcqOptions = Record<string, string>; // { A: "...", B: "...", C: "...", D: "..." }

export interface KbExercise extends KbBaseRecord {
  topicSlug: string;
  type: KbExerciseType;
  approach: KbValuationApproach;
  methodTag: string;
  difficulty: 1 | 2 | 3;
  sourceLabel: string;
  questionMd: string;
  options: KbMcqOptions;
  correctAnswer: string; // e.g. "C" for MCQ
  solutionMd: string;
  refIds: string[];
  interactivePayload?: Record<string, unknown> | null;
  sortOrder: number;
}

export interface KbModel extends KbBaseRecord {
  topicSlug: string;
  assetType: string;
  modelKind: 'comparison-grid' | 'depreciation' | 'dcf' | 'wacc' | 'custom';
  title: string;
  schemaJson: Record<string, unknown>;
  savedScenariosJson: Array<Record<string, unknown>>;
}

export interface KbUserProgress {
  id: string;
  domainId: string;
  exerciseId: string;
  isWrong: boolean; // Auto-added on wrong MCQ, auto-cleared on right MCQ
  isMarked: boolean; // Manually pinned ("Đánh dấu cần ôn") for Essay & tricky MCQ
  attempts: number;
  wrongCount: number;
  lastAnswer: string;
  personalNote: string;
  lastPracticedAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface KbExamConfig {
  topicSlugs: string[];
  mcqCount: number;
  essayCount: number;
  durationMinutes: number;
  onlyMistakes?: boolean;
}

export interface KbExamAnswerDraft {
  mcqChoice?: string;
  essayNotes?: string;
  essaySelfEval?: 'mastered' | 'needs-review';
}

export interface KbExamResultSummary {
  totalMcq: number;
  correctMcq: number;
  wrongMcqIds: string[];
  totalEssay: number;
  markedEssayIds: string[];
  scorePct: number;
  elapsedSeconds: number;
}

export interface KbExamSession {
  id: string;
  domainId: string;
  title: string;
  status: 'in-progress' | 'submitted';
  configJson: KbExamConfig;
  questionIds: string[];
  answersJson: Record<string, KbExamAnswerDraft>;
  resultJson?: KbExamResultSummary | null;
  startedAt: string;
  endsAt: string;
  submittedAt?: string | null;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface SyncOutboxEntry {
  outboxId?: number;
  domainId: string;
  table: KbTableName;
  recordId: string;
  queuedAt: string;
}

export interface LocalMediaBlobRecord {
  mediaId: string; // Used in Markdown as local-media://<mediaId>
  domainId: string;
  mimeType: string;
  fileName: string;
  blob: Blob;
  remoteUrl?: string;
  createdAt: string;
}

export interface KbBacklinkSummary {
  lessons: Array<{ id: string; title: string; topicSlug: string }>;
  exercises: Array<{ id: string; type: KbExerciseType; topicSlug: string; preview: string }>;
}

export interface KbDomainSnapshot {
  version: 1;
  domainId: string;
  exportedAt: string;
  topics: KbTopic[];
  references: KbReference[];
  lessons: KbLesson[];
  exercises: KbExercise[];
  models: KbModel[];
  userProgress: KbUserProgress[];
  examSessions: KbExamSession[];
}
