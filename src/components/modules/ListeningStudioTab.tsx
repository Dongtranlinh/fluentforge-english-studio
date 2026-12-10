import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Brain,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  FolderPlus,
  Globe,
  Headphones,
  HelpCircle,
  Keyboard,
  Link2,
  Maximize2,
  Mic,
  Minimize2,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Subtitles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  INTERNET_LISTENING_SOURCES,
  InternetListeningSource,
} from '../../data/listeningData';
import {
  enrichListeningTranscriptByAi,
  generateListeningQuizByAi,
} from '../../lib/gemini';
import {
  compareEnglishAttempt,
  isSpeechRecognitionSupported,
  speakText,
  startSpeechRecognition,
  stopSpeaking,
} from '../../lib/speech';
import {
  extractYouTubeVideoId,
  fetchYouTubeMetadata,
  formatSecondsClock,
  parseTranscriptText,
} from '../../lib/transcriptParser';
import {
  CefrLevel,
  ListeningLessonStatus,
  ListeningModeTab,
  ListeningVideoItem,
  ListeningVocabSuggestion,
  PartOfSpeech,
} from '../../types';
import { FocusExpandBox } from '../common/FocusExpandBox';

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          width?: number | string;
          height?: number | string;
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const STAGED_NOTES_STORAGE_KEY = 'fluentforge_listening_staged_notes_v1';

interface ListeningStagedNote {
  id: string;
  videoId: string;
  word: string;
  phonetic: string;
  partOfSpeech: PartOfSpeech;
  meaning: string;
  example: string;
  targetTopicId: string;
}

function cleanWordToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, '');
}

