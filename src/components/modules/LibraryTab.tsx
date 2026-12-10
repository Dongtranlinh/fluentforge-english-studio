import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  BarChart3,
  BookOpen,
  BookPlus,
  CalendarClock,
  Check,
  CheckSquare,
  Download,
  Eye,
  FileSpreadsheet,
  FolderKanban,
  FolderPlus,
  Headphones,
  Layers,
  LayoutGrid,
  List,
  ListFilter,
  MessageSquare,
  Newspaper,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FocusExpandBox } from '../common/FocusExpandBox';
import {
  buildTopicStudyStatsMap,
  getTopicGroupKey,
  TOPIC_GROUP_META,
} from '../../lib/analytics';
import {
  DEFAULT_STUDY_DAYS,
  getCardPrimaryMeaning,
  getCardStage,
  getDefaultTopicSrsSchedule,
  isCardDue,
  isCardMastered,
  TOPIC_PRIORITY_PRESETS,
} from '../../lib/srs';
import { speakText } from '../../lib/speech';
import {
  downloadVocabTemplate,
  ParsedVocabImport,
  parseSpreadsheetFile,
  parseTabularText,
  splitListField,
} from '../../lib/vocabImport';
import {
  PartOfSpeech,
  SrsQuality,
  Topic,
  TopicCategory,
  TopicGroupKey,
  TopicStudyPriority,
  VocabCard,
} from '../../types';
import { TopicSrsScheduleModal } from '../common/TopicSrsScheduleModal';
import { TopicStudyStatsModal } from '../common/TopicStudyStatsModal';

type LibraryViewTab = 'topics' | 'cards';
type CardStageFilter = 'all' | 'new' | 'due' | 'learning' | 'mastered';
type CardsLayoutMode = 'table' | 'grid';

function getCardSrsLevel(c: VocabCard): 1 | 2 | 3 | 4 | 5 {
  if (isCardMastered(c)) return 5;
  if (c.repetitions >= 2 && c.interval >= 3) return 4;
  if (c.repetitions >= 1) return 3;
  if (c.totalReviews > 0) return 2;
  return 1;
}

