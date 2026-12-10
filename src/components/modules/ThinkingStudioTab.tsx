import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Brain,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Headphones,
  Highlighter,
  Keyboard,
  Layers,
  Mic,
  Pause,
  Pencil,
  PenLine,
  Play,
  Plus,
  Repeat,
  Save,
  Search,
  Sparkles,
  Square,
  Trash2,
  Underline,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { evaluateDeliberatePractice } from '../../lib/gemini';
import { getCardPrimaryMeaning } from '../../lib/srs';
import {
  isSpeechRecognitionSupported,
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  splitTextIntoSpeechChunks,
  startSpeechRecognition,
  stopSpeaking,
} from '../../lib/speech';
import { cleanSelectedSnippet, extractSentenceAndParagraph } from '../../lib/textContext';
import { splitListField } from '../../lib/vocabImport';
import {
  AnnotationColor,
  AnnotationStyle,
  PartOfSpeech,
  TextAnnotation,
  ThinkingSessionStatus,
  ThinkingSourceType,
  Topic,
} from '../../types';
import { TopicSrsScheduleModal } from '../common/TopicSrsScheduleModal';
import { FocusExpandBox } from '../common/FocusExpandBox';

type ThinkingStepTab = 'input-vocab' | 'speak' | 'rewrite';
type ThinkingViewMode = 'list' | 'workspace';
type ReaderInteractionMode = 'select' | 'quick-highlight' | 'quick-underline' | 'quick-note';
type ExampleContextScope = 'sentence' | 'paragraph';

const SESSION_STATUS_META: Record<
  ThinkingSessionStatus,
  { label: string; pillClass: string }
> = {
  'in-progress': { label: 'Chưa xong', pillClass: 'pill-amber' },
  completed: { label: 'Đã hoàn thành', pillClass: 'pill-teal' },
  archived: { label: 'Chờ lưu trữ', pillClass: 'pill-soft' },
};

interface SelectionContextHint {
  text: string;
  paragraphIndex?: number;
  charOffset?: number;
}

interface StagedVocabNote {
  id: string;
  word: string;
  partOfSpeech: PartOfSpeech;
  meaning: string;
  definitionEn: string;
  example: string;
  sourceSentence: string;
  sourceParagraph: string;
  exampleScope: ExampleContextScope;
  collocations: string;
  synonyms: string;
  targetTopicId: string;
  expanded?: boolean;
}

const STAGED_NOTES_STORAGE_KEY = 'fluentforge_thinking_staged_notes_v1';

