import React, { useMemo, useState } from 'react';
import ReactDOM from 'react-dom';
import { CheckCircle2, Copy, Download, Sparkles, Upload, X } from 'lucide-react';
import { OVERLAY_PRIORITY, useEscapeLayer } from '../../../core/overlayStack';
import { usePlatform } from '../../../core/PlatformContext';
import { exportDomainSnapshot } from '../../../engines/knowledge/db';
import {
  convertRawValuationTextToJsonWithAi,
  validateAndPrepareImportJson,
} from '../../../engines/knowledge/importValidator';
import { VALUATION_DOMAIN_ID } from '../taxonomySeed';
import { useValuation } from '../ValuationContext';

const SAMPLE_EXERCISES_JSON = `[
  {
    "topic_slug": "bds-chi-phi",
    "type": "mcq",
    "question_md": "Nội dung câu hỏi hỗ trợ Markdown & công thức LaTeX $H(\\\\%) = \\\\frac{T_{hq}}{T_{kt}}$...",
    "options": { "A": "Phương án A", "B": "Phương án B", "C": "Phương án C", "D": "Phương án D" },
    "correct_answer": "C",
    "solution_md": "Lời giải chi tiết từng bước...",
    "ref_ids": ["tt32-chi-phi", "ct-hao-mon-tuoi-doi"]
  },
  {
    "topic_slug": "tsvh-thi-truong",
    "type": "essay",
    "question_md": "Đề bài tự luận kèm bảng số liệu Markdown...",
    "solution_md": "Các bước giải chi tiết để đối chiếu...",
    "ref_ids": ["cm-tsvh-so-sanh"]
  }
]`;

