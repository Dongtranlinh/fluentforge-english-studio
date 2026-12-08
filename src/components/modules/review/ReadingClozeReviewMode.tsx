import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { normalizeEnglishText, speakText } from '../../../lib/speech';
import { VocabCard } from '../../../types';
import { ReadingMode } from '../practice/ReadingMode';

interface ReadingClozeReviewModeProps {
  cards: VocabCard[];
  selectedTopicId: string;
  onOpenFlashcardForCard: (topicId: string) => void;
}

type Segment = { type: 'text'; value: string } | { type: 'blank'; index: number; answer: string };

function parseClozeTemplate(template: string): { segments: Segment[]; answers: string[] } {
  const regex = /\[\[([^\]]+)\]\]/g;
  const segments: Segment[] = [];
  const answers: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: template.slice(lastIndex, match.index) });
    }
    const ans = match[1].trim();
    const idx = answers.length;
    answers.push(ans);
    segments.push({ type: 'blank', index: idx, answer: ans });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < template.length) {
    segments.push({ type: 'text', value: template.slice(lastIndex) });
  }
  return { segments, answers };
}

export const ReadingClozeReviewMode: React.FC<ReadingClozeReviewModeProps> = ({
  cards,
  selectedTopicId,
  onOpenFlashcardForCard,
}) => {
  const {
    state,
    addCustomClozeItem,
    deleteCustomClozeItem,
    reviewCard,
    logPractice,
  } = useApp();

  const items = useMemo(() => {
    const filtered = state.customClozeItems.filter(
      (i) => selectedTopicId === 'all' || i.topicId === selectedTopicId
    );
    return filtered.length > 0 ? filtered : state.customClozeItems;
  }, [state.customClozeItems, selectedTopicId]);

  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? '');
  const [readingTab, setReadingTab] = useState<'cloze' | 'passage-mcq'>('cloze');
  const [showBuilder, setShowBuilder] = useState(false);

  // Practice state
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showMeaningHints, setShowMeaningHints] = useState(false);

  // Builder state
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<'paragraph' | 'dialogue'>('paragraph');
  const [newTemplate, setNewTemplate] = useState('');

  const activeItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;

  const parsed = useMemo(() => {
    if (!activeItem) return { segments: [], answers: [] };
    return parseClozeTemplate(activeItem.templateText);
  }, [activeItem]);

  const autoWrapDeckWords = () => {
    if (!newTemplate.trim()) return;
    const pool = (cards.length > 0 ? cards : state.cards)
      .map((c) => c.word.trim())
      .filter((w) => w.length >= 2)
      .sort((a, b) => b.length - a.length);

    let updated = newTemplate;
    for (const w of pool) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Avoid double wrapping inside [[...]]
      const regex = new RegExp(`(?<!\\[\\[)\\b(${escaped})\\b(?!\\]\\])`, 'gi');
      updated = updated.replace(regex, '[[$1]]');
    }
    setNewTemplate(updated);
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newTemplate.trim()) return;
    const targetTopic =
      selectedTopicId !== 'all'
        ? selectedTopicId
        : cards[0]?.topicId ?? state.topics[0]?.id ?? 'topic-daily-tech';

    const created = addCustomClozeItem({
      topicId: targetTopic,
      title: newTitle,
      kind: newKind,
      templateText: newTemplate,
    });
    setSelectedId(created.id);
    setInputs({});
    setSubmitted(false);
    setShowBuilder(false);
    setNewTitle('');
    setNewTemplate('');
  };

  const handleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem || parsed.answers.length === 0) return;
    setSubmitted(true);

    let correctCount = 0;
    parsed.answers.forEach((ans, idx) => {
      const attempt = inputs[idx] ?? '';
      const ok = normalizeEnglishText(attempt) === normalizeEnglishText(ans);
      if (ok) correctCount += 1;

      const matchedCard = state.cards.find(
        (c) => normalizeEnglishText(c.word) === normalizeEnglishText(ans)
      );
      if (matchedCard) {
        reviewCard(matchedCard.id, ok ? 4 : 1, 15);
      }
      if (!ok) {
        logPractice('reading', 1, matchedCard?.topicId ?? activeItem.topicId, 0, {
          cardId: matchedCard?.id,
          isCorrect: false,
          durationSec: 20,
          mistake: {
            target: ans,
            attempt: attempt.trim() || '(bỏ trống)',
            reason: `Đọc hiểu tự nhớ từ (${activeItem.title})`,
            cardId: matchedCard?.id,
            topicId: matchedCard?.topicId ?? activeItem.topicId,
          },
        });
      }
    });

    const pct = Math.round((correctCount / parsed.answers.length) * 100);
    logPractice('reading', parsed.answers.length, activeItem.topicId, pct, {
      isCorrect: pct >= 70,
      durationSec: parsed.answers.length * 15,
    });
  };

  const resetAttempt = () => {
    setInputs({});
    setSubmitted(false);
  };

  const cleanTextForAudio = activeItem
    ? activeItem.templateText.replace(/\[\[([^\]]+)\]\]/g, '$1')
    : '';

  return (
    <div className="stack-md">
      <div className="toolbar-row">
        <div className="segmented">
          <button
            className={readingTab === 'cloze' ? 'active' : ''}
            onClick={() => setReadingTab('cloze')}
          >
            Tự thiết kế &amp; Nhớ từ điền vào
          </button>
          <button
            className={readingTab === 'passage-mcq' ? 'active' : ''}
            onClick={() => setReadingTab('passage-mcq')}
          >
            Đọc hiểu trắc nghiệm
          </button>
        </div>
      </div>

      {readingTab === 'passage-mcq' ? (
        <ReadingMode topicId={selectedTopicId} />
      ) : (
      <div className="card stack-md">
        <div className="card-header">
          <div>
            <h3>Đọc hiểu: Tự thiết kế &amp; Tự nhớ từ điền vào</h3>
            <p className="muted-text small-text">
              Tự viết đoạn văn hoặc hội thoại với các từ đã học, sau đó tự nhớ từ để điền vào chỗ
              trống
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowBuilder((b) => !b)}>
            <Plus size={15} /> {showBuilder ? 'Đóng khung thiết kế' : 'Tự thiết kế bài mới'}
          </button>
        </div>

        {showBuilder && (
          <form onSubmit={handleSaveCustom} className="form-panel context-banner">
            <div className="grid-2">
              <label className="field">
                <span>Tiêu đề đoạn văn / hội thoại *</span>
                <input
                  required
                  placeholder="vd: Hội thoại phỏng vấn công việc"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Định dạng</span>
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as 'paragraph' | 'dialogue')}
                >
                  <option value="paragraph">Đoạn văn (Paragraph)</option>
                  <option value="dialogue">Hội thoại (Dialogue)</option>
                </select>
              </label>
            </div>

            <div className="stack-sm">
              <div className="toolbar-row">
                <span className="small-text muted-text">
                  Bấm từ bên dưới để chèn <code>[[từ]]</code> hoặc gõ tự do rồi bấm Tự động che:
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={autoWrapDeckWords}
                >
                  <Sparkles size={14} /> Tự động che từ trong bộ thẻ
                </button>
              </div>

              <div className="noted-chips">
                {(cards.length > 0 ? cards : state.cards).slice(0, 12).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="noted-chip"
                    onClick={() =>
                      setNewTemplate((prev) =>
                        prev ? `${prev} [[${c.word}]]` : `[[${c.word}]]`
                      )
                    }
                    title={`Chèn [[${c.word}]] (${c.meaning})`}
                  >
                    + {c.word}
                  </button>
                ))}
              </div>

              <textarea
                rows={5}
                required
                placeholder="Ví dụ: When testing becomes a [[bottleneck]], we should [[streamline]] the process..."
                value={newTemplate}
                onChange={(e) => setNewTemplate(e.target.value)}
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowBuilder(false)}
              >
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={15} /> Lưu bài Đọc hiểu
              </button>
            </div>
          </form>
        )}

        <div className="toolbar-row">
          <div className="select-wrap">
            <select
              value={activeItem?.id ?? ''}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setInputs({});
                setSubmitted(false);
              }}
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  [{it.kind === 'dialogue' ? 'Hội thoại' : 'Đoạn văn'}] {it.title}
                </option>
              ))}
            </select>
          </div>

          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowMeaningHints((v) => !v)}
            >
              <Eye size={14} /> {showMeaningHints ? 'Ẩn gợi ý nghĩa' : 'Gợi ý nghĩa tiếng Việt'}
            </button>
            {activeItem && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  speakText(cleanTextForAudio, {
                    lang: state.settings.ttsLang,
                    rate: state.settings.ttsRate,
                  })
                }
              >
                <Volume2 size={14} /> Nghe cả đoạn
              </button>
            )}
            {activeItem && state.customClozeItems.length > 1 && (
              <button
                type="button"
                className="icon-btn danger"
                title="Xóa bài tự thiết kế này"
                onClick={() => {
                  deleteCustomClozeItem(activeItem.id);
                  setInputs({});
                  setSubmitted(false);
                }}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>

        {activeItem ? (
          <form onSubmit={handleGrade} className="stack-md">
            <div className="cloze-reader-box">
              {parsed.segments.map((seg, i) => {
                if (seg.type === 'text') {
                  return (
                    <span key={i} className="cloze-text-seg">
                      {seg.value}
                    </span>
                  );
                }
                const val = inputs[seg.index] ?? '';
                const isOk =
                  submitted && normalizeEnglishText(val) === normalizeEnglishText(seg.answer);
                const matchedCard = state.cards.find(
                  (c) => normalizeEnglishText(c.word) === normalizeEnglishText(seg.answer)
                );

                return (
                  <span key={i} className="cloze-blank-wrap">
                    <input
                      type="text"
                      className={`cloze-inline-input ${
                        submitted ? (isOk ? 'is-ok' : 'is-bad') : ''
                      }`}
                      style={{ width: `${Math.max(110, seg.answer.length * 11)}px` }}
                      placeholder={
                        showMeaningHints && matchedCard
                          ? matchedCard.meaning.slice(0, 22)
                          : `(${seg.index + 1})`
                      }
                      value={val}
                      disabled={submitted}
                      onChange={(e) =>
                        setInputs((prev) => ({ ...prev, [seg.index]: e.target.value }))
                      }
                    />
                    {submitted && !isOk && (
                      <span className="cloze-correction">→ {seg.answer}</span>
                    )}
                  </span>
                );
              })}
            </div>

            {parsed.answers.length === 0 ? (
              <div className="feedback-box is-warning">
                Bài đọc này chưa có ô trống <code>[[từ]]</code> nào. Hãy tạo bài mới hoặc bọc từ
                cần nhớ bằng <code>[[từ]]</code>.
              </div>
            ) : (
              <div className="toolbar-row">
                {!submitted ? (
                  <button type="submit" className="btn btn-primary">
                    <CheckCircle2 size={16} /> Kiểm tra bài điền ({parsed.answers.length} chỗ trống)
                  </button>
                ) : (
                  <>
                    <div className="toolbar-group">
                      {(() => {
                        const hits = parsed.answers.filter(
                          (a, idx) =>
                            normalizeEnglishText(inputs[idx] ?? '') === normalizeEnglishText(a)
                        ).length;
                        return (
                          <span
                            className={`pill ${
                              hits === parsed.answers.length ? 'pill-teal' : 'pill-amber'
                            }`}
                          >
                            {hits === parsed.answers.length ? (
                              <CheckCircle2 size={14} />
                            ) : (
                              <XCircle size={14} />
                            )}{' '}
                            Đúng {hits}/{parsed.answers.length} từ
                          </span>
                        );
                      })()}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={resetAttempt}
                      >
                        <RotateCcw size={14} /> Làm lại
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onOpenFlashcardForCard(activeItem.topicId)}
                    >
                      <Layers size={14} /> Ôn lại bằng Flashcard
                    </button>
                  </>
                )}
              </div>
            )}
          </form>
        ) : (
          <p className="muted-text">Chưa có bài đọc hiểu nào.</p>
        )}
      </div>
      )}
    </div>
  );
};