function splitWordTokenWithPunct(raw: string): {
  leadingPunct: string;
  displayBase: string;
  trailingPunct: string;
  cleanTarget: string;
} {
  const match = raw.match(/^([^A-Za-z0-9']*)([A-Za-z0-9']+(?:[-'][A-Za-z0-9']+)*)([^A-Za-z0-9']*)$/);
  if (!match) {
    return {
      leadingPunct: '',
      displayBase: raw,
      trailingPunct: '',
      cleanTarget: cleanWordToken(raw),
    };
  }
  return {
    leadingPunct: match[1] ?? '',
    displayBase: match[2] ?? raw,
    trailingPunct: match[3] ?? '',
    cleanTarget: cleanWordToken(match[2] ?? raw),
  };
}

function loadSavedStagedNotes(): ListeningStagedNote[] {
  try {
    const raw = localStorage.getItem(STAGED_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const ListeningStudioTab: React.FC = () => {
  const {
    state,
    setActiveTab,
    addListeningVideo,
    deleteListeningVideo,
    saveListeningQuiz,
    markListeningLineDone,
    saveListeningQuizScore,
    setListeningVideoStatus,
    addTopic,
    addCard,
    addCardsBulk,
    openTopicReview,
    openLibraryEditor,
    openReviewSchedule,
    practiceDeepLink,
    clearPracticeDeepLink,
    createThinkingSession,
    logPractice,
  } = useApp();

  // Hub state
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [levelFilter, setLevelFilter] = useState<'all' | CefrLevel>('all');
  const [onlyCustomVideos, setOnlyCustomVideos] = useState(false);
  const [myLessonsFilter, setMyLessonsFilter] = useState<'all' | ListeningLessonStatus | 'custom'>(
    'all'
  );
  const [showAllDiscovery, setShowAllDiscovery] = useState(false);
  const [sourceGroupFilter, setSourceGroupFilter] = useState<
    'all' | InternetListeningSource['group']
  >('all');
  const discoveryScrollRef = useRef<HTMLDivElement | null>(null);

  // Mode picker modal when selecting a video ("Khi chọn video để luyện sẽ hiện ra các chức năng để chọn")
  const [pickerVideoId, setPickerVideoId] = useState<string | null>(null);

  // Active Video Workspace state
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<ListeningModeTab>('dictation');
  const [rightTab, setRightTab] = useState<'subtitles' | 'vocab'>('subtitles');
  const [showTranslation, setShowTranslation] = useState(true);
  const [showIpa, setShowIpa] = useState(false);
  const [isWorkspaceFullscreen, setIsWorkspaceFullscreen] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(0);

  useEffect(() => {
    const vid = practiceDeepLink?.listeningVideoId;
    if (!vid) return;
    if (state.listeningVideos.some((v) => v.id === vid)) {
      setActiveVideoId(vid);
      if (practiceDeepLink.listeningMode) {
        setActiveMode(practiceDeepLink.listeningMode);
      }
      setActiveLineIdx(0);
    }
    clearPracticeDeepLink();
  }, [practiceDeepLink, state.listeningVideos, clearPracticeDeepLink]);

  // Save & Batch-Note vocab to Library state (Thinking-Studio style)
  const [vocabTargetTopicId, setVocabTargetTopicId] = useState<string>(
    state.topics[0]?.id ?? ''
  );
  const [stagedNotes, setStagedNotes] = useState<ListeningStagedNote[]>(loadSavedStagedNotes);
  const [manualNoteWord, setManualNoteWord] = useState('');
  const [manualNoteMeaning, setManualNoteMeaning] = useState('');
  const [showNewTopicBox, setShowNewTopicBox] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [notedWordFeedback, setNotedWordFeedback] = useState<string>('');
  const [savedVocabToast, setSavedVocabToast] = useState<{
    word: string;
    count?: number;
    cardId: string;
    topicId: string;
    topicTitle?: string;
  } | null>(null);

  // Creator ("Dán link YouTube") modal state
  const [showCreator, setShowCreator] = useState(false);
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newTitleVi, setNewTitleVi] = useState('');
  const [newChannel, setNewChannel] = useState('');
  const [newCategory, setNewCategory] = useState('Tổng hợp');
  const [newLevel, setNewLevel] = useState<CefrLevel>('B1');
  const [newThumbUrl, setNewThumbUrl] = useState('');
  const [newTranscriptRaw, setNewTranscriptRaw] = useState('');
  const [creatorLoading, setCreatorLoading] = useState(false);
  const [creatorError, setCreatorError] = useState('');
  const [useAiEnrich, setUseAiEnrich] = useState(true);

  // YouTube & HTML5 Video Player state
  const ytMountRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const seekGuardUntilRef = useRef<number>(0);
  const lineItemRefs = useRef<(HTMLButtonElement | HTMLDivElement | null)[]>([]);
  const [ytReady, setYtReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [loopSentence, setLoopSentence] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [videoDurationSec, setVideoDurationSec] = useState(0);

  // Dictation inline word-slots state
  const [slotValues, setSlotValues] = useState<string[]>([]);
  const [checkedMissedSlots, setCheckedMissedSlots] = useState<number[]>([]);
  const [revealFullSentence, setRevealFullSentence] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [dictationFeedback, setDictationFeedback] = useState<{
    ok: boolean;
    accuracy: number;
    message: string;
  } | null>(null);
  const slotRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Shadowing state
  const [isRecording, setIsRecording] = useState(false);
  const [shadowTranscript, setShadowTranscript] = useState('');
  const [shadowResult, setShadowResult] = useState<{
    accuracy: number;
    tokens: { word: string; matched: boolean }[];
  } | null>(null);
  const [shadowBlobUrl, setShadowBlobUrl] = useState<string | null>(null);
  const [shadowError, setShadowError] = useState('');
  const stopRecRef = useRef<(() => void) | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string>('');
  const autoAttemptedQuizVideoIdsRef = useRef<Set<string>>(new Set());

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.listeningVideos.filter((v) => {
      if (onlyCustomVideos && !v.isCustom) return false;
      if (levelFilter !== 'all' && v.level !== levelFilter) return false;
      if (!q) return true;
      return (
        v.titleEn.toLowerCase().includes(q) ||
        v.titleVi.toLowerCase().includes(q) ||
        v.channel.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    });
  }, [state.listeningVideos, searchQuery, levelFilter, onlyCustomVideos]);

  const featuredVideo = useMemo(() => {
    const incomplete = state.listeningVideos.find((v) => {
      const prog = state.listeningProgress[v.id];
      if (!prog) return true;
      return prog.dictatedLineIds.length < v.lines.length;
    });
    return incomplete ?? state.listeningVideos[0] ?? null;
  }, [state.listeningVideos, state.listeningProgress]);

  const customVideosCount = useMemo(
    () => state.listeningVideos.filter((v) => v.isCustom).length,
    [state.listeningVideos]
  );

  const getVideoStatus = useCallback(
    (v: ListeningVideoItem): ListeningLessonStatus => {
      const prog = state.listeningProgress[v.id];
      if (prog?.status) return prog.status;
      if (
        v.lines.length > 0 &&
        prog &&
        (prog.dictatedLineIds.length >= v.lines.length ||
          prog.shadowedLineIds.length >= v.lines.length)
      ) {
        return 'completed';
      }
      return 'in-progress';
    },
    [state.listeningProgress]
  );

  const myListeningLessons = useMemo(
    () =>
      state.listeningVideos.filter(
        (v) => Boolean(v.isCustom || state.listeningProgress[v.id])
      ),
    [state.listeningVideos, state.listeningProgress]
  );

  const listeningStatusCounts = useMemo(() => {
    const counts = {
      all: myListeningLessons.length,
      'in-progress': 0,
      completed: 0,
      archived: 0,
      custom: 0,
    };
    myListeningLessons.forEach((v) => {
      const st = getVideoStatus(v);
      counts[st] += 1;
      if (v.isCustom) counts.custom += 1;
    });
    return counts;
  }, [myListeningLessons, getVideoStatus]);

  const filteredMyLessons = useMemo(() => {
    if (myLessonsFilter === 'all') return myListeningLessons;
    if (myLessonsFilter === 'custom') return myListeningLessons.filter((v) => v.isCustom);
    return myListeningLessons.filter((v) => getVideoStatus(v) === myLessonsFilter);
  }, [myListeningLessons, myLessonsFilter, getVideoStatus]);

  // Allow Esc key to collapse workspace fullscreen
  useEffect(() => {
    if (!isWorkspaceFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsWorkspaceFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isWorkspaceFullscreen]);

  const pickerVideo = useMemo(
    () => state.listeningVideos.find((v) => v.id === pickerVideoId) ?? null,
    [state.listeningVideos, pickerVideoId]
  );

  const activeVideo = useMemo(
    () => state.listeningVideos.find((v) => v.id === activeVideoId) ?? null,
    [state.listeningVideos, activeVideoId]
  );

  const activeProgress = activeVideo ? state.listeningProgress[activeVideo.id] : undefined;

  // Persist staged listening vocab notes across reloads
  useEffect(() => {
    try {
      localStorage.setItem(STAGED_NOTES_STORAGE_KEY, JSON.stringify(stagedNotes));
    } catch {
      // ignore storage quota errors
    }
  }, [stagedNotes]);

  // Keep valid default target topic if topics list changes
  useEffect(() => {
    if (!vocabTargetTopicId || !state.topics.some((t) => t.id === vocabTargetTopicId)) {
      setVocabTargetTopicId(state.topics[0]?.id ?? '');
    }
  }, [state.topics, vocabTargetTopicId]);

  // Ensure every sentence has usable [startSec, endSec] boundaries for accurate video sync
  const activeLines = useMemo(() => {
    const raw = activeVideo?.lines ?? [];
    if (raw.length === 0) return [];
    const totalDur = videoDurationSec || activeVideo?.durationSec || 0;
    const hasMissingBounds = raw.some(
      (l) => l.startSec === undefined || l.endSec === undefined
    );
    if (!hasMissingBounds || totalDur <= 0) return raw;
    const step = totalDur / raw.length;
    return raw.map((l, idx) => {
      const start = l.startSec ?? Math.floor(idx * step);
      const end = l.endSec ?? Math.max(start + 1, Math.ceil((idx + 1) * step));
      return { ...l, startSec: start, endSec: end };
    });
  }, [activeVideo, videoDurationSec]);

  const currentLine = activeLines[activeLineIdx] ?? activeLines[0] ?? null;

  const videoStagedNotes = useMemo(
    () =>
      activeVideo
        ? stagedNotes.filter((n) => n.videoId === activeVideo.id)
        : [],
    [stagedNotes, activeVideo]
  );

  const currentLineWords = useMemo(
    () => (currentLine ? currentLine.text.split(/\s+/).filter(Boolean) : []),
    [currentLine]
  );

  const currentLineWordTokens = useMemo(
    () => currentLineWords.map(splitWordTokenWithPunct),
    [currentLineWords]
  );

  // Sync slotValues length whenever currentLine changes
  useEffect(() => {
    setSlotValues(Array(currentLineWords.length).fill(''));
    setCheckedMissedSlots([]);
  }, [currentLine?.id, currentLineWords.length]);

  // Keep active subtitle row visible when synced playback advances activeLineIdx
  useEffect(() => {
    if (activeMode === 'subtitles' || activeMode === 'quiz') {
      lineItemRefs.current[activeLineIdx]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [activeLineIdx, activeMode]);

  const filteredSources = useMemo(() => {
    if (sourceGroupFilter === 'all') return INTERNET_LISTENING_SOURCES;
    return INTERNET_LISTENING_SOURCES.filter((s) => s.group === sourceGroupFilter);
  }, [sourceGroupFilter]);

  const getVideoCompletionPct = useCallback(
    (v: ListeningVideoItem): number => {
      if (v.lines.length === 0) return 0;
      const prog = state.listeningProgress[v.id];
      if (!prog) return 0;
      const done = Math.max(prog.dictatedLineIds.length, prog.shadowedLineIds.length);
      return Math.min(100, Math.round((done / v.lines.length) * 100));
    },
    [state.listeningProgress]
  );

  const resetLineExerciseState = useCallback(() => {
    setSlotValues((prev) => Array(prev.length).fill(''));
    setCheckedMissedSlots([]);
    setRevealFullSentence(false);
    setDictationFeedback(null);
    setShadowTranscript('');
    setShadowResult(null);
    setShadowBlobUrl(null);
    setShadowError('');
  }, []);

  const startVideoInMode = useCallback(
    (videoId: string, mode: ListeningModeTab) => {
      stopSpeaking();
      setPickerVideoId(null);
      setActiveVideoId(videoId);
      setActiveMode(mode);
      setActiveLineIdx(0);
      setRightTab('subtitles');
      setQuizAnswers({});
      setQuizSubmitted(false);
      setQuizError('');
      setSavedVocabToast(null);
      resetLineExerciseState();
    },
    [resetLineExerciseState]
  );

  const handleRandomVideo = () => {
    const pool = filteredVideos.length > 0 ? filteredVideos : state.listeningVideos;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setPickerVideoId(pick.id);
  };

  // ==================== YOUTUBE IFRAME PLAYER API ====================
  useEffect(() => {
    if (!activeVideo?.youtubeId) {
      setYtReady(false);
      setIsPlaying(false);
      return;
    }

    let cancelled = false;

    const mountPlayer = () => {
      if (cancelled || !ytMountRef.current || !window.YT?.Player) return;
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore cleanup error
      }
      ytMountRef.current.innerHTML = '';
      const playerHost = document.createElement('div');
      ytMountRef.current.appendChild(playerHost);

      const player = new window.YT.Player(playerHost, {
        width: '100%',
        height: '100%',
        videoId: activeVideo.youtubeId!,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          cc_load_policy: 0,
        },
        events: {
          onReady: (ev) => {
            if (cancelled) return;
            ytPlayerRef.current = ev.target;
            setYtReady(true);
            setVideoDurationSec(ev.target.getDuration() || activeVideo.durationSec || 0);
            ev.target.setPlaybackRate(playbackRate);
          },
          onStateChange: (ev) => {
            if (cancelled) return;
            const YTState = window.YT?.PlayerState;
            if (YTState) {
              setIsPlaying(ev.data === YTState.PLAYING);
            }
          },
        },
      });
      ytPlayerRef.current = player;
    };

    if (window.YT?.Player) {
      mountPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(script);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        mountPlayer();
      };
    }

    return () => {
      cancelled = true;
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
      setYtReady(false);
      setIsPlaying(false);
    };
  }, [activeVideo?.id, activeVideo?.youtubeId]);

  // Unified time-sync handler used by both YouTube polling and HTML5 <video>
  const syncPlaybackAtTime = useCallback(
    (t: number, playingNow: boolean, seekFn: (sec: number) => void, pauseFn: () => void) => {
      if (!Number.isFinite(t)) return;
      if (Date.now() >= seekGuardUntilRef.current) {
        setCurrentTimeSec(t);
      }
      if (!playingNow || Date.now() < seekGuardUntilRef.current) return;

      if (activeMode === 'dictation' || activeMode === 'shadowing') {
        if (
          currentLine?.startSec !== undefined &&
          currentLine?.endSec !== undefined &&
          t >= currentLine.endSec - 0.12
        ) {
          if (loopSentence) {
            seekGuardUntilRef.current = Date.now() + 700;
            seekFn(currentLine.startSec);
            setCurrentTimeSec(currentLine.startSec);
          } else {
            pauseFn();
          }
        }
      } else if (activeMode === 'subtitles' || activeMode === 'quiz') {
        const matchedIdx = activeLines.findIndex(
          (l) =>
            l.startSec !== undefined &&
            l.endSec !== undefined &&
            t >= l.startSec - 0.15 &&
            t < l.endSec
        );
        if (matchedIdx !== -1 && matchedIdx !== activeLineIdx) {
          setActiveLineIdx(matchedIdx);
        }
      }
    },
    [activeMode, currentLine, loopSentence, activeLines, activeLineIdx]
  );

  // Poll YouTube player time & keep sentences synced across all modes
  useEffect(() => {
    if (!ytReady || !ytPlayerRef.current) return;
    const timer = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p) return;
      try {
        const t = p.getCurrentTime();
        const d = p.getDuration();
        if (Number.isFinite(d) && d > 0) setVideoDurationSec(d);
        syncPlaybackAtTime(
          t,
          isPlaying,
          (sec) => p.seekTo(sec, true),
          () => p.pauseVideo()
        );
      } catch {
        // ignore iframe access errors
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [ytReady, isPlaying, syncPlaybackAtTime]);

  // Cleanup speech/recording on unmount or video exit
  useEffect(() => {
    return () => {
      stopSpeaking();
      stopRecRef.current?.();
    };
  }, [activeVideoId]);

  const playCurrentSegment = useCallback(
    (forceTts = false) => {
      if (!currentLine) return;
      if (!forceTts && ytReady && ytPlayerRef.current && currentLine.startSec !== undefined) {
        seekGuardUntilRef.current = Date.now() + 700;
        setCurrentTimeSec(currentLine.startSec);
        ytPlayerRef.current.seekTo(currentLine.startSec, true);
        ytPlayerRef.current.setPlaybackRate(playbackRate);
        ytPlayerRef.current.playVideo();
        return;
      }
      if (!forceTts && htmlVideoRef.current && currentLine.startSec !== undefined) {
        seekGuardUntilRef.current = Date.now() + 700;
        htmlVideoRef.current.currentTime = currentLine.startSec;
        htmlVideoRef.current.playbackRate = playbackRate;
        setCurrentTimeSec(currentLine.startSec);
        void htmlVideoRef.current.play();
        return;
      }
      speakText(currentLine.text, {
        lang: state.settings.ttsLang,
        rate: playbackRate,
        volume: isMuted ? 0 : 1,
      });
    },
    [currentLine, ytReady, playbackRate, state.settings.ttsLang, isMuted]
  );

  const togglePlayPause = useCallback(() => {
    if (ytReady && ytPlayerRef.current) {
      if (isPlaying) {
        ytPlayerRef.current.pauseVideo();
      } else {
        if (
          (activeMode === 'dictation' || activeMode === 'shadowing') &&
          currentLine?.startSec !== undefined &&
          currentLine?.endSec !== undefined &&
          currentTimeSec >= currentLine.endSec - 0.15
        ) {
          seekGuardUntilRef.current = Date.now() + 700;
          ytPlayerRef.current.seekTo(currentLine.startSec, true);
          setCurrentTimeSec(currentLine.startSec);
        }
        ytPlayerRef.current.playVideo();
      }
      return;
    }
    if (htmlVideoRef.current) {
      if (isPlaying) {
        htmlVideoRef.current.pause();
      } else {
        if (
          (activeMode === 'dictation' || activeMode === 'shadowing') &&
          currentLine?.startSec !== undefined &&
          currentLine?.endSec !== undefined &&
          currentTimeSec >= currentLine.endSec - 0.15
        ) {
          seekGuardUntilRef.current = Date.now() + 700;
          htmlVideoRef.current.currentTime = currentLine.startSec;
          setCurrentTimeSec(currentLine.startSec);
        }
        void htmlVideoRef.current.play();
      }
      return;
    }
    playCurrentSegment(true);
  }, [ytReady, isPlaying, activeMode, currentLine, currentTimeSec, playCurrentSegment]);

  const seekRelative = useCallback(
    (deltaSec: number) => {
      const maxDur = videoDurationSec || activeVideo?.durationSec || 3600;
      const nextSec = Math.max(0, Math.min(maxDur, currentTimeSec + deltaSec));
      seekGuardUntilRef.current = Date.now() + 650;
      setCurrentTimeSec(nextSec);

      if (ytReady && ytPlayerRef.current) {
        ytPlayerRef.current.seekTo(nextSec, true);
      } else if (htmlVideoRef.current) {
        htmlVideoRef.current.currentTime = nextSec;
      }

      if (activeMode === 'subtitles' || activeMode === 'quiz') {
        const matchedIdx = activeLines.findIndex(
          (l) =>
            l.startSec !== undefined &&
            l.endSec !== undefined &&
            nextSec >= l.startSec &&
            nextSec < l.endSec
        );
        if (matchedIdx !== -1) {
          setActiveLineIdx(matchedIdx);
        }
      }
    },
    [videoDurationSec, activeVideo?.durationSec, currentTimeSec, ytReady, activeMode, activeLines]
  );

  const handleChangeSpeed = useCallback(
    (rate: number) => {
      setPlaybackRate(rate);
      if (ytReady && ytPlayerRef.current) {
        ytPlayerRef.current.setPlaybackRate(rate);
      }
      if (htmlVideoRef.current) {
        htmlVideoRef.current.playbackRate = rate;
      }
    },
    [ytReady]
  );

  const handleToggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    if (ytReady && ytPlayerRef.current) {
      if (next) ytPlayerRef.current.mute();
      else ytPlayerRef.current.unMute();
    }
    if (htmlVideoRef.current) {
      htmlVideoRef.current.muted = next;
    }
  }, [isMuted, ytReady]);

  const jumpToLine = useCallback(
    (idx: number, autoPlay = true) => {
      if (idx < 0 || idx >= activeLines.length) return;
      setActiveLineIdx(idx);
      resetLineExerciseState();
      const target = activeLines[idx];
      if (target?.startSec !== undefined) {
        seekGuardUntilRef.current = Date.now() + 700;
        setCurrentTimeSec(target.startSec);
      }
      if (autoPlay && target) {
        if (ytReady && ytPlayerRef.current && target.startSec !== undefined) {
          ytPlayerRef.current.seekTo(target.startSec, true);
          ytPlayerRef.current.playVideo();
        } else if (htmlVideoRef.current && target.startSec !== undefined) {
          htmlVideoRef.current.currentTime = target.startSec;
          void htmlVideoRef.current.play();
        } else {
          speakText(target.text, {
            lang: state.settings.ttsLang,
            rate: playbackRate,
            volume: isMuted ? 0 : 1,
          });
        }
      }
      if (activeMode === 'dictation') {
        window.setTimeout(() => {
          slotRefs.current[0]?.focus();
        }, 40);
      }
    },
    [
      activeLines,
      resetLineExerciseState,
      ytReady,
      state.settings.ttsLang,
      playbackRate,
      isMuted,
      activeMode,
    ]
  );

  // ==================== DICTATION INLINE SLOTS & SHORTCUTS ====================
  const typedCleanWords = useMemo(
    () => slotValues.map((val) => cleanWordToken(val ?? '')),
    [slotValues]
  );

  const handleSlotChange = useCallback(
    (idx: number, rawVal: string) => {
      setCheckedMissedSlots((prev) => prev.filter((i) => i !== idx));

      if (/\s/.test(rawVal)) {
        const trailingSpace = /\s$/.test(rawVal);
        const parts = rawVal.trim().split(/\s+/).filter(Boolean);
        setSlotValues((prev) => {
          const next = Array.from(
            { length: currentLineWords.length },
            (_, k) => prev[k] ?? ''
          );
          if (parts.length === 0) {
            next[idx] = '';
          } else {
            parts.forEach((part, offset) => {
              if (idx + offset < next.length) {
                next[idx + offset] = part;
              }
            });
          }
          return next;
        });

        const nextFocusIdx = Math.min(
          currentLineWords.length - 1,
          idx + (trailingSpace ? Math.max(1, parts.length) : Math.max(1, parts.length - 1))
        );
        window.requestAnimationFrame(() => {
          slotRefs.current[nextFocusIdx]?.focus();
        });
        return;
      }

      setSlotValues((prev) => {
        const next = Array.from(
          { length: currentLineWords.length },
          (_, k) => prev[k] ?? ''
        );
        next[idx] = rawVal;
        return next;
      });
    },
    [currentLineWords.length]
  );

  const handleRevealNextHintWord = useCallback(() => {
    if (!currentLine || currentLineWordTokens.length === 0) return;
    const targetIdx = currentLineWordTokens.findIndex(
      (tok, i) => cleanWordToken(slotValues[i] ?? '') !== tok.cleanTarget
    );
    if (targetIdx === -1) return;

    const hintValue = currentLineWordTokens[targetIdx].displayBase;
    setSlotValues((prev) => {
      const next = Array.from(
        { length: currentLineWordTokens.length },
        (_, k) => prev[k] ?? ''
      );
      next[targetIdx] = hintValue;
      return next;
    });
    setCheckedMissedSlots((prev) => prev.filter((i) => i !== targetIdx));

    const nextIdx = Math.min(currentLineWordTokens.length - 1, targetIdx + 1);
    window.requestAnimationFrame(() => {
      slotRefs.current[nextIdx]?.focus();
    });
  }, [currentLine, currentLineWordTokens, slotValues]);

  const handleCheckDictation = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!activeVideo || !currentLine) return;
      const joinedInput = slotValues
        .map((s) => s.trim())
        .filter(Boolean)
        .join(' ');
      if (!joinedInput) return;

      const missed = currentLineWordTokens
        .map((tok, idx) =>
          cleanWordToken(slotValues[idx] ?? '') === tok.cleanTarget ? -1 : idx
        )
        .filter((idx) => idx >= 0);
      setCheckedMissedSlots(missed);

      const cmp = compareEnglishAttempt(currentLine.text, joinedInput);
      const isOk = cmp.accuracy >= 85;
      setDictationFeedback({
        ok: isOk,
        accuracy: cmp.accuracy,
        message: isOk
          ? `Chính xác ${cmp.accuracy}%! Tuyệt vời.`
          : `Khớp ${cmp.accuracy}%. Các ô màu cam là từ chưa khớp — nghe lại hoặc bấm Gợi ý.`,
      });

      if (isOk) {
        markListeningLineDone(activeVideo.id, 'dictation', currentLine.id);
        logPractice('listening', 1, undefined, cmp.accuracy, {
          isCorrect: true,
          durationSec: 15,
        });
        if (autoAdvance && activeLineIdx + 1 < activeLines.length) {
          window.setTimeout(() => {
            jumpToLine(activeLineIdx + 1, true);
          }, 650);
        }
      }
    },
    [
      activeVideo,
      currentLine,
      slotValues,
      currentLineWordTokens,
      markListeningLineDone,
      logPractice,
      autoAdvance,
      activeLineIdx,
      activeLines.length,
      jumpToLine,
    ]
  );

  const handleSlotKeyDown = useCallback(
    (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleCheckDictation();
      } else if (e.key === 'Backspace' && !(slotValues[idx] ?? '') && idx > 0) {
        e.preventDefault();
        slotRefs.current[idx - 1]?.focus();
      } else if (
        e.key === 'ArrowLeft' &&
        e.currentTarget.selectionStart === 0 &&
        e.currentTarget.selectionEnd === 0 &&
        idx > 0
      ) {
        e.preventDefault();
        slotRefs.current[idx - 1]?.focus();
      } else if (
        e.key === 'ArrowRight' &&
        e.currentTarget.selectionStart === (slotValues[idx] ?? '').length &&
        idx + 1 < currentLineWords.length
      ) {
        e.preventDefault();
        slotRefs.current[idx + 1]?.focus();
      }
    },
    [handleCheckDictation, slotValues, currentLineWords.length]
  );

  // Global Alt+ shortcuts across Listening Workspace (Alt+Space, Alt+J/L -5s/+5s, Alt+R/H/V/S, Alt+Arrows)
  useEffect(() => {
    if (!activeVideo) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const keyLower = e.key.toLowerCase();

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (keyLower === 'j') {
        e.preventDefault();
        seekRelative(-5);
      } else if (keyLower === 'l') {
        e.preventDefault();
        seekRelative(5);
      } else if (keyLower === 'r') {
        e.preventDefault();
        playCurrentSegment(false);
      } else if (keyLower === 's') {
        e.preventDefault();
        handleChangeSpeed(playbackRate === 0.8 ? 1 : 0.8);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (activeLineIdx > 0) jumpToLine(activeLineIdx - 1, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (activeLineIdx + 1 < activeLines.length) jumpToLine(activeLineIdx + 1, true);
      } else if (activeMode === 'dictation' && keyLower === 'h') {
        e.preventDefault();
        handleRevealNextHintWord();
      } else if (activeMode === 'dictation' && keyLower === 'v') {
        e.preventDefault();
        setRevealFullSentence((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeVideo,
    activeMode,
    togglePlayPause,
    seekRelative,
    playCurrentSegment,
    handleRevealNextHintWord,
    handleChangeSpeed,
    playbackRate,
    activeLineIdx,
    activeLines.length,
    jumpToLine,
  ]);

  // ==================== SHADOWING LOGIC ====================
  const startShadowRecording = async () => {
    if (!currentLine) return;
    setShadowError('');
    setShadowResult(null);
    setShadowTranscript('');
    setShadowBlobUrl(null);
    setIsRecording(true);

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        recChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) recChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(recChunksRef.current, { type: 'audio/webm' });
          setShadowBlobUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      }
    } catch {
      // Optional audio recording
    }

    if (isSpeechRecognitionSupported()) {
      stopRecRef.current = startSpeechRecognition({
        lang: state.settings.ttsLang,
        continuous: true,
        onResult: (text) => {
          setShadowTranscript(text);
          const cmp = compareEnglishAttempt(currentLine.text, text);
          setShadowResult(cmp);
        },
        onError: (msg) => setShadowError(msg),
      });
    } else {
      setShadowError(
        'Trình duyệt chưa hỗ trợ Speech-to-Text; bạn vẫn có thể thu âm và tự nghe lại bên dưới.'
      );
    }
  };

  const stopShadowRecording = () => {
    stopRecRef.current?.();
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (activeVideo && currentLine) {
      const score = shadowResult?.accuracy ?? 80;
      if (score >= 60 || !isSpeechRecognitionSupported()) {
        markListeningLineDone(activeVideo.id, 'shadowing', currentLine.id);
      }
      logPractice('listening', 1, undefined, score, {
        isCorrect: score >= 70,
        durationSec: 15,
      });
    }
  };

  // ==================== AI QUIZ GENERATION ====================
  const handleGenerateQuiz = useCallback(
    async (force = false) => {
      if (!activeVideo) return;
      if (!force && activeVideo.quizQuestions && activeVideo.quizQuestions.length > 0) return;

      setQuizError('');
      if (!state.settings.geminiApiKey.trim()) {
        setQuizError(
          'Chưa có Gemini API Key. Hãy nhập Gemini API Key trong phần Cài đặt để tự động tạo câu hỏi Quiz cho video này.'
        );
        return;
      }
      if (activeVideo.lines.length === 0) {
        setQuizError(
          'Video này chưa có phụ đề/transcript nên không thể tự động tạo câu hỏi Quiz.'
        );
        return;
      }

      setQuizLoading(true);
      try {
        const transcriptText = activeVideo.lines.map((l) => l.text).join(' ');
        const generated = await generateListeningQuizByAi({
          apiKey: state.settings.geminiApiKey,
          title: activeVideo.titleEn,
          level: activeVideo.level,
          transcriptText,
        });
        saveListeningQuiz(activeVideo.id, generated);
        setQuizAnswers({});
        setQuizSubmitted(false);
      } catch (err) {
        setQuizError(
          err instanceof Error
            ? err.message
            : 'Không thể tạo câu hỏi Quiz. Vui lòng kiểm tra kết nối mạng hoặc Gemini API Key.'
        );
      } finally {
        setQuizLoading(false);
      }
    },
    [activeVideo, state.settings.geminiApiKey, saveListeningQuiz]
  );

  // Auto-trigger Quiz generation once when switching to Quiz tab if video has no quiz yet
  useEffect(() => {
    if (
      activeVideo &&
      activeMode === 'quiz' &&
      (!activeVideo.quizQuestions || activeVideo.quizQuestions.length === 0) &&
      !quizLoading &&
      !autoAttemptedQuizVideoIdsRef.current.has(activeVideo.id)
    ) {
      autoAttemptedQuizVideoIdsRef.current.add(activeVideo.id);
      void handleGenerateQuiz(false);
    }
  }, [activeVideo, activeMode, quizLoading, handleGenerateQuiz]);

  // ==================== CREATOR: PASTE YOUTUBE + TRANSCRIPT ====================
  const handleYoutubeUrlChange = async (val: string) => {
    setNewYoutubeUrl(val);
    const id = extractYouTubeVideoId(val);
    if (!id) return;
    const meta = await fetchYouTubeMetadata(id);
    if (meta.title && !newTitleEn.trim()) setNewTitleEn(meta.title);
    if (meta.author && !newChannel.trim()) setNewChannel(meta.author);
    if (meta.thumbnailUrl) setNewThumbUrl(meta.thumbnailUrl);
  };

  const handleUploadSubtitleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setNewTranscriptRaw(String(reader.result ?? ''));
      if (!newTitleEn.trim()) {
        setNewTitleEn(file.name.replace(/\.[^.]+$/, ''));
      }
    };
    reader.readAsText(file);
  };

  const handleSaveNewVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatorError('');
    const ytId = extractYouTubeVideoId(newYoutubeUrl);
    let parsedLines = parseTranscriptText(newTranscriptRaw);

    if (!newTitleEn.trim() && !ytId) {
      setCreatorError('Hãy nhập tiêu đề video hoặc dán link YouTube hợp lệ.');
      return;
    }
    if (parsedLines.length === 0) {
      setCreatorError(
        'Vui lòng dán nội dung phụ đề/transcript (hỗ trợ .srt, .vtt hoặc từng câu tiếng Anh) để luyện Dictation, Shadowing và Quiz.'
      );
      return;
    }

    setCreatorLoading(true);
    let resolvedTitleVi = newTitleVi.trim();
    let vocabSuggestions: ListeningVocabSuggestion[] = [];

    if (useAiEnrich && state.settings.geminiApiKey.trim()) {
      try {
        const enriched = await enrichListeningTranscriptByAi({
          apiKey: state.settings.geminiApiKey,
          title: newTitleEn.trim() || 'English Video',
          rawLines: parsedLines.map((l) => l.text),
        });
        resolvedTitleVi = resolvedTitleVi || enriched.titleVi;
        parsedLines = parsedLines.map((l, idx) => ({
          ...l,
          translationVi: enriched.lines[idx]?.translationVi || l.translationVi,
        }));
        vocabSuggestions = enriched.vocabSuggestions;
      } catch {
        // Fallback silently to raw parsed lines if AI enrich fails
      }
    }

    const created = addListeningVideo({
      titleEn: newTitleEn.trim() || `YouTube Video (${ytId})`,
      titleVi: resolvedTitleVi || newTitleEn.trim(),
      channel: newChannel.trim() || 'YouTube',
      category: newCategory,
      level: newLevel,
      youtubeId: ytId ?? undefined,
      videoUrl: !ytId && newYoutubeUrl.trim() ? newYoutubeUrl.trim() : undefined,
      thumbnailUrl: newThumbUrl || undefined,
      durationLabel: `${parsedLines.length} câu`,
      lines: parsedLines,
      vocabSuggestions,
    });

    setCreatorLoading(false);
    setShowCreator(false);
    setNewYoutubeUrl('');
    setNewTitleEn('');
    setNewTitleVi('');
    setNewChannel('');
    setNewThumbUrl('');
    setNewTranscriptRaw('');
    setPickerVideoId(created.id);
  };

  const stageWordNote = useCallback(
    (payload: {
      word: string;
      meaning?: string;
      phonetic?: string;
      partOfSpeech?: PartOfSpeech;
      example?: string;
    }) => {
      if (!activeVideo) return;
      const cleaned = payload.word.trim().replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '');
      if (!cleaned) return;
      const defaultTopicId =
        vocabTargetTopicId && state.topics.some((t) => t.id === vocabTargetTopicId)
          ? vocabTargetTopicId
          : state.topics[0]?.id ?? '';

      setStagedNotes((prev) => {
        const exists = prev.some(
          (n) => n.videoId === activeVideo.id && n.word.toLowerCase() === cleaned.toLowerCase()
        );
        if (exists) return prev;
        const nextItem: ListeningStagedNote = {
          id: `ln_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          videoId: activeVideo.id,
          word: cleaned,
          phonetic: payload.phonetic ?? '',
          partOfSpeech: payload.partOfSpeech ?? '',
          meaning: payload.meaning ?? '',
          example: (payload.example ?? currentLine?.text ?? '').trim(),
          targetTopicId: defaultTopicId,
        };
        return [nextItem, ...prev];
      });
      setNotedWordFeedback(cleaned);
    },
    [activeVideo, vocabTargetTopicId, state.topics, currentLine?.text]
  );

  const handleAddManualStagedNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualNoteWord.trim()) return;
    stageWordNote({
      word: manualNoteWord,
      meaning: manualNoteMeaning.trim(),
      example: currentLine?.text ?? '',
    });
    setManualNoteWord('');
    setManualNoteMeaning('');
  };

  const handleUpdateStagedNote = (id: string, patch: Partial<ListeningStagedNote>) => {
    setStagedNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const handleRemoveStagedNote = (id: string) => {
    setStagedNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleCreateQuickTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    const created = addTopic({
      title: newTopicTitle.trim(),
      description: activeVideo ? `Từ vựng từ video: ${activeVideo.titleEn}` : 'Từ vựng Luyện nghe',
      category: 'listening',
    });
    setVocabTargetTopicId(created.id);
    if (activeVideo) {
      setStagedNotes((prev) =>
        prev.map((n) => (n.videoId === activeVideo.id ? { ...n, targetTopicId: created.id } : n))
      );
    }
    setNewTopicTitle('');
    setShowNewTopicBox(false);
  };

  const handleSaveStagedBatch = () => {
    if (!activeVideo || videoStagedNotes.length === 0) return;
    const fallbackTopicId =
      vocabTargetTopicId && state.topics.some((t) => t.id === vocabTargetTopicId)
        ? vocabTargetTopicId
        : state.topics[0]?.id;
    if (!fallbackTopicId) return;

    const grouped = new Map<string, ListeningStagedNote[]>();
    videoStagedNotes.forEach((n) => {
      const tid =
        n.targetTopicId && state.topics.some((t) => t.id === n.targetTopicId)
          ? n.targetTopicId
          : fallbackTopicId;
      const arr = grouped.get(tid) ?? [];
      arr.push(n);
      grouped.set(tid, arr);
    });

    let totalSaved = 0;
    let firstTopicId = fallbackTopicId;
    let firstCardId: string | undefined;

    grouped.forEach((items, tid) => {
      const createdCards = addCardsBulk(
        tid,
        items.map((item) => ({
          word: item.word,
          phonetic: item.phonetic,
          partOfSpeech: item.partOfSpeech,
          meaning: item.meaning || 'Chưa cập nhật nghĩa',
          example: item.example,
          notes: `Luyện nghe: ${activeVideo.titleEn}`,
        }))
      );
      totalSaved += createdCards.length;
      if (!firstCardId && createdCards[0]) {
        firstCardId = createdCards[0].id;
        firstTopicId = tid;
      }
    });

    const targetTopicObj = state.topics.find((t) => t.id === firstTopicId);
    setStagedNotes((prev) => prev.filter((n) => n.videoId !== activeVideo.id));
    setSavedVocabToast({
      word: `${totalSaved} từ mới`,
      count: totalSaved,
      cardId: firstCardId ?? '',
      topicId: firstTopicId,
      topicTitle: targetTopicObj?.title ?? 'Topic',
    });
  };

  const handleSaveSuggestedWord = (v: ListeningVocabSuggestion) => {
    const targetTopic =
      vocabTargetTopicId && state.topics.some((t) => t.id === vocabTargetTopicId)
        ? vocabTargetTopicId
        : state.topics[0]?.id;
    if (!targetTopic) return;
    const card = addCard({
      topicId: targetTopic,
      word: v.word,
      phonetic: v.phonetic,
      partOfSpeech: v.partOfSpeech,
      meaning: v.meaning,
      example: v.example,
    });
    const topicTitle = state.topics.find((t) => t.id === targetTopic)?.title;
    setSavedVocabToast({ word: v.word, cardId: card.id, topicId: targetTopic, topicTitle });
  };

  const handleSendVideoToThinking = (video: ListeningVideoItem) => {
    const transcript = video.lines.map((l) => l.text).join('\n');
    createThinkingSession({
      title: video.titleEn,
      sourceType: 'video',
      sourceUrl: video.youtubeId
        ? `https://www.youtube.com/watch?v=${video.youtubeId}`
        : video.videoUrl ?? '',
      contentText: transcript,
    });
    setActiveTab('practice');
  };

  // ==================== RENDER: ACTIVE VIDEO WORKSPACE ====================
  if (activeVideo) {
    const dictatedCount = activeProgress?.dictatedLineIds.length ?? 0;
    const shadowedCount = activeProgress?.shadowedLineIds.length ?? 0;
    const totalCount = Math.max(1, activeLines.length);
    const activeDoneCount = activeMode === 'shadowing' ? shadowedCount : dictatedCount;
    const pctDone = Math.min(100, Math.round((activeDoneCount / totalCount) * 100));

    const quizQuestions = activeVideo.quizQuestions ?? [];
    const quizAnsweredCount = Object.keys(quizAnswers).length;
    const quizCorrectCount = quizSubmitted
      ? quizQuestions.filter((q) => quizAnswers[q.id] === q.correctIndex).length
      : 0;

    return (
      <div
        className={`stack-md listening-workspace-shell view-enter ${
          isWorkspaceFullscreen ? 'is-fullscreen' : ''
        }`}
      >
        {/* Top Workspace Header */}
        <header className="listening-workspace-topbar">
          <div className="toolbar-group" style={{ minWidth: 0, flex: 1 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                stopSpeaking();
                setActiveVideoId(null);
                setIsWorkspaceFullscreen(false);
              }}
            >
              <ArrowLeft size={14} /> Video
            </button>
            <div style={{ minWidth: 0, flex: 1 }}>
              <strong className="listening-ws-title">{activeVideo.titleEn}</strong>
              <div className="small-text muted-text">
                {activeVideo.channel} • {activeVideo.level} • {activeLines.length} câu
              </div>
            </div>
          </div>

          <div className="toolbar-group">
            <div className="segmented" role="tablist" aria-label="Chế độ luyện nghe">
              {(
                [
                  { id: 'dictation', label: 'Dictation', icon: <Headphones size={14} /> },
                  { id: 'shadowing', label: 'Shadowing', icon: <Mic size={14} /> },
                  { id: 'quiz', label: 'Quiz', icon: <HelpCircle size={14} /> },
                  { id: 'subtitles', label: 'Subtitles', icon: <Subtitles size={14} /> },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={activeMode === m.id ? 'active' : ''}
                  onClick={() => setActiveMode(m.id)}
                >
                  {m.icon} {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleSendVideoToThinking(activeVideo)}
              title="Đưa transcript video này sang tab Luyện tư duy để note từ & rewrite"
            >
              <Brain size={14} /> Luyện tư duy
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                openReviewSchedule({
                  tab: 'overall',
                  pillar: 'listening',
                  targetId: activeVideo.id,
                  subMode: activeMode,
                })
              }
              title="Xếp lịch học cho video nghe này"
            >
              <CalendarClock size={14} /> Sắp xếp lịch
            </button>

            <div className="segmented" aria-label="Trạng thái bài nghe">
              {(
                [
                  { id: 'in-progress', label: 'Đang nghe', icon: <Clock size={12} /> },
                  { id: 'completed', label: 'Hoàn thành', icon: <CheckCircle2 size={12} /> },
                  { id: 'archived', label: 'Lưu trữ', icon: <Archive size={12} /> },
                ] as const
              ).map((st) => {
                const activeSt = getVideoStatus(activeVideo);
                return (
                  <button
                    key={st.id}
                    type="button"
                    className={activeSt === st.id ? 'active' : ''}
                    onClick={() => setListeningVideoStatus(activeVideo.id, st.id)}
                    title={`Đánh dấu bài nghe: ${st.label}`}
                  >
                    {st.icon} {st.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setIsWorkspaceFullscreen((v) => !v)}
              title={isWorkspaceFullscreen ? 'Thu gọn (Esc)' : 'Mở to tập trung'}
            >
              {isWorkspaceFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        </header>

        {/* Main 2-Column Workspace */}
        <div className="listening-workspace-grid">
          {/* LEFT COLUMN: Video Player + Mode Interactive Deck (or Subtitles in Quiz mode) */}
          <div className="stack-md">
            <div className="card listening-player-card">
              <div className="listening-video-frame">
                {activeVideo.youtubeId ? (
                  <div ref={ytMountRef} className="listening-yt-mount" />
                ) : activeVideo.videoUrl ? (
                  <video
                    ref={htmlVideoRef}
                    controls
                    src={activeVideo.videoUrl}
                    className="full-width"
                    onLoadedMetadata={(e) => {
                      const dur = e.currentTarget.duration;
                      if (Number.isFinite(dur) && dur > 0) setVideoDurationSec(dur);
                    }}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onTimeUpdate={(e) => {
                      const vid = e.currentTarget;
                      syncPlaybackAtTime(
                        vid.currentTime,
                        !vid.paused,
                        (sec) => {
                          vid.currentTime = sec;
                        },
                        () => vid.pause()
                      );
                    }}
                  />
                ) : (
                  <div className="listening-no-video-box">
                    <Headphones size={34} />
                    <strong>Chế độ nghe Audio / TTS</strong>
                    <span className="small-text muted-text">
                      Video này chưa gắn link YouTube — bấm Phát bên dưới để nghe từng câu.
                    </span>
                  </div>
                )}
              </div>

              {/* Media Playback Control Deck */}
              <div className="listening-controls-bar">
                <div className="toolbar-group">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Câu trước (Alt+←)"
                    disabled={activeLineIdx <= 0}
                    onClick={() => jumpToLine(activeLineIdx - 1, true)}
                  >
                    <SkipBack size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    title="Lùi 5 giây (Alt+J)"
                    onClick={() => seekRelative(-5)}
                  >
                    <RotateCcw size={13} /> -5s
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    title="Phát / Tạm dừng (Alt+Space)"
                    onClick={togglePlayPause}
                  >
                    {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                    {isPlaying ? 'Tạm dừng' : 'Phát'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    title="Tiến 5 giây (Alt+L)"
                    onClick={() => seekRelative(5)}
                  >
                    +5s <RotateCw size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                    onClick={handleToggleMute}
                  >
                    {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  </button>
                  <button
                    type="button"
                    className={`icon-btn ${loopSentence ? 'is-active-icon' : ''}`}
                    title="Lặp lại đoạn câu hiện tại"
                    onClick={() => setLoopSentence((v) => !v)}
                  >
                    <Repeat size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Câu tiếp theo (Alt+→)"
                    disabled={activeLineIdx + 1 >= activeLines.length}
                    onClick={() => jumpToLine(activeLineIdx + 1, true)}
                  >
                    <SkipForward size={15} />
                  </button>
                </div>

                <div className="toolbar-group">
                  <span className="small-text muted-text" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatSecondsClock(currentTimeSec)} /{' '}
                    {formatSecondsClock(videoDurationSec || activeVideo.durationSec)}
                  </span>
                  <div className="segmented" aria-label="Tốc độ phát">
                    {[0.8, 1, 1.2].map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={playbackRate === r ? 'active' : ''}
                        onClick={() => handleChangeSpeed(r)}
                      >
                        {r}x
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => playCurrentSegment(true)}
                    title="Đọc câu hiện tại bằng giọng mẫu TTS (dùng khi không nghe kịp trong video)"
                  >
                    <Volume2 size={14} /> Nghe TTS
                  </button>
                </div>
              </div>
            </div>

            {/* LEFT BOTTOM: Interactive Deck depending on activeMode */}
            {activeMode === 'dictation' && currentLine && (
              <form onSubmit={handleCheckDictation} className="card stack-md panel-enter">
                {/* Inline Word-Slot Inputs directly on horizontal lines */}
                <div
                  className="dictation-slots-row"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) {
                      const firstMissing = currentLineWordTokens.findIndex(
                        (tok, idx) => cleanWordToken(slotValues[idx] ?? '') !== tok.cleanTarget
                      );
                      slotRefs.current[firstMissing >= 0 ? firstMissing : 0]?.focus();
                    }
                  }}
                >
                  {currentLineWordTokens.map((tok, idx) => {
                    const currentVal = slotValues[idx] ?? '';
                    const typedMatch =
                      tok.cleanTarget.length > 0 && typedCleanWords[idx] === tok.cleanTarget;
                    const isMissed = checkedMissedSlots.includes(idx);
                    const chWidth = Math.max(
                      4,
                      Math.min(18, Math.max(tok.cleanTarget.length, currentVal.length) + 1.5)
                    );
                    return (
                      <span
                        key={`${currentLine.id}_${idx}`}
                        className={`dictation-inline-slot ${typedMatch ? 'is-hit' : ''} ${
                          isMissed ? 'is-miss' : ''
                        }`}
                      >
                        {tok.leadingPunct && (
                          <span className="dictation-slot-punct">{tok.leadingPunct}</span>
                        )}
                        <input
                          ref={(el) => {
                            slotRefs.current[idx] = el;
                          }}
                          type="text"
                          autoComplete="off"
                          autoCapitalize="off"
                          spellCheck={false}
                          aria-label={`Từ thứ ${idx + 1}`}
                          className="dictation-inline-slot-input"
                          style={{ width: `${chWidth}ch` }}
                          value={currentVal}
                          onChange={(e) => handleSlotChange(idx, e.target.value)}
                          onKeyDown={(e) => handleSlotKeyDown(idx, e)}
                        />
                        {tok.trailingPunct && (
                          <span className="dictation-slot-punct">{tok.trailingPunct}</span>
                        )}
                      </span>
                    );
                  })}
                </div>

                {/* Single-sentence Reveal Box (only reveals CURRENT sentence here, never right panel) */}
                {revealFullSentence && (
                  <div className="feedback-box is-success" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <span className="small-text muted-text" style={{ marginRight: 6 }}>
                        Câu đang nghe:
                      </span>
                      <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem' }}>
                        {currentLine.text}
                      </strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setSlotValues(currentLineWordTokens.map((t) => t.displayBase));
                        setCheckedMissedSlots([]);
                      }}
                    >
                      Điền vào ô
                    </button>
                  </div>
                )}

                {/* Quick Shortcut Buttons (Nút tắt thao tác) */}
                <div className="dictation-shortcuts-bar">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    title="Kiểm tra đáp án (Enter)"
                    onClick={() => handleCheckDictation()}
                  >
                    <CheckCircle2 size={14} /> Kiểm tra <code>Enter</code>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={togglePlayPause}
                    title="Phát / Tạm dừng video (Alt+Space)"
                  >
                    {isPlaying ? <Pause size={13} /> : <Play size={13} />}{' '}
                    {isPlaying ? 'Dừng' : 'Phát'} <code>Alt+Space</code>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => seekRelative(-5)}
                    title="Lùi 5 giây (Alt+J)"
                  >
                    <RotateCcw size={13} /> -5s <code>Alt+J</code>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => seekRelative(5)}
                    title="Tiến 5 giây (Alt+L)"
                  >
                    +5s <RotateCw size={13} /> <code>Alt+L</code>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => playCurrentSegment(false)}
                    title="Phát lại câu đang chép (Alt+R)"
                  >
                    <RotateCcw size={13} /> Nghe lại <code>Alt+R</code>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleRevealNextHintWord}
                    title="Hiện thêm 1 từ gợi ý (Alt+H)"
                  >
                    <Sparkles size={13} /> Gợi ý 1 từ <code>Alt+H</code>
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${revealFullSentence ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setRevealFullSentence((v) => !v)}
                    title="Hiện hoặc ẩn riêng câu đang nghe (Alt+V)"
                  >
                    {revealFullSentence ? <EyeOff size={13} /> : <Eye size={13} />}{' '}
                    {revealFullSentence ? 'Ẩn câu' : 'Hiện cả câu'} <code>Alt+V</code>
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${playbackRate === 0.8 ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => handleChangeSpeed(playbackRate === 0.8 ? 1 : 0.8)}
                    title="Chuyển nhanh tốc độ chậm 0.8x (Alt+S)"
                  >
                    0.8x <code>Alt+S</code>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={activeLineIdx + 1 >= activeLines.length}
                    onClick={() => jumpToLine(activeLineIdx + 1, true)}
                    title="Chuyển sang câu tiếp (Alt+→)"
                  >
                    Câu tiếp <ArrowRight size={13} />
                  </button>
                </div>

                {dictationFeedback && (
                  <div
                    className={`feedback-box ${
                      dictationFeedback.ok ? 'is-success' : 'is-warning'
                    }`}
                  >
                    <span>{dictationFeedback.message}</span>
                  </div>
                )}

                {/* Vietnamese Hint + Proper Nouns */}
                {(showTranslation && currentLine.translationVi) ||
                (currentLine.properNouns && currentLine.properNouns.length > 0) ? (
                  <div className="context-banner stack-sm" style={{ gap: '0.35rem' }}>
                    {showTranslation && currentLine.translationVi && (
                      <div className="small-text">
                        <span className="muted-text">Nghĩa gợi ý: </span>
                        {currentLine.translationVi}
                      </div>
                    )}
                    {currentLine.properNouns && currentLine.properNouns.length > 0 && (
                      <div className="toolbar-group small-text">
                        <span className="muted-text">Danh từ riêng:</span>
                        {currentLine.properNouns.map((pn) => (
                          <span key={pn} className="pill pill-amber">
                            {pn}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}

                <div className="shortcut-hint-strip">
                  <Keyboard size={13} />
                  <span>
                    Gõ trực tiếp trên từng gạch ngang • <code>Space</code> qua từ tiếp •{' '}
                    <code>Alt+Space</code> Phát/Dừng • <code>Alt+J / L</code> Lùi/Tiến 5s •{' '}
                    <code>Alt+R</code> Nghe lại câu • <code>Alt+H</code> Gợi ý •{' '}
                    <code>Alt+V</code> Hiện câu • <code>Enter</code> Kiểm tra
                  </span>
                </div>
              </form>
            )}

            {activeMode === 'shadowing' && currentLine && (
              <div className="card stack-md panel-enter">
                <div>
                  <div className="toolbar-row">
                    <span className="pill pill-purple">
                      Câu {activeLineIdx + 1} / {activeLines.length}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => playCurrentSegment(false)}
                    >
                      <Volume2 size={14} /> Nghe mẫu
                    </button>
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: '1.35rem',
                      fontWeight: 600,
                      marginTop: '0.5rem',
                    }}
                  >
                    {currentLine.text}
                  </div>
                  {showIpa && currentLine.ipa && (
                    <div className="flashcard-phonetic small-text">{currentLine.ipa}</div>
                  )}
                  {showTranslation && currentLine.translationVi && (
                    <div className="small-text muted-text" style={{ marginTop: 4 }}>
                      {currentLine.translationVi}
                    </div>
                  )}
                </div>

                <div className="toolbar-row">
                  <div className="toolbar-group">
                    {!isRecording ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={startShadowRecording}
                      >
                        <Mic size={16} /> Bắt đầu ghi âm
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={stopShadowRecording}
                      >
                        <Square size={15} /> Dừng ghi âm
                      </button>
                    )}

                    {shadowBlobUrl && (
                      <audio controls src={shadowBlobUrl} style={{ height: 36 }} />
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={activeLineIdx + 1 >= activeLines.length}
                    onClick={() => jumpToLine(activeLineIdx + 1, true)}
                  >
                    Câu tiếp theo <ArrowRight size={14} />
                  </button>
                </div>

                {shadowError && <div className="feedback-box is-warning">{shadowError}</div>}

                {shadowResult && (
                  <div className="comparison-box stack-sm">
                    <div className="comparison-header">
                      <strong>Độ khớp phát âm: {shadowResult.accuracy}%</strong>
                      {shadowTranscript && (
                        <span className="small-text muted-text">“{shadowTranscript}”</span>
                      )}
                    </div>
                    <div className="token-row">
                      {shadowResult.tokens.map((t, i) => (
                        <span key={i} className={`word-token ${t.matched ? 'hit' : 'miss'}`}>
                          {t.word}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeMode === 'subtitles' && currentLine && (
              <div className="card stack-sm panel-enter">
                <div className="toolbar-row">
                  <div className="toolbar-group">
                    <span className="pill pill-purple">
                      Câu {activeLineIdx + 1} / {activeLines.length}
                    </span>
                    <span className="small-text muted-text">
                      Bấm vào từ bất kỳ để note kèm cả câu ví dụ
                    </span>
                  </div>
                  <div className="toolbar-group">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => playCurrentSegment(false)}
                    >
                      <Volume2 size={14} /> Nghe lại câu này
                    </button>
                  </div>
                </div>
                <div className="listening-active-sub-text">
                  {currentLine.text.split(/\s+/).filter(Boolean).map((tok, wIdx) => {
                    const { cleanTarget } = splitWordTokenWithPunct(tok);
                    const isStaged = videoStagedNotes.some(
                      (n) => n.word.toLowerCase() === cleanTarget
                    );
                    return (
                      <button
                        key={`${currentLine.id}_w_${wIdx}`}
                        type="button"
                        className={`listening-word-chip ${isStaged ? 'is-staged' : ''}`}
                        title="Click để note từ này + câu ví dụ vào danh sách"
                        onClick={() => {
                          stageWordNote({
                            word: tok,
                            example: currentLine.text,
                          });
                        }}
                      >
                        {tok}
                      </button>
                    );
                  })}
                </div>
                {showIpa && currentLine.ipa && (
                  <div className="flashcard-phonetic small-text">{currentLine.ipa}</div>
                )}
                {showTranslation && currentLine.translationVi && (
                  <div className="small-text muted-text">{currentLine.translationVi}</div>
                )}
              </div>
            )}

            {activeMode === 'quiz' && (
              <div className="card stack-sm panel-enter">
                <div className="toolbar-row">
                  <strong className="small-text">Phụ đề tham khảo</strong>
                  <div className="toolbar-group">
                    <label className="checkbox-inline small-text">
                      <input
                        type="checkbox"
                        checked={showTranslation}
                        onChange={(e) => setShowTranslation(e.target.checked)}
                      />
                      <span>Bản dịch</span>
                    </label>
                    <label className="checkbox-inline small-text">
                      <input
                        type="checkbox"
                        checked={showIpa}
                        onChange={(e) => setShowIpa(e.target.checked)}
                      />
                      <span>IPA</span>
                    </label>
                  </div>
                </div>
                <div className="listening-lines-scroll" style={{ maxHeight: 280 }}>
                  {activeLines.map((line, idx) => (
                    <button
                      key={line.id}
                      ref={(el) => {
                        lineItemRefs.current[idx] = el;
                      }}
                      type="button"
                      className={`listening-line-item ${idx === activeLineIdx ? 'active' : ''}`}
                      onClick={() => jumpToLine(idx, true)}
                    >
                      <div className="listening-line-en">{line.text}</div>
                      {showIpa && line.ipa && (
                        <div className="flashcard-phonetic small-text">{line.ipa}</div>
                      )}
                      {showTranslation && line.translationVi && (
                        <div className="listening-line-vi">{line.translationVi}</div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Quiz Panel (in Quiz mode) OR Interactive Subtitles/Vocab Panel */}
          <div className="card stack-md listening-right-panel">
            {activeMode === 'quiz' ? (
              <div className="stack-md">
                <div className="toolbar-row">
                  <div>
                    <h3 style={{ margin: 0 }}>Trắc nghiệm nghe hiểu</h3>
                    <span className="small-text muted-text">
                      {quizQuestions.length > 0
                        ? `${quizAnsweredCount}/${quizQuestions.length} câu đã chọn`
                        : 'Tự động tạo bằng Gemini AI từ nội dung video'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={quizLoading}
                    onClick={() => void handleGenerateQuiz(true)}
                  >
                    <Sparkles size={14} />{' '}
                    {quizLoading ? 'Đang tạo câu hỏi...' : 'Tạo lại Quiz AI'}
                  </button>
                </div>

                {quizError && (
                  <div className="feedback-box is-warning stack-sm" style={{ alignItems: 'flex-start' }}>
                    <div className="toolbar-group">
                      <AlertCircle size={16} />
                      <span>{quizError}</span>
                    </div>
                    <div className="toolbar-group">
                      {!state.settings.geminiApiKey.trim() && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setActiveTab('settings')}
                        >
                          Mở Cài đặt nhập API Key
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void handleGenerateQuiz(true)}
                      >
                        Thử lại
                      </button>
                    </div>
                  </div>
                )}

                {quizLoading && (
                  <div className="empty-box">
                    <Sparkles size={26} />
                    <strong>AI đang đọc phụ đề và tạo 5 câu hỏi trắc nghiệm...</strong>
                  </div>
                )}

                {!quizLoading && quizQuestions.length > 0 && (
                  <div className="stack-md">
                    {quizQuestions.map((q, qIdx) => {
                      const picked = quizAnswers[q.id];
                      return (
                        <div key={q.id} className="quiz-card">
                          <strong>
                            {qIdx + 1}. {q.question}
                          </strong>
                          <div className="quiz-options">
                            {q.options.map((opt, oIdx) => {
                              const isPicked = picked === oIdx;
                              const isRight = q.correctIndex === oIdx;
                              const cls = quizSubmitted
                                ? isRight
                                  ? 'is-correct'
                                  : isPicked
                                    ? 'is-wrong'
                                    : ''
                                : isPicked
                                  ? 'is-selected-opt'
                                  : '';
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  className={`quiz-opt ${cls}`}
                                  disabled={quizSubmitted}
                                  onClick={() =>
                                    setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                                  }
                                >
                                  <strong>{String.fromCharCode(65 + oIdx)}.</strong> {opt}
                                </button>
                              );
                            })}
                          </div>
                          {quizSubmitted && q.explanation && (
                            <div className="small-text muted-text">{q.explanation}</div>
                          )}
                        </div>
                      );
                    })}

                    {!quizSubmitted ? (
                      <button
                        type="button"
                        className="btn btn-primary full-width"
                        disabled={quizAnsweredCount < quizQuestions.length}
                        onClick={() => {
                          setQuizSubmitted(true);
                          const correct = quizQuestions.filter(
                            (q) => quizAnswers[q.id] === q.correctIndex
                          ).length;
                          const pct = Math.round((correct / quizQuestions.length) * 100);
                          saveListeningQuizScore(activeVideo.id, pct);
                          logPractice('listening', quizQuestions.length, undefined, pct, {
                            isCorrect: pct >= 60,
                            durationSec: 60,
                          });
                        }}
                      >
                        <ClipboardCheck size={16} /> Nộp bài ({quizAnsweredCount}/
                        {quizQuestions.length})
                      </button>
                    ) : (
                      <div className="feedback-box is-success">
                        <strong>
                          Kết quả: {quizCorrectCount}/{quizQuestions.length} câu đúng (
                          {Math.round((quizCorrectCount / quizQuestions.length) * 100)}%)
                        </strong>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ marginLeft: 'auto' }}
                          onClick={() => {
                            setQuizAnswers({});
                            setQuizSubmitted(false);
                          }}
                        >
                          Làm lại
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="toolbar-row">
                  <div className="segmented">
                    <button
                      type="button"
                      className={rightTab === 'subtitles' ? 'active' : ''}
                      onClick={() => setRightTab('subtitles')}
                    >
                      <FileText size={14} /> Phụ đề ({activeLines.length})
                    </button>
                    <button
                      type="button"
                      className={rightTab === 'vocab' ? 'active' : ''}
                      onClick={() => setRightTab('vocab')}
                    >
                      <Sparkles size={14} /> Từ vựng &amp; Topic (
                      {videoStagedNotes.length + activeVideo.vocabSuggestions.length})
                    </button>
                  </div>

                  <div className="toolbar-group">
                    <label className="checkbox-inline small-text">
                      <input
                        type="checkbox"
                        checked={showTranslation}
                        onChange={(e) => setShowTranslation(e.target.checked)}
                      />
                      <span>Bản dịch</span>
                    </label>
                    <label className="checkbox-inline small-text">
                      <input
                        type="checkbox"
                        checked={showIpa}
                        onChange={(e) => setShowIpa(e.target.checked)}
                      />
                      <span>IPA</span>
                    </label>
                  </div>
                </div>

                {notedWordFeedback && rightTab === 'subtitles' && (
                  <div className="feedback-box is-success" style={{ padding: '0.45rem 0.65rem' }}>
                    <span className="small-text">
                      Đã note từ <strong>“{notedWordFeedback}”</strong> kèm câu ví dụ (
                      {videoStagedNotes.length} từ chờ lưu).
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ marginLeft: 'auto' }}
                      onClick={() => setRightTab('vocab')}
                    >
                      Mở danh sách lưu
                    </button>
                  </div>
                )}

                {rightTab === 'subtitles' ? (
                  <div className="stack-sm">
                    <div className="toolbar-row">
                      <span className="small-text muted-text">
                        <strong>{activeDoneCount}</strong> / {activeLines.length} câu đã{' '}
                        {activeMode === 'shadowing' ? 'nói' : 'chép'}
                      </span>
                      <div className="toolbar-group">
                        {activeMode === 'dictation' && (
                          <label className="checkbox-inline small-text">
                            <input
                              type="checkbox"
                              checked={autoAdvance}
                              onChange={(e) => setAutoAdvance(e.target.checked)}
                            />
                            <span>Tự sang câu</span>
                          </label>
                        )}
                        <span className="pill pill-teal">{pctDone}% ĐÃ XONG</span>
                      </div>
                    </div>

                    <div className="listening-lines-scroll">
                      {activeLines.map((line, idx) => {
                        const isActive = idx === activeLineIdx;
                        const isDone =
                          activeMode === 'shadowing'
                            ? activeProgress?.shadowedLineIds.includes(line.id)
                            : activeProgress?.dictatedLineIds.includes(line.id);
                        // Strict rule: clicking "Hiện cả câu" in Dictation NEVER unmasks right-side transcript lines
                        const maskText = activeMode === 'dictation' && !isDone && !isActive;

                        return (
                          <div
                            key={line.id}
                            ref={(el) => {
                              if (activeMode === 'subtitles') lineItemRefs.current[idx] = el;
                            }}
                            role="button"
                            tabIndex={0}
                            className={`listening-line-item ${isActive ? 'active' : ''} ${
                              isDone ? 'is-done' : ''
                            }`}
                            onClick={() => jumpToLine(idx, true)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                jumpToLine(idx, true);
                              }
                            }}
                          >
                            {isActive && activeMode === 'dictation' ? (
                              <div className="small-text" style={{ fontWeight: 700 }}>
                                Câu đang chép ({line.text.split(/\s+/).length} từ
                                {line.startSec !== undefined && line.endSec !== undefined
                                  ? `, ${Math.max(1, line.endSec - line.startSec)} giây`
                                  : ''}
                                )
                              </div>
                            ) : maskText ? (
                              <div className="listening-masked-bar" />
                            ) : (
                              <>
                                <div className="listening-line-en">
                                  {isDone && (
                                    <CheckCircle2
                                      size={13}
                                      className="accent-text-teal"
                                      style={{ verticalAlign: '-2px', marginRight: 5 }}
                                    />
                                  )}
                                  {line.startSec !== undefined && (
                                    <span className="pill" style={{ marginRight: 6, fontSize: '0.7rem' }}>
                                      {formatSecondsClock(line.startSec)}
                                    </span>
                                  )}
                                  {line.text.split(/\s+/).filter(Boolean).map((tok, wIdx) => {
                                    const { cleanTarget } = splitWordTokenWithPunct(tok);
                                    const isStaged = videoStagedNotes.some(
                                      (n) => n.word.toLowerCase() === cleanTarget
                                    );
                                    return (
                                      <button
                                        key={`${line.id}_t_${wIdx}`}
                                        type="button"
                                        className={`listening-word-chip ${isStaged ? 'is-staged' : ''}`}
                                        title="Click để note từ này + cả câu làm ví dụ"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          stageWordNote({
                                            word: tok,
                                            example: line.text,
                                          });
                                        }}
                                      >
                                        {tok}
                                      </button>
                                    );
                                  })}
                                </div>
                                {showIpa && line.ipa && (
                                  <div className="flashcard-phonetic small-text">{line.ipa}</div>
                                )}
                                {showTranslation && line.translationVi && (
                                  <div className="listening-line-vi">{line.translationVi}</div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="stack-md listening-vocab-scroll">
                    {/* Target Topic Selector + Quick Create + Edit/Review Links */}
                    <div className="context-banner stack-sm">
                      <div className="toolbar-row">
                        <strong className="small-text">Chủ đề đích (Topic)</strong>
                        <div className="toolbar-group">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setShowNewTopicBox((v) => !v)}
                          >
                            <FolderPlus size={13} /> Tạo Topic mới
                          </button>
                          {vocabTargetTopicId && (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  openLibraryEditor({ subTab: 'cards', topicId: vocabTargetTopicId })
                                }
                              >
                                <Pencil size={12} /> Sửa thẻ
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => openTopicReview(vocabTargetTopicId)}
                              >
                                Ôn thẻ
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <select
                        aria-label="Chọn chủ đề lưu từ vựng"
                        value={vocabTargetTopicId}
                        onChange={(e) => setVocabTargetTopicId(e.target.value)}
                      >
                        {state.topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            Topic: {t.title}
                          </option>
                        ))}
                      </select>

                      {showNewTopicBox && (
                        <form onSubmit={handleCreateQuickTopic} className="inline-input-row">
                          <input
                            placeholder="Tên Topic mới (VD: 6 Minute English - Money)"
                            value={newTopicTitle}
                            onChange={(e) => setNewTopicTitle(e.target.value)}
                            required
                          />
                          <button type="submit" className="btn btn-primary btn-sm">
                            <Plus size={13} /> Tạo
                          </button>
                        </form>
                      )}
                    </div>

                    {savedVocabToast && (
                      <div className="feedback-box is-success">
                        <span>
                          Đã lưu <strong>{savedVocabToast.word}</strong> vào{' '}
                          <strong>{savedVocabToast.topicTitle ?? 'Topic'}</strong>.
                        </span>
                        <div className="toolbar-group" style={{ marginLeft: 'auto' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              openLibraryEditor({
                                subTab: 'cards',
                                topicId: savedVocabToast.topicId,
                                editCardId: savedVocabToast.cardId || undefined,
                              })
                            }
                          >
                            <Pencil size={12} /> Sửa trong Thư viện
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => openTopicReview(savedVocabToast.topicId)}
                          >
                            Ôn tập ngay
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Staged Notes Queue (giống Luyện tư duy) */}
                    <div className="stack-sm">
                      <div className="toolbar-row">
                        <strong className="small-text">
                          Từ đã note chờ lưu ({videoStagedNotes.length})
                        </strong>
                        {videoStagedNotes.length > 0 && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={handleSaveStagedBatch}
                          >
                            <Save size={13} /> Lưu {videoStagedNotes.length} thẻ vào Topic
                          </button>
                        )}
                      </div>

                      <form onSubmit={handleAddManualStagedNote} className="inline-input-row">
                        <input
                          placeholder="Thêm từ/cụm từ..."
                          value={manualNoteWord}
                          onChange={(e) => setManualNoteWord(e.target.value)}
                        />
                        <input
                          placeholder="Nghĩa tiếng Việt..."
                          value={manualNoteMeaning}
                          onChange={(e) => setManualNoteMeaning(e.target.value)}
                        />
                        <button type="submit" className="btn btn-secondary btn-sm">
                          <Plus size={13} /> Note
                        </button>
                      </form>

                      {videoStagedNotes.length === 0 ? (
                        <div className="empty-box" style={{ padding: '0.75rem' }}>
                          <span className="small-text muted-text">
                            Bấm vào bất kỳ từ nào trên phụ đề hoặc bấm <strong>+ Note</strong> ở danh sách gợi ý bên dưới để gom từ (tự gắn câu đang nghe làm ví dụ), rồi ấn lưu hàng loạt vào Topic.
                          </span>
                        </div>
                      ) : (
                        <div className="stack-sm">
                          {videoStagedNotes.map((note) => (
                            <div key={note.id} className="topic-inline-card-row stack-sm" style={{ gap: '0.35rem' }}>
                              <div className="toolbar-row">
                                <div className="toolbar-group" style={{ flex: 1 }}>
                                  <button
                                    type="button"
                                    className="icon-btn"
                                    style={{ width: 24, height: 24 }}
                                    onClick={() =>
                                      speakText(note.word, { lang: state.settings.ttsLang })
                                    }
                                  >
                                    <Volume2 size={12} />
                                  </button>
                                  <input
                                    aria-label="Từ vựng"
                                    value={note.word}
                                    style={{ fontWeight: 700, maxWidth: 150 }}
                                    onChange={(e) =>
                                      handleUpdateStagedNote(note.id, { word: e.target.value })
                                    }
                                  />
                                  <select
                                    aria-label="Loại từ"
                                    value={note.partOfSpeech}
                                    style={{ maxWidth: 96 }}
                                    onChange={(e) =>
                                      handleUpdateStagedNote(note.id, {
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
                                  </select>
                                </div>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Bỏ khỏi danh sách"
                                  onClick={() => handleRemoveStagedNote(note.id)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                              <input
                                placeholder="Nhập nghĩa tiếng Việt..."
                                value={note.meaning}
                                onChange={(e) =>
                                  handleUpdateStagedNote(note.id, { meaning: e.target.value })
                                }
                              />
                              <input
                                placeholder="Câu ví dụ chứa từ..."
                                value={note.example}
                                className="small-text"
                                onChange={(e) =>
                                  handleUpdateStagedNote(note.id, { example: e.target.value })
                                }
                              />
                              <select
                                aria-label="Topic lưu thẻ này"
                                value={note.targetTopicId}
                                className="small-text"
                                onChange={(e) =>
                                  handleUpdateStagedNote(note.id, { targetTopicId: e.target.value })
                                }
                              >
                                {state.topics.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    Lưu vào: {t.title}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Suggested Vocab from video */}
                    <div className="stack-sm">
                      <strong className="small-text muted-text">
                        Từ vựng đề xuất ({activeVideo.vocabSuggestions.length})
                      </strong>
                      {activeVideo.vocabSuggestions.length === 0 ? (
                        <div className="empty-box" style={{ padding: '0.75rem' }}>
                          <span className="small-text muted-text">
                            Video chưa có danh sách đề xuất sẵn — bạn có thể click trực tiếp vào từ trên phụ đề để note.
                          </span>
                        </div>
                      ) : (
                        <div className="stack-sm">
                          {activeVideo.vocabSuggestions.map((v) => (
                            <div key={v.word} className="topic-inline-card-row">
                              <div className="toolbar-row">
                                <div className="toolbar-group">
                                  <button
                                    type="button"
                                    className="icon-btn"
                                    style={{ width: 26, height: 26 }}
                                    onClick={() =>
                                      speakText(v.word, { lang: state.settings.ttsLang })
                                    }
                                  >
                                    <Volume2 size={12} />
                                  </button>
                                  <strong>{v.word}</strong>
                                  {v.partOfSpeech && (
                                    <span className="pill pill-blue">{v.partOfSpeech}</span>
                                  )}
                                  {v.phonetic && (
                                    <span className="flashcard-phonetic small-text">
                                      {v.phonetic}
                                    </span>
                                  )}
                                </div>
                                <div className="toolbar-group">
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() =>
                                      stageWordNote({
                                        word: v.word,
                                        meaning: v.meaning,
                                        phonetic: v.phonetic,
                                        partOfSpeech: v.partOfSpeech,
                                        example: v.example,
                                      })
                                    }
                                  >
                                    <Plus size={12} /> Note
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleSaveSuggestedWord(v)}
                                  >
                                    <BookmarkPlus size={13} /> Lưu ngay
                                  </button>
                                </div>
                              </div>
                              <div className="small-text">{v.meaning}</div>
                              {v.example && (
                                <div className="small-text muted-text" style={{ fontStyle: 'italic' }}>
                                  “{v.example}”
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== RENDER: LISTENING HUB ("Video luyện tập.") ====================
  return (
    <div className="stack-lg view-enter">
      {/* Top Hero Header matching Screenshot 1 */}
      <section className="listening-hero-banner stack-md">
        <div className="toolbar-row">
          <div className="toolbar-group">
            <Headphones size={22} />
            <h2 style={{ margin: 0, fontSize: '1.5rem' }}>Video luyện tập.</h2>
            <span className="pill">{filteredVideos.length} video</span>
          </div>

          <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openReviewSchedule({ tab: 'overall', pillar: 'listening' })}
            >
              <CalendarClock size={14} /> Sắp xếp lịch
            </button>
            <button
              type="button"
              className={`btn btn-sm ${onlyCustomVideos ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setOnlyCustomVideos((v) => !v)}
            >
              Video của tôi ({customVideosCount})
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowCreator((v) => !v)}
            >
              <Link2 size={14} /> Dán link YouTube
            </button>
            <button
              type="button"
              className="icon-btn"
              title="Chọn ngẫu nhiên 1 video"
              onClick={handleRandomVideo}
            >
              <Shuffle size={15} />
            </button>
          </div>
        </div>

        <div className="toolbar-row">
          <div className="search-box" style={{ flex: 1, maxWidth: 380, background: 'var(--surface)' }}>
            <Search size={15} />
            <input
              placeholder="Tìm video, kênh, chủ đề..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowFilters((v) => !v)}
          >
            <Filter size={14} /> Chọn chủ đề &amp; độ khó
          </button>
        </div>

        {showFilters && (
          <div className="course-filter-strip panel-enter">
            <button
              type="button"
              className={`course-pill ${levelFilter === 'all' ? 'active' : ''}`}
              onClick={() => setLevelFilter('all')}
            >
              Mọi trình độ
            </button>
            {LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                className={`course-pill ${levelFilter === lv ? 'active' : ''}`}
                onClick={() => setLevelFilter(lv)}
              >
                {lv}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Creator Modal / Inline Panel ("Dán link YouTube") */}
      {showCreator && (
        <form className="card form-panel panel-enter" onSubmit={handleSaveNewVideo}>
          <div className="card-header">
            <div>
              <h3>Thêm Video YouTube / Nguồn nghe mới</h3>
              <p className="small-text muted-text">
                Dán link YouTube (hệ thống tự lấy tiêu đề &amp; ảnh) cùng phụ đề (.srt, .vtt hoặc
                văn bản) để luyện ngay 4 chế độ.
              </p>
            </div>
            <div className="toolbar-group">
              <label className="btn btn-secondary btn-sm file-upload-btn">
                <Upload size={14} /> Tải file .srt / .vtt / .txt
                <input
                  type="file"
                  accept=".srt,.vtt,.txt"
                  onChange={handleUploadSubtitleFile}
                  hidden
                />
              </label>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowCreator(false)}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {creatorError && <div className="feedback-box is-error">{creatorError}</div>}

          <div className="grid-2">
            <label className="field">
              <span>Link YouTube (hoặc URL video)</span>
              <input
                placeholder="https://www.youtube.com/watch?v=..."
                value={newYoutubeUrl}
                onChange={(e) => void handleYoutubeUrlChange(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Kênh / Nguồn</span>
              <input
                placeholder="vd: TED-Ed, BBC Learning English..."
                value={newChannel}
                onChange={(e) => setNewChannel(e.target.value)}
              />
            </label>
          </div>

          <div className="grid-3">
            <label className="field">
              <span>Tiêu đề tiếng Anh *</span>
              <input
                placeholder="vd: How stress affects your brain"
                value={newTitleEn}
                onChange={(e) => setNewTitleEn(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Tiêu đề tiếng Việt</span>
              <input
                placeholder="Tùy chọn (AI tự dịch nếu bật)"
                value={newTitleVi}
                onChange={(e) => setNewTitleVi(e.target.value)}
              />
            </label>
            <div className="grid-2" style={{ gap: '0.5rem' }}>
              <label className="field">
                <span>Trình độ</span>
                <select
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value as CefrLevel)}
                >
                  {LEVELS.map((lv) => (
                    <option key={lv} value={lv}>
                      {lv}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Chủ đề</span>
                <input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
              </label>
            </div>
          </div>

          <label className="field">
            <span>Phụ đề / Transcript (.srt, .vtt hoặc từng câu tiếng Anh) *</span>
            <textarea
              rows={5}
              required
              placeholder="Dán nội dung .srt/.vtt hoặc đoạn transcript tiếng Anh vào đây..."
              value={newTranscriptRaw}
              onChange={(e) => setNewTranscriptRaw(e.target.value)}
            />
          </label>

          <div className="toolbar-row">
            <label className="checkbox-inline small-text">
              <input
                type="checkbox"
                checked={useAiEnrich}
                onChange={(e) => setUseAiEnrich(e.target.checked)}
              />
              <span>
                Dùng Gemini AI tự dịch bản Việt &amp; trích xuất từ vựng đề xuất (nếu đã nhập API Key)
              </span>
            </label>

            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowCreator(false)}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={creatorLoading}>
                <Check size={14} /> {creatorLoading ? 'Đang xử lý...' : 'Lưu video & Bắt đầu'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Row 1: 2-Column Bento — "Gợi ý bắt đầu." + 4 Listening Mode Buttons */}
      {featuredVideo && (
        <section className="listening-bento-top">
          <div className="card stack-md">
            <h3 style={{ margin: 0 }}>Gợi ý bắt đầu.</h3>
            <div className="listening-featured-grid">
              <button
                type="button"
                className="listening-thumb-btn"
                onClick={() => setPickerVideoId(featuredVideo.id)}
              >
                <img
                  src={
                    featuredVideo.thumbnailUrl ||
                    (featuredVideo.youtubeId
                      ? `https://img.youtube.com/vi/${featuredVideo.youtubeId}/hqdefault.jpg`
                      : '')
                  }
                  alt={featuredVideo.titleEn}
                />
                <span className="listening-play-badge">
                  <Play size={20} fill="currentColor" />
                </span>
                <span className="listening-duration-badge">{featuredVideo.durationLabel}</span>
              </button>

              <div className="stack-sm" style={{ justifyContent: 'center' }}>
                <strong style={{ fontSize: '1.12rem' }}>{featuredVideo.titleEn}</strong>
                <span className="small-text muted-text">{featuredVideo.titleVi}</span>
                <span className="small-text muted-text">
                  {featuredVideo.channel} • {featuredVideo.lines.length} câu • {featuredVideo.level}
                </span>

                <div className="toolbar-row" style={{ gap: '0.6rem' }}>
                  <div className="stacked-bar" style={{ flex: 1 }}>
                    <div
                      className="seg-mastered"
                      style={{ width: `${getVideoCompletionPct(featuredVideo)}%` }}
                    />
                  </div>
                  <span className="small-text muted-text">
                    {getVideoCompletionPct(featuredVideo)}%
                  </span>
                </div>

                <div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setPickerVideoId(featuredVideo.id)}
                  >
                    <Play size={14} /> Bắt đầu
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: 4 Modes Selector List */}
          <div className="card stack-sm">
            {(
              [
                {
                  id: 'dictation',
                  title: 'Dictation',
                  desc: 'Nghe và chép lại kèm phím tắt nhanh',
                  icon: <Headphones size={17} />,
                },
                {
                  id: 'shadowing',
                  title: 'Shadowing',
                  desc: 'Nghe và nói lại, chấm từng từ',
                  icon: <Mic size={17} />,
                },
                {
                  id: 'quiz',
                  title: 'Quiz',
                  desc: 'Nghe và làm trắc nghiệm AI',
                  icon: <HelpCircle size={17} />,
                },
                {
                  id: 'subtitles',
                  title: 'Subtitles',
                  desc: 'Xem phụ đề song ngữ & lưu từ',
                  icon: <Subtitles size={17} />,
                },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                className="deliberate-row-btn"
                onClick={() => startVideoInMode(featuredVideo.id, m.id)}
              >
                <span className="review-mode-icon" style={{ width: 32, height: 32 }}>
                  {m.icon}
                </span>
                <div className="deliberate-row-main">
                  <strong>{m.title}</strong>
                  <span className="small-text muted-text">{m.desc}</span>
                </div>
                <ArrowRight size={14} className="muted-text" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Row 1B: "Các bài nghe của tôi & Trạng thái từng bài" */}
      <FocusExpandBox
        title="Các bài nghe của tôi & Trạng thái"
        subtitle={`${myListeningLessons.length} bài đang theo dõi`}
      >
        {({ expandButton }) => (
          <section className="card stack-md">
            <div className="card-header">
              <div>
                <h3 style={{ margin: 0 }}>Các bài nghe của tôi &amp; Trạng thái</h3>
                <p className="small-text muted-text" style={{ margin: '0.2rem 0 0' }}>
                  Theo dõi tiến độ Dictation, Shadowing, điểm Quiz và trạng thái hoàn thành của từng bài nghe
                </p>
              </div>
              <div className="toolbar-group">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowCreator(true)}
                >
                  <Plus size={14} /> Thêm bài nghe mới
                </button>
                {expandButton}
              </div>
            </div>

            <div className="course-filter-strip" role="tablist" aria-label="Lọc trạng thái bài nghe">
              <button
                type="button"
                className={`course-pill ${myLessonsFilter === 'all' ? 'active' : ''}`}
                onClick={() => setMyLessonsFilter('all')}
              >
                Tất cả ({listeningStatusCounts.all})
              </button>
              <button
                type="button"
                className={`course-pill ${myLessonsFilter === 'in-progress' ? 'active' : ''}`}
                onClick={() => setMyLessonsFilter('in-progress')}
              >
                Đang nghe ({listeningStatusCounts['in-progress']})
              </button>
              <button
                type="button"
                className={`course-pill ${myLessonsFilter === 'completed' ? 'active' : ''}`}
                onClick={() => setMyLessonsFilter('completed')}
              >
                Hoàn thành ({listeningStatusCounts.completed})
              </button>
              <button
                type="button"
                className={`course-pill ${myLessonsFilter === 'archived' ? 'active' : ''}`}
                onClick={() => setMyLessonsFilter('archived')}
              >
                Chờ lưu trữ ({listeningStatusCounts.archived})
              </button>
              <button
                type="button"
                className={`course-pill ${myLessonsFilter === 'custom' ? 'active' : ''}`}
                onClick={() => setMyLessonsFilter('custom')}
              >
                Tự thêm ({listeningStatusCounts.custom})
              </button>
            </div>

            {filteredMyLessons.length === 0 ? (
              <div className="empty-box" style={{ padding: '1rem' }}>
                <span className="small-text muted-text">
                  {myListeningLessons.length === 0
                    ? 'Bạn chưa bắt đầu hoặc thêm bài nghe nào. Chọn một video bên dưới để bắt đầu theo dõi tiến độ.'
                    : 'Không có bài nghe nào ở trạng thái này.'}
                </span>
              </div>
            ) : (
              <div className="listening-my-list">
                {filteredMyLessons.map((v) => {
                  const prog = state.listeningProgress[v.id];
                  const dictatedCount = prog?.dictatedLineIds.length ?? 0;
                  const shadowedCount = prog?.shadowedLineIds.length ?? 0;
                  const totalLines = v.lines.length;
                  const pct = getVideoCompletionPct(v);
                  const st = getVideoStatus(v);
                  const statusMeta =
                    st === 'completed'
                      ? { label: 'Đã hoàn thành', cls: 'pill-teal' }
                      : st === 'archived'
                        ? { label: 'Chờ lưu trữ', cls: 'pill-soft' }
                        : { label: 'Đang nghe', cls: 'pill-amber' };

                  return (
                    <div key={v.id} className="listening-my-row">
                      <div className="listening-my-main" onClick={() => setPickerVideoId(v.id)}>
                        <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                          <span className={`pill ${statusMeta.cls}`}>{statusMeta.label}</span>
                          {v.isCustom && <span className="pill pill-blue">Tự thêm</span>}
                          <span className="pill pill-soft">{v.level}</span>
                          <span className="small-text muted-text">{v.channel}</span>
                        </div>
                        <strong className="listening-my-title">{v.titleEn}</strong>
                        <div className="small-text muted-text">
                          Dictation: <strong>{dictatedCount}/{totalLines}</strong> • Shadowing:{' '}
                          <strong>{shadowedCount}/{totalLines}</strong>
                          {prog?.quizScorePct !== undefined && (
                            <>
                              {' '}
                              • Quiz: <strong>{prog.quizScorePct}%</strong>
                            </>
                          )}
                        </div>
                        <div className="toolbar-row" style={{ gap: '0.5rem', marginTop: 4 }}>
                          <div className="stacked-bar" style={{ flex: 1, maxWidth: 260 }}>
                            <div className="seg-mastered" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="small-text muted-text">{pct}%</span>
                        </div>
                      </div>

                      <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                        <div className="segmented" aria-label="Đổi trạng thái bài nghe">
                          <button
                            type="button"
                            className={st === 'in-progress' ? 'active' : ''}
                            onClick={() => setListeningVideoStatus(v.id, 'in-progress')}
                            title="Đang nghe"
                          >
                            <Clock size={12} /> Đang nghe
                          </button>
                          <button
                            type="button"
                            className={st === 'completed' ? 'active' : ''}
                            onClick={() => setListeningVideoStatus(v.id, 'completed')}
                            title="Đánh dấu hoàn thành"
                          >
                            <CheckCircle2 size={12} /> Hoàn thành
                          </button>
                          <button
                            type="button"
                            className={st === 'archived' ? 'active' : ''}
                            onClick={() => setListeningVideoStatus(v.id, 'archived')}
                            title="Chờ lưu trữ"
                          >
                            <Archive size={12} /> Lưu trữ
                          </button>
                        </div>

                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setPickerVideoId(v.id)}
                        >
                          <Play size={13} /> Tiếp tục
                        </button>
                        {v.isCustom && (
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Xóa video tự thêm"
                            onClick={() => deleteListeningVideo(v.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </FocusExpandBox>

      {/* Row 2: "Khám phá." & "Video nổi bật" */}
      <FocusExpandBox
        title="Khám phá Video luyện nghe"
        subtitle={`${filteredVideos.length} video`}
      >
        {({ expandButton }) => (
          <section className="card stack-md">
            <div className="toolbar-row">
              <div className="toolbar-group">
                <Compass size={18} />
                <h3 style={{ margin: 0 }}>Khám phá.</h3>
              </div>
              <div className="toolbar-group">
                <button
                  type="button"
                  className="link-btn small-text"
                  onClick={() => setShowAllDiscovery((v) => !v)}
                >
                  {showAllDiscovery ? 'Thu gọn hàng ngang' : 'Xem tất cả'}
                </button>
                {!showAllDiscovery && (
                  <>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() =>
                        discoveryScrollRef.current?.scrollBy({ left: -340, behavior: 'smooth' })
                      }
                      aria-label="Cuộn trái"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() =>
                        discoveryScrollRef.current?.scrollBy({ left: 340, behavior: 'smooth' })
                      }
                      aria-label="Cuộn phải"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}
                {expandButton}
              </div>
            </div>

        {filteredVideos.length === 0 ? (
          <div className="empty-box" style={{ padding: '1.25rem' }}>
            <p className="muted-text">Không tìm thấy video nào khớp bộ lọc.</p>
          </div>
        ) : (
          <div
            ref={discoveryScrollRef}
            className={
              showAllDiscovery ? 'listening-discovery-grid' : 'listening-discovery-carousel'
            }
          >
            {filteredVideos.map((v) => {
              const pct = getVideoCompletionPct(v);
              return (
                <div
                  key={v.id}
                  className="listening-video-card"
                  onClick={() => setPickerVideoId(v.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPickerVideoId(v.id);
                    }
                  }}
                >
                  <div className="listening-card-thumb">
                    {v.thumbnailUrl || v.youtubeId ? (
                      <img
                        src={
                          v.thumbnailUrl ||
                          `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`
                        }
                        alt={v.titleEn}
                      />
                    ) : (
                      <div className="listening-thumb-fallback">
                        <Headphones size={26} />
                      </div>
                    )}
                    <span className="listening-play-badge sm">
                      <Play size={15} fill="currentColor" />
                    </span>
                    <span className="listening-duration-badge">{v.durationLabel}</span>
                    {v.isCustom && (
                      <button
                        type="button"
                        className="icon-btn danger listening-delete-custom"
                        title="Xóa video tự thêm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteListeningVideo(v.id);
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>

                  <div className="listening-card-body">
                    <strong className="listening-card-title">{v.titleEn}</strong>
                    <div className="small-text muted-text">{v.titleVi}</div>
                    <div className="toolbar-row" style={{ marginTop: 'auto', paddingTop: 6 }}>
                      <span className="small-text muted-text">{v.channel}</span>
                      <div className="toolbar-group">
                        {pct > 0 && <span className="pill pill-teal">{pct}%</span>}
                        <span className="pill pill-soft">{v.level}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
          </section>
        )}
      </FocusExpandBox>

      {/* Row 3: Kho nguồn Internet phong phú ("Kết nối và gợi ý các nguồn có thể kiếm trên internet càng nhiều càng tốt") */}
      <FocusExpandBox
        title="Kho nguồn nghe tiếng Anh trên Internet"
        subtitle={`${INTERNET_LISTENING_SOURCES.length} nguồn miễn phí`}
      >
        {({ expandButton }) => (
          <section className="card stack-md">
            <div className="card-header">
              <div>
                <div className="toolbar-group">
                  <Globe size={18} />
                  <h3 style={{ margin: 0 }}>
                    Kho nguồn nghe tiếng Anh miễn phí trên Internet ({INTERNET_LISTENING_SOURCES.length}{' '}
                    nguồn)
                  </h3>
                </div>
                <p className="small-text muted-text" style={{ margin: '0.2rem 0 0' }}>
                  Mở kênh/trang web để lấy video &amp; transcript, sau đó bấm{' '}
                  <strong>Nạp vào Luyện nghe</strong> để chép chính tả, shadowing và tạo Quiz AI.
                </p>
              </div>
              {expandButton}
            </div>

        <div className="course-filter-strip">
          {(
            [
              { id: 'all', label: `Tất cả (${INTERNET_LISTENING_SOURCES.length})` },
              { id: 'youtube', label: 'YouTube Học thuật & Khoa học' },
              { id: 'podcast', label: 'Podcast & Giao tiếp' },
              { id: 'website', label: 'Website có Transcript' },
              { id: 'news', label: 'Tin tức & Tài liệu' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              className={`course-pill ${sourceGroupFilter === g.id ? 'active' : ''}`}
              onClick={() => setSourceGroupFilter(g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="listening-sources-grid">
          {filteredSources.map((src) => (
            <div key={src.id} className="listening-source-card">
              <div className="toolbar-row">
                <strong>{src.name}</strong>
                <div className="toolbar-group">
                  {src.hasTranscript && <span className="pill pill-teal">Có Transcript</span>}
                  <span className="pill pill-soft">{src.levelRange}</span>
                </div>
              </div>
              <p className="small-text muted-text" style={{ margin: 0 }}>
                {src.description}
              </p>
              <div className="toolbar-row" style={{ marginTop: 'auto' }}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <ExternalLink size={13} /> Mở nguồn
                </a>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setNewChannel(src.name);
                    setNewLevel(src.defaultLevel);
                    setShowCreator(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <Plus size={13} /> Nạp video từ nguồn này
                </button>
              </div>
            </div>
          ))}
        </div>
          </section>
        )}
      </FocusExpandBox>

      {/* Mode Picker Modal when selecting a video */}
      {pickerVideo && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setPickerVideoId(null)}
        >
          <div
            className="card modal-card modal-card-lg stack-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header">
              <div className="stack-sm" style={{ gap: '0.2rem' }}>
                <div className="toolbar-group">
                  <span className="pill pill-blue">{pickerVideo.channel}</span>
                  <span className="pill pill-soft">{pickerVideo.level}</span>
                  <span className="pill pill-soft">{pickerVideo.lines.length} câu</span>
                </div>
                <h3 style={{ margin: 0 }}>{pickerVideo.titleEn}</h3>
                <p className="small-text muted-text" style={{ margin: 0 }}>
                  {pickerVideo.titleVi}
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPickerVideoId(null)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            <div className="small-text muted-text">
              Chọn chức năng bạn muốn luyện với video này:
            </div>

            <div className="grid-2">
              {(
                [
                  {
                    id: 'dictation',
                    title: 'Dictation',
                    desc: 'Nghe từng câu & gõ lại chính tả, có nút tắt gợi ý nhanh.',
                    icon: <Headphones size={18} />,
                  },
                  {
                    id: 'shadowing',
                    title: 'Shadowing',
                    desc: 'Nghe mẫu và thu âm nói đuổi, chấm độ khớp từng từ.',
                    icon: <Mic size={18} />,
                  },
                  {
                    id: 'quiz',
                    title: 'Quiz',
                    desc: 'Tự động tạo câu hỏi trắc nghiệm nghe hiểu bằng AI.',
                    icon: <HelpCircle size={18} />,
                  },
                  {
                    id: 'subtitles',
                    title: 'Subtitles',
                    desc: 'Xem phụ đề song ngữ + IPA và lưu từ vựng đề xuất.',
                    icon: <Subtitles size={18} />,
                  },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="review-mode-card"
                  onClick={() => startVideoInMode(pickerVideo.id, m.id)}
                >
                  <div className="review-mode-icon">{m.icon}</div>
                  <strong>{m.title}</strong>
                  <span className="small-text muted-text">{m.desc}</span>
                </button>
              ))}
            </div>

            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setPickerVideoId(null);
                  handleSendVideoToThinking(pickerVideo);
                }}
              >
                <Brain size={14} /> Đưa sang Luyện tư duy
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPickerVideoId(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