export const AdminImportModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { platformSettings } = usePlatform();
  const { topics, references, activeTopicSlug, importBatchRecords } = useValuation();

  useEscapeLayer(true, onClose, OVERLAY_PRIORITY.editorModal);

  const [tab, setTab] = useState<'json' | 'ai-pdf'>('json');
  const [rawJson, setRawJson] = useState('');
  const [pdfText, setPdfText] = useState('');
  const [aiTargetKind, setAiTargetKind] = useState<'exercises' | 'references'>('exercises');
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const dryRun = useMemo(() => {
    if (!rawJson.trim()) return null;
    return validateAndPrepareImportJson({
      rawJson,
      domainId: VALUATION_DOMAIN_ID,
      existingTopics: topics,
      existingReferences: references,
      defaultTopicSlug: activeTopicSlug,
    });
  }, [rawJson, topics, references, activeTopicSlug]);

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawJson(String(reader.result ?? ''));
      setTab('json');
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (!dryRun || !dryRun.isValid) return;
    await importBatchRecords({
      references: dryRun.references,
      lessons: dryRun.lessons,
      exercises: dryRun.exercises,
    });
    setNotice(
      `Đã nạp thành công: ${dryRun.references.length} thẻ tra cứu, ${dryRun.lessons.length} bài lý thuyết, ${dryRun.exercises.length} bài tập!`
    );
    setRawJson('');
  };

  const handleExportDomain = async () => {
    const snap = await exportDomainSnapshot(VALUATION_DOMAIN_ID);
    const blob = new Blob([JSON.stringify(snap, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tham-dinh-gia-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAiConvert = async () => {
    setError('');
    setNotice('');
    if (!platformSettings.geminiApiKey.trim()) {
      setError('Chưa nhập Gemini API Key. Hãy mở nút Cài đặt Cloud/Studio ở góc phải để dán API Key.');
      return;
    }
    if (!pdfText.trim()) return;

    setAiBusy(true);
    try {
      const generatedJson = await convertRawValuationTextToJsonWithAi({
        apiKey: platformSettings.geminiApiKey,
        rawText: pdfText,
        targetKind: aiTargetKind,
        defaultTopicSlug: activeTopicSlug,
      });
      setRawJson(generatedJson);
      setTab('json');
      setNotice('AI đã chuyển đổi văn bản sang JSON! Hãy kiểm tra kết quả xem trước bên dưới rồi bấm Xác nhận nạp.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi gọi Gemini AI.');
    } finally {
      setAiBusy(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return ReactDOM.createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card card stack-md"
        style={{ maxWidth: '820px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header">
          <div>
            <h3>Admin Mini — Nạp Học Liệu Hàng Loạt &amp; Sao Lưu Định Giá</h3>
            <p className="small-text muted-text">
              Nạp nhanh kho câu hỏi (MCQ/Tự luận), điều luật hoặc công thức đã chuyển từ PDF.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
          <div className="segmented">
            <button
              type="button"
              className={tab === 'json' ? 'active' : ''}
              onClick={() => setTab('json')}
            >
              1. Nạp &amp; Kiểm tra JSON
            </button>
            <button
              type="button"
              className={tab === 'ai-pdf' ? 'active' : ''}
              onClick={() => setTab('ai-pdf')}
            >
              <Sparkles size={13} /> 2. AI tách văn bản PDF sang JSON
            </button>
          </div>

          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRawJson(SAMPLE_EXERCISES_JSON)}
            >
              <Copy size={13} /> Chèn JSON mẫu
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleExportDomain}
            >
              <Download size={13} /> Xuất JSON Định giá
            </button>
          </div>
        </div>

        {notice && <div className="pill pill-teal">{notice}</div>}
        {error && <div className="pill pill-rose">{error}</div>}

        {tab === 'json' ? (
          <div className="stack-md">
            <div className="toolbar-row">
              <span className="small-text muted-text">
                Dán mảng JSON (<code>exercises</code>, <code>references</code>, <code>lessons</code>) hoặc chọn file <code>.json</code>:
              </span>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={13} /> Chọn file .json
                <input
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={handleUploadFile}
                />
              </label>
            </div>

            <textarea
              rows={10}
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              placeholder={SAMPLE_EXERCISES_JSON}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}
            />

            {dryRun && (
              <div
                className="stack-xs"
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '11px',
                  background: dryRun.isValid ? 'var(--teal-soft)' : 'var(--rose-soft)',
                  border: `1px solid ${dryRun.isValid ? 'var(--teal-border)' : 'var(--rose-border)'}`,
                }}
              >
                <strong className="small-text">
                  {dryRun.isValid
                    ? `Kiểm tra hợp lệ: Sẵn sàng nạp ${dryRun.references.length} thẻ tra cứu · ${dryRun.lessons.length} bài lý thuyết · ${dryRun.exercises.length} bài tập`
                    : 'Phát hiện lỗi cấu trúc JSON cần sửa trước khi nạp:'}
                </strong>
                {dryRun.errors.map((errMsg, idx) => (
                  <div key={idx} className="small-text" style={{ color: 'var(--rose)' }}>
                    • {errMsg}
                  </div>
                ))}
                {dryRun.warnings.slice(0, 6).map((warn, idx) => (
                  <div key={idx} className="small-text muted-text">
                    ⚠ {warn}
                  </div>
                ))}
              </div>
            )}

            <div className="toolbar-row" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Đóng
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!dryRun?.isValid}
                onClick={() => void handleConfirmImport()}
              >
                <CheckCircle2 size={15} /> Xác nhận nạp vào hệ thống
              </button>
            </div>
          </div>
        ) : (
          <div className="stack-md">
            <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="small-text muted-text">
                Copy đoạn văn bản thô từ file PDF đề thi hoặc Thông tư dán vào đây — AI sẽ chuẩn hóa bảng Markdown &amp; công thức LaTeX:
              </span>
              <select
                value={aiTargetKind}
                onChange={(e) => setAiTargetKind(e.target.value as 'exercises' | 'references')}
                style={{ width: 'auto' }}
              >
                <option value="exercises">Tách thành Ngân hàng Câu hỏi (MCQ / Tự luận)</option>
                <option value="references">Tách thành Thẻ Tra Cứu Luật / Công thức</option>
              </select>
            </div>

            <textarea
              rows={10}
              value={pdfText}
              onChange={(e) => setPdfText(e.target.value)}
              placeholder="Dán nội dung copy từ PDF đề thi Thẩm định giá hoặc Thông tư BTC vào đây..."
            />

            <div className="toolbar-row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={aiBusy || !pdfText.trim()}
                onClick={() => void handleAiConvert()}
              >
                <Sparkles size={15} />
                {aiBusy ? 'Đang bóc tách sang JSON...' : 'Chuyển thành JSON chuẩn để kiểm duyệt'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
