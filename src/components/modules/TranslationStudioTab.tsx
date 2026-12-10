import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardPaste,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Link2,
  Newspaper,
  Pencil,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { evaluateTranslation, generateTranslationPassage } from '../../lib/gemini';
import { compareEnglishAttempt, speakText } from '../../lib/speech';
import { BilingualArticleItem, TranslationParagraphItem, TranslationSentenceItem } from '../../types';

type ActiveTranslationView =
  | { kind: 'home' }
  | { kind: 'sentence'; topicName: string | 'random'; cursor: number }
  | { kind: 'paragraph'; paragraphId: string }
  | { kind: 'article'; articleId: string };

export const TranslationStudioTab: React.FC = () => {
  const {
    state,
    addCustomTranslationParagraph,
    deleteCustomTranslationParagraph,
    markTranslationCompleted,
    addBilingualArticle,
    deleteBilingualArticle,
    logPractice,
    setActiveTab,
    openLibraryEditor,
    openReviewSchedule,
    practiceDeepLink,
    clearPracticeDeepLink,
  } = useApp();

  const [view, setView] = useState<ActiveTranslationView>({ kind: 'home' });
  const [levelFilter, setLevelFilter] = useState<'all' | 'A2' | 'B1' | 'B2' | 'C1'>('all');
  const [direction, setDirection] = useState<'vi-en' | 'en-vi'>('vi-en');
  const [showLevelFilter, setShowLevelFilter] = useState(false);
  const [showAllParagraphs, setShowAllParagraphs] = useState(false);

  // Modals / Inline panels for "Dán link bài báo", "Dán văn bản", "Tạo bài bằng AI"
  const [activeCreator, setActiveCreator] = useState<'none' | 'paste-text' | 'paste-article' | 'ai'>(
    'none'
  );

  // Paste paragraph state
  const [pasteTitleEn, setPasteTitleEn] = useState('');
  const [pasteTitleVi, setPasteTitleVi] = useState('');
  const [pasteTopic, setPasteTopic] = useState('Tổng hợp');
  const [pasteLevel, setPasteLevel] = useState<'A2' | 'B1' | 'B2' | 'C1'>('B2');
  const [pasteEnText, setPasteEnText] = useState('');
  const [pasteViSample, setPasteViSample] = useState('');

  // Paste article state
  const [artSource, setArtSource] = useState('Bài báo tự lưu');
  const [artCategory, setArtCategory] = useState('Thời sự & Công nghệ');
  const [artUrl, setArtUrl] = useState('');
  const [artTitleEn, setArtTitleEn] = useState('');
  const [artTitleVi, setArtTitleVi] = useState('');
  const [artEnBody, setArtEnBody] = useState('');
  const [artViBody, setArtViBody] = useState('');

  // AI generator state
  const [aiTopic, setAiTopic] = useState('Công nghệ & Công việc');
  const [aiLevel, setAiLevel] = useState<'A2' | 'B1' | 'B2' | 'C1'>('B2');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  // Active exercise state
  const [userDraft, setUserDraft] = useState('');
  const [checkedLocal, setCheckedLocal] = useState<{
    accuracy: number;
    tokens: { word: string; matched: boolean }[];
  } | null>(null);
  const [aiEvalText, setAiEvalText] = useState('');
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalError, setEvalError] = useState('');
  const [hideViInArticle, setHideViInArticle] = useState(false);

  useEffect(() => {
    const tid = practiceDeepLink?.translationTargetId;
    if (!tid) return;
    if (tid === 'sentences') {
      setView({ kind: 'sentence', topicName: 'random', cursor: 0 });
    } else if (state.translationParagraphs.some((p) => p.id === tid)) {
      setView({ kind: 'paragraph', paragraphId: tid });
    } else if (state.bilingualArticles.some((a) => a.id === tid)) {
      setView({ kind: 'article', articleId: tid });
    }
    clearPracticeDeepLink();
  }, [
    practiceDeepLink,
    state.translationParagraphs,
    state.bilingualArticles,
    clearPracticeDeepLink,
  ]);

  // Combine built-in translationSentences + user vocab cards with examples
  const allSentences: TranslationSentenceItem[] = useMemo(() => {
    const topicNameById = new Map(state.topics.map((t) => [t.id, t.title]));
    const fromCards: TranslationSentenceItem[] = state.cards
      .filter((c) => c.example.trim() && c.exampleTranslation.trim())
      .map((c) => ({
        id: `card-ts-${c.id}`,
        topicName: topicNameById.get(c.topicId) ?? 'Từ vựng cá nhân',
        level: 'B2',
        vi: c.exampleTranslation,
        en: c.example,
        keywords: [c.word],
      }));

    const merged = [...state.translationSentences];
    for (const fc of fromCards) {
      if (!merged.some((m) => m.en.toLowerCase() === fc.en.toLowerCase())) {
        merged.push(fc);
      }
    }
    return merged;
  }, [state.translationSentences, state.cards, state.topics]);

  const filteredSentences = useMemo(
    () =>
      levelFilter === 'all'
        ? allSentences
        : allSentences.filter((s) => s.level === levelFilter),
    [allSentences, levelFilter]
  );

  const sentenceTopicGroups = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of filteredSentences) {
      map.set(s.topicName, (map.get(s.topicName) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [filteredSentences]);

  const featuredParagraph: TranslationParagraphItem | undefined =
    state.translationParagraphs.find((p) => !state.completedTranslationIds.includes(p.id)) ??
    state.translationParagraphs[0];

  const customParagraphs = state.translationParagraphs.filter((p) => p.isCustom);
  const customArticles = state.bilingualArticles.filter((a) => a.isCustom);
  const totalCustomCreated = customParagraphs.length + customArticles.length;

  const resetExerciseState = () => {
    setUserDraft('');
    setCheckedLocal(null);
    setAiEvalText('');
    setEvalError('');
  };

  const openSentenceSession = (topicName: string | 'random') => {
    resetExerciseState();
    setView({ kind: 'sentence', topicName, cursor: 0 });
  };

  const openParagraphSession = (paragraphId: string) => {
    resetExerciseState();
    setView({ kind: 'paragraph', paragraphId });
  };

  const openArticleSession = (articleId: string) => {
    setHideViInArticle(false);
    setView({ kind: 'article', articleId });
  };

  const handleSavePasteParagraph = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteTitleEn.trim() || !pasteEnText.trim()) return;
    const created = addCustomTranslationParagraph({
      topicName: pasteTopic,
      level: pasteLevel,
      titleEn: pasteTitleEn,
      titleVi: pasteTitleVi,
      enText: pasteEnText,
      viSample: pasteViSample || '(Chưa có bản dịch mẫu — bạn có thể tự dịch hoặc dùng AI chấm)',
    });
    setActiveCreator('none');
    setPasteTitleEn('');
    setPasteTitleVi('');
    setPasteEnText('');
    setPasteViSample('');
    openParagraphSession(created.id);
  };

  const handleSavePasteArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitleEn.trim() || !artEnBody.trim()) return;
    const enParas = artEnBody.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    const viParas = artViBody.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    const paired = enParas.map((en, i) => ({
      en,
      vi: viParas[i] ?? '(Chưa có bản dịch tiếng Việt cho đoạn này)',
    }));
    const created = addBilingualArticle({
      sourceName: artSource,
      category: artCategory,
      titleEn: artTitleEn,
      titleVi: artTitleVi,
      sourceUrl: artUrl,
      paragraphs: paired,
    });
    setActiveCreator('none');
    setArtTitleEn('');
    setArtTitleVi('');
    setArtUrl('');
    setArtEnBody('');
    setArtViBody('');
    openArticleSession(created.id);
  };

  const handleGenerateAiParagraph = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError('');
    if (!state.settings.geminiApiKey.trim()) {
      setAiError('Chưa có Gemini API Key. Hãy thêm Key trong tab Cài đặt hoặc dùng "Dán văn bản".');
      return;
    }
    setAiLoading(true);
    try {
      const gen = await generateTranslationPassage({
        apiKey: state.settings.geminiApiKey,
        topicName: aiTopic,
        level: aiLevel,
      });
      const created = addCustomTranslationParagraph({
        topicName: aiTopic,
        level: aiLevel,
        titleEn: gen.titleEn,
        titleVi: gen.titleVi,
        enText: gen.enText,
        viSample: gen.viSample,
      });
      setActiveCreator('none');
      openParagraphSession(created.id);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi tạo bài bằng AI');
    } finally {
      setAiLoading(false);
    }
  };

  // ==================== ACTIVE EXERCISE VIEWS ====================
  if (view.kind === 'sentence') {
    const pool =
      view.topicName === 'random'
        ? filteredSentences
        : filteredSentences.filter((s) => s.topicName === view.topicName);
    const activeSentence = pool[view.cursor % Math.max(pool.length, 1)] ?? filteredSentences[0];

    if (!activeSentence) {
      return (
        <div className="card stack-md">
          <button className="btn btn-ghost btn-sm" onClick={() => setView({ kind: 'home' })}>
            <ArrowLeft size={15} /> Quay lại Đọc &amp; dịch
          </button>
          <p className="muted-text">Chưa có câu nào trong bộ lọc này.</p>
        </div>
      );
    }

    const sourcePrompt = direction === 'vi-en' ? activeSentence.vi : activeSentence.en;
    const referenceAnswer = direction === 'vi-en' ? activeSentence.en : activeSentence.vi;

    const handleCheckSentence = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!userDraft.trim()) return;
      const cmp = compareEnglishAttempt(referenceAnswer, userDraft);
      setCheckedLocal(cmp);
      logPractice('translation', 1, undefined, cmp.accuracy, {
        isCorrect: cmp.accuracy >= 70,
        durationSec: 25,
        mistake:
          cmp.accuracy < 70
            ? {
                target: referenceAnswer,
                attempt: userDraft.trim(),
                reason: `Dịch câu (${activeSentence.topicName})`,
              }
            : undefined,
      });

      if (state.settings.geminiApiKey.trim()) {
        setEvalLoading(true);
        setEvalError('');
        try {
          const feedback = await evaluateTranslation({
            apiKey: state.settings.geminiApiKey,
            direction,
            sourceText: sourcePrompt,
            referenceText: referenceAnswer,
            userTranslation: userDraft.trim(),
          });
          setAiEvalText(feedback);
        } catch (err) {
          setEvalError(err instanceof Error ? err.message : 'Lỗi chấm AI');
        } finally {
          setEvalLoading(false);
        }
      }
    };

    return (
      <div className="card stack-md">
        <div className="toolbar-row">
          <button className="btn btn-ghost btn-sm" onClick={() => setView({ kind: 'home' })}>
            <ArrowLeft size={15} /> Quay lại Đọc &amp; dịch
          </button>
          <div className="toolbar-group">
            <div className="segmented">
              <button
                className={direction === 'vi-en' ? 'active' : ''}
                onClick={() => {
                  setDirection('vi-en');
                  resetExerciseState();
                }}
              >
                Việt → Anh
              </button>
              <button
                className={direction === 'en-vi' ? 'active' : ''}
                onClick={() => {
                  setDirection('en-vi');
                  resetExerciseState();
                }}
              >
                Anh → Việt
              </button>
            </div>
            <span className="pill">
              Câu {(view.cursor % pool.length) + 1} / {pool.length}
            </span>
          </div>
        </div>

        <div className="learn-prompt-box">
          <div className="toolbar-row">
            <span className="pill pill-soft">
              {activeSentence.topicName} • {activeSentence.level}
            </span>
            <div className="toolbar-group">
              {activeSentence.id.startsWith('card-ts-') && (() => {
                const sourceCardId = activeSentence.id.replace('card-ts-', '');
                const sourceCard = state.cards.find((c) => c.id === sourceCardId);
                if (!sourceCard) return null;
                return (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      openLibraryEditor({
                        subTab: 'cards',
                        topicId: sourceCard.topicId,
                        editCardId: sourceCard.id,
                      })
                    }
                    title="Chỉnh sửa thẻ từ vựng gốc"
                  >
                    <Pencil size={14} /> Sửa thẻ gốc
                  </button>
                );
              })()}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  speakText(activeSentence.en, {
                    lang: state.settings.ttsLang,
                    rate: state.settings.ttsRate,
                  })
                }
              >
                <Volume2 size={15} /> Nghe tiếng Anh
              </button>
            </div>
          </div>
          <div className="learn-meaning">{sourcePrompt}</div>
          {activeSentence.keywords.length > 0 && (
            <div className="collocation-row" style={{ justifyContent: 'flex-start' }}>
              <span className="small-text muted-text">Từ khóa gợi ý:</span>
              {activeSentence.keywords.map((k) => (
                <span key={k} className="pill pill-teal">
                  {k}
                </span>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleCheckSentence} className="stack-sm">
          <textarea
            rows={3}
            placeholder={
              direction === 'vi-en'
                ? 'Nhập câu dịch tiếng Anh của bạn...'
                : 'Nhập câu dịch tiếng Việt của bạn...'
            }
            value={userDraft}
            onChange={(e) => setUserDraft(e.target.value)}
          />
          <div className="toolbar-row">
            <button type="submit" className="btn btn-primary" disabled={evalLoading}>
              <CheckCircle2 size={16} /> {evalLoading ? 'AI đang chấm...' : 'Chấm ngay'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                resetExerciseState();
                setView({ ...view, cursor: view.cursor + 1 });
              }}
            >
              Câu tiếp theo <ArrowRight size={15} />
            </button>
          </div>
        </form>

        {checkedLocal && (
          <div className="comparison-box stack-sm">
            <div className="comparison-header">
              <strong>Độ khớp tham khảo: {checkedLocal.accuracy}%</strong>
              <span className="small-text muted-text">Bản dịch mẫu chuẩn:</span>
            </div>
            <div className="context-banner">{referenceAnswer}</div>
          </div>
        )}

        {evalError && <div className="feedback-box is-warning">{evalError}</div>}
        {aiEvalText && (
          <div className="ai-feedback-box">
            <strong>
              <Sparkles size={14} /> Nhận xét chi tiết (Gemini AI):
            </strong>
            <div className="ai-feedback-content">{aiEvalText}</div>
          </div>
        )}
      </div>
    );
  }

  if (view.kind === 'paragraph') {
    const para =
      state.translationParagraphs.find((p) => p.id === view.paragraphId) ??
      state.translationParagraphs[0];
    if (!para) return null;

    const sourceText = direction === 'en-vi' ? para.enText : para.viSample;
    const referenceText = direction === 'en-vi' ? para.viSample : para.enText;
    const isCompleted = state.completedTranslationIds.includes(para.id);

    const handleGradeParagraph = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!userDraft.trim()) return;
      const cmp = compareEnglishAttempt(referenceText, userDraft);
      setCheckedLocal(cmp);
      markTranslationCompleted(para.id);
      logPractice('translation', 1, undefined, cmp.accuracy, {
        isCorrect: cmp.accuracy >= 60,
        durationSec: 120,
      });

      if (state.settings.geminiApiKey.trim()) {
        setEvalLoading(true);
        setEvalError('');
        try {
          const feedback = await evaluateTranslation({
            apiKey: state.settings.geminiApiKey,
            direction,
            sourceText,
            referenceText,
            userTranslation: userDraft.trim(),
          });
          setAiEvalText(feedback);
        } catch (err) {
          setEvalError(err instanceof Error ? err.message : 'Lỗi chấm AI');
        } finally {
          setEvalLoading(false);
        }
      }
    };

    return (
      <div className="card stack-md">
        <div className="toolbar-row">
          <button className="btn btn-ghost btn-sm" onClick={() => setView({ kind: 'home' })}>
            <ArrowLeft size={15} /> Quay lại Đọc &amp; dịch
          </button>
          <div className="toolbar-group">
            <div className="segmented">
              <button
                className={direction === 'en-vi' ? 'active' : ''}
                onClick={() => {
                  setDirection('en-vi');
                  resetExerciseState();
                }}
              >
                Anh → Việt
              </button>
              <button
                className={direction === 'vi-en' ? 'active' : ''}
                onClick={() => {
                  setDirection('vi-en');
                  resetExerciseState();
                }}
              >
                Việt → Anh
              </button>
            </div>
            {isCompleted && <span className="pill pill-teal">Đã hoàn thành</span>}
          </div>
        </div>

        <div className="toolbar-row">
          <div>
            <span className="pill pill-soft">
              {para.topicName} • {para.level} • {para.wordCount} từ
            </span>
            <h2 style={{ marginTop: 4 }}>{para.titleEn}</h2>
            <p className="muted-text small-text">{para.titleVi}</p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              speakText(para.enText, {
                lang: state.settings.ttsLang,
                rate: state.settings.ttsRate,
              })
            }
          >
            <Volume2 size={15} /> Nghe đoạn văn
          </button>
        </div>

        <div className="reading-body context-banner">{sourceText}</div>

        <form onSubmit={handleGradeParagraph} className="stack-sm">
          <textarea
            rows={5}
            placeholder="Nhập bản dịch trọn đoạn của bạn tại đây..."
            value={userDraft}
            onChange={(e) => setUserDraft(e.target.value)}
          />
          <div className="toolbar-row">
            <button type="submit" className="btn btn-primary" disabled={evalLoading}>
              <Sparkles size={15} />{' '}
              {evalLoading ? 'AI đang chấm theo tiêu chí...' : 'Chấm bản dịch & Lưu tiến độ'}
            </button>
            {!state.settings.geminiApiKey && (
              <button
                type="button"
                className="link-btn small-text"
                onClick={() => setActiveTab('settings')}
              >
                Nhập Gemini API Key ở Cài đặt để AI chấm chi tiết
              </button>
            )}
          </div>
        </form>

        {checkedLocal && (
          <div className="comparison-box stack-sm">
            <strong>Bản dịch tham khảo đối chiếu:</strong>
            <p>{referenceText}</p>
          </div>
        )}

        {evalError && <div className="feedback-box is-warning">{evalError}</div>}
        {aiEvalText && (
          <div className="ai-feedback-box">
            <strong>
              <Sparkles size={14} /> Đánh giá bản dịch theo tiêu chí (AI):
            </strong>
            <div className="ai-feedback-content">{aiEvalText}</div>
          </div>
        )}
      </div>
    );
  }

  if (view.kind === 'article') {
    const article: BilingualArticleItem | undefined =
      state.bilingualArticles.find((a) => a.id === view.articleId) ?? state.bilingualArticles[0];
    if (!article) return null;

    return (
      <div className="card stack-md">
        <div className="toolbar-row">
          <button className="btn btn-ghost btn-sm" onClick={() => setView({ kind: 'home' })}>
            <ArrowLeft size={15} /> Quay lại Đọc &amp; dịch
          </button>
          <div className="toolbar-group">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setHideViInArticle((v) => !v)}
            >
              <Eye size={14} /> {hideViInArticle ? 'Hiện bản dịch Việt' : 'Ẩn tiếng Việt để tự dịch'}
            </button>
            {article.sourceUrl && (
              <a
                href={article.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
              >
                <ExternalLink size={14} /> Bài gốc
              </a>
            )}
          </div>
        </div>

        <div>
          <div className="toolbar-group">
            <span className="pill pill-blue">{article.sourceName}</span>
            <span className="pill pill-soft">{article.badgeLabel}</span>
            <span className="pill pill-teal">{article.category}</span>
          </div>
          <h2 style={{ marginTop: 8 }}>{article.titleEn}</h2>
          <p className="muted-text">{article.titleVi}</p>
        </div>

        <div className="stack-md">
          {article.paragraphs.map((p, idx) => (
            <div key={idx} className="bilingual-pair-card">
              <div className="toolbar-row">
                <span className="small-text muted-text">Đoạn {idx + 1}</span>
                <button
                  className="icon-btn"
                  title="Nghe đoạn này"
                  onClick={() =>
                    speakText(p.en, {
                      lang: state.settings.ttsLang,
                      rate: state.settings.ttsRate,
                    })
                  }
                >
                  <Volume2 size={15} />
                </button>
              </div>
              <p className="bilingual-en">{p.en}</p>
              {!hideViInArticle && <p className="bilingual-vi">{p.vi}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==================== HOME OVERVIEW ("Đọc & dịch." layout matching reference) ====================
  const totalParagraphs = state.translationParagraphs.length;
  const completedCount = state.completedTranslationIds.filter((id) =>
    state.translationParagraphs.some((p) => p.id === id)
  ).length;
  const progressPct = totalParagraphs ? Math.round((completedCount / totalParagraphs) * 100) : 0;

  return (
    <div className="stack-lg">
      {/* Banner Header */}
      <section className="translation-hero-banner">
        <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <div className="stack-sm">
            <div className="toolbar-group">
              <BookOpen size={20} />
              <h2 style={{ fontSize: '1.45rem' }}>Đọc &amp; dịch.</h2>
              <span className="pill">
                {allSentences.length} câu • {totalParagraphs + state.bilingualArticles.length} bài
              </span>
            </div>
            <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
              <span className="pill pill-soft">
                <Newspaper size={13} /> Đọc bài song ngữ
              </span>
              <span className="pill pill-soft">
                <Globe size={13} /> Dịch hai chiều Anh–Việt
              </span>
              <span className="pill pill-soft">
                <CheckCircle2 size={13} /> Chấm từng bản dịch
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openReviewSchedule({ tab: 'overall', pillar: 'translation' })}
          >
            <CalendarClock size={14} /> Sắp xếp lịch
          </button>
        </div>
      </section>

      {/* Row 1: Dịch từng câu + Dịch đoạn văn */}
      <section className="grid-2">
        {/* Card Trái: Dịch từng câu */}
        <div className="card stack-md">
          <div className="card-header">
            <div>
              <h3>Dịch từng câu.</h3>
              <p className="small-text muted-text">
                Mỗi lần một câu tiếng Việt, dịch sang tiếng Anh, chấm ngay.
              </p>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowLevelFilter((v) => !v)}
            >
              <SlidersHorizontal size={14} /> Chủ đề &amp; trình độ
            </button>
          </div>

          {showLevelFilter && (
            <div className="toolbar-row context-banner">
              <div className="segmented">
                {(['all', 'A2', 'B1', 'B2', 'C1'] as const).map((lv) => (
                  <button
                    key={lv}
                    className={levelFilter === lv ? 'active' : ''}
                    onClick={() => setLevelFilter(lv)}
                  >
                    {lv === 'all' ? 'Mọi trình độ' : lv}
                  </button>
                ))}
              </div>
              <div className="segmented">
                <button
                  className={direction === 'vi-en' ? 'active' : ''}
                  onClick={() => setDirection('vi-en')}
                >
                  Việt → Anh
                </button>
                <button
                  className={direction === 'en-vi' ? 'active' : ''}
                  onClick={() => setDirection('en-vi')}
                >
                  Anh → Việt
                </button>
              </div>
            </div>
          )}

          <div>
            <strong style={{ fontSize: '1.55rem' }}>{filteredSentences.length}</strong>{' '}
            <span className="muted-text small-text">
              câu {levelFilter === 'all' ? 'mọi trình độ' : `trình độ ${levelFilter}`} •{' '}
              {sentenceTopicGroups.length} chủ đề
            </span>
          </div>

          <div className="trans-topic-grid">
            {sentenceTopicGroups.slice(0, 6).map((g) => (
              <button
                key={g.name}
                className="trans-topic-tile"
                onClick={() => openSentenceSession(g.name)}
              >
                <FileText size={16} className="muted-text" />
                <div>
                  <strong>{g.name}</strong>
                  <span>{g.count} câu</span>
                </div>
              </button>
            ))}
          </div>

          <div className="form-actions">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => openSentenceSession('random')}
            >
              <Shuffle size={14} /> Dịch ngẫu nhiên <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Card Phải: Dịch đoạn văn */}
        <div className="card stack-md">
          <div className="card-header">
            <div>
              <h3>Dịch đoạn văn.</h3>
              <p className="small-text muted-text">
                Cả một bài đọc, dịch trọn đoạn, AI chấm theo tiêu chí.
              </p>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAllParagraphs((v) => !v)}
            >
              {showAllParagraphs ? 'Ẩn danh sách' : 'Tất cả bài'}
            </button>
          </div>

          {showAllParagraphs ? (
            <div className="stack-sm">
              {state.translationParagraphs.map((p) => {
                const done = state.completedTranslationIds.includes(p.id);
                return (
                  <div key={p.id} className="deliberate-row-btn" onClick={() => openParagraphSession(p.id)}>
                    <div className="deliberate-row-main">
                      <strong>{p.titleEn}</strong>
                      <span className="small-text muted-text">
                        {p.titleVi} • {p.topicName} • {p.wordCount} từ
                      </span>
                    </div>
                    <span className={`pill ${done ? 'pill-teal' : 'pill-soft'}`}>
                      {done ? 'Đã dịch' : p.level}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            featuredParagraph && (
              <div className="featured-para-box">
                <div className="toolbar-group">
                  <span className="pill pill-teal">Bài mới cho bạn</span>
                  <span className="pill pill-soft">{featuredParagraph.wordCount} từ</span>
                </div>
                <div>
                  <strong style={{ fontSize: '1.12rem' }}>{featuredParagraph.titleEn}</strong>
                  <div className="small-text muted-text">{featuredParagraph.titleVi}</div>
                </div>
                <p className="small-text muted-text" style={{ fontFamily: 'var(--font-serif)' }}>
                  {featuredParagraph.enText.slice(0, 140)}...
                </p>

                <div className="toolbar-row">
                  <span className="small-text muted-text">
                    {featuredParagraph.topicName} • đã dịch {completedCount}/{totalParagraphs} bài (
                    {progressPct}%)
                  </span>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => openParagraphSession(featuredParagraph.id)}
                  >
                    Dịch bài này
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </section>

      {/* Row 2: Đọc & dịch báo song ngữ */}
      <section className="card stack-md">
        <div className="card-header">
          <div>
            <h3>Đọc &amp; dịch báo song ngữ.</h3>
            <p className="small-text muted-text">
              Đọc song song Anh–Việt từng đoạn hoặc tự dán bài báo mới để luyện dịch
            </p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              setActiveCreator((c) => (c === 'paste-article' ? 'none' : 'paste-article'))
            }
          >
            <Link2 size={14} /> Dán link bài báo
          </button>
        </div>

        {activeCreator === 'paste-article' && (
          <form onSubmit={handleSavePasteArticle} className="form-panel context-banner">
            <div className="grid-3">
              <label className="field">
                <span>Nguồn báo (vd: BBC, Guardian)</span>
                <input value={artSource} onChange={(e) => setArtSource(e.target.value)} />
              </label>
              <label className="field">
                <span>Chuyên mục</span>
                <input value={artCategory} onChange={(e) => setArtCategory(e.target.value)} />
              </label>
              <label className="field">
                <span>Link bài báo (tùy chọn)</span>
                <input
                  placeholder="https://..."
                  value={artUrl}
                  onChange={(e) => setArtUrl(e.target.value)}
                />
              </label>
            </div>
            <div className="grid-2">
              <label className="field">
                <span>Tiêu đề tiếng Anh *</span>
                <input
                  required
                  value={artTitleEn}
                  onChange={(e) => setArtTitleEn(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Tiêu đề tiếng Việt</span>
                <input value={artTitleVi} onChange={(e) => setArtTitleVi(e.target.value)} />
              </label>
            </div>
            <div className="grid-2">
              <label className="field">
                <span>Các đoạn tiếng Anh (mỗi đoạn 1 dòng) *</span>
                <textarea
                  rows={4}
                  required
                  value={artEnBody}
                  onChange={(e) => setArtEnBody(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Bản dịch tiếng Việt tương ứng (tùy chọn)</span>
                <textarea
                  rows={4}
                  value={artViBody}
                  onChange={(e) => setArtViBody(e.target.value)}
                />
              </label>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActiveCreator('none')}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={14} /> Lưu bài báo song ngữ
              </button>
            </div>
          </form>
        )}

        <div className="grid-3">
          {state.bilingualArticles.slice(0, 6).map((art) => (
            <button
              key={art.id}
              className="bilingual-article-card"
              onClick={() => openArticleSession(art.id)}
            >
              <div className="toolbar-row">
                <strong className="small-text">{art.sourceName}</strong>
                <span className="pill pill-soft">{art.badgeLabel}</span>
              </div>
              <div className="article-card-title">{art.titleEn}</div>
              <div className="small-text muted-text">{art.titleVi}</div>
              <div className="toolbar-row" style={{ marginTop: 'auto' }}>
                <span className="pill pill-teal">{art.category}</span>
                <ArrowRight size={14} className="muted-text" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Row 3: Bài học của tôi */}
      <section className="card stack-md">
        <div className="card-header">
          <div>
            <h3>Bài học của tôi.</h3>
            <p className="small-text muted-text">Bài luyện dịch đã tạo</p>
          </div>
          <span className="pill">{totalCustomCreated} bài đã tạo</span>
        </div>

        <div className="grid-2">
          <button
            className="deliberate-row-btn"
            onClick={() => setActiveCreator((c) => (c === 'ai' ? 'none' : 'ai'))}
          >
            <Sparkles size={17} />
            <div className="deliberate-row-main">
              <strong>Tạo bài bằng AI</strong>
              <span className="small-text muted-text">Tự sinh đoạn văn luyện dịch theo chủ đề</span>
            </div>
            <ArrowRight size={15} />
          </button>

          <button
            className="deliberate-row-btn"
            onClick={() => setActiveCreator((c) => (c === 'paste-text' ? 'none' : 'paste-text'))}
          >
            <ClipboardPaste size={17} />
            <div className="deliberate-row-main">
              <strong>Dán văn bản</strong>
              <span className="small-text muted-text">Dán đoạn văn tiếng Anh để tự dịch &amp; lưu lại</span>
            </div>
            <ArrowRight size={15} />
          </button>
        </div>

        {activeCreator === 'ai' && (
          <form onSubmit={handleGenerateAiParagraph} className="form-panel context-banner">
            <div className="grid-2">
              <label className="field">
                <span>Chủ đề muốn AI tạo bài</span>
                <input value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} />
              </label>
              <label className="field">
                <span>Trình độ</span>
                <select
                  value={aiLevel}
                  onChange={(e) => setAiLevel(e.target.value as 'A2' | 'B1' | 'B2' | 'C1')}
                >
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                </select>
              </label>
            </div>
            {aiError && <div className="feedback-box is-warning">{aiError}</div>}
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActiveCreator('none')}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={aiLoading}>
                <Sparkles size={14} /> {aiLoading ? 'Đang tạo bài...' : 'Tạo bài ngay'}
              </button>
            </div>
          </form>
        )}

        {activeCreator === 'paste-text' && (
          <form onSubmit={handleSavePasteParagraph} className="form-panel context-banner">
            <div className="grid-3">
              <label className="field">
                <span>Tiêu đề (EN) *</span>
                <input
                  required
                  value={pasteTitleEn}
                  onChange={(e) => setPasteTitleEn(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Tiêu đề (VI)</span>
                <input value={pasteTitleVi} onChange={(e) => setPasteTitleVi(e.target.value)} />
              </label>
              <label className="field">
                <span>Chủ đề &amp; Trình độ</span>
                <div className="inline-input-row">
                  <input value={pasteTopic} onChange={(e) => setPasteTopic(e.target.value)} />
                  <select
                    style={{ width: 80 }}
                    value={pasteLevel}
                    onChange={(e) => setPasteLevel(e.target.value as 'A2' | 'B1' | 'B2' | 'C1')}
                  >
                    <option value="A2">A2</option>
                    <option value="B1">B1</option>
                    <option value="B2">B2</option>
                    <option value="C1">C1</option>
                  </select>
                </div>
              </label>
            </div>
            <div className="grid-2">
              <label className="field">
                <span>Đoạn văn tiếng Anh *</span>
                <textarea
                  rows={4}
                  required
                  value={pasteEnText}
                  onChange={(e) => setPasteEnText(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Bản dịch mẫu tiếng Việt (tùy chọn)</span>
                <textarea
                  rows={4}
                  value={pasteViSample}
                  onChange={(e) => setPasteViSample(e.target.value)}
                />
              </label>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActiveCreator('none')}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={14} /> Lưu bài luyện dịch
              </button>
            </div>
          </form>
        )}

        {totalCustomCreated === 0 ? (
          <div className="context-banner small-text muted-text">
            Chưa có bài nào tự tạo. Bạn có thể bấm &ldquo;Tạo bài bằng AI&rdquo;, &ldquo;Dán văn
            bản&rdquo; hoặc &ldquo;Dán link bài báo&rdquo;.
          </div>
        ) : (
          <div className="stack-sm">
            {customParagraphs.map((p) => (
              <div key={p.id} className="toolbar-row context-banner">
                <div
                  style={{ flex: 1, cursor: 'pointer' }}
                  onClick={() => openParagraphSession(p.id)}
                >
                  <strong>{p.titleEn}</strong>{' '}
                  <span className="pill pill-soft">
                    Đoạn văn • {p.level}
                  </span>
                  <div className="small-text muted-text">{p.titleVi}</div>
                </div>
                <div className="toolbar-group">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => openParagraphSession(p.id)}
                  >
                    Dịch bài
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => deleteCustomTranslationParagraph(p.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
            {customArticles.map((a) => (
              <div key={a.id} className="toolbar-row context-banner">
                <div
                  style={{ flex: 1, cursor: 'pointer' }}
                  onClick={() => openArticleSession(a.id)}
                >
                  <strong>{a.titleEn}</strong>{' '}
                  <span className="pill pill-teal">Bài báo song ngữ</span>
                  <div className="small-text muted-text">{a.titleVi}</div>
                </div>
                <div className="toolbar-group">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => openArticleSession(a.id)}
                  >
                    Đọc &amp; dịch
                  </button>
                  <button
                    className="icon-btn danger"
                    onClick={() => deleteBilingualArticle(a.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
