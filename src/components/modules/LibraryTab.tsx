import React, { useMemo, useState } from 'react';
import {
  BookPlus,
  Check,
  FileSpreadsheet,
  FolderPlus,
  ListFilter,
  Plus,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isCardDue, isCardMastered } from '../../lib/srs';
import { speakText } from '../../lib/speech';
import { PartOfSpeech } from '../../types';

export const LibraryTab: React.FC = () => {
  const {
    state,
    selectedCourseId,
    setSelectedCourseId,
    selectedTopicId,
    setSelectedTopicId,
    addCourse,
    addTopic,
    deleteTopic,
    addCard,
    deleteCard,
    openTopicReview,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');

  // Create Course form
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');

  // Create Topic form
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [topicTitle, setTopicTitle] = useState('');
  const [topicDesc, setTopicDesc] = useState('');
  const [topicCourseId, setTopicCourseId] = useState(
    selectedCourseId !== 'all' ? selectedCourseId : state.courses[0]?.id ?? 'course-english'
  );

  // Add single Card form
  const [showCardForm, setShowCardForm] = useState(false);
  const [word, setWord] = useState('');
  const [phonetic, setPhonetic] = useState('');
  const [pos, setPos] = useState<PartOfSpeech>('noun');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [exampleTranslation, setExampleTranslation] = useState('');
  const [collocationsText, setCollocationsText] = useState('');

  // Bulk import form
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkNotice, setBulkNotice] = useState('');

  const scopedTopics = useMemo(
    () =>
      selectedCourseId === 'all'
        ? state.topics
        : state.topics.filter((t) => t.courseId === selectedCourseId),
    [state.topics, selectedCourseId]
  );

  const filteredCards = useMemo(() => {
    const topicIds = new Set(scopedTopics.map((t) => t.id));
    return state.cards.filter((c) => {
      if (!topicIds.has(c.topicId)) return false;
      const matchTopic = selectedTopicId === 'all' || c.topicId === selectedTopicId;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q || c.word.toLowerCase().includes(q) || c.meaning.toLowerCase().includes(q);
      return matchTopic && matchSearch;
    });
  }, [state.cards, scopedTopics, selectedTopicId, searchQuery]);

  const currentTopic = state.topics.find((t) => t.id === selectedTopicId);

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

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim()) return;
    const created = addTopic({
      title: topicTitle,
      description: topicDesc,
      courseId: topicCourseId,
    });
    setSelectedTopicId(created.id);
    setTopicTitle('');
    setTopicDesc('');
    setShowTopicForm(false);
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTopic =
      selectedTopicId !== 'all' ? selectedTopicId : scopedTopics[0]?.id ?? state.topics[0]?.id;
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

  const handleBulkImport = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTopic =
      selectedTopicId !== 'all' ? selectedTopicId : scopedTopics[0]?.id ?? state.topics[0]?.id;
    if (!targetTopic || !bulkText.trim()) return;

    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let added = 0;
    for (const line of lines) {
      const parts = line.includes('|')
        ? line.split('|').map((p) => p.trim())
        : line.split('\t').map((p) => p.trim());
      if (parts.length >= 2 && parts[0] && parts[1]) {
        addCard({
          topicId: targetTopic,
          word: parts[0],
          meaning: parts[1],
          example: parts[2] ?? '',
          phonetic: parts[3] ?? '',
        });
        added += 1;
      }
    }
    setBulkNotice(`Đã nhập thành công ${added} thẻ mới.`);
    setBulkText('');
    setShowBulkForm(false);
  };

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

      {/* Toolbar for Topics & Cards */}
      <div className="toolbar-row">
        <div className="toolbar-group">
          <div className="select-wrap">
            <ListFilter size={15} />
            <select
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
            >
              <option value="all">Tất cả chủ đề ({filteredCards.length} thẻ)</option>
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

          <div className="search-box">
            <Search size={15} />
            <input
              placeholder="Tìm từ hoặc nghĩa..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="toolbar-group">
          <button className="btn btn-secondary btn-sm" onClick={() => setShowTopicForm((v) => !v)}>
            <FolderPlus size={15} /> Tạo Chủ đề
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowBulkForm((v) => !v)}
            disabled={scopedTopics.length === 0}
          >
            <FileSpreadsheet size={15} /> Nhập nhiều thẻ
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowCardForm((v) => !v)}
            disabled={scopedTopics.length === 0}
          >
            <Plus size={15} /> Thêm thẻ
          </button>
        </div>
      </div>

      {bulkNotice && <div className="feedback-box is-success">{bulkNotice}</div>}

      {showTopicForm && (
        <form className="card form-panel" onSubmit={handleCreateTopic}>
          <h3>Tạo chủ đề mới</h3>
          <div className="grid-3">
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
          <div className="form-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowTopicForm(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={15} /> Lưu chủ đề
            </button>
          </div>
        </form>
      )}

      {showCardForm && (
        <form className="card form-panel" onSubmit={handleCreateCard}>
          <h3>
            Thêm thẻ vào:{' '}
            <span className="highlight-text">
              {currentTopic ? currentTopic.title : scopedTopics[0]?.title}
            </span>
          </h3>
          <div className="grid-3">
            <label className="field">
              <span>Từ / Cụm từ *</span>
              <input
                required
                placeholder="vd: articulate"
                value={word}
                onChange={(e) => setWord(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Phiên âm</span>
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
              <span>Nghĩa *</span>
              <input
                required
                placeholder="vd: diễn đạt rõ ràng, mạch lạc"
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Cụm từ đi kèm (cách bởi dấu phẩy)</span>
              <input
                placeholder="vd: articulate clearly, articulate a vision"
                value={collocationsText}
                onChange={(e) => setCollocationsText(e.target.value)}
              />
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span>Câu ví dụ</span>
              <input
                placeholder="She can articulate complex ideas in simple terms."
                value={example}
                onChange={(e) => setExample(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Nghĩa câu ví dụ</span>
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
              <Check size={15} /> Lưu thẻ
            </button>
          </div>
        </form>
      )}

      {showBulkForm && (
        <form className="card form-panel" onSubmit={handleBulkImport}>
          <h3>
            Nhập nhiều thẻ vào:{' '}
            <span className="highlight-text">
              {currentTopic ? currentTopic.title : scopedTopics[0]?.title}
            </span>
          </h3>
          <p className="small-text muted-text">
            Mỗi dòng một thẻ theo mẫu: <code>từ | nghĩa | câu ví dụ (tùy chọn)</code>
          </p>
          <textarea
            rows={6}
            placeholder={'streamline | tinh giản quy trình | We streamline our workflow.\nbottleneck | điểm nghẽn | Fix the bottleneck.'}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
          />
          <div className="form-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowBulkForm(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={15} /> Nhập danh sách thẻ
            </button>
          </div>
        </form>
      )}

      {currentTopic && (
        <div className="toolbar-row card">
          <div>
            <strong>{currentTopic.title}</strong>
            <div className="small-text muted-text">{currentTopic.description}</div>
          </div>
          <div className="toolbar-group">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => openTopicReview(currentTopic.id)}
            >
              Ôn chủ đề này
            </button>
            <button
              className="btn btn-danger-ghost btn-sm"
              onClick={() => {
                if (window.confirm(`Xóa chủ đề "${currentTopic.title}" và toàn bộ thẻ bên trong?`)) {
                  deleteTopic(currentTopic.id);
                  setSelectedTopicId('all');
                }
              }}
            >
              <Trash2 size={15} /> Xóa chủ đề
            </button>
          </div>
        </div>
      )}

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
                    title="Xóa thẻ"
                    onClick={() => deleteCard(c.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="vocab-meaning">{c.meaning}</div>
              {c.example && <div className="muted-text small-text">“{c.example}”</div>}
              <div className="vocab-item-footer">
                <span className="pill pill-soft">{topic?.title ?? 'Chủ đề'}</span>
                <span className={`pill ${mastered ? 'pill-teal' : due ? 'pill-amber' : ''}`}>
                  {mastered ? 'Đã thuộc' : due ? 'Đến hạn ôn' : `Ôn sau ${c.interval} ngày`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
