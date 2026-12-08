import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  FolderPlus,
  Layers,
  ListFilter,
  Plus,
  RotateCw,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIntervalLabel, getDueCards, isCardDue, isCardMastered } from '../../lib/srs';
import { speakText } from '../../lib/speech';
import { PartOfSpeech, SrsQuality } from '../../types';

export const TopicsFlashcardTab: React.FC = () => {
  const {
    state,
    selectedTopicId,
    setSelectedTopicId,
    addTopic,
    deleteTopic,
    addCard,
    deleteCard,
    reviewCard,
  } = useApp();

  const [viewMode, setViewMode] = useState<'study' | 'list'>('study');
  const [studyScope, setStudyScope] = useState<'due' | 'all'>('due');
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardCursor, setCardCursor] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [cardShownAt, setCardShownAt] = useState(() => Date.now());

  // Create Topic modal/inline state
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicDesc, setNewTopicDesc] = useState('');

  // Create Card inline state
  const [showCardForm, setShowCardForm] = useState(false);
  const [word, setWord] = useState('');
  const [phonetic, setPhonetic] = useState('');
  const [pos, setPos] = useState<PartOfSpeech>('noun');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [exampleTranslation, setExampleTranslation] = useState('');
  const [collocationsText, setCollocationsText] = useState('');

  const filteredCards = useMemo(() => {
    return state.cards.filter((c) => {
      const matchTopic = selectedTopicId === 'all' || c.topicId === selectedTopicId;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q || c.word.toLowerCase().includes(q) || c.meaning.toLowerCase().includes(q);
      return matchTopic && matchSearch;
    });
  }, [state.cards, selectedTopicId, searchQuery]);

  const studyQueue = useMemo(() => {
    const scopeId = selectedTopicId === 'all' ? undefined : selectedTopicId;
    if (studyScope === 'due') {
      return getDueCards(state.cards, scopeId);
    }
    return state.cards.filter((c) => !scopeId || c.topicId === scopeId);
  }, [state.cards, selectedTopicId, studyScope]);

  const currentCard = studyQueue[cardCursor] ?? studyQueue[0] ?? null;

  const currentTopic = state.topics.find((t) => t.id === selectedTopicId);

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    const created = addTopic({ title: newTopicTitle, description: newTopicDesc });
    setSelectedTopicId(created.id);
    setNewTopicTitle('');
    setNewTopicDesc('');
    setShowTopicForm(false);
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTopic =
      selectedTopicId !== 'all' ? selectedTopicId : state.topics[0]?.id;
    if (!targetTopic || !word.trim() || !meaning.trim()) return;

    addCard({
      topicId: targetTopic,
      word,
      phonetic,
      partOfSpeech: pos,
      meaning,
      example,
      exampleTranslation,
      collocations: collocationsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });

    setWord('');
    setPhonetic('');
    setMeaning('');
    setExample('');
    setExampleTranslation('');
    setCollocationsText('');
    setShowCardForm(false);
  };

  const handleRate = (quality: SrsQuality) => {
    if (!currentCard) return;
    const elapsedSec = Math.max(1, Math.round((Date.now() - cardShownAt) / 1000));
    reviewCard(currentCard.id, quality, elapsedSec);
    setCardShownAt(Date.now());
    setIsFlipped(false);
    if (studyScope === 'all') {
      setCardCursor((prev) => (prev + 1 < studyQueue.length ? prev + 1 : 0));
    } else {
      setCardCursor(0);
    }
  };

  return (
    <div className="stack-lg">
      <div className="toolbar-row">
        <div className="toolbar-group">
          <div className="select-wrap">
            <ListFilter size={16} />
            <select
              value={selectedTopicId}
              onChange={(e) => {
                setSelectedTopicId(e.target.value);
                setCardCursor(0);
                setIsFlipped(false);
              }}
            >
              <option value="all">Tất cả chủ đề ({state.cards.length} từ)</option>
              {state.topics.map((t) => {
                const count = state.cards.filter((c) => c.topicId === t.id).length;
                return (
                  <option key={t.id} value={t.id}>
                    {t.title} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="segmented">
            <button
              className={viewMode === 'study' ? 'active' : ''}
              onClick={() => setViewMode('study')}
            >
              <Layers size={15} /> Flashcard SRS
            </button>
            <button
              className={viewMode === 'list' ? 'active' : ''}
              onClick={() => setViewMode('list')}
            >
              Danh sách ({filteredCards.length})
            </button>
          </div>
        </div>

        <div className="toolbar-group">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowTopicForm((v) => !v)}
          >
            <FolderPlus size={15} /> Tạo Topic
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowCardForm((v) => !v)}
            disabled={state.topics.length === 0}
          >
            <Plus size={15} /> Thêm từ mới
          </button>
        </div>
      </div>

      {showTopicForm && (
        <form className="card form-panel" onSubmit={handleCreateTopic}>
          <h3>Tạo chủ đề từ vựng mới</h3>
          <div className="grid-2">
            <label className="field">
              <span>Tên Topic *</span>
              <input
                required
                placeholder="Ví dụ: Business Meetings, IELTS Environment..."
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Mô tả ngắn</span>
              <input
                placeholder="Mục tiêu hoặc ngữ cảnh của chủ đề này"
                value={newTopicDesc}
                onChange={(e) => setNewTopicDesc(e.target.value)}
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowTopicForm(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={15} /> Lưu Topic
            </button>
          </div>
        </form>
      )}

      {showCardForm && (
        <form className="card form-panel" onSubmit={handleCreateCard}>
          <h3>
            Thêm từ vựng vào:{' '}
            <span className="highlight-text">
              {currentTopic ? currentTopic.title : state.topics[0]?.title}
            </span>
          </h3>
          <div className="grid-3">
            <label className="field">
              <span>Từ / Cụm từ tiếng Anh *</span>
              <input
                required
                placeholder="vd: articulate"
                value={word}
                onChange={(e) => setWord(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Phiên âm (IPA)</span>
              <input
                placeholder="vd: /ɑːˈtɪk.jə.lət/"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Loại từ</span>
              <select value={pos} onChange={(e) => setPos(e.target.value as PartOfSpeech)}>
                <option value="noun">noun</option>
                <option value="verb">verb</option>
                <option value="adj">adj</option>
                <option value="adv">adv</option>
                <option value="phrase">phrase</option>
                <option value="idiom">idiom</option>
                <option value="other">other</option>
              </select>
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span>Nghĩa tiếng Việt *</span>
              <input
                required
                placeholder="vd: diễn đạt rõ ràng, mạch lạc"
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Collocations (cách bởi dấu phẩy)</span>
              <input
                placeholder="vd: articulate clearly, articulate a vision"
                value={collocationsText}
                onChange={(e) => setCollocationsText(e.target.value)}
              />
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span>Câu ví dụ (EN)</span>
              <input
                placeholder="She can articulate complex ideas in simple terms."
                value={example}
                onChange={(e) => setExample(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Dịch câu ví dụ (VI)</span>
              <input
                placeholder="Cô ấy có thể diễn đạt ý phức tạp bằng ngôn từ đơn giản."
                value={exampleTranslation}
                onChange={(e) => setExampleTranslation(e.target.value)}
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCardForm(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={15} /> Thêm Flashcard
            </button>
          </div>
        </form>
      )}

      {viewMode === 'study' ? (
        <div className="flashcard-stage">
          <div className="study-scope-bar">
            <div className="segmented">
              <button
                className={studyScope === 'due' ? 'active' : ''}
                onClick={() => {
                  setStudyScope('due');
                  setCardCursor(0);
                  setIsFlipped(false);
                }}
              >
                Đến hạn ôn ({getDueCards(state.cards, selectedTopicId === 'all' ? undefined : selectedTopicId).length})
              </button>
              <button
                className={studyScope === 'all' ? 'active' : ''}
                onClick={() => {
                  setStudyScope('all');
                  setCardCursor(0);
                  setIsFlipped(false);
                }}
              >
                Tất cả thẻ
              </button>
            </div>
            {currentCard && (
              <span className="muted-text small-text">
                Thẻ {Math.min(cardCursor + 1, studyQueue.length)} / {studyQueue.length} • Repetitions:{' '}
                {currentCard.repetitions} • Ease: {currentCard.easeFactor}
              </span>
            )}
          </div>

          {!currentCard ? (
            <div className="empty-box card">
              <Check size={36} className="accent-text-teal" />
              <h3>Bạn đã hoàn thành toàn bộ thẻ đến hạn!</h3>
              <p className="muted-text">
                Thuật toán SM-2 đã lên lịch ôn tiếp cho bạn. Bạn có thể chuyển sang &ldquo;Tất cả thẻ&rdquo; để ôn tự do hoặc qua tab Luyện tập.
              </p>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setStudyScope('all');
                  setCardCursor(0);
                }}
              >
                Ôn tự do tất cả thẻ
              </button>
            </div>
          ) : (
            <div className="flashcard-wrapper">
              <div
                className={`flashcard-box ${isFlipped ? 'is-flipped' : ''}`}
                onClick={() => setIsFlipped((f) => !f)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setIsFlipped((f) => !f);
                  }
                }}
              >
                <div className="flashcard-top-meta">
                  <span className="pill">{currentCard.partOfSpeech}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakText(currentCard.word, {
                        lang: state.settings.ttsLang,
                        rate: state.settings.ttsRate,
                      });
                    }}
                  >
                    <Volume2 size={16} /> Nghe phát âm
                  </button>
                </div>

                <div className="flashcard-word">{currentCard.word}</div>
                {currentCard.phonetic && (
                  <div className="flashcard-phonetic">{currentCard.phonetic}</div>
                )}

                {!isFlipped ? (
                  <div className="flashcard-hint">
                    <Eye size={16} /> Nhấn để lật xem nghĩa, collocations &amp; ví dụ
                  </div>
                ) : (
                  <div className="flashcard-back" onClick={(e) => e.stopPropagation()}>
                    <div className="flashcard-meaning">{currentCard.meaning}</div>

                    {currentCard.collocations.length > 0 && (
                      <div className="collocation-row">
                        {currentCard.collocations.map((col) => (
                          <span key={col} className="pill pill-soft">
                            {col}
                          </span>
                        ))}
                      </div>
                    )}

                    {currentCard.example && (
                      <div className="example-box">
                        <div className="example-en">
                          <span>“{currentCard.example}”</span>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Nghe câu ví dụ"
                            onClick={() =>
                              speakText(currentCard.example, {
                                lang: state.settings.ttsLang,
                                rate: state.settings.ttsRate,
                              })
                            }
                          >
                            <Volume2 size={15} />
                          </button>
                        </div>
                        {currentCard.exampleTranslation && (
                          <div className="muted-text small-text">{currentCard.exampleTranslation}</div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {isFlipped ? (
                <div className="srs-rating-grid">
                  <button className="srs-btn srs-again" onClick={() => handleRate(1)}>
                    <strong>Quên (Again)</strong>
                    <span>{formatIntervalLabel(currentCard, 1)}</span>
                  </button>
                  <button className="srs-btn srs-hard" onClick={() => handleRate(3)}>
                    <strong>Khó (Hard)</strong>
                    <span>{formatIntervalLabel(currentCard, 3)}</span>
                  </button>
                  <button className="srs-btn srs-good" onClick={() => handleRate(4)}>
                    <strong>Nhớ (Good)</strong>
                    <span>{formatIntervalLabel(currentCard, 4)}</span>
                  </button>
                  <button className="srs-btn srs-easy" onClick={() => handleRate(5)}>
                    <strong>Quá dễ (Easy)</strong>
                    <span>{formatIntervalLabel(currentCard, 5)}</span>
                  </button>
                </div>
              ) : (
                <div className="center-row">
                  <button className="btn btn-primary" onClick={() => setIsFlipped(true)}>
                    <RotateCw size={16} /> Lật thẻ (Space)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="stack-md">
          <div className="toolbar-row">
            <div className="search-box">
              <Search size={16} />
              <input
                placeholder="Tìm từ vựng hoặc nghĩa..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            {currentTopic && (
              <button
                className="btn btn-danger-ghost btn-sm"
                onClick={() => {
                  if (window.confirm(`Xóa chủ đề "${currentTopic.title}" và toàn bộ từ vựng trong đó?`)) {
                    deleteTopic(currentTopic.id);
                    setSelectedTopicId('all');
                  }
                }}
              >
                <Trash2 size={15} /> Xóa Topic đang chọn
              </button>
            )}
          </div>

          <div className="vocab-grid">
            {filteredCards.map((c) => {
              const topic = state.topics.find((t) => t.id === c.topicId);
              const due = isCardDue(c);
              const mastered = isCardMastered(c);

              return (
                <div key={c.id} className="card vocab-item">
                  <div className="vocab-item-head">
                    <div>
                      <strong>{c.word}</strong>{' '}
                      <span className="muted-text small-text">{c.phonetic}</span>
                    </div>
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
                        className="icon-btn danger"
                        title="Xóa từ"
                        onClick={() => deleteCard(c.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="vocab-meaning">{c.meaning}</div>
                  {c.example && <div className="muted-text small-text">“{c.example}”</div>}
                  <div className="vocab-item-footer">
                    <span className="pill pill-soft">{topic?.title ?? 'Topic'}</span>
                    <span className={`pill ${mastered ? 'pill-teal' : due ? 'pill-amber' : ''}`}>
                      {mastered ? 'Thành thạo' : due ? 'Đến hạn ôn' : `Ôn sau ${c.interval}d`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
