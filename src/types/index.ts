export type PartOfSpeech = 'noun' | 'verb' | 'adj' | 'adv' | 'phrase' | 'idiom' | 'other' | '';

export interface Course {
  id: string;
  title: string;
  description: string;
  color: string;
  createdAt: string;
}

export type TopicStudyPriority = 'relaxed' | 'standard' | 'intensive' | 'exam';

export interface TopicSrsSchedule {
  enabled: boolean;
  priority: TopicStudyPriority;
  dailyNewLimit: number;
  dailyReviewLimit?: number;
  intervalMultiplier: number; // e.g., 0.75 (more frequent), 1.0 (standard SM-2), 1.25 (relaxed)
  maxIntervalDays?: number;
  studyDays: number[]; // Bangkok weekdays: 0=Mon .. 6=Sun
  startDate?: string; // YYYY-MM-DD (optional start date for rolling out topic in SRS)
  startTime?: string; // HH:mm (optional preferred time of day, e.g. "07:30")
  targetMasteryDate?: string; // YYYY-MM-DD (optional)
  pinnedDates?: string[]; // Specific YYYY-MM-DD dates user chose to study this topic
  skippedDates?: string[]; // Specific YYYY-MM-DD dates user deferred/skipped this topic
  updatedAt?: string;
}

export type StudyTaskPillar = 'flashcard' | 'thinking' | 'translation' | 'listening';
export type SchedulePlannerTab = 'overall' | 'topics-srs' | 'calendar';

export interface StudyPlanTask {
  id: string;
  title: string;
  pillar: StudyTaskPillar;
  date: string; // YYYY-MM-DD (Asia/Bangkok)
  startTime?: string; // HH:mm
  durationMin: number;
  targetId?: string; // topicId | thinkingSessionId | listeningVideoId | translationId
  subMode?: string; // ReviewSubMode | ListeningModeTab | 'sentence' | 'paragraph' | 'article'
  notes?: string;
  repeatDays?: number[]; // Optional recurring weekdays 0=Mon..6=Sun
  completedDates: string[]; // YYYY-MM-DD dates marked completed
  createdAt: string;
  updatedAt: string;
}

export type TopicCategory = 'core' | 'custom' | 'thinking-studio' | 'translation' | 'listening';
export type TopicGroupKey = 'review' | 'deliberate' | 'translation' | 'listening';

export interface Topic {
  id: string;
  courseId: string;
  title: string;
  description: string;
  category: TopicCategory;
  color: string;
  sourceSessionId?: string;
  srsSchedule?: TopicSrsSchedule;
  createdAt: string;
}

export interface VocabCard {
  id: string;
  topicId: string;
  word: string;
  phonetic: string;
  partOfSpeech: PartOfSpeech;
  definitionEn?: string;
  meaning: string;
  example: string;
  exampleTranslation: string;
  collocations: string[];
  synonyms?: string[];
  notes?: string;
  // SM-2 Spaced Repetition fields
  easeFactor: number;
  interval: number; // days
  repetitions: number;
  nextReviewAt: string;
  lastReviewedAt?: string;
  totalReviews: number;
  correctCount: number;
  createdAt: string;
}

export type SrsQuality = 1 | 3 | 4 | 5; // Again=1, Hard=3, Good=4, Easy=5

export interface DialogueLine {
  speaker: 'AI' | 'You';
  roleName: string;
  text: string;
  translation: string;
  tip?: string;
}

export interface ConversationScenario {
  id: string;
  topicId: string;
  title: string;
  context: string;
  lines: DialogueLine[];
}

export interface GrammarQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GrammarLesson {
  id: string;
  topicId: string;
  title: string;
  pattern: string;
  explanation: string;
  examples: { en: string; vi: string }[];
  questions: GrammarQuestion[];
}

export interface ReadingQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ReadingPassage {
  id: string;
  topicId: string;
  title: string;
  level: 'B1' | 'B2' | 'C1';
  paragraphs: string[];
  targetWords: string[];
  questions: ReadingQuestion[];
}

export type IeltsPart = 1 | 2 | 3;

export interface IeltsDialogueItem {
  id: string;
  part: IeltsPart;
  topicId: string;
  title: string;
  formatLabel: string;
  passage: string[];
  targetWords: string[];
  questions: ReadingQuestion[];
}

export interface CustomClozeItem {
  id: string;
  topicId: string;
  title: string;
  kind: 'paragraph' | 'dialogue';
  templateText: string;
  createdAt: string;
}

export interface DictationItem {
  id: string;
  topicId: string;
  sentence: string;
  hintVi: string;
  focusWord: string;
}

export type ThinkingSourceType = 'podcast' | 'article' | 'video';
export type ThinkingSessionStatus = 'in-progress' | 'completed' | 'archived';

export type AnnotationStyle = 'highlight' | 'underline' | 'both';
export type AnnotationColor = 'amber' | 'teal' | 'blue' | 'rose';

export interface TextAnnotation {
  id: string;
  text: string;
  style: AnnotationStyle;
  color?: AnnotationColor;
  createdAt: string;
}

