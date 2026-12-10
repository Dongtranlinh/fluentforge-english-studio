import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Layers,
  LayoutList,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import {
  buildTopicSummaries,
  getTopicGroupKey,
  TOPIC_GROUP_META,
} from '../../../lib/analytics';
import {
  DEFAULT_STUDY_DAYS,
  getDefaultTopicSrsSchedule,
  TOPIC_PRIORITY_PRESETS,
} from '../../../lib/srs';
import {
  buildDaySchedule,
  buildSrsDailyRecommendations,
  buildWeekSchedule,
  GlobalSrsBatchOptions,
  SrsTopicRecommendation,
} from '../../../lib/srsPlanner';
import {
  addDaysToBangkokDate,
  getBangkokDateString,
  getStartOfBangkokWeekDateString,
} from '../../../lib/time';
import {
  ListeningModeTab,
  ReviewSubMode,
  SchedulePlannerTab,
  StudyTaskPillar,
  Topic,
  TopicGroupKey,
  TopicSrsSchedule,
  TopicStudyPriority,
} from '../../../types';
import { MasterScheduleCalendar } from '../../common/MasterScheduleCalendar';
import { TopicSrsScheduleModal } from '../../common/TopicSrsScheduleModal';

interface ReviewSchedulePlannerProps {
  onStartTodayFlashcards: () => void;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const QUICK_TIMES = ['07:00', '12:30', '19:30', '20:30', '21:30'];

const REVIEW_SKILL_OPTIONS: { id: Exclude<ReviewSubMode, 'schedule'>; label: string }[] = [
  { id: 'flashcard', label: 'Flashcard (SRS SM-2)' },
  { id: 'combined', label: 'Kết hợp đa kỹ năng' },
  { id: 'speaking', label: 'Speaking (Shadowing)' },
  { id: 'ielts-dialogue', label: 'Hội thoại IELTS / AI' },
  { id: 'grammar', label: 'Dịch câu & Điền từ' },
  { id: 'reading-cloze', label: 'Đọc hiểu & Cloze' },
  { id: 'test', label: 'Test / Mini-game' },
  { id: 'dictation', label: 'Nghe chép từ vựng' },
];

const LISTENING_MODE_OPTIONS: { id: ListeningModeTab; label: string }[] = [
  { id: 'dictation', label: 'Chép chính tả (Dictation)' },
  { id: 'shadowing', label: 'Nhại giọng (Shadowing)' },
  { id: 'quiz', label: 'Trắc nghiệm (Quiz)' },
  { id: 'subtitles', label: 'Phụ đề & Lưu từ' },
];

const PILLAR_CONFIG: Record<
  StudyTaskPillar,
  { label: string; pillCls: string; icon: React.ReactNode }
> = {
  flashcard: { label: 'Ôn thẻ (Task riêng)', pillCls: 'pill-blue', icon: <Layers size={14} /> },
  thinking: { label: 'Luyện tư duy', pillCls: 'pill-purple', icon: <Brain size={14} /> },
  translation: { label: 'Luyện dịch', pillCls: 'pill-amber', icon: <BookOpen size={14} /> },
  listening: { label: 'Luyện nghe', pillCls: 'pill-teal', icon: <Headphones size={14} /> },
};

function formatViShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

function formatViFullDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export const ReviewSchedulePlanner: React.FC<ReviewSchedulePlannerProps> = ({
  onStartTodayFlashcards,
}) => {
  const {
    state,
    selectedCourseId,
    setSelectedCourseId,
    scheduleDeepLink,
    clearScheduleDeepLink,
    openTopicReview,
    updateTopicSrsSchedule,
    scheduleTopicForDate,
    autoOptimizeSrsSchedule,
    applyGlobalSrsSchedule,
    addStudyTask,
    updateStudyTask,
    toggleStudyTaskDone,
    deleteStudyTask,
    generateBalancedDailyTasks,
    launchStudyTask,
  } = useApp();

  const todayStr = getBangkokDateString();
  const tomorrowStr = addDaysToBangkokDate(todayStr, 1);

  // Main Planner Tab: Tổng sắp xếp | Lịch SRS từng Topic & Toàn bộ | Lịch Ngày/Tuần/Tháng
  const [plannerTab, setPlannerTab] = useState<SchedulePlannerTab>('overall');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [weekStart, setWeekStart] = useState<string>(() =>
    getStartOfBangkokWeekDateString(todayStr)
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [modalTopic, setModalTopic] = useState<Topic | null>(null);

  // Quick Task Composer state (Tab 1: Tổng sắp xếp)
  const [taskPillar, setTaskPillar] = useState<StudyTaskPillar>('flashcard');
  const [taskTargetId, setTaskTargetId] = useState<string>('today');
  const [taskSubMode, setTaskSubMode] = useState<string>('flashcard');
  const [taskCustomTitle, setTaskCustomTitle] = useState<string>('');
  const [taskStartTime, setTaskStartTime] = useState<string>('19:30');
  const [taskDurationMin, setTaskDurationMin] = useState<number>(15);
  const [taskRepeatDays, setTaskRepeatDays] = useState<number[]>([]);
  const [addSrsTopicToDateId, setAddSrsTopicToDateId] = useState<string>('');

  // Tab 2: Global SRS Batch state + Per-Topic Inline Drafts
  const [showGlobalPanel, setShowGlobalPanel] = useState<boolean>(true);
  const [globalStrategy, setGlobalStrategy] = useState<'smart-stagger' | 'uniform'>('smart-stagger');
  const [globalPriority, setGlobalPriority] = useState<TopicStudyPriority>('standard');
  const [globalDailyNew, setGlobalDailyNew] = useState<number>(
    Math.max(4, Math.min(12, state.settings.dailyNewLimit || 8))
  );
  const [globalDailyReview, setGlobalDailyReview] = useState<number>(30);
  const [globalStartDate, setGlobalStartDate] = useState<string>(todayStr);
  const [globalStaggerDays, setGlobalStaggerDays] = useState<number>(1);
  const [globalStartTime, setGlobalStartTime] = useState<string>('07:30');
  const [globalTimeStepMin, setGlobalTimeStepMin] = useState<number>(0);
  const [globalTargetDate, setGlobalTargetDate] = useState<string>('');
  const [globalStudyDays, setGlobalStudyDays] = useState<number[]>([...DEFAULT_STUDY_DAYS]);
  const [globalRescheduleMode, setGlobalRescheduleMode] = useState<
    'none' | 'overdue-and-new' | 'all-pending'
  >('overdue-and-new');

  const [topicGroupFilter, setTopicGroupFilter] = useState<'all' | TopicGroupKey>('all');
  const [topicQuery, setTopicQuery] = useState<string>('');
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, TopicSrsSchedule>>({});

  // Tab 3: Recommendations target mode
  const [recDateMode, setRecDateMode] = useState<'today' | 'tomorrow' | 'selected'>('today');

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((cur) => (cur === msg ? '' : cur));
    }, 4500);
  };

  // Consume deep link when user clicks "Sắp xếp lịch" from any module
  useEffect(() => {
    if (!scheduleDeepLink) return;
    if (scheduleDeepLink.tab) {
      setPlannerTab(scheduleDeepLink.tab);
    }
    if (scheduleDeepLink.date) {
      setSelectedDate(scheduleDeepLink.date);
      setWeekStart(getStartOfBangkokWeekDateString(scheduleDeepLink.date));
    }
    if (scheduleDeepLink.pillar) {
      setTaskPillar(scheduleDeepLink.pillar);
      if (scheduleDeepLink.pillar === 'flashcard') {
        setTaskTargetId(scheduleDeepLink.topicId || scheduleDeepLink.targetId || 'today');
        setTaskSubMode(scheduleDeepLink.subMode || 'flashcard');
      } else if (scheduleDeepLink.pillar === 'thinking') {
        setTaskTargetId(
          scheduleDeepLink.targetId || state.thinkingSessions[0]?.id || ''
        );
        setTaskSubMode('');
      } else if (scheduleDeepLink.pillar === 'translation') {
        setTaskTargetId(
          scheduleDeepLink.targetId || state.translationParagraphs[0]?.id || 'sentences'
        );
        setTaskSubMode('');
      } else if (scheduleDeepLink.pillar === 'listening') {
        setTaskTargetId(
          scheduleDeepLink.targetId || state.listeningVideos[0]?.id || ''
        );
        setTaskSubMode(scheduleDeepLink.subMode || 'dictation');
      }
    } else if (scheduleDeepLink.topicId) {
      const found = state.topics.find((t) => t.id === scheduleDeepLink.topicId);
      if (found && scheduleDeepLink.tab === 'topics-srs') {
        setTopicQuery(found.title);
      }
    }
    clearScheduleDeepLink();
  }, [
    scheduleDeepLink,
    clearScheduleDeepLink,
    state.thinkingSessions,
    state.translationParagraphs,
    state.listeningVideos,
    state.topics,
  ]);

  const scopedTopics = useMemo(
    () =>
      selectedCourseId === 'all'
        ? state.topics
        : state.topics.filter((t) => t.courseId === selectedCourseId),
    [state.topics, selectedCourseId]
  );

  const todayPlan = useMemo(
    () => buildDaySchedule(state, selectedCourseId, todayStr, todayStr),
    [state, selectedCourseId, todayStr]
  );

  const selectedDayPlan = useMemo(
    () => buildDaySchedule(state, selectedCourseId, selectedDate, todayStr),
    [state, selectedCourseId, selectedDate, todayStr]
  );

  const weekDays = useMemo(
    () => buildWeekSchedule(state, selectedCourseId, weekStart, todayStr),
    [state, selectedCourseId, weekStart, todayStr]
  );

  const topicSummaries = useMemo(
    () => buildTopicSummaries(state, selectedCourseId),
    [state, selectedCourseId]
  );

  const filteredTopicRows = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    return topicSummaries.filter((row) => {
      const groupMatch =
        topicGroupFilter === 'all' || getTopicGroupKey(row.topic.category) === topicGroupFilter;
      const queryMatch =
        !q ||
        row.topic.title.toLowerCase().includes(q) ||
        row.topic.description.toLowerCase().includes(q);
      return groupMatch && queryMatch;
    });
  }, [topicSummaries, topicGroupFilter, topicQuery]);

  const recTargetDate =
    recDateMode === 'today'
      ? todayStr
      : recDateMode === 'tomorrow'
        ? tomorrowStr
        : selectedDate;

  const recommendations = useMemo(
    () => buildSrsDailyRecommendations(state, selectedCourseId, recTargetDate, todayStr),
    [state, selectedCourseId, recTargetDate, todayStr]
  );

  // Default suggested title for Quick Task Composer
  const autoSuggestedTaskTitle = useMemo(() => {
    if (taskPillar === 'flashcard') {
      const modeLabel =
        REVIEW_SKILL_OPTIONS.find((m) => m.id === taskSubMode)?.label ?? 'Flashcard SRS';
      if (!taskTargetId || taskTargetId === 'today') {
        return `${modeLabel} — Phiên hôm nay`;
      }
      const tp = state.topics.find((t) => t.id === taskTargetId);
      return `${modeLabel}: ${tp?.title ?? 'Chủ đề'}`;
    }
    if (taskPillar === 'thinking') {
      const sess = state.thinkingSessions.find((s) => s.id === taskTargetId);
      return sess ? `Luyện tư duy: ${sess.title}` : 'Luyện tư duy (Note từ, Speak & Rewrite)';
    }
    if (taskPillar === 'translation') {
      if (taskTargetId === 'sentences') return 'Luyện dịch câu phản xạ Anh – Việt';
      const para = state.translationParagraphs.find((p) => p.id === taskTargetId);
      if (para) return `Dịch đoạn văn: ${para.titleVi || para.titleEn}`;
      const art = state.bilingualArticles.find((a) => a.id === taskTargetId);
      if (art) return `Đọc & dịch báo song ngữ: ${art.titleVi || art.titleEn}`;
      return 'Luyện dịch song ngữ';
    }
    const vid = state.listeningVideos.find((v) => v.id === taskTargetId);
    const lMode =
      LISTENING_MODE_OPTIONS.find((m) => m.id === taskSubMode)?.label.split(' (')[0] ??
      'Luyện nghe';
    return vid ? `${lMode}: ${vid.titleEn}` : `${lMode} video tiếng Anh`;
  }, [
    taskPillar,
    taskTargetId,
    taskSubMode,
    state.topics,
    state.thinkingSessions,
    state.translationParagraphs,
    state.bilingualArticles,
    state.listeningVideos,
  ]);

  const handleSelectPillar = (nextPillar: StudyTaskPillar) => {
    setTaskPillar(nextPillar);
    setTaskCustomTitle('');
    if (nextPillar === 'flashcard') {
      setTaskTargetId('today');
      setTaskSubMode('flashcard');
      setTaskDurationMin(15);
    } else if (nextPillar === 'thinking') {
      setTaskTargetId(state.thinkingSessions[0]?.id ?? '');
      setTaskSubMode('');
      setTaskDurationMin(20);
    } else if (nextPillar === 'translation') {
      setTaskTargetId(state.translationParagraphs[0]?.id ?? 'sentences');
      setTaskSubMode('');
      setTaskDurationMin(15);
    } else {
      setTaskTargetId(state.listeningVideos[0]?.id ?? '');
      setTaskSubMode('dictation');
      setTaskDurationMin(20);
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = taskCustomTitle.trim() || autoSuggestedTaskTitle;
    addStudyTask({
      title: finalTitle,
      pillar: taskPillar,
      date: selectedDate,
      startTime: taskStartTime || undefined,
      durationMin: taskDurationMin,
      targetId: taskTargetId || undefined,
      subMode: taskSubMode || undefined,
      repeatDays: taskRepeatDays.length > 0 ? taskRepeatDays : undefined,
    });
    setTaskCustomTitle('');
    showToast(`Đã thêm "${finalTitle}" vào lịch ngày ${formatViShortDate(selectedDate)}.`);
  };

  const handleGenerateBalancedPlan = () => {
    const added = generateBalancedDailyTasks(selectedDate, selectedCourseId);
    if (added.length === 0) {
      showToast('Ngày này đã có đủ các nhiệm vụ Ôn thẻ, Luyện tư duy và Luyện nghe.');
    } else {
      showToast(
        `Đã tạo ${added.length} nhiệm vụ cân bằng (Ôn thẻ + Tư duy + Nghe) cho ngày ${formatViShortDate(selectedDate)}.`
      );
    }
  };

  const handleAutoOptimizeAll = () => {
    autoOptimizeSrsSchedule(selectedCourseId);
    setInlineDrafts({});
    showToast(
      'Đã phân bổ tối ưu SRS cho toàn bộ chủ đề (ưu tiên thẻ quá hạn hôm nay & rải gối đầu chủ đề mới theo SM-2).'
    );
  };

  const handleApplyGlobalSrs = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = TOPIC_PRIORITY_PRESETS[globalPriority];
    const options: GlobalSrsBatchOptions = {
      strategy: globalStrategy,
      priority: globalPriority,
      dailyNewPerTopic: globalDailyNew,
      dailyReviewLimit: globalDailyReview,
      intervalMultiplier: preset.multiplier,
      maxIntervalDays: preset.defaultMaxInterval ?? 60,
      studyDays: globalStudyDays.length > 0 ? globalStudyDays : [...DEFAULT_STUDY_DAYS],
      startDate: globalStartDate || todayStr,
      staggerDays: globalStaggerDays,
      baseStartTime: globalStartTime || undefined,
      timeSlotStepMin: globalTimeStepMin,
      targetMasteryDate: globalTargetDate || undefined,
      rescheduleMode: globalRescheduleMode,
    };
    applyGlobalSrsSchedule(options, selectedCourseId);
    setInlineDrafts({});
    showToast(
      `Đã áp dụng cấu hình SRS mới cho ${scopedTopics.length} chủ đề và tái phân bổ lịch ôn theo SM-2.`
    );
  };

  const getTopicDraft = (topic: Topic): TopicSrsSchedule => {
    const existingDraft = inlineDrafts[topic.id];
    if (existingDraft) return existingDraft;
    const base = getDefaultTopicSrsSchedule(state.settings.dailyNewLimit);
    return topic.srsSchedule
      ? {
          ...base,
          ...topic.srsSchedule,
          studyDays:
            topic.srsSchedule.studyDays?.length > 0
              ? topic.srsSchedule.studyDays
              : [...DEFAULT_STUDY_DAYS],
        }
      : base;
  };

  const patchTopicDraft = (topic: Topic, patch: Partial<TopicSrsSchedule>) => {
    const cur = getTopicDraft(topic);
    let next: TopicSrsSchedule = { ...cur, ...patch, enabled: patch.enabled ?? true };
    if (patch.priority && patch.priority !== cur.priority) {
      const preset = TOPIC_PRIORITY_PRESETS[patch.priority];
      next = {
        ...next,
        intervalMultiplier: preset.multiplier,
        maxIntervalDays: preset.defaultMaxInterval ?? next.maxIntervalDays,
      };
    }
    setInlineDrafts((prev) => ({
      ...prev,
      [topic.id]: next,
    }));
  };

  const toggleInlineTopicDay = (topic: Topic, dayIdx: number) => {
    const cur = getTopicDraft(topic);
    const exists = cur.studyDays.includes(dayIdx);
    if (exists && cur.studyDays.length <= 1) return;
    const nextDays = exists
      ? cur.studyDays.filter((d) => d !== dayIdx)
      : [...cur.studyDays, dayIdx].sort((a, b) => a - b);
    patchTopicDraft(topic, { studyDays: nextDays, enabled: true });
  };

  const saveInlineTopicSchedule = (topic: Topic) => {
    const draft = getTopicDraft(topic);
    updateTopicSrsSchedule(topic.id, draft, draft.enabled ? 'overdue-and-new' : 'none');
    setInlineDrafts((prev) => {
      const copy = { ...prev };
      delete copy[topic.id];
      return copy;
    });
    showToast(`Đã lưu lịch SRS cho chủ đề "${topic.title}".`);
  };

  const handleApplyRecommendation = (rec: SrsTopicRecommendation) => {
    if (rec.suggestedAction === 'review-now') {
      openTopicReview(rec.topic.id);
      return;
    }
    if (rec.suggestedAction === 'pull-to-today') {
      scheduleTopicForDate(rec.topic.id, todayStr, {
        sourceDate: tomorrowStr,
        mode: 'move',
      });
      return;
    }
    if (rec.suggestedAction === 'defer-to-tomorrow') {
      scheduleTopicForDate(rec.topic.id, tomorrowStr, {
        sourceDate: todayStr,
        mode: 'move',
      });
      return;
    }
    scheduleTopicForDate(rec.topic.id, recTargetDate, {
      mode: 'add-or-pull',
    });
  };

  const totalTodayMinutes = todayPlan.totalEstimatedMinutes + todayPlan.totalTaskMinutes;

  return (
    <div className="stack-lg">
      {/* =====================================================================
          STUDIO PLANNER COMMAND HEADER + 3-TAB BAR
          ===================================================================== */}
      <div className="card planner-hero-card stack-md">
        <div className="card-header">
          <div className="stack-sm">
            <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
              <span className="pill pill-teal">
                <CalendarClock size={13} /> Điều phối Lịch học &amp; SRS
              </span>
              {state.courses.length > 1 && (
                <select
                  aria-label="Phạm vi khóa học"
                  className="compact-select"
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                >
                  <option value="all">Tất cả khóa học</option>
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <h3>
              Hôm nay ({formatViShortDate(todayStr)}): {todayPlan.activeTopics.length} chủ đề SRS (
              {todayPlan.totalCards} thẻ) • {todayPlan.dayTasks.length} task kỹ năng (~
              {totalTodayMinutes} phút)
            </h3>
          </div>

          <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleAutoOptimizeAll}
              title="Tự động cân bằng tải học toàn bộ topic theo SM-2"
            >
              <Wand2 size={15} /> Tối ưu SRS toàn bộ
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onStartTodayFlashcards}
              disabled={todayPlan.totalCards === 0}
            >
              <Play size={15} /> Ôn thẻ hôm nay ({todayPlan.totalCards})
            </button>
          </div>
        </div>

        {/* 3 PRIMARY TABS */}
        <div className="planner-main-tabs" role="tablist" aria-label="Phân khu sắp xếp lịch học">
          <button
            type="button"
            role="tab"
            aria-selected={plannerTab === 'overall'}
            className={`planner-main-tab ${plannerTab === 'overall' ? 'active' : ''}`}
            onClick={() => setPlannerTab('overall')}
          >
            <LayoutList size={16} />
            <div>
              <strong>Tổng sắp xếp</strong>
              <span>Ôn thẻ (Task riêng) · Tư duy · Dịch · Nghe</span>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={plannerTab === 'topics-srs'}
            className={`planner-main-tab ${plannerTab === 'topics-srs' ? 'active' : ''}`}
            onClick={() => setPlannerTab('topics-srs')}
          >
            <Sliders size={16} />
            <div>
              <strong>Lịch SRS từng Topic &amp; Toàn bộ</strong>
              <span>Thời gian bắt đầu &amp; Phân bổ SM-2 ({scopedTopics.length} topic)</span>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={plannerTab === 'calendar'}
            className={`planner-main-tab ${plannerTab === 'calendar' ? 'active' : ''}`}
            onClick={() => setPlannerTab('calendar')}
          >
            <Calendar size={16} />
            <div>
              <strong>Lịch Ngày / Tuần / Tháng</strong>
              <span>Gợi ý SM-2 &amp; Bảng lịch trực quan</span>
            </div>
          </button>
        </div>

        {feedbackMsg && (
          <div className="feedback-box is-success">
            <CheckCircle2 size={16} />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </div>

      {/* =====================================================================
          TAB 1: TỔNG SẮP XẾP (MULTI-SKILL AGENDA + TASK COMPOSER)
          ===================================================================== */}
      {plannerTab === 'overall' && (
        <div className="stack-lg view-enter">
          {/* 7-Day Week Ribbon */}
          <section className="card stack-sm">
            <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <div className="toolbar-group">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setWeekStart((w) => addDaysToBangkokDate(w, -7))}
                  title="Tuần trước"
                >
                  <ChevronLeft size={16} />
                </button>
                <strong className="small-text">
                  Tuần {formatViShortDate(weekStart)} –{' '}
                  {formatViFullDate(addDaysToBangkokDate(weekStart, 6))}
                </strong>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setWeekStart((w) => addDaysToBangkokDate(w, 7))}
                  title="Tuần sau"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSelectedDate(todayStr);
                    setWeekStart(getStartOfBangkokWeekDateString(todayStr));
                  }}
                >
                  Về hôm nay
                </button>
              </div>

              <div className="toolbar-group">
                <input
                  type="date"
                  aria-label="Chọn nhanh ngày cần xếp lịch"
                  className="compact-date-input"
                  value={selectedDate}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setSelectedDate(e.target.value);
                    setWeekStart(getStartOfBangkokWeekDateString(e.target.value));
                  }}
                />
              </div>
            </div>

            <div className="planner-week-ribbon">
              {weekDays.map((day) => {
                const isSelected = day.dateStr === selectedDate;
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    className={`week-ribbon-day ${day.isToday ? 'is-today' : ''} ${
                      isSelected ? 'is-selected' : ''
                    }`}
                    onClick={() => setSelectedDate(day.dateStr)}
                  >
                    <div className="week-ribbon-top">
                      <strong>{WEEKDAY_LABELS[day.weekdayIdx]}</strong>
                      <span>{formatViShortDate(day.dateStr)}</span>
                    </div>
                    <div className="week-ribbon-stats">
                      <span className={day.totalCards > 0 ? 'accent-text-blue' : 'muted-text'}>
                        {day.totalCards} thẻ
                      </span>
                      <span className={day.dayTasks.length > 0 ? 'accent-text-teal' : 'muted-text'}>
                        {day.dayTasks.length} task
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2-Column Workspace: Left = Daily Unified Timeline, Right = Task Composer */}
          <div className="planner-overall-grid">
            {/* LEFT: DAILY UNIFIED TIMELINE */}
            <section className="card stack-md">
              <div className="card-header">
                <div>
                  <h3>
                    Kế hoạch ngày {WEEKDAY_LABELS[selectedDayPlan.weekdayIdx]},{' '}
                    {formatViFullDate(selectedDate)}
                    {selectedDayPlan.isToday ? ' (Hôm nay)' : ''}
                  </h3>
                  <p className="small-text muted-text">
                    {selectedDayPlan.dayTasks.length} task kỹ năng (
                    {selectedDayPlan.completedTaskCount}/{selectedDayPlan.dayTasks.length} xong) •{' '}
                    {selectedDayPlan.activeTopics.length} chủ đề SRS ({selectedDayPlan.totalCards}{' '}
                    thẻ) • Tổng ~
                    {selectedDayPlan.totalEstimatedMinutes + selectedDayPlan.totalTaskMinutes} phút
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleGenerateBalancedPlan}
                >
                  <Sparkles size={14} /> Gợi ý lịch cân bằng 3 kỹ năng
                </button>
              </div>

              {/* Part A: Multi-Skill & Dedicated Flashcard Tasks */}
              <div className="stack-sm">
                <div className="toolbar-row">
                  <strong className="small-text">
                    1. Nhiệm vụ học tập (Ôn thẻ riêng · Luyện tư duy · Luyện dịch · Luyện nghe)
                  </strong>
                  <span className="pill pill-purple">{selectedDayPlan.dayTasks.length} task</span>
                </div>

                {selectedDayPlan.dayTasks.length === 0 ? (
                  <div className="empty-box" style={{ padding: '1.1rem 1rem' }}>
                    <p className="small-text muted-text">
                      Chưa có task riêng trong ngày này. Dùng khung <strong>Tạo Task</strong> bên
                      phải hoặc bấm <strong>Gợi ý lịch cân bằng 3 kỹ năng</strong> ở góc trên.
                    </p>
                  </div>
                ) : (
                  <div className="planner-day-list">
                    {selectedDayPlan.dayTasks.map((task) => {
                      const done = task.completedDates.includes(selectedDate);
                      const pMeta = PILLAR_CONFIG[task.pillar];
                      return (
                        <div
                          key={task.id}
                          className={`planner-task-item is-pillar-${task.pillar} ${done ? 'is-task-done' : ''}`}
                        >
                          <div className="planner-task-head">
                            <div className="toolbar-group" style={{ flexWrap: 'wrap', flex: 1 }}>
                              <button
                                type="button"
                                className={`task-check-btn ${done ? 'checked' : ''}`}
                                onClick={() => toggleStudyTaskDone(task.id, selectedDate)}
                                title={done ? 'Bỏ hoàn thành' : 'Đánh dấu hoàn thành'}
                              >
                                {done && <Check size={12} />}
                              </button>

                              <input
                                type="time"
                                aria-label={`Giờ bắt đầu của ${task.title}`}
                                className="inline-time-input"
                                value={task.startTime ?? ''}
                                onChange={(e) =>
                                  updateStudyTask(task.id, {
                                    startTime: e.target.value || undefined,
                                  })
                                }
                              />

                              <span className={`pill ${pMeta.pillCls}`}>
                                {pMeta.icon} {pMeta.label}
                              </span>

                              <strong className={done ? 'task-title-done' : ''}>
                                {task.title}
                              </strong>
                            </div>

                            <span className="pill pill-soft">~{task.durationMin}p</span>
                          </div>

                          <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.45rem' }}>
                            <div className="toolbar-group small-text muted-text">
                              {task.repeatDays && task.repeatDays.length > 0 ? (
                                <span>
                                  Lặp hàng tuần:{' '}
                                  {task.repeatDays.map((d) => WEEKDAY_LABELS[d]).join(', ')}
                                </span>
                              ) : (
                                <span>Ngày {formatViShortDate(task.date)}</span>
                              )}
                            </div>

                            <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                              {!task.repeatDays?.length && selectedDate !== todayStr && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => updateStudyTask(task.id, { date: todayStr })}
                                >
                                  <ArrowLeft size={13} /> Đưa về hôm nay
                                </button>
                              )}
                              {!task.repeatDays?.length && selectedDate === todayStr && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => updateStudyTask(task.id, { date: tomorrowStr })}
                                >
                                  Dời mai <ArrowRight size={13} />
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => launchStudyTask(task)}
                              >
                                <Play size={13} /> Vào học
                              </button>
                              <button
                                type="button"
                                className="icon-btn danger"
                                title="Xóa task này (đồng bộ gỡ khỏi lịch ngày này)"
                                onClick={() => {
                                  deleteStudyTask(task.id, selectedDate);
                                  if (task.pillar === 'flashcard' && task.targetId) {
                                    setInlineDrafts((prev) => {
                                      const next = { ...prev };
                                      delete next[task.targetId!];
                                      return next;
                                    });
                                  }
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <hr className="divider" />

              {/* Part B: SRS Due Topics on Selected Date */}
              <div className="stack-sm">
                <div className="toolbar-row">
                  <strong className="small-text">
                    2. Các chủ đề từ vựng đến hạn theo SRS ({selectedDayPlan.totalCards} thẻ)
                  </strong>
                  <span className="pill pill-blue">
                    {selectedDayPlan.activeTopics.length} chủ đề
                  </span>
                </div>

                {selectedDayPlan.activeTopics.length === 0 ? (
                  <div className="empty-box" style={{ padding: '1rem' }}>
                    <p className="small-text muted-text">
                      Không có chủ đề SRS nào trong ngày này. Bạn có thể thêm chủ đề bên dưới.
                    </p>
                  </div>
                ) : (
                  <div className="planner-day-list">
                    {selectedDayPlan.activeTopics.map((item) => {
                      const hasDedicatedTask = selectedDayPlan.dayTasks.some(
                        (t) => t.pillar === 'flashcard' && t.targetId === item.topic.id
                      );
                      return (
                      <div key={item.topic.id} className="planner-topic-row">
                        <div className="planner-topic-main">
                          <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                            <input
                              type="time"
                              aria-label={`Giờ học ưu tiên của ${item.topic.title}`}
                              className="inline-time-input"
                              value={item.startTime ?? ''}
                              title="Chọn giờ học ưu tiên cho chủ đề SRS này"
                              onChange={(e) => {
                                const base = getTopicDraft(item.topic);
                                updateTopicSrsSchedule(
                                  item.topic.id,
                                  {
                                    ...base,
                                    enabled: true,
                                    startTime: e.target.value || undefined,
                                  },
                                  'none'
                                );
                                setInlineDrafts((prev) => {
                                  const next = { ...prev };
                                  delete next[item.topic.id];
                                  return next;
                                });
                              }}
                            />
                            <span
                              className="topic-dot"
                              style={{ backgroundColor: item.topic.color }}
                            />
                            <strong>{item.topic.title}</strong>
                            <span className="pill pill-soft">
                              {item.totalPlannedCards} thẻ (~{item.estimatedMinutes}p)
                            </span>
                            {hasDedicatedTask && (
                              <span className="pill pill-teal">Đã có task riêng</span>
                            )}
                          </div>

                          <div
                            className="toolbar-group small-text muted-text"
                            style={{ flexWrap: 'wrap' }}
                          >
                            <span>{item.sourceLabel}</span>
                            {item.overdueCount > 0 && (
                              <span className="pill pill-rose">{item.overdueCount} quá hạn</span>
                            )}
                            {item.dueReviewCount > 0 && (
                              <span className="pill pill-amber">{item.dueReviewCount} ôn SRS</span>
                            )}
                            {item.newCount > 0 && (
                              <span className="pill pill-blue">{item.newCount} mới</span>
                            )}
                          </div>
                        </div>

                        <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                          {!selectedDayPlan.isPast && (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                title="Tạo thành 1 Task Ôn thẻ riêng trong danh sách trên"
                                onClick={() => {
                                  addStudyTask({
                                    title: `Ôn thẻ SRS: ${item.topic.title}`,
                                    pillar: 'flashcard',
                                    date: selectedDate,
                                    startTime: item.startTime || '08:00',
                                    durationMin: Math.max(10, item.estimatedMinutes || 15),
                                    targetId: item.topic.id,
                                    subMode: 'flashcard',
                                  });
                                  showToast(`Đã tạo Task Ôn thẻ riêng cho "${item.topic.title}".`);
                                }}
                              >
                                <Plus size={13} /> Tạo task
                              </button>
                              {selectedDate > todayStr && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() =>
                                    scheduleTopicForDate(item.topic.id, todayStr, {
                                      sourceDate: selectedDate,
                                      mode: 'move',
                                    })
                                  }
                                >
                                  <ArrowLeft size={13} /> Học hôm nay
                                </button>
                              )}
                              {selectedDate === todayStr && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() =>
                                    scheduleTopicForDate(item.topic.id, tomorrowStr, {
                                      sourceDate: todayStr,
                                      mode: 'move',
                                    })
                                  }
                                >
                                  Dời mai <ArrowRight size={13} />
                                </button>
                              )}
                              <button
                                type="button"
                                className="icon-btn"
                                title="Chỉnh lịch SRS & thời gian bắt đầu"
                                onClick={() => setModalTopic(item.topic)}
                              >
                                <CalendarClock size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn danger"
                                title="Bỏ chủ đề khỏi ngày này"
                                onClick={() =>
                                  scheduleTopicForDate(item.topic.id, selectedDate, {
                                    mode: 'remove',
                                  })
                                }
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => openTopicReview(item.topic.id)}
                          >
                            <Play size={13} /> Ôn
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}

                {!selectedDayPlan.isPast && selectedDayPlan.availableTopics.length > 0 && (
                  <div className="inline-input-row">
                    <select
                      aria-label="Chọn chủ đề SRS thêm vào ngày"
                      value={addSrsTopicToDateId}
                      onChange={(e) => setAddSrsTopicToDateId(e.target.value)}
                    >
                      <option value="">
                        + Thêm chủ đề SRS vào ngày {formatViShortDate(selectedDate)}...
                      </option>
                      {selectedDayPlan.availableTopics.map((avail) => (
                        <option key={avail.topic.id} value={avail.topic.id}>
                          {avail.topic.title} ({avail.totalCardsInTopic} thẻ)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={!addSrsTopicToDateId}
                      onClick={() => {
                        if (!addSrsTopicToDateId) return;
                        scheduleTopicForDate(addSrsTopicToDateId, selectedDate, {
                          mode: 'add-or-pull',
                        });
                        setAddSrsTopicToDateId('');
                      }}
                    >
                      <Plus size={14} /> Thêm vào ngày
                    </button>
                  </div>
                )}

                {selectedDayPlan.skippedTopics.length > 0 && (
                  <div className="small-text muted-text toolbar-group" style={{ flexWrap: 'wrap' }}>
                    <span>Đã dời khỏi ngày này:</span>
                    {selectedDayPlan.skippedTopics.map((sk) => (
                      <button
                        key={sk.topic.id}
                        type="button"
                        className="pill pill-soft"
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() =>
                          scheduleTopicForDate(sk.topic.id, selectedDate, { mode: 'add-or-pull' })
                        }
                      >
                        <RotateCcw size={11} /> {sk.topic.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* RIGHT: MULTI-SKILL TASK COMPOSER */}
            <aside className="card stack-md planner-composer-card">
              <div>
                <h3>
                  <CalendarPlus size={17} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
                  Tạo Task học tập mới
                </h3>
                <p className="small-text muted-text">
                  Tạo task riêng cho Ôn thẻ, Luyện tư duy, Luyện dịch hoặc Luyện nghe vào ngày{' '}
                  <strong>{formatViShortDate(selectedDate)}</strong>
                </p>
              </div>

              <form onSubmit={handleCreateTask} className="stack-md">
                {/* 4 Pillar Selector Buttons */}
                <div className="planner-pillar-grid">
                  {(Object.keys(PILLAR_CONFIG) as StudyTaskPillar[]).map((key) => {
                    const p = PILLAR_CONFIG[key];
                    const active = taskPillar === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`planner-pillar-btn ${active ? 'active' : ''}`}
                        onClick={() => handleSelectPillar(key)}
                      >
                        {p.icon}
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Dynamic Target & SubMode Selectors per Pillar */}
                {taskPillar === 'flashcard' && (
                  <>
                    <label className="field">
                      <span>Bộ thẻ / Chủ đề cần ôn</span>
                      <select
                        value={taskTargetId}
                        onChange={(e) => setTaskTargetId(e.target.value)}
                      >
                        <option value="today">
                          Phiên hôm nay ({todayPlan.totalCards} thẻ đến hạn)
                        </option>
                        {scopedTopics.map((t) => (
                          <option key={t.id} value={t.id}>
                            Chủ đề: {t.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Chế độ luyện trong Ôn thẻ</span>
                      <select
                        value={taskSubMode}
                        onChange={(e) => setTaskSubMode(e.target.value)}
                      >
                        {REVIEW_SKILL_OPTIONS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                {taskPillar === 'thinking' && (
                  <label className="field">
                    <span>Bài Luyện tư duy (Podcast / Bài báo / Video)</span>
                    <select
                      value={taskTargetId}
                      onChange={(e) => setTaskTargetId(e.target.value)}
                    >
                      <option value="">Tự chọn bài khi vào học</option>
                      {state.thinkingSessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} {s.status === 'completed' ? '(Đã xong)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {taskPillar === 'translation' && (
                  <label className="field">
                    <span>Bài Luyện dịch / Báo song ngữ</span>
                    <select
                      value={taskTargetId}
                      onChange={(e) => setTaskTargetId(e.target.value)}
                    >
                      <option value="sentences">Dịch từng câu phản xạ</option>
                      <optgroup label="Đoạn văn song ngữ">
                        {state.translationParagraphs.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.titleVi || p.titleEn} ({p.level})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Bài báo song ngữ">
                        {state.bilingualArticles.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.titleVi || a.titleEn}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </label>
                )}

                {taskPillar === 'listening' && (
                  <>
                    <label className="field">
                      <span>Video / Podcast Luyện nghe</span>
                      <select
                        value={taskTargetId}
                        onChange={(e) => setTaskTargetId(e.target.value)}
                      >
                        <option value="">Tự chọn video khi vào học</option>
                        {state.listeningVideos.map((v) => (
                          <option key={v.id} value={v.id}>
                            [{v.level}] {v.titleEn} ({v.durationLabel})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Chức năng Luyện nghe</span>
                      <select
                        value={taskSubMode}
                        onChange={(e) => setTaskSubMode(e.target.value)}
                      >
                        {LISTENING_MODE_OPTIONS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                <label className="field">
                  <span>Tên hiển thị trên lịch (để trống sẽ tự đặt)</span>
                  <input
                    type="text"
                    placeholder={autoSuggestedTaskTitle}
                    value={taskCustomTitle}
                    onChange={(e) => setTaskCustomTitle(e.target.value)}
                  />
                </label>

                <div className="grid-2">
                  <label className="field">
                    <span>Giờ bắt đầu</span>
                    <input
                      type="time"
                      value={taskStartTime}
                      onChange={(e) => setTaskStartTime(e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>Thời lượng dự kiến</span>
                    <select
                      value={taskDurationMin}
                      onChange={(e) => setTaskDurationMin(Number(e.target.value) || 15)}
                    >
                      <option value={10}>10 phút</option>
                      <option value={15}>15 phút</option>
                      <option value={20}>20 phút</option>
                      <option value={30}>30 phút</option>
                      <option value={45}>45 phút</option>
                      <option value={60}>60 phút</option>
                    </select>
                  </label>
                </div>

                <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                  <span className="small-text muted-text">Giờ nhanh:</span>
                  {QUICK_TIMES.map((tm) => (
                    <button
                      key={tm}
                      type="button"
                      className={`pill ${taskStartTime === tm ? 'pill-teal' : 'pill-soft'}`}
                      style={{ border: 'none', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}
                      onClick={() => setTaskStartTime(tm)}
                    >
                      {tm}
                    </button>
                  ))}
                </div>

                {/* Optional recurring days */}
                <div className="stack-sm">
                  <div className="toolbar-row">
                    <span className="small-text muted-text">
                      Lặp lại hàng tuần (tùy chọn — bỏ trống nếu chỉ học 1 ngày)
                    </span>
                    {taskRepeatDays.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setTaskRepeatDays([])}
                      >
                        Chỉ 1 ngày
                      </button>
                    )}
                  </div>
                  <div className="weekday-picker">
                    {WEEKDAY_LABELS.map((lbl, idx) => {
                      const active = taskRepeatDays.includes(idx);
                      return (
                        <button
                          key={lbl}
                          type="button"
                          className={`weekday-chip is-compact ${active ? 'active' : ''}`}
                          onClick={() =>
                            setTaskRepeatDays((prev) =>
                              prev.includes(idx)
                                ? prev.filter((d) => d !== idx)
                                : [...prev, idx].sort((a, b) => a - b)
                            )
                          }
                        >
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary full-width">
                  <Plus size={16} /> Thêm vào lịch ngày {formatViShortDate(selectedDate)}
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: LỊCH SRS TỪNG TOPIC & TOÀN BỘ (GLOBAL BATCH + INLINE TOPIC SRS)
          ===================================================================== */}
      {plannerTab === 'topics-srs' && (
        <div className="stack-lg view-enter">
          {/* PANEL 1: GLOBAL SRS CONFIGURATOR FOR ALL TOPICS */}
          <section className="card stack-md">
            <div className="card-header">
              <div>
                <h3>
                  <Wand2 size={17} style={{ display: 'inline', verticalAlign: '-2px' }} /> Chỉnh SRS
                  &amp; Phân bổ tối ưu cho Toàn bộ Topic ({scopedTopics.length} chủ đề)
                </h3>
                <p className="small-text muted-text">
                  Rải ngày bắt đầu gối đầu giữa các topic để tránh dồn quá nhiều thẻ mới cùng một
                  hôm, đồng thời giữ nguyên tiến độ SM-2 của thẻ đã thuộc
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowGlobalPanel((v) => !v)}
              >
                {showGlobalPanel ? 'Thu gọn' : 'Mở cấu hình toàn bộ'}
              </button>
            </div>

            {showGlobalPanel && (
              <form onSubmit={handleApplyGlobalSrs} className="stack-md">
                <div className="segmented" role="tablist" aria-label="Chiến lược phân bổ toàn bộ">
                  <button
                    type="button"
                    className={globalStrategy === 'smart-stagger' ? 'active' : ''}
                    onClick={() => setGlobalStrategy('smart-stagger')}
                  >
                    Phân bổ gối đầu thông minh (Chuẩn SM-2)
                  </button>
                  <button
                    type="button"
                    className={globalStrategy === 'uniform' ? 'active' : ''}
                    onClick={() => setGlobalStrategy('uniform')}
                  >
                    Áp dụng đồng loạt 1 cấu hình SRS
                  </button>
                </div>

                <div className="planner-global-grid">
                  <label className="field">
                    <span>Nhịp độ SM-2 chủ đạo</span>
                    <select
                      value={globalPriority}
                      onChange={(e) => setGlobalPriority(e.target.value as TopicStudyPriority)}
                    >
                      {(Object.keys(TOPIC_PRIORITY_PRESETS) as TopicStudyPriority[]).map((k) => (
                        <option key={k} value={k}>
                          {TOPIC_PRIORITY_PRESETS[k].shortLabel} ({TOPIC_PRIORITY_PRESETS[k].multiplier}x)
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span>Thẻ mới / topic / ngày</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={globalDailyNew}
                      onChange={(e) =>
                        setGlobalDailyNew(Math.max(1, Math.min(50, Number(e.target.value) || 6)))
                      }
                    />
                  </label>

                  <label className="field">
                    <span>Ngày bắt đầu gốc</span>
                    <input
                      type="date"
                      value={globalStartDate}
                      onChange={(e) => setGlobalStartDate(e.target.value || todayStr)}
                    />
                  </label>

                  <label className="field">
                    <span>Giãn ngày bắt đầu giữa các topic mới</span>
                    <select
                      value={globalStaggerDays}
                      onChange={(e) => setGlobalStaggerDays(Number(e.target.value))}
                    >
                      <option value={0}>Bắt đầu cùng ngày (0 ngày)</option>
                      <option value={1}>Gối đầu cách 1 ngày / topic</option>
                      <option value={2}>Gối đầu cách 2 ngày / topic (Khuyên dùng)</option>
                      <option value={3}>Gối đầu cách 3 ngày / topic</option>
                      <option value={5}>Gối đầu cách 5 ngày / topic</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>Khung giờ bắt đầu mẫu</span>
                    <input
                      type="time"
                      value={globalStartTime}
                      onChange={(e) => setGlobalStartTime(e.target.value)}
                    />
                  </label>

                  <label className="field">
                    <span>Bước nhảy giờ giữa các topic</span>
                    <select
                      value={globalTimeStepMin}
                      onChange={(e) => setGlobalTimeStepMin(Number(e.target.value))}
                    >
                      <option value={0}>Giữ cùng khung giờ</option>
                      <option value={15}>Cộng nối tiếp +15 phút / topic</option>
                      <option value={20}>Cộng nối tiếp +20 phút / topic</option>
                      <option value={30}>Cộng nối tiếp +30 phút / topic</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>Giới hạn thẻ ôn / topic / ngày</span>
                    <input
                      type="number"
                      min={5}
                      max={150}
                      value={globalDailyReview}
                      onChange={(e) =>
                        setGlobalDailyReview(
                          Math.max(5, Math.min(150, Number(e.target.value) || 30))
                        )
                      }
                    />
                  </label>

                  <label className="field">
                    <span>Ngày mục tiêu chung (tùy chọn)</span>
                    <input
                      type="date"
                      value={globalTargetDate}
                      onChange={(e) => setGlobalTargetDate(e.target.value)}
                    />
                  </label>
                </div>

                <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
                  <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                    <span className="small-text muted-text" style={{ fontWeight: 700 }}>
                      Thứ học trong tuần:
                    </span>
                    <div className="weekday-picker">
                      {WEEKDAY_LABELS.map((lbl, idx) => {
                        const active = globalStudyDays.includes(idx);
                        return (
                          <button
                            key={lbl}
                            type="button"
                            className={`weekday-chip is-compact ${active ? 'active' : ''}`}
                            onClick={() =>
                              setGlobalStudyDays((prev) => {
                                const exists = prev.includes(idx);
                                if (exists && prev.length <= 1) return prev;
                                return exists
                                  ? prev.filter((d) => d !== idx)
                                  : [...prev, idx].sort((a, b) => a - b);
                              })
                            }
                          >
                            {lbl}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                    <select
                      aria-label="Chế độ xử lý thẻ hiện có"
                      className="compact-select"
                      value={globalRescheduleMode}
                      onChange={(e) =>
                        setGlobalRescheduleMode(
                          e.target.value as 'none' | 'overdue-and-new' | 'all-pending'
                        )
                      }
                    >
                      <option value="overdue-and-new">
                        Rải thẻ mới &amp; thẻ quá hạn theo SM-2
                      </option>
                      <option value="all-pending">
                        Căn chỉnh toàn bộ thẻ chờ theo lịch mới
                      </option>
                      <option value="none">Giữ nguyên hạn thẻ hiện tại</option>
                    </select>

                    <button type="submit" className="btn btn-primary btn-sm">
                      <Check size={15} /> Áp dụng cho toàn bộ ({scopedTopics.length} topic)
                    </button>
                  </div>
                </div>
              </form>
            )}
          </section>

          {/* PANEL 2: DIRECT PER-TOPIC SRS & START-TIME EDITOR */}
          <section className="card stack-md">
            <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
              <div>
                <h3>Điều chỉnh lịch SRS &amp; Thời gian bắt đầu từng Topic</h3>
                <p className="small-text muted-text">
                  Chỉnh nhanh ngày bắt đầu, giờ học, nhịp độ SM-2 và các thứ trong tuần ngay trên
                  từng dòng
                </p>
              </div>

              <div className="search-box" style={{ minWidth: 220, maxWidth: 340, flex: 1 }}>
                <Search size={15} />
                <input
                  placeholder="Tìm tên chủ đề..."
                  value={topicQuery}
                  onChange={(e) => setTopicQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="course-filter-strip" role="tablist" aria-label="Lọc nhóm chủ đề">
              <button
                type="button"
                className={`course-pill ${topicGroupFilter === 'all' ? 'active' : ''}`}
                onClick={() => setTopicGroupFilter('all')}
              >
                Tất cả ({topicSummaries.length})
              </button>
              {(['review', 'deliberate', 'translation', 'listening'] as TopicGroupKey[]).map(
                (gk) => {
                  const cnt = topicSummaries.filter(
                    (r) => getTopicGroupKey(r.topic.category) === gk
                  ).length;
                  return (
                    <button
                      key={gk}
                      type="button"
                      className={`course-pill ${topicGroupFilter === gk ? 'active' : ''}`}
                      onClick={() => setTopicGroupFilter(gk)}
                    >
                      {TOPIC_GROUP_META[gk].shortLabel} ({cnt})
                    </button>
                  );
                }
              )}
            </div>

            {filteredTopicRows.length === 0 ? (
              <div className="empty-box">
                <p className="muted-text">Không có chủ đề nào khớp bộ lọc hiện tại.</p>
              </div>
            ) : (
              <div className="planner-topic-srs-list">
                {filteredTopicRows.map((row) => {
                  const draft = getTopicDraft(row.topic);
                  const isDirty = Boolean(inlineDrafts[row.topic.id]);
                  const total = Math.max(1, row.totalCards);
                  const groupMeta = TOPIC_GROUP_META[getTopicGroupKey(row.topic.category)];

                  return (
                    <div
                      key={row.topic.id}
                      className={`planner-topic-srs-row ${isDirty ? 'is-dirty' : ''}`}
                    >
                      {/* Top Meta Row */}
                      <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                          <span
                            className="topic-dot"
                            style={{ backgroundColor: row.topic.color }}
                          />
                          <strong>{row.topic.title}</strong>
                          <span className="pill pill-soft">{groupMeta.shortLabel}</span>
                          <span className="small-text muted-text">
                            {row.totalCards} thẻ (Mới {row.newCount} • Học {row.learningCount} •
                            Thuộc {row.masteredCount})
                          </span>
                          {row.overdueCount > 0 && (
                            <span className="pill pill-rose">{row.overdueCount} quá hạn</span>
                          )}
                          {row.dueTodayCount > 0 && (
                            <span className="pill pill-amber">{row.dueTodayCount} hôm nay</span>
                          )}
                        </div>

                        <div className="toolbar-group">
                          {isDirty && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => saveInlineTopicSchedule(row.topic)}
                            >
                              <Check size={14} /> Lưu lịch
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setModalTopic(row.topic)}
                          >
                            <CalendarClock size={14} /> Chi tiết SRS
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => openTopicReview(row.topic.id)}
                            disabled={row.totalCards === 0}
                          >
                            <Play size={13} /> Ôn
                          </button>
                        </div>
                      </div>

                      {/* Stacked progress bar */}
                      <div className="stacked-bar">
                        <div
                          className="seg-new"
                          style={{ width: `${(row.newCount / total) * 100}%` }}
                        />
                        <div
                          className="seg-learning"
                          style={{ width: `${(row.learningCount / total) * 100}%` }}
                        />
                        <div
                          className="seg-mastered"
                          style={{ width: `${(row.masteredCount / total) * 100}%` }}
                        />
                      </div>

                      {/* Direct Inline Controls */}
                      <div className="planner-inline-controls">
                        <label className="inline-control-field">
                          <span>Ngày bắt đầu</span>
                          <input
                            type="date"
                            value={draft.startDate ?? ''}
                            onChange={(e) =>
                              patchTopicDraft(row.topic, {
                                startDate: e.target.value || undefined,
                              })
                            }
                          />
                        </label>

                        <label className="inline-control-field">
                          <span>Giờ học</span>
                          <input
                            type="time"
                            value={draft.startTime ?? ''}
                            onChange={(e) =>
                              patchTopicDraft(row.topic, {
                                startTime: e.target.value || undefined,
                              })
                            }
                          />
                        </label>

                        <label className="inline-control-field">
                          <span>Nhịp độ SM-2</span>
                          <select
                            value={draft.priority}
                            onChange={(e) =>
                              patchTopicDraft(row.topic, {
                                priority: e.target.value as TopicStudyPriority,
                              })
                            }
                          >
                            {(Object.keys(TOPIC_PRIORITY_PRESETS) as TopicStudyPriority[]).map(
                              (k) => (
                                <option key={k} value={k}>
                                  {TOPIC_PRIORITY_PRESETS[k].shortLabel} (
                                  {TOPIC_PRIORITY_PRESETS[k].multiplier}x)
                                </option>
                              )
                            )}
                          </select>
                        </label>

                        <label className="inline-control-field is-narrow">
                          <span>Mới/ngày</span>
                          <input
                            type="number"
                            min={1}
                            max={60}
                            value={draft.dailyNewLimit}
                            onChange={(e) =>
                              patchTopicDraft(row.topic, {
                                dailyNewLimit: Math.max(
                                  1,
                                  Math.min(60, Number(e.target.value) || 5)
                                ),
                              })
                            }
                          />
                        </label>

                        <div className="inline-control-field is-weekdays">
                          <span>Các thứ học trong tuần</span>
                          <div className="weekday-picker">
                            {WEEKDAY_LABELS.map((lbl, idx) => {
                              const active = draft.studyDays.includes(idx);
                              return (
                                <button
                                  key={lbl}
                                  type="button"
                                  className={`weekday-chip is-compact ${active ? 'active' : ''}`}
                                  onClick={() => toggleInlineTopicDay(row.topic, idx)}
                                >
                                  {lbl}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =====================================================================
          TAB 3: LỊCH NGÀY / TUẦN / THÁNG + GỢI Ý SM-2
          ===================================================================== */}
      {plannerTab === 'calendar' && (
        <div className="stack-lg view-enter">
          <MasterScheduleCalendar
            initialViewMode="week"
            selectedDate={selectedDate}
            onSelectDate={(d) => setSelectedDate(d)}
            allowEdit={true}
          />

          <section className="card stack-md">
            <div className="card-header">
              <div>
                <h3>
                  <Sparkles size={17} style={{ display: 'inline', verticalAlign: '-2px' }} /> Gợi ý
                  chọn chủ đề theo SRS (SM-2)
                </h3>
                <p className="small-text muted-text">
                  Phân tích thẻ quá hạn, điểm lặp lại SM-2, độ nhớ và tải ngày mai để gợi ý điều
                  phối
                </p>
              </div>

              <div className="segmented" role="tablist" aria-label="Chọn ngày xem gợi ý SRS">
                <button
                  type="button"
                  className={recDateMode === 'today' ? 'active' : ''}
                  onClick={() => setRecDateMode('today')}
                >
                  Hôm nay ({formatViShortDate(todayStr)})
                </button>
                <button
                  type="button"
                  className={recDateMode === 'tomorrow' ? 'active' : ''}
                  onClick={() => setRecDateMode('tomorrow')}
                >
                  Ngày mai ({formatViShortDate(tomorrowStr)})
                </button>
                <button
                  type="button"
                  className={recDateMode === 'selected' ? 'active' : ''}
                  onClick={() => setRecDateMode('selected')}
                >
                  Ngày chọn ({formatViShortDate(selectedDate)})
                </button>
              </div>
            </div>

            {recommendations.length === 0 ? (
              <p className="small-text muted-text">
                Tất cả chủ đề trong ngày này đang ở trạng thái ổn định theo SM-2.
              </p>
            ) : (
              <div className="srs-rec-grid">
                {recommendations.map((rec) => (
                  <div key={rec.topic.id} className="srs-rec-card">
                    <div className="toolbar-row">
                      <div className="table-topic-cell">
                        <span
                          className="topic-dot"
                          style={{ backgroundColor: rec.topic.color }}
                        />
                        <strong>{rec.topic.title}</strong>
                      </div>
                      <span className={`pill pill-${rec.badgeTone}`}>{rec.badgeLabel}</span>
                    </div>

                    <p className="small-text muted-text">{rec.reason}</p>

                    <div className="toolbar-row" style={{ marginTop: 'auto' }}>
                      <div className="toolbar-group small-text muted-text">
                        {rec.overdueCount > 0 && <span>Quá hạn: {rec.overdueCount}</span>}
                        {rec.dueCount > 0 && <span>Đến hạn: {rec.dueCount}</span>}
                        {rec.newCount > 0 && <span>Mới: {rec.newCount}</span>}
                        {rec.retentionPct !== null && <span>Độ nhớ: {rec.retentionPct}%</span>}
                      </div>
                      <div className="toolbar-group">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setModalTopic(rec.topic)}
                        >
                          SRS
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            rec.suggestedAction === 'review-now' ? 'btn-primary' : 'btn-secondary'
                          }`}
                          onClick={() => handleApplyRecommendation(rec)}
                        >
                          {rec.suggestedActionLabel}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {modalTopic && (
        <TopicSrsScheduleModal
          topic={modalTopic}
          onClose={() => {
            setInlineDrafts((prev) => {
              const next = { ...prev };
              delete next[modalTopic.id];
              return next;
            });
            setModalTopic(null);
          }}
        />
      )}
    </div>
  );
};