const TOPIC_COLORS = ['#2563eb', '#0d9488', '#7c3aed', '#d97706', '#e11d48', '#0284c7'];
const WEEKDAY_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export const LibraryTab: React.FC = () => {
  const {
    state,
    selectedCourseId,
    setSelectedCourseId,
    selectedTopicId,
    setSelectedTopicId,
    libraryDeepLink,
    clearLibraryDeepLink,
    addCourse,
    addTopic,
    updateTopic,
    updateTopicSrsSchedule,
    deleteTopic,
    addCard,
    addCardsBulk,
    updateCard,
    moveCardsToTopic,
    deleteCardsBulk,
    resetCardSrs,
    deleteCard,
    reviewCard,
    openTopicReview,
    openReviewSchedule,
    startTodaySession,
  } = useApp();

  const [libraryTab, setLibraryTab] = useState<LibraryViewTab>('topics');
  const [cardsLayout, setCardsLayout] = useState<CardsLayoutMode>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 760 ? 'grid' : 'table'
  );
  const [quickFlipRevealed, setQuickFlipRevealed] = useState(false);
  const [topicGroupFilter, setTopicGroupFilter] = useState<'all' | TopicGroupKey>('all');
  const [topicSearchQuery, setTopicSearchQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [cardStageFilter, setCardStageFilter] = useState<CardStageFilter>('all');
  const [scheduleTopic, setScheduleTopic] = useState<Topic | null>(null);
  const [statsTopic, setStatsTopic] = useState<Topic | null>(null);

  // Bulk card selection
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [bulkMoveTargetTopicId, setBulkMoveTargetTopicId] = useState<string>('');

  // Create Course form
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');

  // Create / Edit Topic form
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [topicTitle, setTopicTitle] = useState('');
  const [topicDesc, setTopicDesc] = useState('');
  const [topicColor, setTopicColor] = useState(TOPIC_COLORS[0]);
  const [topicCategory, setTopicCategory] = useState<TopicCategory>('custom');
  const [topicCourseId, setTopicCourseId] = useState(
    selectedCourseId !== 'all' ? selectedCourseId : state.courses[0]?.id ?? 'course-english'
  );

  // Inline card management inside Focused Single-Topic Editor
  const [topicInlineSearch, setTopicInlineSearch] = useState('');
  const [topicInlineEditCardId, setTopicInlineEditCardId] = useState<string | null>(null);
  const [showTopicInlineAddCard, setShowTopicInlineAddCard] = useState(false);
  const [topicInlineNotice, setTopicInlineNotice] = useState('');
  const [inlineCardDraft, setInlineCardDraft] = useState({
    topicId: '',
    word: '',
    partOfSpeech: '' as PartOfSpeech,
    phonetic: '',
    meaning: '',
    definitionEn: '',
    example: '',
    exampleTranslation: '',
    collocationsText: '',
    synonymsText: '',
  });

  // Add / Edit Card form
  const [showCardForm, setShowCardForm] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardTopicId, setCardTopicId] = useState<string>('');
  const [word, setWord] = useState('');
  const [definitionEn, setDefinitionEn] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [pos, setPos] = useState<PartOfSpeech>('');
  const [collocationsText, setCollocationsText] = useState('');
  const [synonymsText, setSynonymsText] = useState('');
  const [phonetic, setPhonetic] = useState('');
  const [exampleTranslation, setExampleTranslation] = useState('');
  const [cardFormError, setCardFormError] = useState('');

  // Bulk / Excel-CSV import form
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [importTab, setImportTab] = useState<'file' | 'paste'>('file');
  const [importTopicId, setImportTopicId] = useState<string>('');
  const [newImportTopicTitle, setNewImportTopicTitle] = useState('');
  const [parsedImport, setParsedImport] = useState<ParsedVocabImport | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkNotice, setBulkNotice] = useState('');
  const [bulkNoticeTopicId, setBulkNoticeTopicId] = useState<string>('');
  const [bulkError, setBulkError] = useState('');

  const scopedTopics = useMemo(
    () =>
      selectedCourseId === 'all'
        ? state.topics
        : state.topics.filter((t) => t.courseId === selectedCourseId),
    [state.topics, selectedCourseId]
  );

  useEffect(() => {
    if (!libraryDeepLink) return;
    if (libraryDeepLink.topicId) {
      setSelectedTopicId(libraryDeepLink.topicId);
    }
    if (libraryDeepLink.subTab) {
      setLibraryTab(libraryDeepLink.subTab);
    }
    if (libraryDeepLink.editCardId) {
      const targetCard = state.cards.find((c) => c.id === libraryDeepLink.editCardId);
      if (targetCard) {
        setEditingCardId(targetCard.id);
        setCardTopicId(targetCard.topicId);
        setWord(targetCard.word);
        setDefinitionEn(targetCard.definitionEn ?? '');
        setMeaning(targetCard.meaning ?? '');
        setExample(targetCard.example ?? '');
        setPos(targetCard.partOfSpeech ?? '');
        setCollocationsText(targetCard.collocations.join(', '));
        setSynonymsText((targetCard.synonyms ?? []).join(', '));
        setPhonetic(targetCard.phonetic ?? '');
        setExampleTranslation(targetCard.exampleTranslation ?? '');
        setCardFormError('');
        setShowCardForm(true);
        setLibraryTab('cards');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (libraryDeepLink.openNewCard) {
      setEditingCardId(null);
      setCardTopicId(
        libraryDeepLink.topicId && libraryDeepLink.topicId !== 'all'
          ? libraryDeepLink.topicId
          : scopedTopics[0]?.id ?? state.topics[0]?.id ?? ''
      );
      setShowCardForm(true);
      setLibraryTab('cards');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    clearLibraryDeepLink();
  }, [libraryDeepLink, state.cards, state.topics, scopedTopics, setSelectedTopicId, clearLibraryDeepLink]);

  const filteredTopics = useMemo(() => {
    const q = topicSearchQuery.trim().toLowerCase();
    if (!q) return scopedTopics;
    return scopedTopics.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [scopedTopics, topicSearchQuery]);

  const topicsByGroup = useMemo(() => {
    const groups: Record<TopicGroupKey, Topic[]> = {
      review: [],
      deliberate: [],
      translation: [],
      listening: [],
    };
    for (const t of filteredTopics) {
      groups[getTopicGroupKey(t.category)].push(t);
    }
    return groups;
  }, [filteredTopics]);

  const studyStatsMap = useMemo(() => buildTopicStudyStatsMap(state), [state]);

  const filteredCards = useMemo(() => {
    const topicIds = new Set(scopedTopics.map((t) => t.id));
    return state.cards.filter((c) => {
      if (!topicIds.has(c.topicId)) return false;
      const matchTopic = selectedTopicId === 'all' || c.topicId === selectedTopicId;
      if (!matchTopic) return false;

      if (cardStageFilter !== 'all') {
        const stage = getCardStage(c);
        const due = isCardDue(c);
        if (cardStageFilter === 'new' && stage !== 'new') return false;
        if (cardStageFilter === 'mastered' && stage !== 'mastered') return false;
        if (cardStageFilter === 'learning' && stage !== 'learning') return false;
        if (cardStageFilter === 'due' && !due) return false;
      }

      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.word.toLowerCase().includes(q) ||
        c.meaning.toLowerCase().includes(q) ||
        (c.definitionEn?.toLowerCase().includes(q) ?? false) ||
        (c.synonyms?.some((s) => s.toLowerCase().includes(q)) ?? false);
      return matchSearch;
    });
  }, [state.cards, scopedTopics, selectedTopicId, cardStageFilter, searchQuery]);

  const currentTopic = state.topics.find((t) => t.id === selectedTopicId);

  const resolvedImportTopicId =
    importTopicId ||
    (selectedTopicId !== 'all' ? selectedTopicId : scopedTopics[0]?.id ?? state.topics[0]?.id ?? '');

  const resetTopicForm = (defaultGroup?: TopicGroupKey) => {
    setEditingTopicId(null);
    setTopicTitle('');
    setTopicDesc('');
    setTopicColor(TOPIC_COLORS[state.topics.length % TOPIC_COLORS.length]);
    setTopicCategory(
      defaultGroup ? TOPIC_GROUP_META[defaultGroup].defaultCategory : 'custom'
    );
    setTopicCourseId(
      selectedCourseId !== 'all' ? selectedCourseId : state.courses[0]?.id ?? 'course-english'
    );
  };

  const openNewTopicForm = (defaultGroup?: TopicGroupKey) => {
    resetTopicForm(defaultGroup);
    setShowTopicForm(true);
    setLibraryTab('topics');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditTopicForm = (topic: Topic) => {
    setEditingTopicId(topic.id);
    setTopicTitle(topic.title);
    setTopicDesc(topic.description);
    setTopicColor(topic.color || TOPIC_COLORS[0]);
    setTopicCategory(topic.category || 'custom');
    setTopicCourseId(topic.courseId);
    setTopicInlineSearch('');
    setTopicInlineEditCardId(null);
    setShowTopicInlineAddCard(false);
    setTopicInlineNotice('');
    setShowTopicForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startInlineEditCard = (card: VocabCard) => {
    setShowTopicInlineAddCard(false);
    setTopicInlineEditCardId(card.id);
    setInlineCardDraft({
      topicId: card.topicId,
      word: card.word,
      partOfSpeech: card.partOfSpeech ?? '',
      phonetic: card.phonetic ?? '',
      meaning: card.meaning ?? '',
      definitionEn: card.definitionEn ?? '',
      example: card.example ?? '',
      exampleTranslation: card.exampleTranslation ?? '',
      collocationsText: card.collocations.join(', '),
      synonymsText: (card.synonyms ?? []).join(', '),
    });
  };

  const startInlineAddCard = (topicId: string) => {
    setTopicInlineEditCardId(null);
    setShowTopicInlineAddCard((v) => !v);
    setInlineCardDraft({
      topicId,
      word: '',
      partOfSpeech: '',
      phonetic: '',
      meaning: '',
      definitionEn: '',
      example: '',
      exampleTranslation: '',
      collocationsText: '',
      synonymsText: '',
    });
  };

  const resetCardForm = () => {
    setEditingCardId(null);
    setCardTopicId(
      selectedTopicId !== 'all' ? selectedTopicId : scopedTopics[0]?.id ?? state.topics[0]?.id ?? ''
    );
    setWord('');
    setDefinitionEn('');
    setMeaning('');
    setExample('');
    setPos('');
    setCollocationsText('');
    setSynonymsText('');
    setPhonetic('');
    setExampleTranslation('');
    setCardFormError('');
  };

  const openNewCardForm = () => {
    resetCardForm();
    setShowCardForm((v) => !v);
    setLibraryTab('cards');
  };

  const openEditCardForm = (card: VocabCard) => {
    setEditingCardId(card.id);
    setCardTopicId(card.topicId);
    setWord(card.word);
    setDefinitionEn(card.definitionEn ?? '');
    setMeaning(card.meaning ?? '');
    setExample(card.example ?? '');
    setPos(card.partOfSpeech ?? '');
    setCollocationsText(card.collocations.join(', '));
    setSynonymsText((card.synonyms ?? []).join(', '));
    setPhonetic(card.phonetic ?? '');
    setExampleTranslation(card.exampleTranslation ?? '');
    setCardFormError('');
    setShowCardForm(true);
    setLibraryTab('cards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim()) return;
    const created = addCourse({ title: courseTitle, description: courseDesc });
    setSelectedCourseId(created.id);
    setTopicCourseId(created.id);
    setCourseTitle('');
    setCourseDesc('');
    setShowCourseForm(false);
  };

  const handleSaveTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim()) return;
    if (editingTopicId) {
      updateTopic(editingTopicId, {
        title: topicTitle.trim(),
        description: topicDesc.trim(),
        courseId: topicCourseId,
        color: topicColor,
        category: topicCategory,
      });
      setBulkNotice(`Đã cập nhật chủ đề "${topicTitle.trim()}".`);
    } else {
      const created = addTopic({
        title: topicTitle,
        description: topicDesc,
        courseId: topicCourseId,
        color: topicColor,
        category: topicCategory,
      });
      setSelectedTopicId(created.id);
      setBulkNotice(`Đã tạo chủ đề mới "${created.title}".`);
    }
    resetTopicForm();
    setShowTopicForm(false);
  };

  const handleQuickSrsPresetChange = (topic: Topic, value: string) => {
    const base = topic.srsSchedule
      ? { ...getDefaultTopicSrsSchedule(state.settings.dailyNewLimit), ...topic.srsSchedule }
      : getDefaultTopicSrsSchedule(state.settings.dailyNewLimit);

    if (value === 'default') {
      updateTopicSrsSchedule(topic.id, { ...base, enabled: false }, 'none');
      return;
    }

    const priority = value as TopicStudyPriority;
    const preset = TOPIC_PRIORITY_PRESETS[priority];
    updateTopicSrsSchedule(
      topic.id,
      {
        ...base,
        enabled: true,
        priority,
        intervalMultiplier: preset.multiplier,
        maxIntervalDays: preset.defaultMaxInterval ?? base.maxIntervalDays,
        dailyNewLimit: base.dailyNewLimit || preset.defaultDailyNew,
      },
      'none'
    );
  };

  const handleQuickDailyNewChange = (topic: Topic, nextLimit: number) => {
    const clamped = Math.max(1, Math.min(60, nextLimit || 5));
    const base = topic.srsSchedule
      ? { ...getDefaultTopicSrsSchedule(state.settings.dailyNewLimit), ...topic.srsSchedule }
      : getDefaultTopicSrsSchedule(state.settings.dailyNewLimit);
    updateTopicSrsSchedule(
      topic.id,
      {
        ...base,
        enabled: true,
        dailyNewLimit: clamped,
      },
      'none'
    );
  };

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    setCardFormError('');
    if (!word.trim()) {
      setCardFormError('Vui lòng nhập Từ / Cụm từ (Word).');
      return;
    }
    if (!meaning.trim() && !definitionEn.trim()) {
      setCardFormError('Hãy nhập ít nhất Definition (EN) hoặc Nghĩa tiếng Việt.');
      return;
    }

    const collocations = splitListField(collocationsText);
    const synonyms = splitListField(synonymsText);
    const resolvedTopic =
      cardTopicId ||
      (selectedTopicId !== 'all' ? selectedTopicId : scopedTopics[0]?.id ?? state.topics[0]?.id);
    if (!resolvedTopic) return;

    if (editingCardId) {
      updateCard(editingCardId, {
        topicId: resolvedTopic,
        word: word.trim(),
        definitionEn: definitionEn.trim(),
        meaning: meaning.trim(),
        example: example.trim(),
        partOfSpeech: pos,
        collocations,
        synonyms,
        phonetic: phonetic.trim(),
        exampleTranslation: exampleTranslation.trim(),
      });
      setBulkNotice(`Đã cập nhật thẻ "${word.trim()}".`);
      setBulkNoticeTopicId(resolvedTopic);
    } else {
      addCard({
        topicId: resolvedTopic,
        word,
        definitionEn,
        meaning,
        example,
        partOfSpeech: pos,
        collocations,
        synonyms,
        phonetic,
        exampleTranslation,
      });
      setBulkNotice(`Đã thêm thẻ "${word.trim()}".`);
      setBulkNoticeTopicId(resolvedTopic);
    }

    resetCardForm();
    setShowCardForm(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkError('');
    setBulkNotice('');
    try {
      const result = await parseSpreadsheetFile(file);
      setUploadedFileName(file.name);
      setParsedImport(result);
      if (result.rows.length === 0) {
        setBulkError('Không tìm thấy dòng từ vựng hợp lệ trong file (kiểm tra cột Word).');
      }
    } catch (err) {
      setBulkError(
        err instanceof Error ? err.message : 'Không đọc được file Excel/CSV. Hãy kiểm tra lại định dạng.'
      );
      setParsedImport(null);
    }
    e.target.value = '';
  };

  const handleParseBulkText = (val: string) => {
    setBulkText(val);
    setBulkError('');
    if (!val.trim()) {
      setParsedImport(null);
      return;
    }
    const result = parseTabularText(val);
    setParsedImport(result);
  };

  const handleConfirmImport = (e: React.FormEvent) => {
    e.preventDefault();
    setBulkError('');

    const importData =
      importTab === 'paste' && bulkText.trim() ? parseTabularText(bulkText) : parsedImport;

    if (!importData || importData.rows.length === 0) {
      setBulkError('Chưa có dữ liệu từ vựng hợp lệ để nhập.');
      return;
    }

    let targetTopicId = resolvedImportTopicId;
    if (importTopicId === '__new__') {
      if (!newImportTopicTitle.trim()) {
        setBulkError('Vui lòng nhập tên chủ đề mới.');
        return;
      }
      const created = addTopic({
        title: newImportTopicTitle.trim(),
        description: `Nhập từ ${uploadedFileName || 'Excel/CSV'}`,
      });
      targetTopicId = created.id;
      setSelectedTopicId(created.id);
    }

    if (!targetTopicId) {
      setBulkError('Vui lòng chọn hoặc tạo chủ đề đích.');
      return;
    }

    const createdCards = addCardsBulk(targetTopicId, importData.rows);
    const topicTitleRes =
      state.topics.find((t) => t.id === targetTopicId)?.title || newImportTopicTitle.trim();

    setBulkNotice(
      `Đã nhập thành công ${createdCards.length} thẻ vào chủ đề "${topicTitleRes}"${
        importData.skippedRows > 0 ? ` (bỏ qua ${importData.skippedRows} dòng trống)` : ''
      }.`
    );
    setBulkNoticeTopicId(targetTopicId);
    setParsedImport(null);
    setUploadedFileName('');
    setBulkText('');
    setNewImportTopicTitle('');
    setImportTopicId('');
    setShowBulkForm(false);
  };

  const toggleCardSelection = (cardId: string) => {
    setSelectedCardIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredCards.map((c) => c.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedCardIds.includes(id));
    if (allSelected) {
      const set = new Set(filteredIds);
      setSelectedCardIds((prev) => prev.filter((id) => !set.has(id)));
    } else {
      setSelectedCardIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const openCardsForTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setSelectedCardIds([]);
    setLibraryTab('cards');
  };

  const scopeCardsForSummary = useMemo(() => {
    const topicIds = new Set(scopedTopics.map((t) => t.id));
    return state.cards.filter((c) =>
      selectedTopicId !== 'all' ? c.topicId === selectedTopicId : topicIds.has(c.topicId)
    );
  }, [state.cards, scopedTopics, selectedTopicId]);

  const cardOverviewStats = useMemo(() => {
    const total = scopeCardsForSummary.length;
    const unlearned = scopeCardsForSummary.filter((c) => c.totalReviews === 0).length;
    const learned = total - unlearned;
    const mastered = scopeCardsForSummary.filter(isCardMastered).length;
    const learnedPct = total > 0 ? Math.round((learned / total) * 100) : 0;
    const levels = [0, 0, 0, 0, 0];
    for (const c of scopeCardsForSummary) {
      levels[getCardSrsLevel(c) - 1] += 1;
    }
    const maxLevelCount = Math.max(1, ...levels);
    const dueCards = scopeCardsForSummary.filter((c) => isCardDue(c));
    return {
      total,
      unlearned,
      learned,
      mastered,
      learnedPct,
      levels,
      maxLevelCount,
      dueCards,
    };
  }, [scopeCardsForSummary]);

  const formatStudyDaysSummary = (studyDays?: number[]) => {
    const days = studyDays && studyDays.length > 0 ? studyDays : DEFAULT_STUDY_DAYS;
    if (days.length >= 7) return 'Cả tuần (T2–CN)';
    return days.map((d) => WEEKDAY_SHORT[d] ?? '').filter(Boolean).join(', ');
  };

  // ==================== FOCUSED SINGLE-TOPIC EDITOR ====================
  if (showTopicForm && editingTopicId) {
    const targetTopic = state.topics.find((t) => t.id === editingTopicId);
    const topicCards = state.cards.filter((c) => c.topicId === editingTopicId);
    const targetCardsCount = topicCards.length;
    const targetStats = studyStatsMap.get(editingTopicId);
    const inlineQ = topicInlineSearch.trim().toLowerCase();
    const filteredInlineCards = inlineQ
      ? topicCards.filter(
          (c) =>
            c.word.toLowerCase().includes(inlineQ) ||
            c.meaning.toLowerCase().includes(inlineQ) ||
            (c.definitionEn?.toLowerCase().includes(inlineQ) ?? false) ||
            c.example.toLowerCase().includes(inlineQ)
        )
      : topicCards;

    return (
      <FocusExpandBox
        title={`Chỉnh sửa chủ đề: ${topicTitle || targetTopic?.title || ''}`}
        subtitle={`${targetCardsCount} thẻ`}
      >
        {({ expandButton }) => (
          <div className="stack-lg focused-editor-shell view-enter">
            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  resetTopicForm();
                  setShowTopicForm(false);
                }}
              >
                <ArrowLeft size={15} /> Quay lại danh sách chủ đề
              </button>

              <div className="toolbar-group">
                {targetTopic && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setStatsTopic(targetTopic)}
                    >
                      <BarChart3 size={14} /> Số lần học &amp; ôn
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setScheduleTopic(targetTopic)}
                    >
                      <CalendarClock size={14} /> Lịch SRS
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        openReviewSchedule({ tab: 'topics-srs', topicId: targetTopic.id })
                      }
                    >
                      Tổng sắp xếp
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={targetCardsCount === 0}
                      onClick={() => openTopicReview(targetTopic.id)}
                    >
                      <Play size={13} /> Ôn chủ đề này
                    </button>
                  </>
                )}
                {expandButton}
              </div>
            </div>

        <form className="card form-panel" onSubmit={handleSaveTopic}>
          <div className="card-header">
            <div className="stack-sm" style={{ gap: '0.25rem' }}>
              <div className="toolbar-group">
                <span className="topic-dot" style={{ backgroundColor: topicColor }} />
                <h2 style={{ margin: 0 }}>Chỉnh sửa chủ đề: {topicTitle || targetTopic?.title}</h2>
              </div>
              <p className="small-text muted-text" style={{ margin: 0 }}>
                {targetCardsCount} thẻ
                {targetStats
                  ? ` • Đã học ${targetStats.learnCount} lần • Đã ôn ${targetStats.reviewCount} lần`
                  : ''}
              </p>
            </div>
            {targetTopic && (
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={() => {
                  if (
                    window.confirm(
                      `Xóa chủ đề "${targetTopic.title}" và toàn bộ ${targetCardsCount} thẻ bên trong?`
                    )
                  ) {
                    deleteTopic(targetTopic.id);
                    if (selectedTopicId === targetTopic.id) setSelectedTopicId('all');
                    resetTopicForm();
                    setShowTopicForm(false);
                  }
                }}
              >
                <Trash2 size={14} /> Xóa chủ đề
              </button>
            )}
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Thuộc Course *</span>
              <select value={topicCourseId} onChange={(e) => setTopicCourseId(e.target.value)}>
                {state.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Phân loại nhóm *</span>
              <select
                value={topicCategory === 'core' ? 'custom' : topicCategory}
                onChange={(e) => setTopicCategory(e.target.value as TopicCategory)}
              >
                <option value="custom">Nhóm riêng (Ôn thẻ)</option>
                <option value="thinking-studio">Từ báo / Paper / ... (Luyện chủ đích)</option>
                <option value="translation">Từ hội thoại (Luyện dịch)</option>
                <option value="listening">Từ luyện nghe (Listening)</option>
              </select>
            </label>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Tên chủ đề *</span>
              <input
                required
                placeholder="Ví dụ: Business Meetings"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Mô tả ngắn</span>
              <input
                placeholder="Ngữ cảnh chủ đề"
                value={topicDesc}
                onChange={(e) => setTopicDesc(e.target.value)}
              />
            </label>
          </div>

          <div className="toolbar-row">
            <div className="toolbar-group">
              <span className="small-text muted-text">Màu nhận diện:</span>
              {TOPIC_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  className={`topic-color-btn ${topicColor === col ? 'active' : ''}`}
                  style={{ backgroundColor: col }}
                  onClick={() => setTopicColor(col)}
                  aria-label={`Chọn màu ${col}`}
                />
              ))}
            </div>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  resetTopicForm();
                  setShowTopicForm(false);
                }}
              >
                Đóng
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={15} /> Lưu thông tin chủ đề
              </button>
            </div>
          </div>
        </form>

        {/* Inline Cards Manager right inside Focused Single-Topic Editor */}
        <section className="card stack-md">
          <div className="card-header">
            <div>
              <h3 style={{ margin: 0 }}>
                Chỉnh sửa các thẻ trong chủ đề ({topicCards.length})
              </h3>
              <p className="small-text muted-text" style={{ margin: '0.2rem 0 0' }}>
                Thêm mới hoặc chỉnh sửa trực tiếp từng từ vựng thuộc chủ đề này ngay tại đây.
              </p>
            </div>
            <div className="toolbar-group">
              <div className="search-box" style={{ minWidth: 220 }}>
                <Search size={14} />
                <input
                  placeholder="Tìm thẻ trong chủ đề..."
                  value={topicInlineSearch}
                  onChange={(e) => setTopicInlineSearch(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => startInlineAddCard(editingTopicId)}
              >
                <Plus size={14} /> {showTopicInlineAddCard ? 'Đóng form thêm' : 'Thêm thẻ mới'}
              </button>
            </div>
          </div>

          {topicInlineNotice && (
            <div className="feedback-box is-success">
              <span>{topicInlineNotice}</span>
              <button
                type="button"
                className="icon-btn"
                style={{ marginLeft: 'auto', width: 24, height: 24 }}
                onClick={() => setTopicInlineNotice('')}
              >
                <X size={13} />
              </button>
            </div>
          )}

          {showTopicInlineAddCard && (
            <form
              className="topic-inline-card-editor panel-enter"
              onSubmit={(e) => {
                e.preventDefault();
                if (!inlineCardDraft.word.trim()) return;
                addCard({
                  topicId: editingTopicId,
                  word: inlineCardDraft.word,
                  partOfSpeech: inlineCardDraft.partOfSpeech,
                  phonetic: inlineCardDraft.phonetic,
                  meaning: inlineCardDraft.meaning,
                  definitionEn: inlineCardDraft.definitionEn,
                  example: inlineCardDraft.example,
                  exampleTranslation: inlineCardDraft.exampleTranslation,
                  collocations: splitListField(inlineCardDraft.collocationsText),
                  synonyms: splitListField(inlineCardDraft.synonymsText),
                });
                setTopicInlineNotice(`Đã thêm thẻ "${inlineCardDraft.word.trim()}" vào chủ đề.`);
                setShowTopicInlineAddCard(false);
              }}
            >
              <strong className="small-text">Thêm thẻ mới vào “{topicTitle || targetTopic?.title}”</strong>
              <div className="grid-3">
                <label className="field">
                  <span>Word *</span>
                  <input
                    required
                    placeholder="vd: articulate"
                    value={inlineCardDraft.word}
                    onChange={(e) =>
                      setInlineCardDraft((d) => ({ ...d, word: e.target.value }))
                    }
                  />
                </label>
                <label className="field">
                  <span>Loại từ</span>
                  <select
                    value={inlineCardDraft.partOfSpeech}
                    onChange={(e) =>
                      setInlineCardDraft((d) => ({
                        ...d,
                        partOfSpeech: e.target.value as PartOfSpeech,
                      }))
                    }
                  >
                    <option value="">— Không chọn —</option>
                    <option value="noun">noun</option>
                    <option value="verb">verb</option>
                    <option value="adj">adj</option>
                    <option value="adv">adv</option>
                    <option value="phrase">phrase</option>
                    <option value="idiom">idiom</option>
                    <option value="other">other</option>
                  </select>
                </label>
                <label className="field">
                  <span>IPA</span>
                  <input
                    placeholder="/.../"
                    value={inlineCardDraft.phonetic}
                    onChange={(e) =>
                      setInlineCardDraft((d) => ({ ...d, phonetic: e.target.value }))
                    }
                  />
                </label>
              </div>
              <div className="grid-2">
                <label className="field">
                  <span>Nghĩa tiếng Việt</span>
                  <input
                    placeholder="Nghĩa tiếng Việt"
                    value={inlineCardDraft.meaning}
                    onChange={(e) =>
                      setInlineCardDraft((d) => ({ ...d, meaning: e.target.value }))
                    }
                  />
                </label>
                <label className="field">
                  <span>Definition (EN)</span>
                  <input
                    placeholder="English definition"
                    value={inlineCardDraft.definitionEn}
                    onChange={(e) =>
                      setInlineCardDraft((d) => ({ ...d, definitionEn: e.target.value }))
                    }
                  />
                </label>
              </div>
              <div className="grid-2">
                <label className="field">
                  <span>Example Sentence</span>
                  <input
                    placeholder="Câu ví dụ tiếng Anh"
                    value={inlineCardDraft.example}
                    onChange={(e) =>
                      setInlineCardDraft((d) => ({ ...d, example: e.target.value }))
                    }
                  />
                </label>
                <label className="field">
                  <span>Nghĩa câu ví dụ</span>
                  <input
                    placeholder="Dịch câu ví dụ"
                    value={inlineCardDraft.exampleTranslation}
                    onChange={(e) =>
                      setInlineCardDraft((d) => ({ ...d, exampleTranslation: e.target.value }))
                    }
                  />
                </label>
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowTopicInlineAddCard(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Check size={14} /> Thêm thẻ
                </button>
              </div>
            </form>
          )}

          {filteredInlineCards.length === 0 ? (
            <div className="empty-box" style={{ padding: '1rem' }}>
              <p className="small-text muted-text" style={{ margin: 0 }}>
                {topicCards.length === 0
                  ? 'Chủ đề này chưa có thẻ nào. Bấm "Thêm thẻ mới" ở trên để tạo.'
                  : 'Không tìm thấy thẻ nào khớp từ khóa.'}
              </p>
            </div>
          ) : (
            <div className="stack-sm">
              {filteredInlineCards.map((c) => {
                const isEditingInline = topicInlineEditCardId === c.id;
                const level = getCardSrsLevel(c);
                const due = isCardDue(c);

                return (
                  <div key={c.id} className="topic-inline-card-row">
                    <div className="toolbar-row">
                      <div className="toolbar-group" style={{ flex: 1, minWidth: 0 }}>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 28, height: 28, flexShrink: 0 }}
                          title="Nghe phát âm"
                          onClick={() =>
                            speakText(c.word, {
                              lang: state.settings.ttsLang,
                              rate: state.settings.ttsRate,
                            })
                          }
                        >
                          <Volume2 size={13} />
                        </button>
                        <div style={{ minWidth: 0 }}>
                          <div className="toolbar-group" style={{ gap: '0.4rem' }}>
                            <strong>{c.word}</strong>
                            {c.partOfSpeech && (
                              <span className="pill pill-blue">{c.partOfSpeech}</span>
                            )}
                            {c.phonetic && (
                              <span className="flashcard-phonetic small-text">{c.phonetic}</span>
                            )}
                            <span className={`pill ${level === 5 ? 'pill-teal' : due ? 'pill-amber' : 'pill-soft'}`}>
                              Cấp {level}
                            </span>
                          </div>
                          <div className="small-text muted-text">
                            {c.meaning || c.definitionEn || 'Chưa có nghĩa'}
                            {c.example ? ` — “${c.example}”` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="toolbar-group">
                        <button
                          type="button"
                          className={`btn btn-sm ${isEditingInline ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() =>
                            isEditingInline
                              ? setTopicInlineEditCardId(null)
                              : startInlineEditCard(c)
                          }
                        >
                          <Pencil size={13} /> {isEditingInline ? 'Thu gọn' : 'Sửa thẻ'}
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Đặt lại SRS"
                          onClick={() => {
                            resetCardSrs(c.id);
                            setTopicInlineNotice(`Đã đặt lại lịch SRS cho "${c.word}".`);
                          }}
                        >
                          <RotateCcw size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Xóa thẻ"
                          onClick={() => {
                            if (window.confirm(`Xóa thẻ "${c.word}"?`)) {
                              deleteCard(c.id);
                              if (topicInlineEditCardId === c.id) {
                                setTopicInlineEditCardId(null);
                              }
                            }
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {isEditingInline && (
                      <form
                        className="topic-inline-card-editor panel-enter"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!inlineCardDraft.word.trim()) return;
                          updateCard(c.id, {
                            topicId: inlineCardDraft.topicId || editingTopicId,
                            word: inlineCardDraft.word.trim(),
                            partOfSpeech: inlineCardDraft.partOfSpeech,
                            phonetic: inlineCardDraft.phonetic.trim(),
                            meaning: inlineCardDraft.meaning.trim(),
                            definitionEn: inlineCardDraft.definitionEn.trim(),
                            example: inlineCardDraft.example.trim(),
                            exampleTranslation: inlineCardDraft.exampleTranslation.trim(),
                            collocations: splitListField(inlineCardDraft.collocationsText),
                            synonyms: splitListField(inlineCardDraft.synonymsText),
                          });
                          setTopicInlineEditCardId(null);
                          setTopicInlineNotice(`Đã cập nhật thẻ "${inlineCardDraft.word.trim()}".`);
                        }}
                      >
                        <div className="grid-3">
                          <label className="field">
                            <span>Word *</span>
                            <input
                              required
                              value={inlineCardDraft.word}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({ ...d, word: e.target.value }))
                              }
                            />
                          </label>
                          <label className="field">
                            <span>Loại từ</span>
                            <select
                              value={inlineCardDraft.partOfSpeech}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({
                                  ...d,
                                  partOfSpeech: e.target.value as PartOfSpeech,
                                }))
                              }
                            >
                              <option value="">— Không chọn —</option>
                              <option value="noun">noun</option>
                              <option value="verb">verb</option>
                              <option value="adj">adj</option>
                              <option value="adv">adv</option>
                              <option value="phrase">phrase</option>
                              <option value="idiom">idiom</option>
                              <option value="other">other</option>
                            </select>
                          </label>
                          <label className="field">
                            <span>IPA</span>
                            <input
                              value={inlineCardDraft.phonetic}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({ ...d, phonetic: e.target.value }))
                              }
                            />
                          </label>
                        </div>
                        <div className="grid-2">
                          <label className="field">
                            <span>Nghĩa tiếng Việt</span>
                            <input
                              value={inlineCardDraft.meaning}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({ ...d, meaning: e.target.value }))
                              }
                            />
                          </label>
                          <label className="field">
                            <span>Definition (EN)</span>
                            <input
                              value={inlineCardDraft.definitionEn}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({
                                  ...d,
                                  definitionEn: e.target.value,
                                }))
                              }
                            />
                          </label>
                        </div>
                        <div className="grid-2">
                          <label className="field">
                            <span>Example Sentence</span>
                            <textarea
                              rows={2}
                              value={inlineCardDraft.example}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({ ...d, example: e.target.value }))
                              }
                            />
                          </label>
                          <label className="field">
                            <span>Nghĩa câu ví dụ</span>
                            <textarea
                              rows={2}
                              value={inlineCardDraft.exampleTranslation}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({
                                  ...d,
                                  exampleTranslation: e.target.value,
                                }))
                              }
                            />
                          </label>
                        </div>
                        <div className="grid-3">
                          <label className="field">
                            <span>Collocations (phẩy)</span>
                            <input
                              value={inlineCardDraft.collocationsText}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({
                                  ...d,
                                  collocationsText: e.target.value,
                                }))
                              }
                            />
                          </label>
                          <label className="field">
                            <span>Synonyms (phẩy)</span>
                            <input
                              value={inlineCardDraft.synonymsText}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({
                                  ...d,
                                  synonymsText: e.target.value,
                                }))
                              }
                            />
                          </label>
                          <label className="field">
                            <span>Chủ đề</span>
                            <select
                              value={inlineCardDraft.topicId}
                              onChange={(e) =>
                                setInlineCardDraft((d) => ({ ...d, topicId: e.target.value }))
                              }
                            >
                              {state.topics.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.title}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <div className="form-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setTopicInlineEditCardId(null)}
                          >
                            Hủy
                          </button>
                          <button type="submit" className="btn btn-primary btn-sm">
                            <Check size={14} /> Lưu thẻ này
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {scheduleTopic && (
          <TopicSrsScheduleModal
            topic={scheduleTopic}
            onClose={() => setScheduleTopic(null)}
          />
        )}
        {statsTopic && (
          <TopicStudyStatsModal
            topic={statsTopic}
            stats={
              studyStatsMap.get(statsTopic.id) ?? {
                topicId: statsTopic.id,
                totalCards: 0,
                learnedCardsCount: 0,
                learnCount: 0,
                reviewCount: 0,
                totalSessions: 0,
                totalCardReviews: 0,
                retentionPct: null,
                studyDaysCount: 0,
                lastStudiedAt: null,
                modeBreakdown: [],
                recentSessions: [],
              }
            }
            onClose={() => setStatsTopic(null)}
          />
        )}
          </div>
        )}
      </FocusExpandBox>
    );
  }

  // ==================== FOCUSED SINGLE-CARD EDITOR ====================
  if (showCardForm && editingCardId) {
    const targetCard = state.cards.find((c) => c.id === editingCardId);
    const targetTopic = state.topics.find((t) => t.id === (cardTopicId || targetCard?.topicId));
    const cardLevel = targetCard ? getCardSrsLevel(targetCard) : 1;

    return (
      <div className="stack-lg focused-editor-shell view-enter">
        <div className="toolbar-row">
          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                resetCardForm();
                setShowCardForm(false);
              }}
            >
              <ArrowLeft size={15} /> Quay lại danh sách thẻ
            </button>
            {targetTopic && (
              <span className="pill pill-soft">
                <span className="topic-dot" style={{ backgroundColor: targetTopic.color }} />
                {targetTopic.title}
              </span>
            )}
          </div>

          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                speakText(word || targetCard?.word || '', {
                  lang: state.settings.ttsLang,
                  rate: state.settings.ttsRate,
                })
              }
              disabled={!word.trim()}
            >
              <Volume2 size={14} /> Nghe phát âm
            </button>
            {targetCard && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    resetCardSrs(targetCard.id);
                    setBulkNotice(`Đã đặt lại lịch SRS cho thẻ "${targetCard.word}".`);
                  }}
                >
                  <RotateCcw size={14} /> Đặt lại SRS
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => {
                    if (window.confirm(`Xóa thẻ "${targetCard.word}"?`)) {
                      deleteCard(targetCard.id);
                      resetCardForm();
                      setShowCardForm(false);
                    }
                  }}
                >
                  <Trash2 size={14} /> Xóa thẻ
                </button>
              </>
            )}
          </div>
        </div>

        <div className="focused-card-editor-grid">
          <form className="card form-panel" onSubmit={handleSaveCard}>
            <div className="card-header">
              <div>
                <h2 style={{ margin: 0 }}>Chỉnh sửa thẻ: {word || targetCard?.word}</h2>
                <p className="small-text muted-text" style={{ margin: '0.2rem 0 0' }}>
                  Chế độ chỉnh sửa tập trung chỉ hiển thị thẻ này và chủ đề liên quan.
                </p>
              </div>
            </div>

            {cardFormError && <div className="feedback-box is-error">{cardFormError}</div>}

            <div className="grid-2">
              <label className="field">
                <span>Thuộc Chủ đề *</span>
                <select
                  value={cardTopicId}
                  onChange={(e) => setCardTopicId(e.target.value)}
                  required
                >
                  {state.topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Word (Từ / Cụm từ) *</span>
                <input
                  required
                  placeholder="vd: articulate"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                />
              </label>
            </div>

            <div className="grid-2">
              <label className="field">
                <span>Word Type (Loại từ)</span>
                <select value={pos} onChange={(e) => setPos(e.target.value as PartOfSpeech)}>
                  <option value="">— Bỏ qua / Không chọn —</option>
                  <option value="noun">noun</option>
                  <option value="verb">verb</option>
                  <option value="adj">adj</option>
                  <option value="adv">adv</option>
                  <option value="phrase">phrase</option>
                  <option value="idiom">idiom</option>
                  <option value="other">other</option>
                </select>
              </label>
              <label className="field">
                <span>Phiên âm IPA (tùy chọn)</span>
                <input
                  placeholder="vd: /ɑːˈtɪk.jə.lət/"
                  value={phonetic}
                  onChange={(e) => setPhonetic(e.target.value)}
                />
              </label>
            </div>

            <div className="grid-2">
              <label className="field">
                <span>Vietnamese (Nghĩa tiếng Việt)</span>
                <input
                  placeholder="vd: diễn đạt rõ ràng, mạch lạc"
                  value={meaning}
                  onChange={(e) => setMeaning(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Definition (EN)</span>
                <input
                  placeholder="vd: to express an idea or feeling clearly"
                  value={definitionEn}
                  onChange={(e) => setDefinitionEn(e.target.value)}
                />
              </label>
            </div>

            <div className="grid-2">
              <label className="field">
                <span>Example Sentence (Câu ví dụ)</span>
                <textarea
                  rows={2}
                  placeholder="She can articulate complex ideas in simple terms."
                  value={example}
                  onChange={(e) => setExample(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Nghĩa câu ví dụ (tùy chọn)</span>
                <textarea
                  rows={2}
                  placeholder="Cô ấy có thể diễn đạt ý phức tạp bằng ngôn từ đơn giản."
                  value={exampleTranslation}
                  onChange={(e) => setExampleTranslation(e.target.value)}
                />
              </label>
            </div>

            <div className="grid-2">
              <label className="field">
                <span>Collocations (cách nhau bằng dấu phẩy)</span>
                <input
                  placeholder="vd: articulate clearly, articulate a vision"
                  value={collocationsText}
                  onChange={(e) => setCollocationsText(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Synonyms (cách nhau bằng dấu phẩy)</span>
                <input
                  placeholder="vd: express, convey, state"
                  value={synonymsText}
                  onChange={(e) => setSynonymsText(e.target.value)}
                />
              </label>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  resetCardForm();
                  setShowCardForm(false);
                }}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={15} /> Lưu thay đổi thẻ
              </button>
            </div>
          </form>

          {/* Right: Live Preview + SRS Status */}
          <div className="stack-md">
            <div className="card stack-md">
              <span className="pill pill-soft" style={{ alignSelf: 'flex-start' }}>
                Xem trước thẻ
              </span>
              <div className="stack-sm">
                <div className="toolbar-group">
                  <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.65rem' }}>
                    {word || 'Word'}
                  </strong>
                  {pos && <span className="pill pill-blue">{pos}</span>}
                </div>
                {phonetic && (
                  <div className="flashcard-phonetic">{phonetic}</div>
                )}
              </div>
              {(meaning || definitionEn) && (
                <div className="context-banner stack-sm" style={{ gap: '0.3rem' }}>
                  {meaning && <strong>{meaning}</strong>}
                  {definitionEn && <span className="small-text muted-text">{definitionEn}</span>}
                </div>
              )}
              {example && (
                <div className="example-box">
                  <div style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
                    “{example}”
                  </div>
                  {exampleTranslation && (
                    <div className="small-text muted-text" style={{ marginTop: 4 }}>
                      {exampleTranslation}
                    </div>
                  )}
                </div>
              )}
            </div>

            {targetCard && (
              <div className="card stack-sm">
                <strong className="small-text">Trạng thái Spaced Repetition</strong>
                <div className="toolbar-group">
                  <span className="pill pill-amber">Cấp {cardLevel}/5</span>
                  <span className="pill pill-soft">Lần lặp: {targetCard.repetitions}</span>
                  <span className="pill pill-soft">Ease: {targetCard.easeFactor}</span>
                </div>
                <div className="small-text muted-text">
                  Đã ôn: <strong>{targetCard.totalReviews}</strong> lượt • Đúng:{' '}
                  <strong>{targetCard.correctCount}</strong> lượt
                </div>
                <div className="small-text muted-text">
                  Hạn ôn tiếp theo:{' '}
                  <strong>
                    {new Date(targetCard.nextReviewAt).toLocaleDateString('vi-VN')}
                  </strong>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      {/* Courses strip */}
      <section className="card stack-md">
        <div className="card-header">
          <div>
            <h3>Course của bạn</h3>
            <p className="small-text muted-text">
              Phân nhóm chủ đề theo từng khóa học (Tiếng Anh, hoặc thêm khóa học khác)
            </p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowCourseForm((v) => !v)}
          >
            <BookPlus size={15} /> Thêm Course
          </button>
        </div>

        <div className="course-filter-strip">
          <button
            className={`course-pill ${selectedCourseId === 'all' ? 'active' : ''}`}
            onClick={() => {
              setSelectedCourseId('all');
              setSelectedTopicId('all');
            }}
          >
            Tất cả ({state.courses.length})
          </button>
          {state.courses.map((course) => {
            const count = state.topics.filter((t) => t.courseId === course.id).length;
            return (
              <button
                key={course.id}
                className={`course-pill ${selectedCourseId === course.id ? 'active' : ''}`}
                onClick={() => {
                  setSelectedCourseId(course.id);
                  setSelectedTopicId('all');
                }}
              >
                {course.title} ({count} chủ đề)
              </button>
            );
          })}
        </div>

        {showCourseForm && (
          <form className="form-panel" onSubmit={handleCreateCourse}>
            <div className="grid-2">
              <label className="field">
                <span>Tên Course *</span>
                <input
                  required
                  placeholder="Ví dụ: Tiếng Nhật N3, Kiến thức AI..."
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Mô tả</span>
                <input
                  placeholder="Mục tiêu của course này"
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                />
              </label>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowCourseForm(false)}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={15} /> Lưu Course
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Main Library Sub-Switcher: Quản lý Topic & SRS vs Quản lý Thẻ riêng */}
      <div className="toolbar-row">
        <div className="segmented" role="tablist" aria-label="Phân khu Thư viện">
          <button
            type="button"
            className={libraryTab === 'topics' ? 'active' : ''}
            onClick={() => setLibraryTab('topics')}
          >
            <FolderKanban size={15} /> Quản lý Chủ đề &amp; SRS ({scopedTopics.length})
          </button>
          <button
            type="button"
            className={libraryTab === 'cards' ? 'active' : ''}
            onClick={() => setLibraryTab('cards')}
          >
            <BookOpen size={15} /> Quản lý Thẻ từ vựng ({filteredCards.length})
          </button>
        </div>

        <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openReviewSchedule({ tab: 'topics-srs' })}
          >
            <CalendarClock size={15} /> Sắp xếp lịch &amp; SRS
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openNewTopicForm(topicGroupFilter === 'all' ? undefined : topicGroupFilter)}
          >
            <FolderPlus size={15} /> Tạo Chủ đề
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setBulkError('');
              setShowBulkForm((v) => !v);
            }}
            disabled={scopedTopics.length === 0}
          >
            <FileSpreadsheet size={15} /> Upload Excel / CSV
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openNewCardForm}
            disabled={scopedTopics.length === 0}
          >
            <Plus size={15} /> Thêm thẻ
          </button>
        </div>
      </div>

      {bulkNotice && (
        <div className="feedback-box is-success">
          <span>{bulkNotice}</span>
          <div className="toolbar-group" style={{ marginLeft: 'auto' }}>
            {bulkNoticeTopicId && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => openCardsForTopic(bulkNoticeTopicId)}
              >
                <Pencil size={13} /> Chỉnh sửa thẻ trong Topic
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              style={{ width: 26, height: 26 }}
              onClick={() => {
                setBulkNotice('');
                setBulkNoticeTopicId('');
              }}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Topic Form */}
      {showTopicForm && (
        <form className="card form-panel" onSubmit={handleSaveTopic}>
          <div className="card-header">
            <h3>{editingTopicId ? 'Chỉnh sửa chủ đề' : 'Tạo chủ đề mới'}</h3>
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                resetTopicForm();
                setShowTopicForm(false);
              }}
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid-2">
            <label className="field">
              <span>Thuộc Course *</span>
              <select value={topicCourseId} onChange={(e) => setTopicCourseId(e.target.value)}>
                {state.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Phân loại nhóm *</span>
              <select
                value={topicCategory === 'core' ? 'custom' : topicCategory}
                onChange={(e) => setTopicCategory(e.target.value as TopicCategory)}
              >
                <option value="custom">Nhóm riêng (Ôn thẻ)</option>
                <option value="thinking-studio">Từ báo / Paper / ... (Luyện chủ đích)</option>
                <option value="translation">Từ hội thoại (Luyện dịch)</option>
                <option value="listening">Từ luyện nghe (Listening)</option>
              </select>
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span>Tên chủ đề *</span>
              <input
                required
                placeholder="Ví dụ: Business Meetings"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Mô tả ngắn</span>
              <input
                placeholder="Ngữ cảnh chủ đề"
                value={topicDesc}
                onChange={(e) => setTopicDesc(e.target.value)}
              />
            </label>
          </div>
          <div className="toolbar-row">
            <div className="toolbar-group">
              <span className="small-text muted-text">Màu nhận diện:</span>
              {TOPIC_COLORS.map((col) => (
                <button
                  key={col}
                  type="button"
                  className={`topic-color-btn ${topicColor === col ? 'active' : ''}`}
                  style={{ backgroundColor: col }}
                  onClick={() => setTopicColor(col)}
                  aria-label={`Chọn màu ${col}`}
                />
              ))}
            </div>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  resetTopicForm();
                  setShowTopicForm(false);
                }}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={15} /> {editingTopicId ? 'Cập nhật chủ đề' : 'Lưu chủ đề'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Add / Edit Card Form (with Topic selection so user can move cards across topics) */}
      {showCardForm && (
        <form className="card form-panel" onSubmit={handleSaveCard}>
          <div className="card-header">
            <h3>
              {editingCardId ? `Chỉnh sửa thẻ: ${word}` : 'Thêm thẻ từ vựng mới'}
            </h3>
            <div className="toolbar-group">
              {!editingCardId && (cardTopicId || resolvedImportTopicId) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    openCardsForTopic(cardTopicId || resolvedImportTopicId);
                    setShowCardForm(false);
                  }}
                >
                  <Pencil size={13} /> Xem &amp; sửa thẻ trong Topic
                </button>
              )}
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  resetCardForm();
                  setShowCardForm(false);
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <p className="small-text muted-text">
            Gồm: <strong>Topic · Word · Definition (EN) · Vietnamese · Example Sentence · Word Type · Collocations · Synonyms</strong> (trường nào không có có thể bỏ qua).
          </p>

          {cardFormError && <div className="feedback-box is-error">{cardFormError}</div>}

          <div className="grid-2">
            <label className="field">
              <span>Thuộc Chủ đề *</span>
              <select
                value={cardTopicId}
                onChange={(e) => setCardTopicId(e.target.value)}
                required
              >
                {state.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Word (Từ / Cụm từ) *</span>
              <input
                required
                placeholder="vd: articulate"
                value={word}
                onChange={(e) => setWord(e.target.value)}
              />
            </label>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Word Type (Loại từ)</span>
              <select value={pos} onChange={(e) => setPos(e.target.value as PartOfSpeech)}>
                <option value="">— Bỏ qua / Không chọn —</option>
                <option value="noun">noun</option>
                <option value="verb">verb</option>
                <option value="adj">adj</option>
                <option value="adv">adv</option>
                <option value="phrase">phrase</option>
                <option value="idiom">idiom</option>
                <option value="other">other</option>
              </select>
            </label>
            <label className="field">
              <span>Phiên âm IPA (tùy chọn)</span>
              <input
                placeholder="vd: /ɑːˈtɪk.jə.lət/"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
              />
            </label>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Definition (EN)</span>
              <input
                placeholder="vd: to express an idea or feeling clearly and effectively"
                value={definitionEn}
                onChange={(e) => setDefinitionEn(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Vietnamese (Nghĩa tiếng Việt)</span>
              <input
                placeholder="vd: diễn đạt rõ ràng, mạch lạc"
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
              />
            </label>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Example Sentence (Câu ví dụ)</span>
              <input
                placeholder="She can articulate complex ideas in simple terms."
                value={example}
                onChange={(e) => setExample(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Nghĩa câu ví dụ (tùy chọn)</span>
              <input
                placeholder="Cô ấy có thể diễn đạt ý phức tạp bằng ngôn từ đơn giản."
                value={exampleTranslation}
                onChange={(e) => setExampleTranslation(e.target.value)}
              />
            </label>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Collocations (cách nhau bằng dấu phẩy)</span>
              <input
                placeholder="vd: articulate clearly, articulate a vision"
                value={collocationsText}
                onChange={(e) => setCollocationsText(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Synonyms (cách nhau bằng dấu phẩy)</span>
              <input
                placeholder="vd: express, convey, state"
                value={synonymsText}
                onChange={(e) => setSynonymsText(e.target.value)}
              />
            </label>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                resetCardForm();
                setShowCardForm(false);
              }}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={15} /> {editingCardId ? 'Cập nhật thẻ' : 'Lưu thẻ'}
            </button>
          </div>
        </form>
      )}

      {/* Bulk / Excel-CSV Import Form */}
      {showBulkForm && (
        <form className="card form-panel" onSubmit={handleConfirmImport}>
          <div className="card-header">
            <div>
              <h3>Nhập từ vựng bằng Excel / CSV</h3>
              <p className="small-text muted-text">
                Hỗ trợ các cột: <code>Word</code>, <code>Definition (EN)</code>,{' '}
                <code>Vietnamese (nghĩa tiếng Việt)</code>, <code>Example Sentence</code>,{' '}
                <code>Word Type</code>, <code>Collocations</code>, <code>Synonyms</code> (cột nào trống sẽ tự bỏ qua).
              </p>
            </div>
            <div className="segmented">
              <button
                type="button"
                className={importTab === 'file' ? 'active' : ''}
                onClick={() => setImportTab('file')}
              >
                <Upload size={14} /> Upload file (.xlsx / .csv)
              </button>
              <button
                type="button"
                className={importTab === 'paste' ? 'active' : ''}
                onClick={() => setImportTab('paste')}
              >
                Dán từ Excel / Text
              </button>
            </div>
          </div>

          <div className="grid-2">
            <label className="field">
              <div className="toolbar-row">
                <span>Chủ đề nhận thẻ *</span>
                {importTopicId !== '__new__' && resolvedImportTopicId && (
                  <button
                    type="button"
                    className="link-btn small-text"
                    onClick={() => {
                      openCardsForTopic(importTopicId || resolvedImportTopicId);
                      setShowBulkForm(false);
                    }}
                  >
                    Xem &amp; sửa thẻ Topic này
                  </button>
                )}
              </div>
              <select
                value={importTopicId || resolvedImportTopicId}
                onChange={(e) => setImportTopicId(e.target.value)}
              >
                {scopedTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
                <option value="__new__">+ Tạo chủ đề mới ngay...</option>
              </select>
            </label>

            {importTopicId === '__new__' && (
              <label className="field">
                <span>Tên chủ đề mới *</span>
                <input
                  placeholder="vd: IELTS Environment Vocabulary"
                  value={newImportTopicTitle}
                  onChange={(e) => setNewImportTopicTitle(e.target.value)}
                />
              </label>
            )}
          </div>

          {importTab === 'file' ? (
            <div className="stack-sm">
              <div className="upload-drop-bar">
                <label className="btn btn-primary btn-sm file-upload-btn">
                  <Upload size={15} /> Chọn file Excel / CSV (.xlsx, .xls, .csv)
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,.tsv"
                    onChange={handleFileUpload}
                    hidden
                  />
                </label>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => downloadVocabTemplate('xlsx')}
                >
                  <Download size={14} /> Tải file mẫu .xlsx
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => downloadVocabTemplate('csv')}
                >
                  <Download size={14} /> Tải file mẫu .csv
                </button>
              </div>

              {uploadedFileName && (
                <div className="small-text muted-text">
                  Đã chọn file: <strong>{uploadedFileName}</strong>
                </div>
              )}
            </div>
          ) : (
            <div className="stack-sm">
              <p className="small-text muted-text">
                Copy trực tiếp các cột từ Excel/Google Sheets (có hoặc không có dòng tiêu đề) hoặc dùng dấu <code>|</code> để ngăn cách.
              </p>
              <textarea
                rows={5}
                placeholder={
                  'Word\tDefinition (EN)\tVietnamese\tExample Sentence\tWord Type\tCollocations\tSynonyms\narticulate\texpress clearly\tdiễn đạt rõ ràng\tShe can articulate complex ideas.\tverb\tarticulate clearly\texpress, convey'
                }
                value={bulkText}
                onChange={(e) => handleParseBulkText(e.target.value)}
              />
            </div>
          )}

          {bulkError && <div className="feedback-box is-error">{bulkError}</div>}

          {parsedImport && parsedImport.rows.length > 0 && (
            <div className="stack-sm">
              <div className="toolbar-row">
                <span className="pill pill-teal">
                  Sẵn sàng nhập {parsedImport.rows.length} thẻ
                </span>
                <span className="small-text muted-text">
                  Cột nhận diện: {parsedImport.matchedColumns.join(', ')}
                </span>
              </div>

              <div className="topic-table-wrap import-preview-wrap">
                <table className="topic-table">
                  <thead>
                    <tr>
                      <th>Word</th>
                      <th>Definition (EN)</th>
                      <th>Vietnamese</th>
                      <th>Example Sentence</th>
                      <th>Word Type</th>
                      <th>Collocations</th>
                      <th>Synonyms</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedImport.rows.slice(0, 8).map((r, i) => (
                      <tr key={`${r.word}-${i}`}>
                        <td><strong>{r.word}</strong></td>
                        <td>{r.definitionEn || <span className="muted-text">—</span>}</td>
                        <td>{r.meaning || <span className="muted-text">—</span>}</td>
                        <td>{r.example || <span className="muted-text">—</span>}</td>
                        <td>{r.partOfSpeech || <span className="muted-text">—</span>}</td>
                        <td>
                          {r.collocations.length > 0
                            ? r.collocations.join(', ')
                            : <span className="muted-text">—</span>}
                        </td>
                        <td>
                          {r.synonyms.length > 0
                            ? r.synonyms.join(', ')
                            : <span className="muted-text">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedImport.rows.length > 8 && (
                <div className="small-text muted-text">
                  ... và {parsedImport.rows.length - 8} thẻ khác.
                </div>
              )}
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setShowBulkForm(false);
                setParsedImport(null);
                setBulkError('');
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={!parsedImport || parsedImport.rows.length === 0}
            >
              <Check size={15} /> Nhập {parsedImport?.rows.length ?? 0} thẻ
            </button>
          </div>
        </form>
      )}

      {/* ====================================================================
          VIEW 1: QUẢN LÝ CHỦ ĐỀ (TOPICS) & CHỈNH SRS TRỰC TIẾP TỪNG TOPIC
          ==================================================================== */}
      {libraryTab === 'topics' && (
        <FocusExpandBox
          title="Quản lý Chủ đề từ vựng"
          subtitle={`${filteredTopics.length} / ${scopedTopics.length} chủ đề`}
        >
          {({ expandButton }) => (
            <div key="lib-topics" className="stack-md view-enter">
              <div className="toolbar-row">
                <div className="search-box" style={{ flex: 1, maxWidth: 420 }}>
                  <Search size={15} />
                  <input
                    placeholder="Tìm kiếm chủ đề theo tên hoặc mô tả..."
                    value={topicSearchQuery}
                    onChange={(e) => setTopicSearchQuery(e.target.value)}
                  />
                </div>
                <div className="toolbar-group">
                  <span className="small-text muted-text">
                    Hiển thị {filteredTopics.length} / {scopedTopics.length} chủ đề
                  </span>
                  {expandButton}
                </div>
              </div>

              {/* Topic Classification Filter (4 nhóm) */}
              <div className="topic-group-filter-strip" role="tablist" aria-label="Phân loại nhóm chủ đề">
                <button
                  type="button"
                  className={`course-pill ${topicGroupFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setTopicGroupFilter('all')}
                >
                  Tất cả nhóm ({filteredTopics.length})
                </button>
                <button
                  type="button"
                  className={`course-pill ${topicGroupFilter === 'review' ? 'active' : ''}`}
                  onClick={() => setTopicGroupFilter('review')}
                >
                  <Layers size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  Nhóm riêng · Ôn thẻ ({topicsByGroup.review.length})
                </button>
                <button
                  type="button"
                  className={`course-pill ${topicGroupFilter === 'deliberate' ? 'active' : ''}`}
                  onClick={() => setTopicGroupFilter('deliberate')}
                >
                  <Newspaper size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  Từ báo / Paper · Luyện chủ đích ({topicsByGroup.deliberate.length})
                </button>
                <button
                  type="button"
                  className={`course-pill ${topicGroupFilter === 'translation' ? 'active' : ''}`}
                  onClick={() => setTopicGroupFilter('translation')}
                >
                  <MessageSquare size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  Từ hội thoại · Luyện dịch ({topicsByGroup.translation.length})
                </button>
                <button
                  type="button"
                  className={`course-pill ${topicGroupFilter === 'listening' ? 'active' : ''}`}
                  onClick={() => setTopicGroupFilter('listening')}
                >
                  <Headphones size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  Từ luyện nghe ({topicsByGroup.listening.length})
                </button>
              </div>

              {(['review', 'deliberate', 'translation', 'listening'] as TopicGroupKey[])
                .filter((gk) => topicGroupFilter === 'all' || topicGroupFilter === gk)
                .map((groupKey) => {
                  const meta = TOPIC_GROUP_META[groupKey];
                  const groupTopics = topicsByGroup[groupKey];
                  const GroupIcon =
                    groupKey === 'review'
                      ? Layers
                      : groupKey === 'deliberate'
                        ? Newspaper
                        : groupKey === 'translation'
                          ? MessageSquare
                          : Headphones;

              return (
                <section key={groupKey} className="stack-sm topic-group-section">
                  <div className="toolbar-row topic-group-header">
                    <div className="stack-sm" style={{ gap: '0.15rem' }}>
                      <div className="toolbar-group">
                        <GroupIcon size={17} />
                        <h3 style={{ margin: 0 }}>{meta.label}</h3>
                        <span className="pill pill-soft">{groupTopics.length} chủ đề</span>
                      </div>
                      <p className="small-text muted-text" style={{ margin: 0 }}>
                        {meta.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openNewTopicForm(groupKey)}
                    >
                      <FolderPlus size={14} /> Thêm vào nhóm này
                    </button>
                  </div>

                  {groupTopics.length === 0 ? (
                    <div className="card empty-box" style={{ padding: '1rem' }}>
                      <p className="small-text muted-text" style={{ margin: 0 }}>
                        Chưa có chủ đề nào trong nhóm <strong>{meta.shortLabel}</strong>
                        {topicSearchQuery.trim() ? ' khớp từ khóa tìm kiếm.' : '.'}
                      </p>
                    </div>
                  ) : (
                    <div className="library-topics-grid">
                      {groupTopics.map((topic) => {
                        const topicCards = state.cards.filter((c) => c.topicId === topic.id);
                        const total = topicCards.length;
                        const newCount = topicCards.filter((c) => getCardStage(c) === 'new').length;
                        const masteredCount = topicCards.filter(isCardMastered).length;
                        const dueCount = topicCards.filter((c) => isCardDue(c)).length;
                        const course = state.courses.find((c) => c.id === topic.courseId);
                        const sched = topic.srsSchedule;
                        const srsPresetValue = sched?.enabled ? sched.priority : 'default';
                        const studyStats = studyStatsMap.get(topic.id);

                        return (
                          <div key={topic.id} className="card library-topic-card">
                            <div className="toolbar-row">
                              <div className="table-topic-cell" style={{ minWidth: 0, flex: 1 }}>
                                <span
                                  className="topic-dot"
                                  style={{ backgroundColor: topic.color }}
                                />
                                <strong style={{ fontSize: '1rem' }}>{topic.title}</strong>
                              </div>
                              <div className="toolbar-group">
                                <span className="pill pill-soft">{course?.title ?? 'Course'}</span>
                              </div>
                            </div>

                            {topic.description && (
                              <p className="small-text muted-text" style={{ margin: 0 }}>
                                {topic.description}
                              </p>
                            )}

                            {/* Study & Review Count Strip */}
                            {studyStats && (
                              <div className="topic-study-stats-strip">
                                <div className="toolbar-group small-text">
                                  <span className="pill pill-teal" title="Số lần học từ mới & luyện kỹ năng">
                                    Học: <strong>{studyStats.learnCount}</strong> lần
                                  </span>
                                  <span className="pill pill-blue" title="Số lần ôn tập SRS">
                                    Ôn: <strong>{studyStats.reviewCount}</strong> lần
                                  </span>
                                  <span className="muted-text">
                                    ({studyStats.totalCardReviews} lượt thẻ)
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  className="link-btn small-text"
                                  onClick={() => setStatsTopic(topic)}
                                  title="Xem chi tiết số lần học, số lần ôn và lịch sử"
                                >
                                  <BarChart3 size={13} style={{ verticalAlign: '-2px' }} /> Chi tiết
                                </button>
                              </div>
                            )}

                            {/* Card Stats Bar */}
                            <div className="stack-sm">
                              <div className="stacked-bar">
                                <div
                                  className="seg-new"
                                  style={{ width: `${total ? (newCount / total) * 100 : 0}%` }}
                                />
                                <div
                                  className="seg-learning"
                                  style={{
                                    width: `${
                                      total
                                        ? (Math.max(0, total - newCount - masteredCount) / total) *
                                          100
                                        : 0
                                    }%`,
                                  }}
                                />
                                <div
                                  className="seg-mastered"
                                  style={{
                                    width: `${total ? (masteredCount / total) * 100 : 0}%`,
                                  }}
                                />
                              </div>
                              <div className="toolbar-group small-text muted-text">
                                <span>
                                  <strong>{total}</strong> thẻ
                                </span>
                                <span>• Mới: {newCount}</span>
                                <span>• Thuộc: {masteredCount}</span>
                                {dueCount > 0 && (
                                  <span className="pill pill-amber">Đến hạn: {dueCount}</span>
                                )}
                              </div>
                            </div>

                            {/* Inline SRS Controls right on each Topic card */}
                            <div className="topic-srs-inline-box">
                              <div className="toolbar-row">
                                <span className="small-text" style={{ fontWeight: 700 }}>
                                  <CalendarClock
                                    size={13}
                                    style={{ display: 'inline', verticalAlign: '-2px' }}
                                  />{' '}
                                  Cài đặt SRS của Topic
                                </span>
                                <button
                                  type="button"
                                  className="link-btn small-text"
                                  onClick={() => setScheduleTopic(topic)}
                                >
                                  Chi tiết lịch &amp; Gợi ý
                                </button>
                              </div>

                              <div className="grid-2" style={{ gap: '0.5rem' }}>
                                <label className="field">
                                  <span>Nhịp độ lặp lại</span>
                                  <select
                                    value={srsPresetValue}
                                    onChange={(e) =>
                                      handleQuickSrsPresetChange(topic, e.target.value)
                                    }
                                  >
                                    <option value="default">
                                      Mặc định ({state.settings.dailyNewLimit} mới/ng)
                                    </option>
                                    {(
                                      Object.keys(TOPIC_PRIORITY_PRESETS) as TopicStudyPriority[]
                                    ).map((key) => (
                                      <option key={key} value={key}>
                                        {TOPIC_PRIORITY_PRESETS[key].shortLabel} (
                                        {TOPIC_PRIORITY_PRESETS[key].multiplier}x)
                                      </option>
                                    ))}
                                  </select>
                                </label>

                                <label className="field">
                                  <span>Thẻ mới / ngày</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={60}
                                    value={
                                      sched?.enabled
                                        ? sched.dailyNewLimit
                                        : state.settings.dailyNewLimit
                                    }
                                    onChange={(e) =>
                                      handleQuickDailyNewChange(topic, Number(e.target.value))
                                    }
                                  />
                                </label>
                              </div>

                              <div className="small-text muted-text">
                                Ngày học: <strong>{formatStudyDaysSummary(sched?.studyDays)}</strong>
                                {sched?.targetMasteryDate
                                  ? ` • Mục tiêu: ${sched.targetMasteryDate
                                      .split('-')
                                      .reverse()
                                      .join('/')}`
                                  : ''}
                              </div>
                            </div>

                            {/* Topic Actions */}
                            <div className="toolbar-row" style={{ marginTop: 'auto' }}>
                              <div className="toolbar-group">
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => openCardsForTopic(topic.id)}
                                >
                                  <BookOpen size={14} /> Quản lý thẻ ({total})
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => openTopicReview(topic.id)}
                                  disabled={total === 0}
                                >
                                  <Play size={13} /> Ôn
                                </button>
                              </div>

                              <div className="toolbar-group">
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Chỉnh sửa tên / nhóm / mô tả / màu Topic"
                                  onClick={() => openEditTopicForm(topic)}
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn danger"
                                  title="Xóa chủ đề"
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        `Xóa chủ đề "${topic.title}" và toàn bộ ${total} thẻ bên trong?`
                                      )
                                    ) {
                                      deleteTopic(topic.id);
                                      if (selectedTopicId === topic.id) setSelectedTopicId('all');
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
                </section>
              );
            })}
            </div>
          )}
        </FocusExpandBox>
      )}

      {/* ====================================================================
          VIEW 2: QUẢN LÝ THẺ TỪ VỰNG RIÊNG (3-CARD OVERVIEW + TABLE/GRID)
          ==================================================================== */}
      {libraryTab === 'cards' && (
        <FocusExpandBox
          title="Quản lý Thẻ từ vựng"
          subtitle={`${filteredCards.length} thẻ đang hiển thị`}
        >
          {({ expandButton }) => (
            <div key="lib-cards" className="stack-md view-enter">
          {/* 3-Card SRS Overview Strip (inspired by reference) */}
          <div className="vocab-overview-3grid">
            {/* Card 1: Bộ từ hiện tại */}
            <div className="card stack-md">
              <div className="toolbar-row">
                <div>
                  <strong className="small-text muted-text">Bộ từ đang xem</strong>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                    {cardOverviewStats.total} <span className="small-text muted-text">từ</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={openNewCardForm}
                  disabled={scopedTopics.length === 0}
                >
                  <Sparkles size={14} /> Tạo từ vựng
                </button>
              </div>

              <div className="vocab-ring-row">
                <div
                  className="vocab-progress-ring"
                  style={{
                    background: `conic-gradient(var(--teal) ${
                      cardOverviewStats.learnedPct * 3.6
                    }deg, var(--surface-subtle) 0deg)`,
                  }}
                >
                  <div className="vocab-progress-ring-inner">
                    <strong>{cardOverviewStats.learnedPct}%</strong>
                    <span>đã học</span>
                  </div>
                </div>

                <div className="stack-sm" style={{ flex: 1 }}>
                  <div className="vocab-mini-stat-box">
                    <strong>{cardOverviewStats.unlearned}</strong>
                    <span className="small-text muted-text">Chưa học</span>
                  </div>
                  <div className="vocab-mini-stat-box">
                    <strong>{cardOverviewStats.learned}</strong>
                    <span className="small-text muted-text">Đã học ({cardOverviewStats.mastered} thuộc)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Kho từ vựng lặp lại ngắt quãng (5 Cấp độ) */}
            <div className="card stack-md">
              <div className="toolbar-row">
                <div>
                  <strong className="small-text muted-text">Kho từ vựng lặp lại ngắt quãng</strong>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                    {cardOverviewStats.total} <span className="small-text muted-text">từ</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={cardOverviewStats.total === 0}
                  onClick={() =>
                    selectedTopicId !== 'all'
                      ? openTopicReview(selectedTopicId)
                      : startTodaySession()
                  }
                >
                  <Play size={13} /> Luyện tập
                </button>
              </div>

              <div className="srs-levels-bars">
                {cardOverviewStats.levels.map((count, idx) => {
                  const pct = Math.max(
                    18,
                    Math.round((count / cardOverviewStats.maxLevelCount) * 100)
                  );
                  return (
                    <div key={idx} className="srs-level-col">
                      <span className="srs-level-count">{count}</span>
                      <div className="srs-level-bar-wrap">
                        <div
                          className={`srs-level-bar level-${idx + 1}`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="srs-level-label">Cấp {idx + 1}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Card 3: Hôm nay cần ôn (Inline Quick Flashcard) */}
            <div className="card stack-sm">
              <div className="toolbar-row">
                <div className="toolbar-group">
                  <strong className="small-text muted-text">Hôm nay cần ôn:</strong>
                  <strong>{cardOverviewStats.dueCards.length} từ</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={cardOverviewStats.dueCards.length === 0}
                  onClick={() =>
                    selectedTopicId !== 'all'
                      ? openTopicReview(selectedTopicId)
                      : startTodaySession()
                  }
                >
                  <RotateCcw size={13} /> Ôn ngay
                </button>
              </div>

              {cardOverviewStats.dueCards[0] ? (() => {
                const quickCard = cardOverviewStats.dueCards[0];
                return (
                  <div className="quick-review-mini-card">
                    <div className="quick-review-mini-main">
                      <div className="toolbar-row">
                        <div>
                          <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem' }}>
                            {quickCard.word}
                          </strong>{' '}
                          {quickCard.partOfSpeech && (
                            <span className="pill pill-blue">{quickCard.partOfSpeech}</span>
                          )}
                          {quickCard.phonetic && (
                            <div className="flashcard-phonetic small-text">{quickCard.phonetic}</div>
                          )}
                        </div>
                        <div className="toolbar-group">
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            title="Nghe phát âm"
                            onClick={() =>
                              speakText(quickCard.word, { lang: state.settings.ttsLang })
                            }
                          >
                            <Volume2 size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            title="Chỉnh sửa thẻ này"
                            onClick={() => openEditCardForm(quickCard)}
                          >
                            <Pencil size={12} />
                          </button>
                        </div>
                      </div>

                      {quickFlipRevealed ? (
                        <div className="small-text" style={{ marginTop: 4 }}>
                          <strong>{getCardPrimaryMeaning(quickCard)}</strong>
                          {quickCard.example && (
                            <div className="muted-text" style={{ fontStyle: 'italic' }}>
                              “{quickCard.example}”
                            </div>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ alignSelf: 'flex-start', marginTop: 6 }}
                          onClick={() => setQuickFlipRevealed(true)}
                        >
                          <Eye size={13} /> Hiện nghĩa
                        </button>
                      )}
                    </div>

                    <div className="quick-review-mini-ratings">
                      {(
                        [
                          { q: 1 as SrsQuality, label: 'Quên' },
                          { q: 3 as SrsQuality, label: 'Khó' },
                          { q: 4 as SrsQuality, label: 'Nhớ' },
                          { q: 5 as SrsQuality, label: 'Quá dễ' },
                        ] as const
                      ).map((btn) => (
                        <button
                          key={btn.q}
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            reviewCard(quickCard.id, btn.q, 8);
                            setQuickFlipRevealed(false);
                          }}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })() : (
                <div className="empty-box" style={{ padding: '0.85rem' }}>
                  <span className="small-text muted-text">
                    Không còn thẻ đến hạn trong bộ từ này!
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="toolbar-row">
            <div className="toolbar-group">
              <div className="select-wrap">
                <ListFilter size={15} />
                <select
                  value={selectedTopicId}
                  onChange={(e) => {
                    setSelectedTopicId(e.target.value);
                    setSelectedCardIds([]);
                  }}
                >
                  <option value="all">Tất cả chủ đề</option>
                  {scopedTopics.map((t) => {
                    const count = state.cards.filter((c) => c.topicId === t.id).length;
                    return (
                      <option key={t.id} value={t.id}>
                        {t.title} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>

              <select
                aria-label="Lọc trạng thái thẻ"
                className="compact-select"
                value={cardStageFilter}
                onChange={(e) => setCardStageFilter(e.target.value as CardStageFilter)}
              >
                <option value="all">Mọi trạng thái</option>
                <option value="new">Thẻ mới</option>
                <option value="due">Đến hạn ôn</option>
                <option value="learning">Đang học</option>
                <option value="mastered">Đã thuộc</option>
              </select>

              <div className="search-box">
                <Search size={15} />
                <input
                  placeholder="Tìm từ, nghĩa, định nghĩa, synonyms..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="toolbar-group">
              <div className="segmented" aria-label="Kiểu hiển thị thẻ">
                <button
                  type="button"
                  className={cardsLayout === 'table' ? 'active' : ''}
                  onClick={() => setCardsLayout('table')}
                  title="Dạng bảng gọn"
                >
                  <List size={14} /> Bảng
                </button>
                <button
                  type="button"
                  className={cardsLayout === 'grid' ? 'active' : ''}
                  onClick={() => setCardsLayout('grid')}
                  title="Dạng lưới thẻ"
                >
                  <LayoutGrid size={14} /> Thẻ
                </button>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={toggleSelectAllFiltered}
                disabled={filteredCards.length === 0}
              >
                <CheckSquare size={14} />{' '}
                {filteredCards.length > 0 &&
                filteredCards.every((c) => selectedCardIds.includes(c.id))
                  ? 'Bỏ chọn hết'
                  : 'Chọn tất cả'}
              </button>
              {expandButton}
            </div>
          </div>

          {currentTopic && (() => {
            const currentStats = studyStatsMap.get(currentTopic.id);
            const currentGroup = TOPIC_GROUP_META[getTopicGroupKey(currentTopic.category)];
            return (
              <div className="toolbar-row card">
                <div className="stack-sm">
                  <div className="toolbar-group">
                    <span
                      className="topic-dot"
                      style={{ backgroundColor: currentTopic.color }}
                    />
                    <strong>{currentTopic.title}</strong>
                    <span className="pill pill-soft">{currentGroup.shortLabel}</span>
                    {currentTopic.srsSchedule?.enabled ? (
                      <span className="pill pill-blue">
                        Lịch SRS: {TOPIC_PRIORITY_PRESETS[currentTopic.srsSchedule.priority].shortLabel} •{' '}
                        {currentTopic.srsSchedule.dailyNewLimit} mới/ngày
                      </span>
                    ) : (
                      <span className="pill pill-soft">Lịch SRS: Mặc định</span>
                    )}
                    {currentStats && (
                      <span className="pill pill-teal">
                        Học: {currentStats.learnCount} lần • Ôn: {currentStats.reviewCount} lần
                      </span>
                    )}
                  </div>
                  {currentTopic.description && (
                    <div className="small-text muted-text">{currentTopic.description}</div>
                  )}
                </div>
                <div className="toolbar-group">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setStatsTopic(currentTopic)}
                  >
                    <BarChart3 size={14} /> Số lần học &amp; ôn
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setScheduleTopic(currentTopic)}
                  >
                    <CalendarClock size={15} /> Chỉnh lịch SRS
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openEditTopicForm(currentTopic)}
                  >
                    <Pencil size={14} /> Sửa Topic
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openTopicReview(currentTopic.id)}
                  >
                    <Play size={14} /> Ôn chủ đề này
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Bulk Action Bar when cards are checked */}
          {selectedCardIds.length > 0 && (
            <div className="bulk-action-bar">
              <strong>Đã chọn {selectedCardIds.length} thẻ</strong>
              <div className="toolbar-group">
                <select
                  aria-label="Chọn chủ đề đích"
                  className="compact-select"
                  value={bulkMoveTargetTopicId}
                  onChange={(e) => setBulkMoveTargetTopicId(e.target.value)}
                >
                  <option value="">Chuyển sang chủ đề...</option>
                  {state.topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!bulkMoveTargetTopicId}
                  onClick={() => {
                    if (!bulkMoveTargetTopicId) return;
                    const count = selectedCardIds.length;
                    moveCardsToTopic(selectedCardIds, bulkMoveTargetTopicId);
                    setSelectedCardIds([]);
                    setBulkNotice(`Đã chuyển ${count} thẻ sang chủ đề mới.`);
                  }}
                >
                  <ArrowRightLeft size={14} /> Chuyển Topic
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => {
                    if (
                      window.confirm(`Xóa ${selectedCardIds.length} thẻ từ vựng đang chọn?`)
                    ) {
                      deleteCardsBulk(selectedCardIds);
                      setSelectedCardIds([]);
                    }
                  }}
                >
                  <Trash2 size={14} /> Xóa đã chọn
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSelectedCardIds([])}
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}

          {filteredCards.length === 0 ? (
            <div className="card empty-box">
              <p className="muted-text">Không có thẻ nào khớp bộ lọc hiện tại.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openNewCardForm}
                disabled={scopedTopics.length === 0}
              >
                <Plus size={15} /> Thêm thẻ mới
              </button>
            </div>
          ) : cardsLayout === 'table' ? (
            <div className="card topic-table-wrap" style={{ padding: '0.5rem 0.75rem' }}>
              <table className="topic-table vocab-table">
                <thead>
                  <tr>
                    <th style={{ width: 32 }}>
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả"
                        checked={
                          filteredCards.length > 0 &&
                          filteredCards.every((c) => selectedCardIds.includes(c.id))
                        }
                        onChange={toggleSelectAllFiltered}
                      />
                    </th>
                    <th>Từ vựng</th>
                    <th>Nghĩa</th>
                    <th>Ví dụ</th>
                    <th>Cấp độ</th>
                    <th>Chủ đề</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCards.map((c) => {
                    const topic = state.topics.find((t) => t.id === c.topicId);
                    const level = getCardSrsLevel(c);
                    const due = isCardDue(c);
                    const isSelected = selectedCardIds.includes(c.id);

                    return (
                      <tr key={c.id} className={isSelected ? 'is-row-selected' : ''}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Chọn ${c.word}`}
                            checked={isSelected}
                            onChange={() => toggleCardSelection(c.id)}
                          />
                        </td>
                        <td>
                          <strong style={{ fontSize: '0.96rem' }}>{c.word}</strong>
                          {c.phonetic && (
                            <div className="flashcard-phonetic small-text">{c.phonetic}</div>
                          )}
                        </td>
                        <td>
                          <div>{c.meaning || getCardPrimaryMeaning(c)}</div>
                          {c.partOfSpeech && (
                            <span className="pill pill-blue" style={{ marginTop: 3 }}>
                              {c.partOfSpeech}
                            </span>
                          )}
                        </td>
                        <td style={{ maxWidth: 320 }}>
                          {c.example ? (
                            <div>
                              <div className="small-text">{c.example}</div>
                              {c.exampleTranslation && (
                                <div className="small-text muted-text">
                                  {c.exampleTranslation}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="muted-text small-text">—</span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`pill ${
                              level === 5
                                ? 'pill-teal'
                                : due
                                  ? 'pill-amber'
                                  : 'pill-soft'
                            }`}
                          >
                            Cấp {level}
                          </span>
                        </td>
                        <td>
                          <span className="pill pill-soft">{topic?.title ?? 'Chủ đề'}</span>
                        </td>
                        <td>
                          <div className="toolbar-group" style={{ justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Nghe phát âm"
                              onClick={() =>
                                speakText(c.word, {
                                  lang: state.settings.ttsLang,
                                  rate: state.settings.ttsRate,
                                })
                              }
                            >
                              <Volume2 size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Chỉnh sửa thẻ này"
                              onClick={() => openEditCardForm(c)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Xóa thẻ"
                              onClick={() => deleteCard(c.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="vocab-grid">
              {filteredCards.map((c) => {
                const topic = state.topics.find((t) => t.id === c.topicId);
                const due = isCardDue(c);
                const mastered = isCardMastered(c);
                const isSelected = selectedCardIds.includes(c.id);

                return (
                  <div
                    key={c.id}
                    className={`card vocab-item ${isSelected ? 'is-card-selected' : ''}`}
                  >
                    <div className="vocab-item-head">
                      <label className="checkbox-inline" style={{ flex: 1 }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleCardSelection(c.id)}
                        />
                        <div>
                          <strong>{c.word}</strong>{' '}
                          {c.partOfSpeech && <span className="pill pill-soft">{c.partOfSpeech}</span>}{' '}
                          {c.phonetic && <span className="muted-text small-text">{c.phonetic}</span>}
                        </div>
                      </label>
                      <div className="vocab-item-actions">
                        <button
                          className="icon-btn"
                          title="Nghe phát âm"
                          onClick={() =>
                            speakText(c.word, {
                              lang: state.settings.ttsLang,
                              rate: state.settings.ttsRate,
                            })
                          }
                        >
                          <Volume2 size={15} />
                        </button>
                        <button
                          className="icon-btn"
                          title="Chỉnh sửa thẻ / Đổi Topic"
                          onClick={() => openEditCardForm(c)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="icon-btn danger"
                          title="Xóa thẻ"
                          onClick={() => deleteCard(c.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {(c.meaning || c.definitionEn) && (
                      <div className="vocab-meaning">
                        {c.meaning || getCardPrimaryMeaning(c)}
                      </div>
                    )}
                    {c.definitionEn && c.meaning && (
                      <div className="small-text muted-text">
                        <strong>EN:</strong> {c.definitionEn}
                      </div>
                    )}
                    {c.example && <div className="muted-text small-text">“{c.example}”</div>}

                    {c.collocations.length > 0 && (
                      <div className="vocab-tags-line">
                        <span className="small-text muted-text">Collocations:</span>{' '}
                        {c.collocations.map((col) => (
                          <span key={col} className="pill pill-soft">
                            {col}
                          </span>
                        ))}
                      </div>
                    )}

                    {c.synonyms && c.synonyms.length > 0 && (
                      <div className="vocab-tags-line">
                        <span className="small-text muted-text">Synonyms:</span>{' '}
                        {c.synonyms.map((syn) => (
                          <span key={syn} className="pill pill-blue">
                            {syn}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="vocab-item-footer">
                      <span className="pill pill-soft">{topic?.title ?? 'Chủ đề'}</span>
                      <div className="toolbar-group">
                        <span className={`pill ${mastered ? 'pill-teal' : due ? 'pill-amber' : ''}`}>
                          {mastered ? 'Đã thuộc' : due ? 'Đến hạn ôn' : `Ôn sau ${c.interval} ngày`}
                        </span>
                        {!due && (
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 26, height: 26 }}
                            title="Đặt lại SRS (Đưa về ôn hôm nay)"
                            onClick={() => resetCardSrs(c.id)}
                          >
                            <RotateCcw size={12} />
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
        </FocusExpandBox>
      )}

      {scheduleTopic && (
        <TopicSrsScheduleModal
          topic={scheduleTopic}
          onClose={() => setScheduleTopic(null)}
        />
      )}

      {statsTopic && (
        <TopicStudyStatsModal
          topic={statsTopic}
          stats={
            studyStatsMap.get(statsTopic.id) ?? {
              topicId: statsTopic.id,
              totalCards: 0,
              learnedCardsCount: 0,
              learnCount: 0,
              reviewCount: 0,
              totalSessions: 0,
              totalCardReviews: 0,
              retentionPct: null,
              studyDaysCount: 0,
              lastStudiedAt: null,
              modeBreakdown: [],
              recentSessions: [],
            }
          }
          onClose={() => setStatsTopic(null)}
        />
      )}
    </div>
  );
};