function loadStagedNotesDraft(): Record<string, StagedVocabNote[]> {
  try {
    const raw = localStorage.getItem(STAGED_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const match = url.match(p);
    if (match?.[1]) return match[1];
  }
  return null;
}

const CURATED_INPUT_IDEAS = [
  { label: 'BBC 6 Minute English (Podcast)', url: 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english' },
  { label: 'TED-Ed (Video ngắn có phụ đề)', url: 'https://www.youtube.com/@TEDEd' },
  { label: 'NPR Short Wave (Podcast)', url: 'https://www.npr.org/podcasts/510351/short-wave' },
  { label: 'Breaking News English (Bài báo)', url: 'https://breakingnewsenglish.com/' },
];

const ANNOTATION_COLORS: { id: AnnotationColor; label: string }[] = [
  { id: 'amber', label: 'Vàng' },
  { id: 'teal', label: 'Xanh ngọc' },
  { id: 'blue', label: 'Xanh dương' },
  { id: 'rose', label: 'Hồng' },
];

export const ThinkingStudioTab: React.FC = () => {
  const {
    state,
    addTopic,
    createThinkingSession,
    updateThinkingSession,
    deleteThinkingSession,
    addCardsBulk,
    openTopicReview,
    openLibraryEditor,
    openReviewSchedule,
    practiceDeepLink,
    clearPracticeDeepLink,
    logPractice,
  } = useApp();

  const [viewMode, setViewMode] = useState<ThinkingViewMode>('list');
  const [statusFilter, setStatusFilter] = useState<'all' | ThinkingSessionStatus>('all');
  const [listSearchQuery, setListSearchQuery] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    state.thinkingSessions[0]?.id ?? ''
  );
  const [stepTab, setStepTab] = useState<ThinkingStepTab>('input-vocab');
  const [showNewForm, setShowNewForm] = useState(false);

  useEffect(() => {
    if (!practiceDeepLink?.thinkingSessionId) return;
    if (state.thinkingSessions.some((s) => s.id === practiceDeepLink.thinkingSessionId)) {
      setSelectedSessionId(practiceDeepLink.thinkingSessionId);
      setViewMode('workspace');
    }
    clearPracticeDeepLink();
  }, [practiceDeepLink, state.thinkingSessions, clearPracticeDeepLink]);

  // New session form
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<ThinkingSourceType>('article');
  const [newUrl, setNewUrl] = useState('');
  const [newContent, setNewContent] = useState('');
  const [localMediaUrl, setLocalMediaUrl] = useState<string | null>(null);
  const [localMediaType, setLocalMediaType] = useState<'audio' | 'video' | null>(null);

  // Step 1 Reader & Annotation state
  const [isEditingText, setIsEditingText] = useState(false);
  const [readerMode, setReaderMode] = useState<ReaderInteractionMode>('select');
  const [activeColor, setActiveColor] = useState<AnnotationColor>('amber');
  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [selectionHint, setSelectionHint] = useState<SelectionContextHint | null>(null);
  const [focusedAnnotationId, setFocusedAnnotationId] = useState<string | null>(null);

  // Step 1 TTS & Media Audio Controller state
  const [ttsStatus, setTtsStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [ttsRate, setTtsRate] = useState<number>(state.settings.ttsRate || 1);
  const [ttsVolume, setTtsVolume] = useState<number>(1);
  const [isTtsMuted, setIsTtsMuted] = useState(false);
  const [isTtsLoop, setIsTtsLoop] = useState(false);
  const [ttsChunkProgress, setTtsChunkProgress] = useState<{ index: number; total: number }>({
    index: 0,
    total: 0,
  });

  // Uploaded / direct media element controls
  const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);
  const [isMediaLoop, setIsMediaLoop] = useState(false);
  const [mediaRate, setMediaRate] = useState(1);
  const [mediaVolume, setMediaVolume] = useState(1);

  // Note new vocab staged batch (Step 2)
  const [stagedNotesBySession, setStagedNotesBySession] = useState<
    Record<string, StagedVocabNote[]>
  >(() => loadStagedNotesDraft());
  const [defaultExampleScope, setDefaultExampleScope] = useState<ExampleContextScope>('sentence');
  const [batchTargetTopicId, setBatchTargetTopicId] = useState<string>('');
  const [showManualNoteForm, setShowManualNoteForm] = useState(false);
  const [showQuickTopicInput, setShowQuickTopicInput] = useState(false);
  const [quickTopicTitle, setQuickTopicTitle] = useState('');
  const [noteFeedback, setNoteFeedback] = useState<string>('');
  const [lastSavedTopicId, setLastSavedTopicId] = useState<string>('');
  const [noteWord, setNoteWord] = useState('');
  const [notePos, setNotePos] = useState<PartOfSpeech>('');
  const [noteDefinitionEn, setNoteDefinitionEn] = useState('');
  const [noteMeaning, setNoteMeaning] = useState('');
  const [noteExample, setNoteExample] = useState('');
  const [noteCollocations, setNoteCollocations] = useState('');
  const [noteSynonyms, setNoteSynonyms] = useState('');
  const [scheduleTopic, setScheduleTopic] = useState<Topic | null>(null);

  // Speak out loud state (Step 3A)
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState('');

  // AI evaluation state (Step 3B)
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [aiError, setAiError] = useState('');

  const stopRecRef = useRef<(() => void) | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Refs for reliable chunked TTS playback + loop
  const ttsActiveRef = useRef(false);
  const ttsChunksRef = useRef<string[]>([]);
  const ttsIndexRef = useRef(0);
  const ttsRateRef = useRef(ttsRate);
  const ttsVolumeRef = useRef(ttsVolume);
  const ttsMutedRef = useRef(isTtsMuted);
  const ttsLoopRef = useRef(isTtsLoop);
  const ttsLangRef = useRef(state.settings.ttsLang);

  ttsRateRef.current = ttsRate;
  ttsVolumeRef.current = ttsVolume;
  ttsMutedRef.current = isTtsMuted;
  ttsLoopRef.current = isTtsLoop;
  ttsLangRef.current = state.settings.ttsLang;

  const activeSession = useMemo(
    () =>
      state.thinkingSessions.find((s) => s.id === selectedSessionId) ??
      state.thinkingSessions[0] ??
      null,
    [state.thinkingSessions, selectedSessionId]
  );

  const linkedCards = useMemo(() => {
    if (!activeSession) return [];
    return state.cards.filter((c) => c.topicId === activeSession.linkedTopicId);
  }, [state.cards, activeSession]);

  const linkedTopic = useMemo(() => {
    if (!activeSession) return null;
    return state.topics.find((t) => t.id === activeSession.linkedTopicId) ?? null;
  }, [state.topics, activeSession]);

  const usedNewWords = useMemo(() => {
    if (!activeSession) return [];
    const lowerRewrite = activeSession.rewriteText.toLowerCase();
    return linkedCards.filter((c) => lowerRewrite.includes(c.word.toLowerCase()));
  }, [activeSession, linkedCards]);

  const annotations = useMemo(
    () => activeSession?.annotations ?? [],
    [activeSession?.annotations]
  );

  const focusedAnnotation = useMemo(
    () => annotations.find((a) => a.id === focusedAnnotationId) ?? null,
    [annotations, focusedAnnotationId]
  );

  const stagedNotes = useMemo(
    () => (activeSession ? stagedNotesBySession[activeSession.id] ?? [] : []),
    [activeSession, stagedNotesBySession]
  );

  const resolvedBatchTopicId = useMemo(() => {
    if (batchTargetTopicId && state.topics.some((t) => t.id === batchTargetTopicId)) {
      return batchTargetTopicId;
    }
    return linkedTopic?.id ?? state.topics[0]?.id ?? '';
  }, [batchTargetTopicId, linkedTopic, state.topics]);

  // Persist staged notes draft in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STAGED_NOTES_STORAGE_KEY, JSON.stringify(stagedNotesBySession));
    } catch {
      // ignore quota errors
    }
  }, [stagedNotesBySession]);

  // Reset batch default topic when switching sessions
  useEffect(() => {
    if (activeSession) {
      setBatchTargetTopicId(activeSession.linkedTopicId);
      setNoteFeedback('');
    }
  }, [activeSession?.id, activeSession?.linkedTopicId]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      stopRecRef.current?.();
      ttsActiveRef.current = false;
      stopSpeaking();
    };
  }, []);

  // Sync media element playbackRate & volume
  useEffect(() => {
    if (mediaRef.current) {
      mediaRef.current.playbackRate = mediaRate;
      mediaRef.current.volume = mediaVolume;
      mediaRef.current.loop = isMediaLoop;
    }
  }, [mediaRate, mediaVolume, isMediaLoop, localMediaUrl]);

  // Stop TTS when switching sessions
  const handleStopTts = () => {
    ttsActiveRef.current = false;
    ttsIndexRef.current = 0;
    stopSpeaking();
    setTtsStatus('idle');
    setTtsChunkProgress((prev) => ({ ...prev, index: 0 }));
  };

  const playChunkAt = (idx: number) => {
    const chunks = ttsChunksRef.current;
    if (!ttsActiveRef.current || chunks.length === 0) {
      ttsActiveRef.current = false;
      setTtsStatus('idle');
      return;
    }
    if (idx >= chunks.length) {
      if (ttsLoopRef.current) {
        ttsIndexRef.current = 0;
        playChunkAt(0);
      } else {
        ttsActiveRef.current = false;
        ttsIndexRef.current = 0;
        setTtsStatus('idle');
        setTtsChunkProgress({ index: 0, total: chunks.length });
      }
      return;
    }

    ttsIndexRef.current = idx;
    setTtsChunkProgress({ index: idx + 1, total: chunks.length });

    speakText(chunks[idx], {
      lang: ttsLangRef.current,
      rate: ttsRateRef.current,
      volume: ttsMutedRef.current ? 0 : ttsVolumeRef.current,
      onEnd: () => {
        if (ttsActiveRef.current) {
          playChunkAt(idx + 1);
        }
      },
    });
  };

  const handleToggleTtsPlayPause = () => {
    if (!activeSession?.contentText.trim()) return;

    if (ttsStatus === 'playing') {
      pauseSpeaking();
      setTtsStatus('paused');
      return;
    }

    if (ttsStatus === 'paused') {
      resumeSpeaking();
      setTtsStatus('playing');
      return;
    }

    const chunks = splitTextIntoSpeechChunks(activeSession.contentText);
    if (chunks.length === 0) return;
    ttsChunksRef.current = chunks;
    ttsActiveRef.current = true;
    setTtsStatus('playing');
    playChunkAt(0);
  };

  const handleChangeTtsRate = (nextRate: number) => {
    setTtsRate(nextRate);
    ttsRateRef.current = nextRate;
    if (ttsStatus === 'playing' && ttsActiveRef.current) {
      stopSpeaking();
      playChunkAt(ttsIndexRef.current);
    }
  };

  const handleChangeTtsVolume = (nextVol: number) => {
    setTtsVolume(nextVol);
    ttsVolumeRef.current = nextVol;
    if (nextVol > 0 && isTtsMuted) {
      setIsTtsMuted(false);
      ttsMutedRef.current = false;
    }
    if (ttsStatus === 'playing' && ttsActiveRef.current) {
      stopSpeaking();
      playChunkAt(ttsIndexRef.current);
    }
  };

  const handleToggleTtsMute = () => {
    const nextMuted = !isTtsMuted;
    setIsTtsMuted(nextMuted);
    ttsMutedRef.current = nextMuted;
    if (ttsStatus === 'playing' && ttsActiveRef.current) {
      stopSpeaking();
      playChunkAt(ttsIndexRef.current);
    }
  };

  // Annotation helpers
  const upsertAnnotation = (rawText: string, style: AnnotationStyle, color: AnnotationColor = activeColor) => {
    if (!activeSession) return;
    const cleaned = rawText.trim().replace(/^[.,!?;:"'()]+|[.,!?;:"'()]+$/g, '');
    if (!cleaned) return;

    const existing = annotations.find(
      (a) => a.text.toLowerCase() === cleaned.toLowerCase()
    );
    let nextAnnotations: TextAnnotation[];
    if (existing) {
      // Toggle off if same style & color, otherwise update
      if (existing.style === style && (style === 'underline' || existing.color === color)) {
        nextAnnotations = annotations.filter((a) => a.id !== existing.id);
        if (focusedAnnotationId === existing.id) setFocusedAnnotationId(null);
      } else {
        nextAnnotations = annotations.map((a) =>
          a.id === existing.id ? { ...a, style, color } : a
        );
      }
    } else {
      const created: TextAnnotation = {
        id: `ann-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        text: cleaned,
        style,
        color,
        createdAt: new Date().toISOString(),
      };
      nextAnnotations = [created, ...annotations];
    }

    updateThinkingSession(activeSession.id, { annotations: nextAnnotations });
  };

  const removeAnnotation = (annId: string) => {
    if (!activeSession) return;
    updateThinkingSession(activeSession.id, {
      annotations: annotations.filter((a) => a.id !== annId),
    });
    if (focusedAnnotationId === annId) setFocusedAnnotationId(null);
  };

  const handleUploadLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('audio/')) {
      setLocalMediaUrl(URL.createObjectURL(file));
      setLocalMediaType('audio');
      setNewType('podcast');
      if (!newTitle) setNewTitle(file.name.replace(/\.[^.]+$/, ''));
    } else if (file.type.startsWith('video/')) {
      setLocalMediaUrl(URL.createObjectURL(file));
      setLocalMediaType('video');
      setNewType('video');
      if (!newTitle) setNewTitle(file.name.replace(/\.[^.]+$/, ''));
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        setNewContent(String(reader.result ?? ''));
        setNewType('article');
        if (!newTitle) setNewTitle(file.name.replace(/\.[^.]+$/, ''));
      };
      reader.readAsText(file);
    }
  };

  const handleUploadMediaIntoExisting = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSession) return;
    if (file.type.startsWith('audio/')) {
      setLocalMediaUrl(URL.createObjectURL(file));
      setLocalMediaType('audio');
    } else if (file.type.startsWith('video/')) {
      setLocalMediaUrl(URL.createObjectURL(file));
      setLocalMediaType('video');
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        updateThinkingSession(activeSession.id, { contentText: String(reader.result ?? '') });
      };
      reader.readAsText(file);
    }
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    handleStopTts();
    const created = createThinkingSession({
      title: newTitle,
      sourceType: newType,
      sourceUrl: newUrl,
      contentText: newContent,
    });
    setSelectedSessionId(created.id);
    setViewMode('workspace');
    setStepTab('input-vocab');
    setIsEditingText(false);
    setShowNewForm(false);
    setNewTitle('');
    setNewUrl('');
    setNewContent('');
  };

  const handleOpenSession = (sessionId: string) => {
    handleStopTts();
    setSelectedSessionId(sessionId);
    setViewMode('workspace');
    setStepTab('input-vocab');
    setRecordedBlobUrl(null);
    setLocalMediaUrl(null);
    setSelectedSnippet('');
    setSelectionHint(null);
    setFocusedAnnotationId(null);
  };

  const handleSetSessionStatus = (sessionId: string, nextStatus: ThinkingSessionStatus) => {
    const target = state.thinkingSessions.find((s) => s.id === sessionId);
    if (!target) return;
    const prevStatus: ThinkingSessionStatus = target.status ?? 'in-progress';
    updateThinkingSession(sessionId, { status: nextStatus });
    if (nextStatus === 'completed' && prevStatus !== 'completed') {
      logPractice('thinking', 1, target.linkedTopicId, 100);
    }
  };

  const ensureLinkedTopicId = useCallback((): string => {
    if (!activeSession) return '';
    if (linkedTopic) return linkedTopic.id;
    const recreated = addTopic({
      title: `Input: ${activeSession.title}`,
      description: `Từ vựng trích xuất từ ${activeSession.sourceType.toUpperCase()} — "${activeSession.title}"`,
      category: 'thinking-studio',
      color: '#d97706',
    });
    updateThinkingSession(activeSession.id, { linkedTopicId: recreated.id });
    return recreated.id;
  }, [activeSession, linkedTopic, addTopic, updateThinkingSession]);

  const stageWordNote = useCallback(
    (
      rawWord: string,
      options?: {
        paragraphIndex?: number;
        charOffset?: number;
        explicitExample?: string;
        meaning?: string;
        definitionEn?: string;
        partOfSpeech?: PartOfSpeech;
        collocations?: string;
        synonyms?: string;
        targetTopicId?: string;
      }
    ) => {
      if (!activeSession) return;
      const cleaned = cleanSelectedSnippet(rawWord);
      if (!cleaned) return;

      const { sentence, paragraph } = extractSentenceAndParagraph(
        activeSession.contentText,
        cleaned,
        {
          paragraphIndex: options?.paragraphIndex,
          charOffset: options?.charOffset,
        }
      );

      const fallbackExample = options?.explicitExample?.trim() ?? '';
      const resolvedSentence = sentence || fallbackExample;
      const resolvedParagraph = paragraph || fallbackExample || resolvedSentence;
      const chosenExample =
        fallbackExample ||
        (defaultExampleScope === 'paragraph' ? resolvedParagraph : resolvedSentence);

      const targetTopic = options?.targetTopicId || resolvedBatchTopicId || activeSession.linkedTopicId;

      setStagedNotesBySession((prev) => {
        const currentList = prev[activeSession.id] ?? [];
        const existingIdx = currentList.findIndex(
          (item) => item.word.toLowerCase() === cleaned.toLowerCase()
        );

        if (existingIdx >= 0) {
          const updatedList = currentList.map((item, idx) =>
            idx === existingIdx
              ? {
                  ...item,
                  example: chosenExample || item.example,
                  sourceSentence: resolvedSentence || item.sourceSentence,
                  sourceParagraph: resolvedParagraph || item.sourceParagraph,
                  exampleScope: defaultExampleScope,
                }
              : item
          );
          return { ...prev, [activeSession.id]: updatedList };
        }

        const newItem: StagedVocabNote = {
          id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          word: cleaned,
          partOfSpeech: options?.partOfSpeech ?? '',
          meaning: options?.meaning?.trim() ?? '',
          definitionEn: options?.definitionEn?.trim() ?? '',
          example: chosenExample,
          sourceSentence: resolvedSentence,
          sourceParagraph: resolvedParagraph,
          exampleScope: defaultExampleScope,
          collocations: options?.collocations ?? '',
          synonyms: options?.synonyms ?? '',
          targetTopicId: targetTopic,
          expanded: false,
        };
        return { ...prev, [activeSession.id]: [newItem, ...currentList] };
      });

      setNoteFeedback(`Đã thêm “${cleaned}” + câu/đoạn ví dụ vào danh sách chờ lưu.`);
    },
    [activeSession, defaultExampleScope, resolvedBatchTopicId]
  );

  const stageAllAnnotations = useCallback(() => {
    if (!activeSession || annotations.length === 0) return;
    let added = 0;
    const existingSet = new Set(stagedNotes.map((n) => n.word.toLowerCase()));
    const newItems: StagedVocabNote[] = [];

    for (const ann of annotations) {
      const cleaned = cleanSelectedSnippet(ann.text);
      if (!cleaned || existingSet.has(cleaned.toLowerCase())) continue;
      existingSet.add(cleaned.toLowerCase());
      const { sentence, paragraph } = extractSentenceAndParagraph(
        activeSession.contentText,
        cleaned
      );
      newItems.push({
        id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}-${added}`,
        word: cleaned,
        partOfSpeech: '',
        meaning: '',
        definitionEn: '',
        example: defaultExampleScope === 'paragraph' ? paragraph : sentence,
        sourceSentence: sentence,
        sourceParagraph: paragraph,
        exampleScope: defaultExampleScope,
        collocations: '',
        synonyms: '',
        targetTopicId: resolvedBatchTopicId || activeSession.linkedTopicId,
        expanded: false,
      });
      added += 1;
    }

    if (newItems.length > 0) {
      setStagedNotesBySession((prev) => ({
        ...prev,
        [activeSession.id]: [...newItems, ...(prev[activeSession.id] ?? [])],
      }));
      setNoteFeedback(`Đã đưa ${newItems.length} từ đã đánh dấu kèm câu ví dụ vào danh sách chờ lưu.`);
    } else {
      setNoteFeedback('Tất cả từ đã đánh dấu đều đã có trong danh sách chờ.');
    }
  }, [activeSession, annotations, stagedNotes, defaultExampleScope, resolvedBatchTopicId]);

  const updateStagedNote = (noteId: string, patch: Partial<StagedVocabNote>) => {
    if (!activeSession) return;
    setStagedNotesBySession((prev) => ({
      ...prev,
      [activeSession.id]: (prev[activeSession.id] ?? []).map((item) =>
        item.id === noteId ? { ...item, ...patch } : item
      ),
    }));
  };

  const removeStagedNote = (noteId: string) => {
    if (!activeSession) return;
    setStagedNotesBySession((prev) => ({
      ...prev,
      [activeSession.id]: (prev[activeSession.id] ?? []).filter((item) => item.id !== noteId),
    }));
  };

  const applyBatchTopicToAllStaged = (nextTopicId: string) => {
    setBatchTargetTopicId(nextTopicId);
    if (!activeSession) return;
    setStagedNotesBySession((prev) => ({
      ...prev,
      [activeSession.id]: (prev[activeSession.id] ?? []).map((item) => ({
        ...item,
        targetTopicId: nextTopicId,
      })),
    }));
  };

  const handleSaveStagedNotes = useCallback(() => {
    if (!activeSession || stagedNotes.length === 0) return;

    const grouped = new Map<string, StagedVocabNote[]>();
    let fallbackTopicId = '';

    for (const note of stagedNotes) {
      if (!note.word.trim()) continue;
      let targetId = note.targetTopicId;
      if (!targetId || !state.topics.some((t) => t.id === targetId)) {
        if (!fallbackTopicId) {
          fallbackTopicId = ensureLinkedTopicId();
        }
        targetId = fallbackTopicId;
      }
      const list = grouped.get(targetId) ?? [];
      list.push(note);
      grouped.set(targetId, list);
    }

    if (grouped.size === 0) return;

    let totalSaved = 0;
    const savedTopicNames: string[] = [];
    let firstSavedTopicId = '';

    for (const [topicId, items] of grouped.entries()) {
      if (!firstSavedTopicId) firstSavedTopicId = topicId;
      const created = addCardsBulk(
        topicId,
        items.map((n) => ({
          word: n.word,
          partOfSpeech: n.partOfSpeech,
          definitionEn: n.definitionEn,
          meaning: n.meaning,
          example: n.example,
          collocations: splitListField(n.collocations),
          synonyms: splitListField(n.synonyms),
        }))
      );
      totalSaved += created.length;
      const tTitle =
        state.topics.find((t) => t.id === topicId)?.title ?? `Input: ${activeSession.title}`;
      savedTopicNames.push(`${tTitle} (${created.length})`);
    }

    setStagedNotesBySession((prev) => ({
      ...prev,
      [activeSession.id]: [],
    }));
    setLastSavedTopicId(firstSavedTopicId);
    setNoteFeedback(`Đã lưu ${totalSaved} thẻ vào: ${savedTopicNames.join(', ')}.`);
  }, [activeSession, stagedNotes, state.topics, ensureLinkedTopicId, addCardsBulk]);

  const handleCreateQuickTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTopicTitle.trim()) return;
    const created = addTopic({
      title: quickTopicTitle.trim(),
      description: activeSession
        ? `Từ vựng note từ "${activeSession.title}"`
        : 'Topic tạo nhanh từ Luyện tư duy',
      category: 'thinking-studio',
    });
    setQuickTopicTitle('');
    setShowQuickTopicInput(false);
    applyBatchTopicToAllStaged(created.id);
    setNoteFeedback(`Đã tạo Topic "${created.title}" và chọn làm đích lưu.`);
  };

  const handleCaptureWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !noteWord.trim()) return;
    stageWordNote(noteWord, {
      explicitExample: noteExample,
      meaning: noteMeaning,
      definitionEn: noteDefinitionEn,
      partOfSpeech: notePos,
      collocations: noteCollocations,
      synonyms: noteSynonyms,
    });
    setNoteWord('');
    setNoteDefinitionEn('');
    setNoteMeaning('');
    setNoteExample('');
    setNoteCollocations('');
    setNoteSynonyms('');
    setShowManualNoteForm(false);
  };

  const handleReaderMouseUp = () => {
    const sel = window.getSelection();
    const selected = sel?.toString().trim() ?? '';
    const cleaned = cleanSelectedSnippet(selected);
    if (!cleaned || cleaned.split(/\s+/).length > 10) return;

    let paragraphIndex: number | undefined;
    let charOffset: number | undefined;

    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      let node: Node | null = range.startContainer;
      while (node && node.nodeType !== Node.ELEMENT_NODE) {
        node = node.parentNode;
      }
      const paraEl = (node as HTMLElement | null)?.closest('[data-para-index]') as HTMLElement | null;
      if (paraEl && paraEl.dataset.paraIndex !== undefined) {
        paragraphIndex = Number(paraEl.dataset.paraIndex);
        try {
          const preRange = document.createRange();
          preRange.selectNodeContents(paraEl);
          preRange.setEnd(range.startContainer, range.startOffset);
          charOffset = preRange.toString().length;
        } catch {
          // ignore range edge cases
        }
      }
    }

    setSelectedSnippet(cleaned);
    setSelectionHint({ text: cleaned, paragraphIndex, charOffset });
    setFocusedAnnotationId(null);
    if (cleaned.split(/\s+/).length <= 5) {
      setNoteWord(cleaned);
    }
  };

  // Keyboard shortcuts for Step 1 & 2 (1-4 modes, N note, H highlight, U underline, S speak, Ctrl+Enter save batch, Esc clear)
  useEffect(() => {
    if (stepTab !== 'input-vocab' || !activeSession || showNewForm || scheduleTopic) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (stagedNotes.length > 0) {
          e.preventDefault();
          handleSaveStagedNotes();
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.key === '1') {
        e.preventDefault();
        setReaderMode('select');
        return;
      }
      if (e.key === '2') {
        e.preventDefault();
        setReaderMode('quick-highlight');
        return;
      }
      if (e.key === '3') {
        e.preventDefault();
        setReaderMode('quick-underline');
        return;
      }
      if (e.key === '4') {
        e.preventDefault();
        setReaderMode('quick-note');
        return;
      }
      if (e.key === 'Escape') {
        setSelectedSnippet('');
        setSelectionHint(null);
        setFocusedAnnotationId(null);
        return;
      }

      const activeText = selectedSnippet || focusedAnnotation?.text || '';
      if (!activeText) return;

      const lowerKey = e.key.toLowerCase();
      if (lowerKey === 'n') {
        e.preventDefault();
        stageWordNote(
          activeText,
          selectionHint?.text === activeText
            ? {
                paragraphIndex: selectionHint.paragraphIndex,
                charOffset: selectionHint.charOffset,
              }
            : undefined
        );
      } else if (lowerKey === 'h') {
        e.preventDefault();
        upsertAnnotation(activeText, 'highlight', activeColor);
      } else if (lowerKey === 'u') {
        e.preventDefault();
        upsertAnnotation(activeText, 'underline', activeColor);
      } else if (lowerKey === 's') {
        e.preventDefault();
        speakText(activeText, {
          lang: state.settings.ttsLang,
          rate: ttsRate,
          volume: isTtsMuted ? 0 : ttsVolume,
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    stepTab,
    activeSession,
    showNewForm,
    scheduleTopic,
    stagedNotes.length,
    selectedSnippet,
    selectionHint,
    focusedAnnotation,
    activeColor,
    state.settings.ttsLang,
    ttsRate,
    isTtsMuted,
    ttsVolume,
    handleSaveStagedNotes,
    stageWordNote,
  ]);

  const startSpeakOutLoud = async () => {
    if (!activeSession) return;
    setSpeechError('');
    setRecordedBlobUrl(null);
    setElapsedSec(0);
    setIsRecording(true);

    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          setRecordedBlobUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      }
    } catch {
      // Optional audio recording
    }

    if (isSpeechRecognitionSupported()) {
      const existing = activeSession.speakTranscript;
      stopRecRef.current = startSpeechRecognition({
        lang: state.settings.ttsLang,
        continuous: true,
        onResult: (text) => {
          const combined = existing ? `${existing} ${text}` : text;
          updateThinkingSession(activeSession.id, { speakTranscript: combined });
        },
        onError: (msg) => setSpeechError(msg),
      });
    } else {
      setSpeechError('Trình duyệt không hỗ trợ Speech-to-Text; bạn vẫn có thể ghi âm và gõ tóm tắt bên dưới.');
    }
  };

  const stopSpeakOutLoud = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopRecRef.current?.();
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (activeSession) {
      updateThinkingSession(activeSession.id, {
        speakDurationSec: activeSession.speakDurationSec + elapsedSec,
        selfCheckCompleted: {
          ...activeSession.selfCheckCompleted,
          spokeOutLoud: true,
        },
      });
      logPractice('thinking', 1, activeSession.linkedTopicId);
    }
  };

  const handleAiFeedback = async () => {
    if (!activeSession) return;
    setAiError('');
    if (!state.settings.geminiApiKey.trim()) {
      setAiError('Chưa có Gemini API Key. Hãy thêm Key trong tab Cài đặt hoặc dùng bảng Tự kiểm tra bên dưới.');
      return;
    }
    setIsEvaluating(true);
    try {
      const feedback = await evaluateDeliberatePractice({
        apiKey: state.settings.geminiApiKey,
        sourceTitle: activeSession.title,
        sourceExcerpt: activeSession.contentText || activeSession.sourceUrl,
        targetWords: linkedCards.map((c) => c.word),
        speakTranscript: activeSession.speakTranscript,
        rewriteText: activeSession.rewriteText,
      });
      updateThinkingSession(activeSession.id, { aiFeedback: feedback });
      logPractice('thinking', 1, activeSession.linkedTopicId, 100);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi gọi Gemini API');
    } finally {
      setIsEvaluating(false);
    }
  };

  const renderAnnotatedArticle = (contentText: string) => {
    if (!contentText.trim()) {
      return (
        <p className="muted-text">
          Chưa có nội dung bài viết/transcript. Nhấn <strong>Chỉnh sửa văn bản</strong> để dán bài vào.
        </p>
      );
    }

    const annMap = new Map<string, TextAnnotation>();
    for (const ann of annotations) {
      annMap.set(ann.text.toLowerCase(), ann);
    }
    const cardWordSet = new Set(linkedCards.map((c) => c.word.toLowerCase()));
    const stagedWordSet = new Set(stagedNotes.map((n) => n.word.toLowerCase()));

    const phrases = Array.from(
      new Set([
        ...annotations.map((a) => a.text),
        ...stagedNotes.map((n) => n.word),
        ...linkedCards.map((c) => c.word),
      ])
    )
      .filter((p) => p.trim().length > 0)
      .sort((a, b) => b.length - a.length);

    const phraseRegex =
      phrases.length > 0
        ? new RegExp(
            `(${phrases
              .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
              .join('|')})`,
            'gi'
          )
        : null;

    const handleWordTokenAction = (cleanedWord: string, pIdx: number, charOffset: number) => {
      if (readerMode === 'quick-highlight') {
        upsertAnnotation(cleanedWord, 'highlight', activeColor);
      } else if (readerMode === 'quick-underline') {
        upsertAnnotation(cleanedWord, 'underline', activeColor);
      } else if (readerMode === 'quick-note') {
        stageWordNote(cleanedWord, { paragraphIndex: pIdx, charOffset });
      }
    };

    const renderPlainSegment = (
      seg: string,
      baseKey: string,
      pIdx: number,
      baseOffset: number
    ) => {
      if (readerMode === 'select') return <React.Fragment key={baseKey}>{seg}</React.Fragment>;
      const tokens = seg.split(/(\s+)/);
      let runningOffset = baseOffset;
      return (
        <React.Fragment key={baseKey}>
          {tokens.map((tok, tIdx) => {
            const tokOffset = runningOffset;
            runningOffset += tok.length;
            if (!tok || /^\s+$/.test(tok)) return <React.Fragment key={tIdx}>{tok}</React.Fragment>;
            const cleaned = cleanSelectedSnippet(tok);
            if (!cleaned) return <React.Fragment key={tIdx}>{tok}</React.Fragment>;
            return (
              <span
                key={tIdx}
                role="button"
                tabIndex={0}
                className={`reader-clickable-word ${
                  readerMode === 'quick-note' ? 'is-note-mode' : ''
                }`}
                onClick={() => handleWordTokenAction(cleaned, pIdx, tokOffset)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleWordTokenAction(cleaned, pIdx, tokOffset);
                  }
                }}
              >
                {tok}
              </span>
            );
          })}
        </React.Fragment>
      );
    };

    const paragraphs = contentText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    return paragraphs.map((para, pIdx) => {
      if (!phraseRegex) {
        return (
          <p key={pIdx} data-para-index={pIdx}>
            {renderPlainSegment(para, `p-${pIdx}`, pIdx, 0)}
          </p>
        );
      }

      const parts = para.split(phraseRegex);
      let runningOffset = 0;

      return (
        <p key={pIdx} data-para-index={pIdx}>
          {parts.map((part, idx) => {
            const partOffset = runningOffset;
            runningOffset += part.length;
            if (!part) return null;

            const lower = part.toLowerCase();
            const ann = annMap.get(lower);
            const isStagedNote = stagedWordSet.has(lower);
            const isSavedCard = cardWordSet.has(lower);

            if (!ann && !isStagedNote && !isSavedCard) {
              return renderPlainSegment(part, `seg-${pIdx}-${idx}`, pIdx, partOffset);
            }

            const classes = ['reader-mark'];
            if (ann) {
              if (ann.style === 'highlight' || ann.style === 'both') {
                classes.push(`mark-hl-${ann.color ?? 'amber'}`);
              }
              if (ann.style === 'underline' || ann.style === 'both') {
                classes.push('mark-underline');
              }
            }
            if (isStagedNote) {
              classes.push('mark-staged-note');
            } else if (isSavedCard && !ann) {
              classes.push('mark-saved-vocab');
            }

            return (
              <span
                key={`m-${pIdx}-${idx}`}
                role="button"
                tabIndex={0}
                className={classes.join(' ')}
                title={
                  isStagedNote
                    ? 'Đã thêm vào danh sách note chờ lưu'
                    : ann
                      ? 'Nhấn để chỉnh/xóa đánh dấu, note từ hoặc nghe phát âm'
                      : 'Từ đã lưu vào Topic (Nhấn để chọn hoặc note lại)'
                }
                onClick={() => {
                  if (readerMode === 'quick-highlight') {
                    upsertAnnotation(part, 'highlight', activeColor);
                    return;
                  }
                  if (readerMode === 'quick-underline') {
                    upsertAnnotation(part, 'underline', activeColor);
                    return;
                  }
                  if (readerMode === 'quick-note') {
                    stageWordNote(part, { paragraphIndex: pIdx, charOffset: partOffset });
                    return;
                  }
                  setNoteWord(part);
                  setSelectedSnippet(part);
                  setSelectionHint({ text: part, paragraphIndex: pIdx, charOffset: partOffset });
                  if (ann) {
                    setFocusedAnnotationId(ann.id);
                  } else {
                    setFocusedAnnotationId(null);
                  }
                }}
              >
                {part}
              </span>
            );
          })}
        </p>
      );
    });
  };

  const youtubeId = activeSession ? extractYouTubeId(activeSession.sourceUrl) : null;
  const isDirectAudioUrl = Boolean(
    activeSession?.sourceUrl && /\.(mp3|wav|m4a|ogg)(\?.*)?$/i.test(activeSession.sourceUrl)
  );
  const isDirectVideoUrl = Boolean(
    activeSession?.sourceUrl && /\.(mp4|webm)(\?.*)?$/i.test(activeSession.sourceUrl)
  );
  const hasMediaPlayer = Boolean(
    (localMediaType === 'audio' && localMediaUrl) ||
      isDirectAudioUrl ||
      (localMediaType === 'video' && localMediaUrl) ||
      isDirectVideoUrl
  );

  const sessionStatusCounts = useMemo(() => {
    const counts: Record<'all' | ThinkingSessionStatus, number> = {
      all: state.thinkingSessions.length,
      'in-progress': 0,
      completed: 0,
      archived: 0,
    };
    for (const s of state.thinkingSessions) {
      const st: ThinkingSessionStatus = s.status ?? 'in-progress';
      counts[st] += 1;
    }
    return counts;
  }, [state.thinkingSessions]);

  const filteredSessions = useMemo(() => {
    const q = listSearchQuery.trim().toLowerCase();
    return state.thinkingSessions.filter((s) => {
      const st: ThinkingSessionStatus = s.status ?? 'in-progress';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      const topicTitle =
        state.topics.find((t) => t.id === s.linkedTopicId)?.title.toLowerCase() ?? '';
      return (
        s.title.toLowerCase().includes(q) ||
        s.contentText.toLowerCase().includes(q) ||
        topicTitle.includes(q)
      );
    });
  }, [state.thinkingSessions, state.topics, statusFilter, listSearchQuery]);

  return (
    <div className="stack-lg">
      {/* Top Bar: List View vs Active Session Workspace */}
      {viewMode === 'list' ? (
        <div className="toolbar-row">
          <div>
            <h2 style={{ margin: 0 }}>Luyện tư duy (Deliberate Practice)</h2>
            <p className="small-text muted-text" style={{ margin: '0.2rem 0 0' }}>
              Chọn bài luyện theo chủ đề để đọc, note từ mới, nói thành tiếng và viết lại — hoặc đánh
              dấu trạng thái hoàn thành / chờ lưu trữ.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowNewForm((v) => !v)}>
            <Plus size={15} /> Nạp Podcast / Bài báo / Video mới
          </button>
        </div>
      ) : (
        <div className="toolbar-row">
          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                handleStopTts();
                setViewMode('list');
              }}
            >
              <ArrowLeft size={15} /> Danh sách bài luyện
            </button>
            <div className="select-wrap">
              <Brain size={16} />
              <select
                value={activeSession?.id ?? ''}
                onChange={(e) => handleOpenSession(e.target.value)}
              >
                {state.thinkingSessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.sourceType.toUpperCase()}] {s.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="toolbar-group">
            {activeSession && (
              <div className="segmented" aria-label="Trạng thái bài luyện">
                <button
                  type="button"
                  className={(activeSession.status ?? 'in-progress') === 'in-progress' ? 'active' : ''}
                  onClick={() => handleSetSessionStatus(activeSession.id, 'in-progress')}
                  title="Đánh dấu bài này chưa xong / đang luyện"
                >
                  <Clock size={13} /> Chưa xong
                </button>
                <button
                  type="button"
                  className={activeSession.status === 'completed' ? 'active' : ''}
                  onClick={() => handleSetSessionStatus(activeSession.id, 'completed')}
                  title="Đánh dấu đã hoàn thành bài này"
                >
                  <CheckCircle2 size={13} /> Hoàn thành
                </button>
                <button
                  type="button"
                  className={activeSession.status === 'archived' ? 'active' : ''}
                  onClick={() => handleSetSessionStatus(activeSession.id, 'archived')}
                  title="Đưa vào danh sách chờ lưu trữ"
                >
                  <Archive size={13} /> Chờ lưu trữ
                </button>
              </div>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                openReviewSchedule({
                  tab: 'overall',
                  pillar: 'thinking',
                  targetId: activeSession?.id,
                })
              }
            >
              <CalendarClock size={14} /> Sắp xếp lịch
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setShowNewForm((v) => !v)}>
              <Plus size={15} /> Nạp bài mới
            </button>
            {activeSession && state.thinkingSessions.length > 1 && (
              <button
                className="btn btn-danger-ghost btn-sm"
                onClick={() => {
                  if (
                    window.confirm(
                      `Xóa phiên luyện "${activeSession.title}"? (Topic từ vựng vẫn được giữ lại)`
                    )
                  ) {
                    handleStopTts();
                    deleteThinkingSession(activeSession.id);
                    setViewMode('list');
                  }
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>
      )}

      {showNewForm && (
        <form className="card form-panel" onSubmit={handleCreateSession}>
          <div className="card-header">
            <div>
              <h3>Tạo nguồn Input mới (Podcast / Bài báo / Video)</h3>
              <p className="muted-text">
                Hệ thống sẽ tự tạo một <strong>Topic từ vựng riêng</strong> gắn với bài này để bạn ôn Flashcard về sau.
              </p>
            </div>
            <label className="btn btn-secondary btn-sm file-upload-btn">
              <Upload size={15} /> Upload Audio / Video / Text
              <input
                type="file"
                accept="audio/*,video/*,.txt,.md,.srt"
                onChange={handleUploadLocalFile}
                hidden
              />
            </label>
          </div>

          <div className="grid-3">
            <label className="field">
              <span>Tiêu đề bài học *</span>
              <input
                required
                placeholder="vd: TED Talk - How to learn anything"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Loại nguồn</span>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as ThinkingSourceType)}
              >
                <option value="article">Bài báo ngắn (Article)</option>
                <option value="podcast">Podcast / Audio</option>
                <option value="video">Video / Phim ngắn (YouTube/MP4)</option>
              </select>
            </label>
            <label className="field">
              <span>Link YouTube / Podcast MP3 / Bài báo</span>
              <input
                placeholder="https://youtube.com/watch?v=... hoặc link MP3"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
              />
            </label>
          </div>

          <label className="field">
            <span>Nội dung bài báo / Transcript (dán vào đây để vừa đọc vừa highlight &amp; note từ mới)</span>
            <textarea
              rows={5}
              placeholder="Dán đoạn bài báo tiếng Anh hoặc transcript podcast/video..."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
            />
          </label>

          <div className="curated-links">
            <span className="small-text muted-text">Tìm nhanh nguồn luyện:</span>
            {CURATED_INPUT_IDEAS.map((item) => (
              <a
                key={item.url}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="pill pill-soft link-pill"
              >
                {item.label} <ExternalLink size={12} />
              </a>
            ))}
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowNewForm(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Tạo bài &amp; Khởi tạo Topic từ vựng
            </button>
          </div>
        </form>
      )}

      {/* LIST VIEW: Selectable directory of Thinking Sessions with Status toggles */}
      {viewMode === 'list' && (
        <div key="thinking-list" className="stack-md view-enter">
          <div className="toolbar-row">
            <div className="course-filter-strip" role="tablist" aria-label="Lọc trạng thái bài luyện">
              <button
                type="button"
                className={`course-pill ${statusFilter === 'all' ? 'active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                Tất cả ({sessionStatusCounts.all})
              </button>
              <button
                type="button"
                className={`course-pill ${statusFilter === 'in-progress' ? 'active' : ''}`}
                onClick={() => setStatusFilter('in-progress')}
              >
                Chưa xong ({sessionStatusCounts['in-progress']})
              </button>
              <button
                type="button"
                className={`course-pill ${statusFilter === 'completed' ? 'active' : ''}`}
                onClick={() => setStatusFilter('completed')}
              >
                Đã hoàn thành ({sessionStatusCounts.completed})
              </button>
              <button
                type="button"
                className={`course-pill ${statusFilter === 'archived' ? 'active' : ''}`}
                onClick={() => setStatusFilter('archived')}
              >
                Chờ lưu trữ ({sessionStatusCounts.archived})
              </button>
            </div>

            <div className="search-box" style={{ minWidth: 260 }}>
              <Search size={15} />
              <input
                placeholder="Tìm tiêu đề, nội dung hoặc Topic..."
                value={listSearchQuery}
                onChange={(e) => setListSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {filteredSessions.length === 0 ? (
            <div className="card empty-box">
              <p className="muted-text">Không có bài luyện tư duy nào trong mục này.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowNewForm(true)}
              >
                <Plus size={15} /> Nạp bài luyện mới
              </button>
            </div>
          ) : (
            <div className="thinking-sessions-grid">
              {filteredSessions.map((session) => {
                const status: ThinkingSessionStatus = session.status ?? 'in-progress';
                const statusMeta = SESSION_STATUS_META[status];
                const sessionTopic = state.topics.find((t) => t.id === session.linkedTopicId);
                const savedCount = state.cards.filter(
                  (c) => c.topicId === session.linkedTopicId
                ).length;
                const stagedCount = (stagedNotesBySession[session.id] ?? []).length;
                const rewriteWords = session.rewriteText.trim()
                  ? session.rewriteText.trim().split(/\s+/).length
                  : 0;

                return (
                  <div
                    key={session.id}
                    className={`card thinking-session-card is-status-${status}`}
                  >
                    <div className="toolbar-row">
                      <div className="toolbar-group">
                        <span className="pill pill-soft">
                          {session.sourceType === 'podcast' && <Headphones size={12} />}
                          {session.sourceType === 'video' && <Film size={12} />}
                          {session.sourceType === 'article' && <FileText size={12} />}
                          {session.sourceType.toUpperCase()}
                        </span>
                        <span className={`pill ${statusMeta.pillClass}`}>{statusMeta.label}</span>
                      </div>
                      <span className="small-text muted-text">
                        {new Date(session.updatedAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>

                    <div
                      className="stack-sm"
                      style={{ cursor: 'pointer', gap: '0.35rem' }}
                      onClick={() => handleOpenSession(session.id)}
                    >
                      <h3 style={{ margin: 0 }}>{session.title}</h3>
                      {sessionTopic && (
                        <div className="small-text muted-text">
                          Topic: <strong>{sessionTopic.title}</strong>
                        </div>
                      )}
                      {session.contentText && (
                        <p className="small-text muted-text" style={{ margin: 0 }}>
                          {session.contentText.slice(0, 130)}
                          {session.contentText.length > 130 ? '...' : ''}
                        </p>
                      )}
                    </div>

                    <div className="toolbar-group small-text muted-text">
                      <span>
                        <strong>{savedCount}</strong> thẻ đã lưu
                      </span>
                      {stagedCount > 0 && (
                        <span className="pill pill-blue">{stagedCount} chờ lưu</span>
                      )}
                      <span>• Nói: {session.speakDurationSec}s</span>
                      <span>• Viết: {rewriteWords} từ</span>
                    </div>

                    <div className="thinking-session-status-bar">
                      <span className="small-text muted-text">Trạng thái:</span>
                      <div className="toolbar-group">
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            status === 'in-progress' ? 'btn-primary' : 'btn-ghost'
                          }`}
                          onClick={() => handleSetSessionStatus(session.id, 'in-progress')}
                        >
                          Chưa xong
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            status === 'completed' ? 'btn-primary' : 'btn-ghost'
                          }`}
                          onClick={() => handleSetSessionStatus(session.id, 'completed')}
                        >
                          <Check size={13} /> Hoàn thành
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            status === 'archived' ? 'btn-primary' : 'btn-ghost'
                          }`}
                          onClick={() => handleSetSessionStatus(session.id, 'archived')}
                        >
                          <Archive size={13} /> Chờ lưu trữ
                        </button>
                      </div>
                    </div>

                    <div className="toolbar-row" style={{ marginTop: 'auto' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleOpenSession(session.id)}
                      >
                        <Play size={13} /> Mở bài luyện
                      </button>
                      <div className="toolbar-group">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            openReviewSchedule({
                              tab: 'overall',
                              pillar: 'thinking',
                              targetId: session.id,
                            })
                          }
                          title="Xếp lịch học cho bài luyện tư duy này"
                        >
                          <CalendarClock size={13} /> Xếp lịch
                        </button>
                        {sessionTopic && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              openLibraryEditor({ subTab: 'cards', topicId: sessionTopic.id })
                            }
                            title="Đi đến phần chỉnh sửa thẻ & Topic này"
                          >
                            <Pencil size={13} /> Sửa thẻ ({savedCount})
                          </button>
                        )}
                        {state.thinkingSessions.length > 1 && (
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Xóa bài luyện"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Xóa phiên luyện "${session.title}"? (Topic từ vựng vẫn được giữ lại)`
                                )
                              ) {
                                deleteThinkingSession(session.id);
                              }
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {viewMode === 'workspace' && activeSession && (
        <div key={`ws-${activeSession.id}`} className="stack-md view-enter">
          {/* STEP TABS (Gộp Bước 1 & 2 vào Tab 1, Bước 3A & 3B là các Tab riêng) */}
          <div className="subtab-strip" role="tablist" aria-label="Các bước Luyện tư duy">
            <button
              type="button"
              className={`subtab-btn ${stepTab === 'input-vocab' ? 'active' : ''}`}
              onClick={() => setStepTab('input-vocab')}
            >
              <BookOpen size={15} />
              <span>Bước 1 &amp; 2: Đọc Input &amp; Note từ mới</span>
              <span className="today-chip-count">
                {linkedCards.length} từ{stagedNotes.length > 0 ? ` • ${stagedNotes.length} chờ lưu` : ''}
              </span>
            </button>

            <button
              type="button"
              className={`subtab-btn ${stepTab === 'speak' ? 'active' : ''}`}
              onClick={() => setStepTab('speak')}
            >
              <Mic size={15} />
              <span>Bước 3A: Speak Out Loud</span>
              {activeSession.speakDurationSec > 0 && (
                <span className="today-chip-count">{activeSession.speakDurationSec}s</span>
              )}
            </button>

            <button
              type="button"
              className={`subtab-btn ${stepTab === 'rewrite' ? 'active' : ''}`}
              onClick={() => setStepTab('rewrite')}
            >
              <PenLine size={15} />
              <span>Bước 3B: Rewrite &amp; AI Nhận xét</span>
              <span className="today-chip-count">
                {usedNewWords.length}/{linkedCards.length}
              </span>
            </button>
          </div>

          {/* ==========================================================
              TAB 1: BƯỚC 1 (RỘNG ĐỂ ĐỌC + AUDIO + HIGHLIGHT) & BƯỚC 2
              ========================================================== */}
          {stepTab === 'input-vocab' && (
            <div key="step-input-vocab" className="thinking-step12-layout view-enter">
              {/* WIDE LEFT PANE: STEP 1 INPUT READER */}
              <FocusExpandBox
                title={`Bước 1: Tiếp thu Input — ${activeSession.title}`}
                subtitle="Đọc, nghe audio & highlight từ vựng"
              >
                {({ expandButton }) => (
                  <div className="card stack-md">
                    <div className="card-header">
                      <div>
                        <span className="pill pill-amber">
                          {activeSession.sourceType === 'podcast' && <Headphones size={13} />}
                          {activeSession.sourceType === 'video' && <Film size={13} />}
                          {activeSession.sourceType === 'article' && <FileText size={13} />}
                          {' '}Bước 1: Tiếp thu Input
                        </span>
                        <h2>{activeSession.title}</h2>
                      </div>

                      <div className="toolbar-group">
                        <button
                          type="button"
                          className={`btn btn-sm ${!isEditingText ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setIsEditingText(false)}
                        >
                          <Eye size={14} /> Đọc &amp; Highlight
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${isEditingText ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setIsEditingText(true)}
                        >
                          <Edit3 size={14} /> Sửa văn bản
                        </button>
                        <label
                          className="btn btn-ghost btn-sm file-upload-btn"
                          title="Nạp file audio/video/text từ máy vào bài này"
                        >
                          <Upload size={14} /> Nạp file
                          <input
                            type="file"
                            accept="audio/*,video/*,.txt,.md,.srt"
                            onChange={handleUploadMediaIntoExisting}
                            hidden
                          />
                        </label>
                        {expandButton}
                      </div>
                    </div>

                {youtubeId && (
                  <div className="video-embed">
                    <iframe
                      src={`https://www.youtube.com/embed/${youtubeId}`}
                      title={activeSession.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                {(localMediaType === 'audio' && localMediaUrl) || isDirectAudioUrl ? (
                  <audio
                    ref={(el) => {
                      mediaRef.current = el;
                    }}
                    controls
                    loop={isMediaLoop}
                    className="full-width"
                    src={localMediaUrl ?? activeSession.sourceUrl}
                  />
                ) : null}

                {(localMediaType === 'video' && localMediaUrl) || isDirectVideoUrl ? (
                  <video
                    ref={(el) => {
                      mediaRef.current = el;
                    }}
                    controls
                    loop={isMediaLoop}
                    className="full-width video-player"
                    src={localMediaUrl ?? activeSession.sourceUrl}
                  />
                ) : null}

                {/* Custom Media Playback Controls for Audio / Video files */}
                {hasMediaPlayer && (
                  <div className="audio-control-deck">
                    <div className="toolbar-group">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          if (!mediaRef.current) return;
                          if (mediaRef.current.paused) {
                            void mediaRef.current.play();
                          } else {
                            mediaRef.current.pause();
                          }
                        }}
                      >
                        <Play size={14} /> Phát / Tạm dừng
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          if (!mediaRef.current) return;
                          mediaRef.current.pause();
                          mediaRef.current.currentTime = 0;
                        }}
                      >
                        <Square size={14} /> Dừng
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${isMediaLoop ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setIsMediaLoop((v) => !v)}
                      >
                        <Repeat size={14} /> {isMediaLoop ? 'Đang lặp lại' : 'Lặp lại'}
                      </button>
                    </div>

                    <div className="toolbar-group">
                      <div className="segmented">
                        {[0.75, 1, 1.25, 1.5].map((r) => (
                          <button
                            key={r}
                            type="button"
                            className={mediaRate === r ? 'active' : ''}
                            onClick={() => setMediaRate(r)}
                          >
                            {r}x
                          </button>
                        ))}
                      </div>
                      <label className="volume-slider-wrap" title="Âm lượng Media">
                        <Volume2 size={15} />
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={mediaVolume}
                          onChange={(e) => setMediaVolume(Number(e.target.value))}
                        />
                        <span className="small-text muted-text">
                          {Math.round(mediaVolume * 100)}%
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {activeSession.sourceUrl && !youtubeId && !isDirectAudioUrl && !isDirectVideoUrl && (
                  <a
                    href={activeSession.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <ExternalLink size={14} /> Mở nguồn gốc trong tab mới
                  </a>
                )}

                {/* TTS Audio Control Bar for Article / Transcript */}
                {activeSession.contentText.trim().length > 0 && (
                  <div className="audio-control-deck">
                    <div className="toolbar-group">
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          ttsStatus === 'playing' ? 'btn-secondary' : 'btn-primary'
                        }`}
                        onClick={handleToggleTtsPlayPause}
                      >
                        {ttsStatus === 'playing' ? (
                          <>
                            <Pause size={14} /> Tạm dừng
                          </>
                        ) : ttsStatus === 'paused' ? (
                          <>
                            <Play size={14} /> Tiếp tục
                          </>
                        ) : (
                          <>
                            <Volume2 size={14} /> Nghe đọc bài
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={ttsStatus === 'idle'}
                        onClick={handleStopTts}
                        title="Dừng đọc hoàn toàn"
                      >
                        <Square size={14} /> Dừng
                      </button>

                      <button
                        type="button"
                        className={`btn btn-sm ${isTtsLoop ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setIsTtsLoop((v) => !v)}
                        title="Tự động đọc lặp lại cả bài"
                      >
                        <Repeat size={14} /> {isTtsLoop ? 'Đang lặp' : 'Lặp lại'}
                      </button>

                      {ttsStatus !== 'idle' && ttsChunkProgress.total > 0 && (
                        <span className="pill pill-blue">
                          Câu {ttsChunkProgress.index}/{ttsChunkProgress.total}
                        </span>
                      )}
                    </div>

                    <div className="toolbar-group">
                      <div className="segmented" aria-label="Tốc độ đọc">
                        {[0.75, 0.9, 1.0, 1.15, 1.25].map((r) => (
                          <button
                            key={r}
                            type="button"
                            className={Math.abs(ttsRate - r) < 0.01 ? 'active' : ''}
                            onClick={() => handleChangeTtsRate(r)}
                          >
                            {r}x
                          </button>
                        ))}
                      </div>

                      <div className="volume-slider-wrap">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={handleToggleTtsMute}
                          title={isTtsMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                        >
                          {isTtsMuted || ttsVolume === 0 ? (
                            <VolumeX size={14} />
                          ) : (
                            <Volume2 size={14} />
                          )}
                        </button>
                        <input
                          type="range"
                          aria-label="Âm lượng giọng đọc"
                          min={0}
                          max={1}
                          step={0.05}
                          value={isTtsMuted ? 0 : ttsVolume}
                          onChange={(e) => handleChangeTtsVolume(Number(e.target.value))}
                        />
                        <span className="small-text muted-text">
                          {isTtsMuted ? '0%' : `${Math.round(ttsVolume * 100)}%`}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Highlight, Underline & Quick-Note Reader Toolbar */}
                {!isEditingText && (
                  <div className="stack-sm">
                    <div className="reader-annotation-toolbar">
                      <div className="toolbar-group">
                        <span className="small-text muted-text" style={{ fontWeight: 700 }}>
                          Thao tác đọc:
                        </span>
                        <div className="segmented">
                          <button
                            type="button"
                            className={readerMode === 'select' ? 'active' : ''}
                            onClick={() => setReaderMode('select')}
                            title="Bôi đen chọn từ/cụm từ (Phím tắt: 1)"
                          >
                            Bôi đen chọn [1]
                          </button>
                          <button
                            type="button"
                            className={readerMode === 'quick-highlight' ? 'active' : ''}
                            onClick={() => setReaderMode('quick-highlight')}
                            title="Chạm trực tiếp vào từ để tô sáng (Phím tắt: 2)"
                          >
                            <Highlighter size={13} /> Tô sáng [2]
                          </button>
                          <button
                            type="button"
                            className={readerMode === 'quick-underline' ? 'active' : ''}
                            onClick={() => setReaderMode('quick-underline')}
                            title="Chạm trực tiếp vào từ để gạch chân (Phím tắt: 3)"
                          >
                            <Underline size={13} /> Gạch chân [3]
                          </button>
                          <button
                            type="button"
                            className={readerMode === 'quick-note' ? 'active' : ''}
                            onClick={() => setReaderMode('quick-note')}
                            title="Bấm trực tiếp vào từ để thêm ngay từ + câu chứa từ vào danh sách note (Phím tắt: 4)"
                          >
                            <BookmarkPlus size={13} /> Bấm note từ [4]
                          </button>
                        </div>
                      </div>

                      <div className="toolbar-group">
                        <span className="small-text muted-text">Màu:</span>
                        {ANNOTATION_COLORS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            className={`color-swatch-btn swatch-${c.id} ${
                              activeColor === c.id ? 'active' : ''
                            }`}
                            title={`Màu ${c.label}`}
                            onClick={() => setActiveColor(c.id)}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="shortcut-hint-strip">
                      <Keyboard size={13} />
                      <span>
                        <strong>Phím tắt nhanh:</strong> <code>1–4</code> đổi chế độ • Chọn từ rồi nhấn{' '}
                        <code>N</code> để note từ + câu ví dụ • <code>H</code> tô sáng •{' '}
                        <code>U</code> gạch chân • <code>S</code> nghe •{' '}
                        <code>Ctrl+Enter</code> lưu loạt từ vào Topic
                      </span>
                    </div>
                  </div>
                )}

                {/* Selection Quick Action Bar */}
                {!isEditingText && selectedSnippet && (
                  <div className="selection-action-bar">
                    <span className="small-text">
                      Đang chọn: <strong>“{selectedSnippet}”</strong>
                    </span>
                    <div className="toolbar-group">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          stageWordNote(
                            selectedSnippet,
                            selectionHint?.text === selectedSnippet
                              ? {
                                  paragraphIndex: selectionHint.paragraphIndex,
                                  charOffset: selectionHint.charOffset,
                                }
                              : undefined
                          )
                        }
                        title="Thêm từ này kèm câu/đoạn chứa từ vào danh sách chờ lưu (Phím N)"
                      >
                        <BookmarkPlus size={13} /> Note + câu ví dụ [N]
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => upsertAnnotation(selectedSnippet, 'highlight', activeColor)}
                      >
                        <Highlighter size={13} /> Tô sáng [H]
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => upsertAnnotation(selectedSnippet, 'underline', activeColor)}
                      >
                        <Underline size={13} /> Gạch chân [U]
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => upsertAnnotation(selectedSnippet, 'both', activeColor)}
                      >
                        Tô + Gạch
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          speakText(selectedSnippet, {
                            lang: state.settings.ttsLang,
                            rate: ttsRate,
                            volume: isTtsMuted ? 0 : ttsVolume,
                          })
                        }
                      >
                        <Volume2 size={13} /> Nghe [S]
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => {
                          setSelectedSnippet('');
                          setSelectionHint(null);
                        }}
                        title="Đóng (Esc)"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Focused Existing Annotation Popover */}
                {!isEditingText && focusedAnnotation && (
                  <div className="selection-action-bar">
                    <span className="small-text">
                      Từ đã đánh dấu: <strong>“{focusedAnnotation.text}”</strong>
                    </span>
                    <div className="toolbar-group">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => stageWordNote(focusedAnnotation.text)}
                      >
                        <BookmarkPlus size={13} /> Note + câu ví dụ [N]
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          upsertAnnotation(focusedAnnotation.text, 'highlight', activeColor)
                        }
                      >
                        Tô sáng
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          upsertAnnotation(focusedAnnotation.text, 'underline', activeColor)
                        }
                      >
                        Gạch chân
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          upsertAnnotation(focusedAnnotation.text, 'both', activeColor)
                        }
                      >
                        Cả hai
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => removeAnnotation(focusedAnnotation.id)}
                      >
                        Xóa dấu
                      </button>
                    </div>
                  </div>
                )}

                {isEditingText ? (
                  <textarea
                    rows={14}
                    className="article-reader-textarea"
                    value={activeSession.contentText}
                    onMouseUp={handleReaderMouseUp}
                    onChange={(e) =>
                      updateThinkingSession(activeSession.id, { contentText: e.target.value })
                    }
                    placeholder="Dán hoặc chỉnh sửa bài báo / transcript tại đây..."
                  />
                ) : (
                  <div
                    className="article-reader-box"
                    onMouseUp={handleReaderMouseUp}
                  >
                    {renderAnnotatedArticle(activeSession.contentText)}
                  </div>
                )}

                {/* List of Annotated Words/Phrases */}
                {annotations.length > 0 && (
                  <div className="stack-sm">
                    <div className="toolbar-row">
                      <span className="small-text muted-text" style={{ fontWeight: 700 }}>
                        Đã highlight / gạch chân ({annotations.length}):
                      </span>
                      <div className="toolbar-group">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={stageAllAnnotations}
                          title="Đưa toàn bộ các từ đã highlight/gạch chân kèm câu chứa từ vào danh sách note chờ lưu"
                        >
                          <BookmarkPlus size={13} /> Đưa tất cả vào danh sách note
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            updateThinkingSession(activeSession.id, { annotations: [] })
                          }
                        >
                          Xóa tất cả dấu
                        </button>
                      </div>
                    </div>
                    <div className="noted-chips">
                      {annotations.map((ann) => (
                        <span key={ann.id} className="noted-chip">
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 24, height: 24 }}
                            title="Nghe phát âm"
                            onClick={() => {
                              speakText(ann.text, {
                                lang: state.settings.ttsLang,
                                rate: ttsRate,
                              });
                            }}
                          >
                            <Volume2 size={12} />
                          </button>
                          <span
                            className={`reader-mark ${
                              ann.style === 'highlight' || ann.style === 'both'
                                ? `mark-hl-${ann.color ?? 'amber'}`
                                : ''
                            } ${
                              ann.style === 'underline' || ann.style === 'both'
                                ? 'mark-underline'
                                : ''
                            }`}
                            onClick={() => stageWordNote(ann.text)}
                            title="Bấm để thêm vào danh sách note chờ lưu"
                            style={{ cursor: 'pointer' }}
                          >
                            {ann.text}
                          </span>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 22, height: 22 }}
                            title="Thêm từ + câu ví dụ vào danh sách note"
                            onClick={() => stageWordNote(ann.text)}
                          >
                            <Plus size={12} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 22, height: 22 }}
                            title="Xóa đánh dấu"
                            onClick={() => removeAnnotation(ann.id)}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                  </div>
                )}
              </FocusExpandBox>

              {/* RIGHT PANE: STEP 2 STAGED NOTE LIST -> BATCH SAVE TO TOPICS */}
              <FocusExpandBox
                title="Bước 2: Danh sách note từ → Lưu vào Topic"
                subtitle={`Chờ lưu (${stagedNotes.length}) • Đã lưu (${linkedCards.length})`}
                className="thinking-step2-sticky"
              >
                {({ expandButton }) => (
                  <div className="card stack-md">
                    <div className="card-header">
                      <div>
                        <span className="pill pill-teal">Bước 2: Danh sách note → Lưu vào từng Topic</span>
                        <h3>
                          Chờ lưu ({stagedNotes.length}) • Đã lưu ({linkedCards.length})
                        </h3>
                      </div>
                      {expandButton}
                    </div>

                {/* Quick Topic Actions + Batch Controls */}
                <div className="stack-sm context-banner">
                  <div className="toolbar-row">
                    <span className="small-text" style={{ fontWeight: 700 }}>
                      Ngữ cảnh Example mặc định:
                    </span>
                    <div className="segmented">
                      <button
                        type="button"
                        className={defaultExampleScope === 'sentence' ? 'active' : ''}
                        onClick={() => setDefaultExampleScope('sentence')}
                      >
                        Câu chứa từ
                      </button>
                      <button
                        type="button"
                        className={defaultExampleScope === 'paragraph' ? 'active' : ''}
                        onClick={() => setDefaultExampleScope('paragraph')}
                      >
                        Cả đoạn
                      </button>
                    </div>
                  </div>

                  <div className="stack-sm">
                    <div className="toolbar-row">
                      <span className="small-text" style={{ fontWeight: 700 }}>
                        Topic đích mặc định:
                      </span>
                      <div className="toolbar-group">
                        {resolvedBatchTopicId && (
                          <button
                            type="button"
                            className="link-btn small-text"
                            onClick={() =>
                              openLibraryEditor({
                                subTab: 'cards',
                                topicId: resolvedBatchTopicId,
                              })
                            }
                          >
                            Sửa thẻ Topic này
                          </button>
                        )}
                        <button
                          type="button"
                          className="link-btn small-text"
                          onClick={() => setShowQuickTopicInput((v) => !v)}
                        >
                          + Tạo Topic mới
                        </button>
                      </div>
                    </div>
                    <div className="inline-input-row">
                      <select
                        aria-label="Topic đích mặc định cho loạt từ"
                        value={resolvedBatchTopicId}
                        onChange={(e) => setBatchTargetTopicId(e.target.value)}
                      >
                        {state.topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                      {stagedNotes.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => applyBatchTopicToAllStaged(resolvedBatchTopicId)}
                          title="Áp dụng Topic này cho toàn bộ từ đang chờ lưu"
                        >
                          Gán tất cả
                        </button>
                      )}
                    </div>

                    {showQuickTopicInput && (
                      <form onSubmit={handleCreateQuickTopic} className="inline-input-row">
                        <input
                          placeholder="Tên Topic mới..."
                          value={quickTopicTitle}
                          onChange={(e) => setQuickTopicTitle(e.target.value)}
                        />
                        <button type="submit" className="btn btn-primary btn-sm">
                          <Check size={14} /> Tạo
                        </button>
                      </form>
                    )}
                  </div>
                </div>

                {noteFeedback && (
                  <div className="feedback-box is-success">
                    <span>{noteFeedback}</span>
                    <div className="toolbar-group" style={{ marginLeft: 'auto' }}>
                      {lastSavedTopicId && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            openLibraryEditor({ subTab: 'cards', topicId: lastSavedTopicId })
                          }
                        >
                          <Pencil size={12} /> Chỉnh sửa thẻ
                        </button>
                      )}
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 22, height: 22 }}
                        onClick={() => {
                          setNoteFeedback('');
                          setLastSavedTopicId('');
                        }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Staged Notes Queue */}
                {stagedNotes.length === 0 ? (
                  <div className="empty-box" style={{ padding: '1rem' }}>
                    <p className="small-text muted-text">
                      Bôi đen từ rồi bấm <strong>Note + câu ví dụ [N]</strong>, hoặc bật chế độ{' '}
                      <strong>Bấm note từ [4]</strong> rồi chạm vào từng từ trong bài để đưa từ cùng
                      câu/đoạn vào danh sách này.
                    </p>
                  </div>
                ) : (
                  <div className="staged-notes-list">
                    {stagedNotes.map((item) => {
                      const canSwitchScope =
                        Boolean(item.sourceSentence) &&
                        Boolean(item.sourceParagraph) &&
                        item.sourceSentence !== item.sourceParagraph;

                      return (
                        <div key={item.id} className="staged-note-card">
                          <div className="toolbar-row">
                            <div className="toolbar-group" style={{ flex: 1, minWidth: 0 }}>
                              <button
                                type="button"
                                className="icon-btn"
                                style={{ width: 26, height: 26, flexShrink: 0 }}
                                title="Nghe phát âm"
                                onClick={() =>
                                  speakText(item.word, {
                                    lang: state.settings.ttsLang,
                                    rate: ttsRate,
                                  })
                                }
                              >
                                <Volume2 size={13} />
                              </button>
                              <input
                                className="staged-word-input"
                                value={item.word}
                                onChange={(e) => updateStagedNote(item.id, { word: e.target.value })}
                                placeholder="Từ / cụm từ"
                              />
                            </div>
                            <select
                              aria-label="Loại từ"
                              className="compact-select"
                              style={{ width: 92 }}
                              value={item.partOfSpeech}
                              onChange={(e) =>
                                updateStagedNote(item.id, {
                                  partOfSpeech: e.target.value as PartOfSpeech,
                                })
                              }
                            >
                              <option value="">Loại từ</option>
                              <option value="noun">noun</option>
                              <option value="verb">verb</option>
                              <option value="adj">adj</option>
                              <option value="adv">adv</option>
                              <option value="phrase">phrase</option>
                              <option value="idiom">idiom</option>
                              <option value="other">other</option>
                            </select>
                            <button
                              type="button"
                              className="icon-btn danger"
                              style={{ width: 26, height: 26 }}
                              title="Xóa khỏi danh sách chờ"
                              onClick={() => removeStagedNote(item.id)}
                            >
                              <X size={13} />
                            </button>
                          </div>

                          <div className="grid-2" style={{ gap: '0.45rem' }}>
                            <input
                              placeholder="Nghĩa tiếng Việt (có thể điền sau)"
                              value={item.meaning}
                              onChange={(e) =>
                                updateStagedNote(item.id, { meaning: e.target.value })
                              }
                            />
                            <div className="inline-input-row">
                              <select
                                aria-label="Topic đích của thẻ này"
                                value={item.targetTopicId}
                                onChange={(e) =>
                                  updateStagedNote(item.id, { targetTopicId: e.target.value })
                                }
                                title="Chọn Topic để lưu thẻ này"
                              >
                                {state.topics.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    Topic: {t.title}
                                  </option>
                                ))}
                              </select>
                              {item.targetTopicId && (
                                <button
                                  type="button"
                                  className="icon-btn"
                                  style={{ width: 32, height: 32, flexShrink: 0 }}
                                  title="Mở phần chỉnh sửa thẻ của Topic này"
                                  onClick={() =>
                                    openLibraryEditor({
                                      subTab: 'cards',
                                      topicId: item.targetTopicId,
                                    })
                                  }
                                >
                                  <Pencil size={13} />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="stack-sm" style={{ gap: '0.3rem' }}>
                            <div className="toolbar-row">
                              <span className="small-text muted-text">
                                Example ({item.exampleScope === 'paragraph' ? 'cả đoạn' : 'câu chứa từ'}):
                              </span>
                              <div className="toolbar-group">
                                {canSwitchScope && (
                                  <div className="segmented">
                                    <button
                                      type="button"
                                      className={item.exampleScope === 'sentence' ? 'active' : ''}
                                      onClick={() =>
                                        updateStagedNote(item.id, {
                                          exampleScope: 'sentence',
                                          example: item.sourceSentence,
                                        })
                                      }
                                    >
                                      Câu
                                    </button>
                                    <button
                                      type="button"
                                      className={item.exampleScope === 'paragraph' ? 'active' : ''}
                                      onClick={() =>
                                        updateStagedNote(item.id, {
                                          exampleScope: 'paragraph',
                                          example: item.sourceParagraph,
                                        })
                                      }
                                    >
                                      Đoạn
                                    </button>
                                  </div>
                                )}
                                <button
                                  type="button"
                                  className="icon-btn"
                                  style={{ width: 24, height: 24 }}
                                  title="Mở rộng / thu gọn trường phụ"
                                  onClick={() =>
                                    updateStagedNote(item.id, { expanded: !item.expanded })
                                  }
                                >
                                  {item.expanded ? (
                                    <ChevronUp size={13} />
                                  ) : (
                                    <ChevronDown size={13} />
                                  )}
                                </button>
                              </div>
                            </div>
                            <textarea
                              rows={item.exampleScope === 'paragraph' ? 3 : 2}
                              className="staged-example-textarea"
                              value={item.example}
                              onChange={(e) =>
                                updateStagedNote(item.id, { example: e.target.value })
                              }
                              placeholder="Câu / đoạn ví dụ chứa từ..."
                            />
                          </div>

                          {item.expanded && (
                            <div className="stack-sm" style={{ gap: '0.4rem' }}>
                              <input
                                placeholder="Definition (EN) (tùy chọn)"
                                value={item.definitionEn}
                                onChange={(e) =>
                                  updateStagedNote(item.id, { definitionEn: e.target.value })
                                }
                              />
                              <div className="grid-2" style={{ gap: '0.45rem' }}>
                                <input
                                  placeholder="Collocations (phẩy)"
                                  value={item.collocations}
                                  onChange={(e) =>
                                    updateStagedNote(item.id, { collocations: e.target.value })
                                  }
                                />
                                <input
                                  placeholder="Synonyms (phẩy)"
                                  value={item.synonyms}
                                  onChange={(e) =>
                                    updateStagedNote(item.id, { synonyms: e.target.value })
                                  }
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {stagedNotes.length > 0 && (
                  <div className="toolbar-row">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        if (activeSession) {
                          setStagedNotesBySession((prev) => ({
                            ...prev,
                            [activeSession.id]: [],
                          }));
                        }
                      }}
                    >
                      Xóa nháp
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={handleSaveStagedNotes}
                    >
                      <Save size={15} /> Lưu {stagedNotes.length} thẻ vào Topic [Ctrl+Enter]
                    </button>
                  </div>
                )}

                {/* Collapsible Manual Add to Staged List */}
                <div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm full-width"
                    onClick={() => setShowManualNoteForm((v) => !v)}
                  >
                    <Plus size={14} />{' '}
                    {showManualNoteForm ? 'Ẩn form nhập tay' : 'Nhập tay thêm từ vào danh sách note'}
                  </button>
                  {showManualNoteForm && (
                    <form onSubmit={handleCaptureWord} className="stack-sm" style={{ marginTop: '0.55rem' }}>
                      <input
                        required
                        placeholder="Word (Từ / cụm từ mới) *"
                        value={noteWord}
                        onChange={(e) => setNoteWord(e.target.value)}
                      />
                      <div className="grid-2" style={{ gap: '0.55rem' }}>
                        <select
                          value={notePos}
                          onChange={(e) => setNotePos(e.target.value as PartOfSpeech)}
                        >
                          <option value="">Word Type (Bỏ qua)</option>
                          <option value="noun">noun</option>
                          <option value="verb">verb</option>
                          <option value="adj">adj</option>
                          <option value="adv">adv</option>
                          <option value="phrase">phrase</option>
                          <option value="idiom">idiom</option>
                          <option value="other">other</option>
                        </select>
                        <input
                          placeholder="Vietnamese (nghĩa tiếng Việt)"
                          value={noteMeaning}
                          onChange={(e) => setNoteMeaning(e.target.value)}
                        />
                      </div>
                      <input
                        placeholder="Definition (EN) (tùy chọn)"
                        value={noteDefinitionEn}
                        onChange={(e) => setNoteDefinitionEn(e.target.value)}
                      />
                      <input
                        placeholder="Example Sentence (tự lấy câu nếu để trống)"
                        value={noteExample}
                        onChange={(e) => setNoteExample(e.target.value)}
                      />
                      <div className="grid-2" style={{ gap: '0.55rem' }}>
                        <input
                          placeholder="Collocations (phẩy)"
                          value={noteCollocations}
                          onChange={(e) => setNoteCollocations(e.target.value)}
                        />
                        <input
                          placeholder="Synonyms (phẩy)"
                          value={noteSynonyms}
                          onChange={(e) => setNoteSynonyms(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm full-width">
                        <Plus size={15} /> Thêm vào danh sách chờ lưu
                      </button>
                    </form>
                  )}
                </div>

                {/* Linked Topic Actions + Already Saved Cards */}
                <div className="stack-sm" style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                  <div className="toolbar-row">
                    <span className="small-text" style={{ fontWeight: 700 }}>
                      Đã lưu trong {linkedTopic?.title ?? activeSession.title} ({linkedCards.length})
                    </span>
                    <div className="toolbar-group">
                      {linkedTopic ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setScheduleTopic(linkedTopic)}
                            title="Chỉnh lịch SRS"
                          >
                            <CalendarClock size={13} /> Lịch
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() =>
                              openLibraryEditor({ subTab: 'cards', topicId: linkedTopic.id })
                            }
                            title="Mở Thư viện để chỉnh sửa các thẻ trong Topic này"
                          >
                            <Pencil size={13} /> Sửa thẻ
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => openTopicReview(linkedTopic.id)}
                            title="Ôn Flashcard Topic này"
                          >
                            <Layers size={13} /> Ôn thẻ
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={ensureLinkedTopicId}
                        >
                          <Plus size={13} /> Tạo Topic liên kết
                        </button>
                      )}
                    </div>
                  </div>

                  {linkedCards.length > 0 && (
                    <div className="noted-chips">
                      {linkedCards.map((c) => {
                        const isUsedInRewrite = usedNewWords.some((u) => u.id === c.id);
                        return (
                          <div
                            key={c.id}
                            className={`noted-chip ${isUsedInRewrite ? 'is-used' : ''}`}
                            title={c.example ? `${getCardPrimaryMeaning(c)} — “${c.example}”` : getCardPrimaryMeaning(c)}
                          >
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 24, height: 24 }}
                              onClick={() => speakText(c.word, { lang: state.settings.ttsLang })}
                            >
                              <Volume2 size={12} />
                            </button>
                            <strong>{c.word}</strong>
                            {c.meaning || c.definitionEn ? (
                              <span className="muted-text">— {getCardPrimaryMeaning(c)}</span>
                            ) : null}
                            {isUsedInRewrite && <CheckCircle2 size={14} className="accent-text-teal" />}
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 22, height: 22 }}
                              title="Chỉnh sửa thẻ này trong Thư viện"
                              onClick={() =>
                                openLibraryEditor({
                                  subTab: 'cards',
                                  topicId: c.topicId,
                                  editCardId: c.id,
                                })
                              }
                            >
                              <Pencil size={11} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="toolbar-row" style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                  <span className="small-text muted-text">Xong Input &amp; Note từ?</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setStepTab('speak')}
                  >
                    Sang Bước 3A: Speak Out Loud <ArrowRight size={14} />
                  </button>
                </div>
                  </div>
                )}
              </FocusExpandBox>
            </div>
          )}

          {/* ==========================================================
              TAB 2: BƯỚC 3A — SPEAK OUT LOUD (RIÊNG BIỆT)
              ========================================================== */}
          {stepTab === 'speak' && (
            <FocusExpandBox
              title={`Bước 3A: Speak Out Loud — ${activeSession.title}`}
              subtitle={`Tổng thời gian đã nói: ${activeSession.speakDurationSec}s`}
            >
              {({ expandButton }) => (
                <div key="step-speak" className="card stack-md view-enter">
                  <div className="card-header">
                    <div>
                      <span className="pill pill-purple">Bước 3A: Speak Out Loud</span>
                      <h3>Nói thành tiếng bằng tư duy tiếng Anh — {activeSession.title}</h3>
                      <p className="muted-text small-text">
                        Tóm tắt lại ý chính của bài vừa nghe/đọc và bày tỏ suy nghĩ của bạn bằng tiếng
                        Anh. Cố gắng lồng ghép các từ mới đã note ở Bước 2!
                      </p>
                    </div>
                    <div className="toolbar-group">
                      <span className="pill pill-soft">
                        Tổng thời gian đã nói: {activeSession.speakDurationSec}s
                      </span>
                      {expandButton}
                    </div>
                  </div>

              {linkedCards.length > 0 && (
                <div className="context-banner stack-sm">
                  <span className="small-text muted-text" style={{ fontWeight: 700 }}>
                    Từ mới mục tiêu cần cố gắng nói trong phần tóm tắt:
                  </span>
                  <div className="noted-chips">
                    {linkedCards.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="noted-chip"
                        onClick={() => speakText(c.word, { lang: state.settings.ttsLang })}
                        title={getCardPrimaryMeaning(c)}
                      >
                        <Volume2 size={12} /> <strong>{c.word}</strong>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="toolbar-row">
                {!isRecording ? (
                  <button type="button" className="btn btn-primary" onClick={startSpeakOutLoud}>
                    <Mic size={16} /> Bắt đầu Speak Out Loud
                  </button>
                ) : (
                  <button type="button" className="btn btn-danger" onClick={stopSpeakOutLoud}>
                    <Square size={15} /> Dừng nói ({elapsedSec}s)
                  </button>
                )}
              </div>

              {speechError && <div className="feedback-box is-warning">{speechError}</div>}

              {recordedBlobUrl && (
                <div className="audio-playback-row">
                  <span className="small-text">
                    <Play size={14} /> Nghe lại bản thu của bạn:
                  </span>
                  <audio controls src={recordedBlobUrl} />
                </div>
              )}

              <label className="field">
                <span>Bản ghi lời nói (Transcript — tự nhận diện hoặc gõ bổ sung)</span>
                <textarea
                  rows={7}
                  value={activeSession.speakTranscript}
                  onChange={(e) =>
                    updateThinkingSession(activeSession.id, { speakTranscript: e.target.value })
                  }
                  placeholder="Nội dung bạn vừa nói thành tiếng sẽ hiện ở đây..."
                />
              </label>

              <div className="toolbar-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setStepTab('input-vocab')}
                >
                  <ArrowLeft size={14} /> Quay lại Input &amp; Note từ
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setStepTab('rewrite')}
                >
                  Sang Bước 3B: Rewrite &amp; AI Nhận xét <ArrowRight size={14} />
                </button>
              </div>
                </div>
              )}
            </FocusExpandBox>
          )}

          {/* ==========================================================
              TAB 3: BƯỚC 3B — REWRITE IN YOUR OWN WORDS (RIÊNG BIỆT)
              ========================================================== */}
          {stepTab === 'rewrite' && (
            <FocusExpandBox
              title={`Bước 3B: Rewrite in Your Own Words — ${activeSession.title}`}
              subtitle={`Đã dùng ${usedNewWords.length}/${linkedCards.length} từ mới`}
            >
              {({ expandButton }) => (
                <div key="step-rewrite" className="card stack-md view-enter">
                  <div className="card-header">
                    <div>
                      <span className="pill pill-blue">
                        <PenLine size={13} /> Bước 3B: Rewrite in Your Own Words
                      </span>
                      <h3>Viết lại nội dung &amp; Vận dụng từ mới — {activeSession.title}</h3>
                    </div>
                    <div className="toolbar-group">
                      <span className="pill pill-teal">
                        Đã dùng {usedNewWords.length}/{linkedCards.length} từ mới
                      </span>
                      {expandButton}
                    </div>
                  </div>

              {linkedCards.length > 0 && (
                <div className="noted-chips">
                  {linkedCards.map((c) => {
                    const isUsed = usedNewWords.some((u) => u.id === c.id);
                    return (
                      <span
                        key={c.id}
                        className={`noted-chip ${isUsed ? 'is-used' : ''}`}
                        title={getCardPrimaryMeaning(c)}
                      >
                        <strong>{c.word}</strong>
                        <span className="muted-text">— {getCardPrimaryMeaning(c)}</span>
                        {isUsed && <CheckCircle2 size={14} className="accent-text-teal" />}
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 22, height: 22 }}
                          title="Chỉnh sửa thẻ này trong Thư viện"
                          onClick={() =>
                            openLibraryEditor({
                              subTab: 'cards',
                              topicId: c.topicId,
                              editCardId: c.id,
                            })
                          }
                        >
                          <Pencil size={11} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <textarea
                rows={10}
                value={activeSession.rewriteText}
                onChange={(e) =>
                  updateThinkingSession(activeSession.id, { rewriteText: e.target.value })
                }
                placeholder="Viết lại tóm tắt và quan điểm cá nhân của bạn bằng tiếng Anh. Hãy cố gắng dùng hết các từ mới ở trên..."
              />

              <div className="self-check-grid">
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={activeSession.selfCheckCompleted.spokeOutLoud}
                    onChange={(e) =>
                      updateThinkingSession(activeSession.id, {
                        selfCheckCompleted: {
                          ...activeSession.selfCheckCompleted,
                          spokeOutLoud: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Đã nói thành tiếng trước khi viết</span>
                </label>
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={activeSession.selfCheckCompleted.usedNewVocab}
                    onChange={(e) =>
                      updateThinkingSession(activeSession.id, {
                        selfCheckCompleted: {
                          ...activeSession.selfCheckCompleted,
                          usedNewVocab: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Đã lồng ghép từ mới vào ngữ cảnh riêng</span>
                </label>
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={activeSession.selfCheckCompleted.checkedGrammar}
                    onChange={(e) =>
                      updateThinkingSession(activeSession.id, {
                        selfCheckCompleted: {
                          ...activeSession.selfCheckCompleted,
                          checkedGrammar: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Đã tự đọc lại và sửa thì/giới từ</span>
                </label>
              </div>

              <div className="toolbar-row">
                <div className="toolbar-group">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setStepTab('speak')}
                  >
                    <ArrowLeft size={14} /> Quay lại Speak Out Loud
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleSetSessionStatus(activeSession.id, 'completed')}
                  >
                    <CheckCircle2 size={14} />{' '}
                    {activeSession.status === 'completed'
                      ? 'Đã đánh dấu hoàn thành'
                      : 'Đánh dấu hoàn thành phiên luyện'}
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAiFeedback}
                  disabled={isEvaluating || !activeSession.rewriteText.trim()}
                >
                  <Sparkles size={15} />
                  {isEvaluating ? 'Đang phân tích...' : 'AI Nhận xét & Nâng cấp câu (Gemini)'}
                </button>
              </div>

              {aiError && <div className="feedback-box is-warning">{aiError}</div>}

              {activeSession.aiFeedback && (
                <div className="ai-feedback-box">
                  <strong>
                    <Sparkles size={15} /> Nhận xét Deliberate Practice:
                  </strong>
                  <div className="ai-feedback-content">{activeSession.aiFeedback}</div>
                </div>
              )}
                </div>
              )}
            </FocusExpandBox>
          )}
        </div>
      )}

      {scheduleTopic && (
        <TopicSrsScheduleModal
          topic={scheduleTopic}
          onClose={() => setScheduleTopic(null)}
        />
      )}
    </div>
  );
};