export interface ThinkingSession {
  id: string;
  title: string;
  sourceType: ThinkingSourceType;
  sourceUrl: string;
  contentText: string;
  linkedTopicId: string;
  status?: ThinkingSessionStatus;
  annotations?: TextAnnotation[];
  speakTranscript: string;
  speakDurationSec: number;
  rewriteText: string;
  aiFeedback?: string;
  selfCheckCompleted: {
    usedNewVocab: boolean;
    spokeOutLoud: boolean;
    checkedGrammar: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export type PracticeMode =
  | 'flashcard'
  | 'learn'
  | 'speaking'
  | 'conversation'
  | 'grammar'
  | 'reading'
  | 'game'
  | 'dictation'
  | 'translation'
  | 'thinking'
  | 'listening';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type ListeningModeTab = 'dictation' | 'shadowing' | 'quiz' | 'subtitles';

export interface ListeningSubtitleLine {
  id: string;
  text: string;
  translationVi: string;
  ipa?: string;
  startSec?: number;
  endSec?: number;
  properNouns?: string[];
}

export interface ListeningQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ListeningVocabSuggestion {
  word: string;
  phonetic?: string;
  partOfSpeech?: PartOfSpeech;
  meaning: string;
  example?: string;
}

export interface ListeningVideoItem {
  id: string;
  titleEn: string;
  titleVi: string;
  channel: string;
  category: string;
  level: CefrLevel;
  durationLabel: string;
  durationSec: number;
  youtubeId?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  lines: ListeningSubtitleLine[];
  vocabSuggestions: ListeningVocabSuggestion[];
  quizQuestions?: ListeningQuizQuestion[];
  isCustom?: boolean;
  createdAt: string;
}

export type ListeningLessonStatus = 'in-progress' | 'completed' | 'archived';

export interface ListeningProgressRecord {
  videoId: string;
  dictatedLineIds: string[];
  shadowedLineIds: string[];
  quizScorePct?: number;
  status?: ListeningLessonStatus;
  updatedAt: string;
}

export interface TranslationSentenceItem {
  id: string;
  topicName: string;
  level: 'A2' | 'B1' | 'B2' | 'C1';
  vi: string;
  en: string;
  keywords: string[];
}

export interface TranslationParagraphItem {
  id: string;
  topicName: string;
  level: 'A2' | 'B1' | 'B2' | 'C1';
  titleEn: string;
  titleVi: string;
  enText: string;
  viSample: string;
  wordCount: number;
  isCustom?: boolean;
  createdAt: string;
}

export interface BilingualArticleItem {
  id: string;
  sourceName: string;
  badgeLabel: string;
  category: string;
  titleEn: string;
  titleVi: string;
  sourceUrl?: string;
  paragraphs: { en: string; vi: string }[];
  isCustom?: boolean;
  createdAt: string;
}

export interface MistakeDetail {
  target: string;
  attempt: string;
  reason?: string;
  cardId?: string;
  topicId?: string;
}

export interface PracticeLog {
  id: string;
  date: string; // YYYY-MM-DD (Asia/Bangkok)
  mode: PracticeMode;
  courseId?: string;
  topicId?: string;
  cardId?: string;
  quality?: SrsQuality;
  wasNew?: boolean;
  isCorrect?: boolean;
  score?: number;
  durationSec?: number;
  itemsCount: number;
  mistake?: MistakeDetail;
  createdAt: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  ttsRate: number;
  ttsLang: 'en-US' | 'en-GB';
  dailyNewLimit: number;
  geminiApiKey: string;
  customSupabaseUrl: string;
  customSupabaseAnonKey: string;
  personalName?: string;
}

export interface AppDataState {
  courses: Course[];
  topics: Topic[];
  cards: VocabCard[];
  conversations: ConversationScenario[];
  grammarLessons: GrammarLesson[];
  readingPassages: ReadingPassage[];
  ieltsDialogues: IeltsDialogueItem[];
  customClozeItems: CustomClozeItem[];
  dictationItems: DictationItem[];
  translationSentences: TranslationSentenceItem[];
  translationParagraphs: TranslationParagraphItem[];
  completedTranslationIds: string[];
  bilingualArticles: BilingualArticleItem[];
  thinkingSessions: ThinkingSession[];
  listeningVideos: ListeningVideoItem[];
  listeningProgress: Record<string, ListeningProgressRecord>;
  studyTasks: StudyPlanTask[];
  practiceLogs: PracticeLog[];
  settings: UserSettings;
  updatedAt: string;
}

export type MainTab = 'dashboard' | 'flashcards' | 'practice' | 'listening' | 'library' | 'settings';
export type PracticeMainTab = 'translation' | 'thinking';
export type ReviewSubMode =
  | 'flashcard'
  | 'combined'
  | 'speaking'
  | 'ielts-dialogue'
  | 'grammar'
  | 'reading-cloze'
  | 'test'
  | 'dictation'
  | 'schedule';

export type PracticeSubTab =
  | 'learn'
  | 'speaking'
  | 'conversation'
  | 'grammar'
  | 'reading'
  | 'game'
  | 'dictation';
