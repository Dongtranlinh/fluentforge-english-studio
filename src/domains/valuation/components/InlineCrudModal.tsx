import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { Save, X } from 'lucide-react';
import { OVERLAY_PRIORITY, useEscapeLayer } from '../../../core/overlayStack';
import {
  MarkdownLatexEditor,
  RefIdsPicker,
} from '../../../engines/knowledge/components/MarkdownLatexEditor';
import {
  KbExerciseType,
  KbMcqOptions,
  KbRefType,
  KbValuationApproach,
} from '../../../engines/knowledge/types';
import { VALUATION_DOMAIN_ID } from '../taxonomySeed';
import { CrudEditorTarget, useValuation } from '../ValuationContext';

export const InlineCrudModal: React.FC<{
  target: CrudEditorTarget;
  onClose: () => void;
}> = ({ target, onClose }) => {
  const {
    topics,
    references,
    saveReference,
    saveLesson,
    saveExercise,
  } = useValuation();

  useEscapeLayer(true, onClose, OVERLAY_PRIORITY.editorModal);

  // Reference state
  const initRef = target.kind === 'reference' ? target.item : undefined;
  const [refCode, setRefCode] = useState(
    initRef?.code ?? (target.kind === 'reference' ? target.presetCode ?? '' : '')
  );
  const [refType, setRefType] = useState<KbRefType>(
    initRef?.refType ??
      (target.kind === 'reference'
        ? target.presetRefType ?? (target.presetGroup === 'foundation' ? 'formula' : 'circular')
        : 'circular')
  );
  const [docNumber, setDocNumber] = useState(initRef?.docNumber ?? '');
  const [symbolNotation, setSymbolNotation] = useState(initRef?.symbolNotation ?? '');
  const [refTitle, setRefTitle] = useState(initRef?.title ?? '');
  const [refSummaryMd, setRefSummaryMd] = useState(initRef?.summaryMd ?? '');
  const [refContentMd, setRefContentMd] = useState(initRef?.contentMd ?? '');
  const [relatedCodes, setRelatedCodes] = useState<string[]>(initRef?.relatedRefCodes ?? []);
  const [tagsRaw, setTagsRaw] = useState(
    (initRef?.tags ?? (target.kind === 'reference' ? target.presetTags ?? [] : [])).join(', ')
  );

  // Lesson & Exercise shared state
  const initLesson = target.kind === 'lesson' ? target.item : undefined;
  const initEx = target.kind === 'exercise' ? target.item : undefined;
  const [topicSlug, setTopicSlug] = useState(
    initLesson?.topicSlug ??
      initEx?.topicSlug ??
      (target.kind !== 'reference' ? target.presetTopicSlug : 'luat-quy-trinh')
  );
  const [approach, setApproach] = useState<KbValuationApproach>(
    initLesson?.approach ??
      initEx?.approach ??
      (target.kind !== 'reference' ? target.presetApproach ?? 'general' : 'general')
  );
  const [methodTag, setMethodTag] = useState(initLesson?.methodTag ?? initEx?.methodTag ?? '');
  const [refIds, setRefIds] = useState<string[]>(initLesson?.refIds ?? initEx?.refIds ?? []);

  // Lesson fields
  const [lessonTitle, setLessonTitle] = useState(initLesson?.title ?? '');
  const [lessonSummary, setLessonSummary] = useState(initLesson?.summaryMd ?? '');
  const [lessonContent, setLessonContent] = useState(initLesson?.contentMd ?? '');

  // Exercise fields
  const [exType, setExType] = useState<KbExerciseType>(initEx?.type ?? 'mcq');
  const [sourceLabel, setSourceLabel] = useState(initEx?.sourceLabel ?? '');
  const [questionMd, setQuestionMd] = useState(initEx?.questionMd ?? '');
  const [options, setOptions] = useState<KbMcqOptions>(
    initEx?.options && Object.keys(initEx.options).length > 0
      ? initEx.options
      : { A: '', B: '', C: '', D: '' }
  );
  const [correctAnswer, setCorrectAnswer] = useState(initEx?.correctAnswer || 'A');
  const [solutionMd, setSolutionMd] = useState(initEx?.solutionMd ?? '');
  const [error, setError] = useState('');

  const contentTopics = topics.filter(
    (t) => t.templateKind !== 'reference-only' && t.templateKind !== 'exam-hub'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (target.kind === 'reference') {
        const cleanCode = refCode.trim().toLowerCase().replace(/\s+/g, '-');
        if (!cleanCode || !refTitle.trim()) {
          setError('Vui lòng nhập Mã tra cứu (code) và Tiêu đề.');
          return;
        }
        await saveReference({
          id: initRef?.id,
          code: cleanCode,
          refType,
          docNumber: docNumber.trim(),
          effectiveStatus: initRef?.effectiveStatus ?? 'active',
          symbolNotation: symbolNotation.trim(),
          title: refTitle.trim(),
          summaryMd: refSummaryMd.trim(),
          contentMd: refContentMd.trim(),
          relatedRefCodes: relatedCodes,
          tags: tagsRaw
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          sortOrder: initRef?.sortOrder ?? references.length + 1,
        });
      } else if (target.kind === 'lesson') {
        if (!lessonTitle.trim() || !lessonContent.trim()) {
          setError('Vui lòng nhập Tiêu đề và Nội dung bài lý thuyết.');
          return;
        }
        await saveLesson({
          id: initLesson?.id,
          topicSlug,
          approach,
          methodTag: methodTag.trim(),
          title: lessonTitle.trim(),
          summaryMd: lessonSummary.trim(),
          contentMd: lessonContent.trim(),
          refIds,
          sortOrder: initLesson?.sortOrder ?? Date.now(),
        });
      } else {
        if (!questionMd.trim()) {
          setError('Vui lòng nhập Nội dung đề bài.');
          return;
        }
        await saveExercise({
          id: initEx?.id,
          topicSlug,
          type: exType,
          approach,
          methodTag: methodTag.trim(),
          difficulty: initEx?.difficulty ?? 2,
          sourceLabel: sourceLabel.trim(),
          questionMd: questionMd.trim(),
          options: exType === 'mcq' ? options : {},
          correctAnswer: exType === 'mcq' ? correctAnswer : '',
          solutionMd: solutionMd.trim(),
          refIds,
          interactivePayload: initEx?.interactivePayload ?? null,
          sortOrder: initEx?.sortOrder ?? Date.now(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu dữ liệu.');
    }
  };

  if (typeof document === 'undefined') return null;

  return ReactDOM.createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card card stack-md"
        style={{ maxWidth: '880px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header">
          <h3>
            {target.kind === 'reference'
              ? initRef
                ? 'Sửa Thẻ Tra Cứu (Luật / Nguyên lý / Công thức)'
                : '+ Thêm Thẻ Tra Cứu Mới'
              : target.kind === 'lesson'
                ? initLesson
                  ? 'Sửa Bài Học Lý Thuyết'
                  : '+ Thêm Bài Học Lý Thuyết'
                : initEx
                  ? 'Sửa Bài Tập'
                  : '+ Thêm Bài Tập Mới'}
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        {error && <div className="pill pill-rose">{error}</div>}

        <form onSubmit={handleSubmit} className="stack-md">
          {target.kind === 'reference' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem' }}>
                <label className="field">
                  <span className="small-text muted-text">Mã định danh (ref_id) *</span>
                  <input
                    required
                    value={refCode}
                    onChange={(e) => setRefCode(e.target.value)}
                    placeholder="VD: tt32-chi-phi, ct-wacc"
                  />
                </label>
                <label className="field">
                  <span className="small-text muted-text">Phân loại</span>
                  <select
                    value={refType}
                    onChange={(e) => setRefType(e.target.value as KbRefType)}
                  >
                    <option value="law">Luật Giá</option>
                    <option value="decree">Nghị định</option>
                    <option value="circular">Thông tư BTC</option>
                    <option value="standard">Chuẩn mực TĐGVN</option>
                    <option value="principle">Nguyên lý nền tảng</option>
                    <option value="formula">Công thức tài chính</option>
                    <option value="symbol">Ký hiệu chuẩn</option>
                  </select>
                </label>
                <label className="field">
                  <span className="small-text muted-text">Số hiệu văn bản / Nguồn</span>
                  <input
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    placeholder="VD: 32/2024/TT-BTC"
                  />
                </label>
                <label className="field">
                  <span className="small-text muted-text">Ký hiệu (nếu có)</span>
                  <input
                    value={symbolNotation}
                    onChange={(e) => setSymbolNotation(e.target.value)}
                    placeholder="VD: PV, PMT, IO, VO, Re"
                  />
                </label>
              </div>

              <label className="field">
                <span className="small-text muted-text">Tiêu đề điều khoản / nguyên lý / công thức *</span>
                <input
                  required
                  value={refTitle}
                  onChange={(e) => setRefTitle(e.target.value)}
                  placeholder="Nhập tiêu đề rõ ràng..."
                />
              </label>

              <MarkdownLatexEditor
                label="Trích yếu ngắn / Công thức đóng khung (hiện ngay đầu bảng & Quick Drawer)"
                value={refSummaryMd}
                onChange={setRefSummaryMd}
                domainId={VALUATION_DOMAIN_ID}
                rows={3}
              />

              <MarkdownLatexEditor
                label="Nội dung chi tiết (Điều kiện áp dụng, giải thích biến số, bẫy đề thi...)"
                value={refContentMd}
                onChange={setRefContentMd}
                domainId={VALUATION_DOMAIN_ID}
                rows={7}
              />

              <RefIdsPicker
                selectedCodes={relatedCodes}
                onChange={setRelatedCodes}
                availableReferences={references}
              />

              <label className="field">
                <span className="small-text muted-text">Từ khóa (cách nhau bằng dấu phẩy)</span>
                <input
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="chi-phi, hao-mon, bds"
                />
              </label>
            </>
          )}

          {target.kind !== 'reference' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem' }}>
              <label className="field">
                <span className="small-text muted-text">Danh mục Cấp 3</span>
                <select value={topicSlug} onChange={(e) => setTopicSlug(e.target.value)}>
                  {contentTopics.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="small-text muted-text">Cách tiếp cận</span>
                <select
                  value={approach}
                  onChange={(e) => setApproach(e.target.value as KbValuationApproach)}
                >
                  <option value="general">Tổng quan / Chung</option>
                  <option value="market">Cách tiếp cận Thị trường</option>
                  <option value="cost">Cách tiếp cận Chi phí</option>
                  <option value="income">Cách tiếp cận Thu nhập</option>
                </select>
              </label>
              <label className="field">
                <span className="small-text muted-text">Phương pháp (lọc bài tập)</span>
                <input
                  value={methodTag}
                  onChange={(e) => setMethodTag(e.target.value)}
                  placeholder="VD: so-sanh, dcf, hao-mon, tong-hop"
                />
              </label>
            </div>
          )}

          {target.kind === 'lesson' && (
            <>
              <label className="field">
                <span className="small-text muted-text">Tiêu đề bài học lý thuyết *</span>
                <input
                  required
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Nhập tiêu đề bài lý thuyết..."
                />
              </label>
              <label className="field">
                <span className="small-text muted-text">Mô tả tóm tắt 1 dòng</span>
                <input
                  value={lessonSummary}
                  onChange={(e) => setLessonSummary(e.target.value)}
                  placeholder="Tóm tắt trọng tâm bài học..."
                />
              </label>
              <MarkdownLatexEditor
                label="Nội dung Lý thuyết (Markdown + Bảng + LaTeX + Dán ảnh Ctrl+V; gõ [[ma-ref]] để chèn chip tra cứu)"
                value={lessonContent}
                onChange={setLessonContent}
                domainId={VALUATION_DOMAIN_ID}
                rows={9}
              />
              <RefIdsPicker
                selectedCodes={refIds}
                onChange={setRefIds}
                availableReferences={references}
              />
            </>
          )}

          {target.kind === 'exercise' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <label className="field">
                  <span className="small-text muted-text">Dạng bài tập</span>
                  <select
                    value={exType}
                    onChange={(e) => setExType(e.target.value as KbExerciseType)}
                  >
                    <option value="mcq">Trắc nghiệm (MCQ - Chấm tự động)</option>
                    <option value="essay">Tự luận (Ẩn/hiện lời giải đối chiếu)</option>
                  </select>
                </label>
                <label className="field">
                  <span className="small-text muted-text">Nguồn đề / Ghi chú năm thi</span>
                  <input
                    value={sourceLabel}
                    onChange={(e) => setSourceLabel(e.target.value)}
                    placeholder="VD: Đề thi Thẻ TĐGV Kỳ XV"
                  />
                </label>
              </div>

              <MarkdownLatexEditor
                label="Đề bài (Hỗ trợ bảng Markdown, công thức LaTeX & Ctrl+V dán ảnh sơ đồ dòng tiền) *"
                value={questionMd}
                onChange={setQuestionMd}
                domainId={VALUATION_DOMAIN_ID}
                rows={6}
              />

              {exType === 'mcq' && (
                <div className="stack-xs" style={{ padding: '0.75rem', borderRadius: '10px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
                  <div className="toolbar-row">
                    <strong className="small-text">Các phương án lựa chọn (hỗ trợ cả LaTeX $...$)</strong>
                    <label className="toolbar-group" style={{ gap: '0.4rem' }}>
                      <span className="small-text">Đáp án đúng:</span>
                      <select
                        value={correctAnswer}
                        onChange={(e) => setCorrectAnswer(e.target.value)}
                        style={{ width: '74px', padding: '0.3rem 0.5rem' }}
                      >
                        {['A', 'B', 'C', 'D'].map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    {['A', 'B', 'C', 'D'].map((k) => (
                      <label key={k} className="field">
                        <span className="small-text muted-text">Phương án {k}</span>
                        <input
                          required
                          value={options[k] ?? ''}
                          onChange={(e) =>
                            setOptions((prev) => ({ ...prev, [k]: e.target.value }))
                          }
                          placeholder={`Nội dung đáp án ${k}...`}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <MarkdownLatexEditor
                label="Lời giải chi tiết & Bẫy cần lưu ý"
                value={solutionMd}
                onChange={setSolutionMd}
                domainId={VALUATION_DOMAIN_ID}
                rows={6}
              />

              <RefIdsPicker
                selectedCodes={refIds}
                onChange={setRefIds}
                availableReferences={references}
              />
            </>
          )}

          <div className="toolbar-row" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={15} /> Lưu dữ liệu
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
