import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Headphones,
  Highlighter,
  Layers,
  Mic,
  Pause,
  PenLine,
  Play,
  Plus,
  Repeat,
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
import { splitListField } from '../../lib/vocabImport';
import {
  AnnotationColor,
  AnnotationStyle,
  PartOfSpeech,
  TextAnnotation,
  ThinkingSourceType,
  Topic,
} from '../../types';
import { TopicSrsScheduleModal } from '../common/TopicSrsScheduleModal';

type ThinkingStepTab = 'input-vocab' | 'speak' | 'rewrite';
type ReaderInteractionMode = 'select' | 'quick-highlight' | 'quick-underline';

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
    addCard,
    openTopicReview,
    logPractice,
  } = useApp();

  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    state.thinkingSessions[0]?.id ?? ''
  );
  const [stepTab, setStepTab] = useState<ThinkingStepTab>('input-vocab');
  const [showNewForm, setShowNewForm] = useState(false);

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

  // Note new vocab form (Step 2)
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
    setStepTab('input-vocab');
    setIsEditingText(false);
    setShowNewForm(false);
    setNewTitle('');
    setNewUrl('');
    setNewContent('');
  };

  const ensureLinkedTopicId = (): string => {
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
  };

  const handleCaptureWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !noteWord.trim() || (!noteMeaning.trim() && !noteDefinitionEn.trim())) return;
    const targetTopicId = ensureLinkedTopicId();
    addCard({
      topicId: targetTopicId,
      word: noteWord,
      partOfSpeech: notePos,
      definitionEn: noteDefinitionEn,
      meaning: noteMeaning,
      example: noteExample,
      collocations: splitListField(noteCollocations),
      synonyms: splitListField(noteSynonyms),
    });
    setNoteWord('');
    setNoteDefinitionEn('');
    setNoteMeaning('');
    setNoteExample('');
    setNoteCollocations('');
    setNoteSynonyms('');
  };

  const handleReaderMouseUp = () => {
    const selected = window.getSelection()?.toString().trim() ?? '';
    const cleaned = selected.replace(/^[.,!?;:"'()]+|[.,!?;:"'()]+$/g, '');
    if (cleaned && cleaned.split(/\s+/).length <= 8) {
      setSelectedSnippet(cleaned);
      if (cleaned.split(/\s+/).length <= 5) {
        setNoteWord(cleaned);
      }
    }
  };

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

    const phrases = Array.from(
      new Set([
        ...annotations.map((a) => a.text),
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

    const renderPlainSegment = (seg: string, baseKey: string) => {
      if (readerMode === 'select') return <React.Fragment key={baseKey}>{seg}</React.Fragment>;
      // In quick-highlight or quick-underline mode, split into clickable word tokens
      const tokens = seg.split(/(\s+)/);
      return (
        <React.Fragment key={baseKey}>
          {tokens.map((tok, tIdx) => {
            if (!tok || /^\s+$/.test(tok)) return <React.Fragment key={tIdx}>{tok}</React.Fragment>;
            const cleaned = tok.replace(/^[.,!?;:"'()]+|[.,!?;:"'()]+$/g, '');
            if (!cleaned) return <React.Fragment key={tIdx}>{tok}</React.Fragment>;
            return (
              <span
                key={tIdx}
                role="button"
                tabIndex={0}
                className="reader-clickable-word"
                onClick={() => {
                  const style: AnnotationStyle =
                    readerMode === 'quick-highlight' ? 'highlight' : 'underline';
                  upsertAnnotation(cleaned, style, activeColor);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const style: AnnotationStyle =
                      readerMode === 'quick-highlight' ? 'highlight' : 'underline';
                    upsertAnnotation(cleaned, style, activeColor);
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

    const paragraphs = contentText.split(/\n+/);

    return paragraphs.map((para, pIdx) => {
      if (!phraseRegex) {
        return <p key={pIdx}>{renderPlainSegment(para, `p-${pIdx}`)}</p>;
      }

      const parts = para.split(phraseRegex);
      return (
        <p key={pIdx}>
          {parts.map((part, idx) => {
            if (!part) return null;
            const lower = part.toLowerCase();
            const ann = annMap.get(lower);
            const isSavedCard = cardWordSet.has(lower);

            if (!ann && !isSavedCard) {
              return renderPlainSegment(part, `seg-${pIdx}-${idx}`);
            }

            const classes = ['reader-mark'];
            if (ann) {
              if (ann.style === 'highlight' || ann.style === 'both') {
                classes.push(`mark-hl-${ann.color ?? 'amber'}`);
              }
              if (ann.style === 'underline' || ann.style === 'both') {
                classes.push('mark-underline');
              }
            } else if (isSavedCard) {
              classes.push('mark-saved-vocab');
            }

            return (
              <span
                key={`m-${pIdx}-${idx}`}
                role="button"
                tabIndex={0}
                className={classes.join(' ')}
                title={
                  ann
                    ? 'Nhấn để chỉnh/xóa đánh dấu hoặc nghe phát âm'
                    : 'Từ đã note trong Bước 2 (Nhấn để đánh dấu hoặc nghe)'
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
                  setNoteWord(part);
                  setSelectedSnippet(part);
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

  return (
    <div className="stack-lg">
      {/* Top Session Selector & New Input Button */}
      <div className="toolbar-row">
        <div className="toolbar-group">
          <div className="select-wrap">
            <Brain size={16} />
            <select
              value={activeSession?.id ?? ''}
              onChange={(e) => {
                handleStopTts();
                setSelectedSessionId(e.target.value);
                setRecordedBlobUrl(null);
                setLocalMediaUrl(null);
                setSelectedSnippet('');
                setFocusedAnnotationId(null);
              }}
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
          <button className="btn btn-primary btn-sm" onClick={() => setShowNewForm((v) => !v)}>
            <Plus size={15} /> Nạp Podcast / Bài báo / Video mới
          </button>
          {activeSession && state.thinkingSessions.length > 1 && (
            <button
              className="btn btn-danger-ghost btn-sm"
              onClick={() => {
                if (window.confirm(`Xóa phiên luyện "${activeSession.title}"? (Topic từ vựng vẫn được giữ lại)`)) {
                  handleStopTts();
                  deleteThinkingSession(activeSession.id);
                }
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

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

      {activeSession && (
        <div className="stack-md">
          {/* STEP TABS (Gộp Bước 1 & 2 vào Tab 1, Bước 3A & 3B là các Tab riêng) */}
          <div className="subtab-strip" role="tablist" aria-label="Các bước Luyện tư duy">
            <button
              type="button"
              className={`subtab-btn ${stepTab === 'input-vocab' ? 'active' : ''}`}
              onClick={() => setStepTab('input-vocab')}
            >
              <BookOpen size={15} />
              <span>Bước 1 &amp; 2: Đọc Input &amp; Note từ mới</span>
              <span className="today-chip-count">{linkedCards.length} từ</span>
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
            <div className="thinking-step12-layout">
              {/* WIDE LEFT PANE: STEP 1 INPUT READER */}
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

                {/* Highlight & Underline Reader Toolbar */}
                {!isEditingText && (
                  <div className="reader-annotation-toolbar">
                    <div className="toolbar-group">
                      <span className="small-text muted-text" style={{ fontWeight: 700 }}>
                        Đánh dấu từ:
                      </span>
                      <div className="segmented">
                        <button
                          type="button"
                          className={readerMode === 'select' ? 'active' : ''}
                          onClick={() => setReaderMode('select')}
                        >
                          Bôi đen chọn cụm
                        </button>
                        <button
                          type="button"
                          className={readerMode === 'quick-highlight' ? 'active' : ''}
                          onClick={() => setReaderMode('quick-highlight')}
                          title="Chạm trực tiếp vào từ để tô sáng"
                        >
                          <Highlighter size={13} /> Bấm tô sáng
                        </button>
                        <button
                          type="button"
                          className={readerMode === 'quick-underline' ? 'active' : ''}
                          onClick={() => setReaderMode('quick-underline')}
                          title="Chạm trực tiếp vào từ để gạch chân"
                        >
                          <Underline size={13} /> Bấm gạch chân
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
                        className="btn btn-secondary btn-sm"
                        onClick={() => upsertAnnotation(selectedSnippet, 'highlight', activeColor)}
                      >
                        <Highlighter size={13} /> Tô sáng
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => upsertAnnotation(selectedSnippet, 'underline', activeColor)}
                      >
                        <Underline size={13} /> Gạch chân
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => upsertAnnotation(selectedSnippet, 'both', activeColor)}
                      >
                        Tô + Gạch chân
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setNoteWord(selectedSnippet)}
                      >
                        <Plus size={13} /> Điền vào Bước 2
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
                        <Volume2 size={13} /> Nghe
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setSelectedSnippet('')}
                        title="Đóng"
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
                        className="btn btn-primary btn-sm"
                        onClick={() => setNoteWord(focusedAnnotation.text)}
                      >
                        + Note từ mới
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
                    <div className="noted-chips">
                      {annotations.map((ann) => (
                        <span key={ann.id} className="noted-chip">
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 24, height: 24 }}
                            title="Nghe & điền vào ô Note từ mới"
                            onClick={() => {
                              setNoteWord(ann.text);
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
                            onClick={() => setNoteWord(ann.text)}
                            style={{ cursor: 'pointer' }}
                          >
                            {ann.text}
                          </span>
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

              {/* RIGHT PANE: STEP 2 CAPTURE VOCAB -> LINKED TOPIC */}
              <div className="card stack-md thinking-step2-sticky">
                <div className="card-header">
                  <div>
                    <span className="pill pill-teal">Bước 2: Note từ mới → Database Topic</span>
                    <h3>
                      {linkedTopic?.title ?? activeSession.title} ({linkedCards.length} từ)
                    </h3>
                  </div>
                </div>

                <div className="toolbar-group">
                  {linkedTopic ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setScheduleTopic(linkedTopic)}
                      >
                        <CalendarClock size={14} /> Chỉnh lịch SRS
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openTopicReview(linkedTopic.id)}
                      >
                        <Layers size={14} /> Ôn Flashcard Topic này
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={ensureLinkedTopicId}
                    >
                      <Plus size={14} /> Khởi tạo lại Topic liên kết
                    </button>
                  )}
                </div>

                <form onSubmit={handleCaptureWord} className="stack-sm">
                  <input
                    required
                    placeholder="Word (Từ / cụm từ mới) *"
                    value={noteWord}
                    onChange={(e) => setNoteWord(e.target.value)}
                  />
                  <div className="grid-2" style={{ gap: '0.55rem' }}>
                    <select value={notePos} onChange={(e) => setNotePos(e.target.value as PartOfSpeech)}>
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
                    placeholder="Example Sentence (tùy chọn)"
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
                    <Plus size={15} /> Lưu vào Topic
                  </button>
                </form>

                <div className="noted-chips">
                  {linkedCards.map((c) => {
                    const isUsedInRewrite = usedNewWords.some((u) => u.id === c.id);
                    return (
                      <div
                        key={c.id}
                        className={`noted-chip ${isUsedInRewrite ? 'is-used' : ''}`}
                        title={getCardPrimaryMeaning(c)}
                      >
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 26, height: 26 }}
                          onClick={() => speakText(c.word, { lang: state.settings.ttsLang })}
                        >
                          <Volume2 size={13} />
                        </button>
                        <strong>{c.word}</strong>
                        <span className="muted-text">— {getCardPrimaryMeaning(c)}</span>
                        {isUsedInRewrite && <CheckCircle2 size={14} className="accent-text-teal" />}
                      </div>
                    );
                  })}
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
            </div>
          )}

          {/* ==========================================================
              TAB 2: BƯỚC 3A — SPEAK OUT LOUD (RIÊNG BIỆT)
              ========================================================== */}
          {stepTab === 'speak' && (
            <div className="card stack-md">
              <div className="card-header">
                <div>
                  <span className="pill pill-purple">Bước 3A: Speak Out Loud</span>
                  <h3>Nói thành tiếng bằng tư duy tiếng Anh — {activeSession.title}</h3>
                  <p className="muted-text small-text">
                    Tóm tắt lại ý chính của bài vừa nghe/đọc và bày tỏ suy nghĩ của bạn bằng tiếng
                    Anh. Cố gắng lồng ghép các từ mới đã note ở Bước 2!
                  </p>
                </div>
                <span className="pill pill-soft">
                  Tổng thời gian đã nói: {activeSession.speakDurationSec}s
                </span>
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

          {/* ==========================================================
              TAB 3: BƯỚC 3B — REWRITE IN YOUR OWN WORDS (RIÊNG BIỆT)
              ========================================================== */}
          {stepTab === 'rewrite' && (
            <div className="card stack-md">
              <div className="card-header">
                <div>
                  <span className="pill pill-blue">
                    <PenLine size={13} /> Bước 3B: Rewrite in Your Own Words
                  </span>
                  <h3>Viết lại nội dung &amp; Vận dụng từ mới — {activeSession.title}</h3>
                </div>
                <span className="pill pill-teal">
                  Đã dùng {usedNewWords.length}/{linkedCards.length} từ mới
                </span>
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
                    onClick={() => {
                      logPractice('thinking', 1, activeSession.linkedTopicId, 100);
                    }}
                  >
                    <BookOpen size={14} /> Đánh dấu hoàn thành phiên luyện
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
