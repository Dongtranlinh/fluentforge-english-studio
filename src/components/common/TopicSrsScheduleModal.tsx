import React, { useMemo, useState } from 'react';
import { CalendarClock, Check, Clock, RotateCcw, Sparkles, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildTopicSrsSuggestion,
  DEFAULT_STUDY_DAYS,
  getDefaultTopicSrsSchedule,
  previewSrsMilestones,
  TOPIC_PRIORITY_PRESETS,
} from '../../lib/srs';
import { addDaysToBangkokDate, getBangkokDateString } from '../../lib/time';
import { Topic, TopicSrsSchedule, TopicStudyPriority } from '../../types';

interface TopicSrsScheduleModalProps {
  topic: Topic;
  onClose: () => void;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const TIME_PRESETS = ['07:00', '12:30', '19:30', '21:00'];

export const TopicSrsScheduleModal: React.FC<TopicSrsScheduleModalProps> = ({ topic, onClose }) => {
  const { state, updateTopicSrsSchedule } = useApp();
  const todayStr = getBangkokDateString();

  const topicCards = useMemo(
    () => state.cards.filter((c) => c.topicId === topic.id),
    [state.cards, topic.id]
  );

  const initialSchedule = useMemo<TopicSrsSchedule>(
    () =>
      topic.srsSchedule
        ? {
            ...getDefaultTopicSrsSchedule(state.settings.dailyNewLimit),
            ...topic.srsSchedule,
            studyDays:
              topic.srsSchedule.studyDays?.length > 0
                ? topic.srsSchedule.studyDays
                : [...DEFAULT_STUDY_DAYS],
          }
        : getDefaultTopicSrsSchedule(state.settings.dailyNewLimit),
    [topic.srsSchedule, state.settings.dailyNewLimit]
  );

  const [draft, setDraft] = useState<TopicSrsSchedule>(initialSchedule);
  const [rescheduleMode, setRescheduleMode] = useState<'none' | 'overdue-and-new' | 'all-pending'>(
    'overdue-and-new'
  );

  const suggestion = useMemo(
    () =>
      buildTopicSrsSuggestion(
        topicCards,
        state.settings.dailyNewLimit,
        draft.targetMasteryDate,
        todayStr,
        draft.startDate,
        draft.startTime
      ),
    [
      topicCards,
      state.settings.dailyNewLimit,
      draft.targetMasteryDate,
      todayStr,
      draft.startDate,
      draft.startTime,
    ]
  );

  const milestones = useMemo(() => previewSrsMilestones(draft), [draft]);

  const selectPriority = (priority: TopicStudyPriority) => {
    const preset = TOPIC_PRIORITY_PRESETS[priority];
    setDraft((prev) => ({
      ...prev,
      enabled: true,
      priority,
      intervalMultiplier: preset.multiplier,
      maxIntervalDays: preset.defaultMaxInterval ?? prev.maxIntervalDays,
    }));
  };

  const toggleStudyDay = (dayIdx: number) => {
    setDraft((prev) => {
      const exists = prev.studyDays.includes(dayIdx);
      if (exists && prev.studyDays.length <= 1) return prev;
      const nextDays = exists
        ? prev.studyDays.filter((d) => d !== dayIdx)
        : [...prev.studyDays, dayIdx].sort((a, b) => a - b);
      return { ...prev, enabled: true, studyDays: nextDays };
    });
  };

  const applySuggestion = () => {
    setDraft((prev) => ({
      ...suggestion.recommendedSchedule,
      enabled: true,
      startDate: prev.startDate ?? suggestion.recommendedSchedule.startDate,
      startTime: prev.startTime ?? suggestion.recommendedSchedule.startTime,
      pinnedDates: prev.pinnedDates,
      skippedDates: prev.skippedDates,
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateTopicSrsSchedule(
      topic.id,
      draft,
      draft.enabled ? rescheduleMode : 'none'
    );
    onClose();
  };

  const handleResetDefault = () => {
    const base = getDefaultTopicSrsSchedule(state.settings.dailyNewLimit);
    updateTopicSrsSchedule(topic.id, { ...base, enabled: false }, 'none');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="card modal-card modal-card-lg"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Lịch học SRS cho chủ đề ${topic.title}`}
      >
        <div className="card-header">
          <div className="stack-sm">
            <div className="table-topic-cell">
              <span className="topic-dot" style={{ backgroundColor: topic.color }} />
              <h3>Lịch học Spaced Repetition — {topic.title}</h3>
            </div>
            <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
              <span className="pill">{suggestion.stats.total} thẻ</span>
              <span className="pill pill-soft">Mới: {suggestion.stats.newCount}</span>
              <span className="pill pill-amber">Đang học: {suggestion.stats.learningCount}</span>
              <span className="pill pill-teal">Đã thuộc: {suggestion.stats.masteredCount}</span>
              {suggestion.stats.overdueCount > 0 && (
                <span className="pill pill-rose">Quá hạn: {suggestion.stats.overdueCount}</span>
              )}
              {suggestion.stats.retentionPct !== null && (
                <span className="pill pill-blue">Độ nhớ: {suggestion.stats.retentionPct}%</span>
              )}
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        {/* Smart Suggestion Box */}
        <div className="srs-suggestion-box">
          <div className="card-header">
            <div className="stack-sm" style={{ flex: 1 }}>
              <span className="pill pill-purple">
                <Sparkles size={13} /> Gợi ý lịch SRS thông minh
              </span>
              <strong>{suggestion.headline}</strong>
              <ul className="suggestion-reasons">
                {suggestion.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
              <div className="small-text muted-text">
                Ước tính: ~{suggestion.estimatedDailyMinutes} phút/buổi
                {suggestion.estimatedDaysToFinishNew > 0
                  ? ` • Học hết thẻ mới sau ~${suggestion.estimatedDaysToFinishNew} ngày`
                  : ''}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={applySuggestion}
            >
              <Sparkles size={14} /> Áp dụng gợi ý
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="stack-md">
          <label className="checkbox-inline schedule-enable-toggle">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
            />
            <span>
              <strong>Bật lịch Spaced Repetition riêng cho chủ đề này</strong>{' '}
              <span className="muted-text small-text">
                (Nếu tắt, chủ đề dùng cài đặt mặc định {state.settings.dailyNewLimit} thẻ mới/ngày)
              </span>
            </span>
          </label>

          {/* NEW: Start Date & Start Time section */}
          <div className="srs-start-time-panel stack-sm">
            <div className="toolbar-row">
              <strong className="small-text">
                <Clock size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Thời gian bắt
                đầu học chủ đề (Tuân thủ SM-2)
              </strong>
              {(draft.startDate || draft.startTime) && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      startDate: undefined,
                      startTime: undefined,
                    }))
                  }
                >
                  Xóa mốc bắt đầu
                </button>
              )}
            </div>

            <div className="grid-2">
              <div className="stack-sm">
                <label className="field">
                  <span>Ngày bắt đầu mở thẻ mới</span>
                  <input
                    type="date"
                    value={draft.startDate ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        enabled: true,
                        startDate: e.target.value || undefined,
                      }))
                    }
                  />
                </label>
                <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                  {[
                    { label: 'Hôm nay', offset: 0 },
                    { label: 'Ngày mai', offset: 1 },
                    { label: '+3 ngày', offset: 3 },
                    { label: '+7 ngày', offset: 7 },
                  ].map((opt) => {
                    const d = addDaysToBangkokDate(todayStr, opt.offset);
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        className={`pill ${draft.startDate === d ? 'pill-blue' : 'pill-soft'}`}
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, enabled: true, startDate: d }))
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="stack-sm">
                <label className="field">
                  <span>Khung giờ học ưu tiên trong ngày</span>
                  <input
                    type="time"
                    value={draft.startTime ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        enabled: true,
                        startTime: e.target.value || undefined,
                      }))
                    }
                  />
                </label>
                <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                  {TIME_PRESETS.map((tm) => (
                    <button
                      key={tm}
                      type="button"
                      className={`pill ${draft.startTime === tm ? 'pill-teal' : 'pill-soft'}`}
                      style={{ border: 'none', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, enabled: true, startTime: tm }))
                      }
                    >
                      {tm}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <span className="small-text muted-text">
              Thẻ mới sẽ mở dần từ ngày bắt đầu theo giới hạn thẻ/ngày; các thẻ đã ôn trước đó vẫn giữ nguyên chu kỳ lặp lại SM-2.
            </span>
          </div>

          {/* Priority Presets */}
          <div className="stack-sm">
            <span className="small-text muted-text" style={{ fontWeight: 700 }}>
              Nhịp độ lặp lại (SM-2 Preset)
            </span>
            <div className="srs-preset-grid">
              {(Object.keys(TOPIC_PRIORITY_PRESETS) as TopicStudyPriority[]).map((key) => {
                const p = TOPIC_PRIORITY_PRESETS[key];
                const isActive = draft.enabled && draft.priority === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`srs-preset-card ${isActive ? 'active' : ''}`}
                    onClick={() => selectPriority(key)}
                  >
                    <div className="toolbar-row">
                      <strong>{p.shortLabel}</strong>
                      <span className="pill pill-soft">{p.multiplier}x</span>
                    </div>
                    <span className="small-text muted-text">{p.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid-3">
            <label className="field">
              <span>Thẻ mới / ngày ({draft.dailyNewLimit})</span>
              <input
                type="number"
                min={1}
                max={60}
                value={draft.dailyNewLimit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    enabled: true,
                    dailyNewLimit: Math.max(1, Math.min(60, Number(e.target.value) || 5)),
                  }))
                }
              />
            </label>

            <label className="field">
              <span>Giới hạn thẻ ôn / ngày</span>
              <input
                type="number"
                min={5}
                max={150}
                value={draft.dailyReviewLimit ?? 30}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    enabled: true,
                    dailyReviewLimit: Math.max(5, Math.min(150, Number(e.target.value) || 30)),
                  }))
                }
              />
            </label>

            <label className="field">
              <span>Ngày mục tiêu hoàn thành</span>
              <input
                type="date"
                value={draft.targetMasteryDate ?? ''}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    enabled: true,
                    targetMasteryDate: e.target.value || undefined,
                  }))
                }
              />
            </label>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Hệ số giãn cách SM-2 ({draft.intervalMultiplier.toFixed(2)}x)</span>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={draft.intervalMultiplier}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    enabled: true,
                    intervalMultiplier: Number(e.target.value),
                  }))
                }
              />
            </label>

            <label className="field">
              <span>Khoảng cách ôn tối đa</span>
              <select
                value={draft.maxIntervalDays ?? 60}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    enabled: true,
                    maxIntervalDays: Number(e.target.value) || undefined,
                  }))
                }
              >
                <option value={7}>Tối đa 7 ngày (siết chặt)</option>
                <option value={14}>Tối đa 14 ngày (ôn thi)</option>
                <option value={30}>Tối đa 30 ngày</option>
                <option value={60}>Tối đa 60 ngày (chuẩn)</option>
                <option value={90}>Tối đa 90 ngày</option>
                <option value={180}>Tối đa 180 ngày</option>
              </select>
            </label>
          </div>

          {/* Study Days */}
          <div className="stack-sm">
            <div className="toolbar-row">
              <span className="small-text muted-text" style={{ fontWeight: 700 }}>
                Các ngày học trong tuần (Asia/Bangkok)
              </span>
              <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, enabled: true, studyDays: [0, 1, 2, 3, 4, 5, 6] }))
                  }
                >
                  Cả tuần
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, enabled: true, studyDays: [0, 2, 4, 6] }))
                  }
                >
                  T2-T4-T6-CN
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, enabled: true, studyDays: [1, 3, 5] }))
                  }
                >
                  T3-T5-T7
                </button>
              </div>
            </div>
            <div className="weekday-picker">
              {WEEKDAY_LABELS.map((lbl, idx) => {
                const active = draft.studyDays.includes(idx);
                return (
                  <button
                    key={lbl}
                    type="button"
                    className={`weekday-chip ${active ? 'active' : ''}`}
                    onClick={() => toggleStudyDay(idx)}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live SM-2 Interval Preview */}
          <div className="context-banner">
            <div className="small-text">
              <CalendarClock size={14} style={{ verticalAlign: '-2px' }} />{' '}
              <strong>Lộ trình giãn cách dự kiến (khi bấm “Nhớ”):</strong>{' '}
              <code>{milestones.map((d, i) => `Lần ${i + 1}: ${d} ngày`).join(' → ')}</code>
            </div>
          </div>

          {draft.enabled && (
            <label className="field">
              <span>Khi lưu lịch mới, xử lý các thẻ hiện có như thế nào?</span>
              <select
                value={rescheduleMode}
                onChange={(e) =>
                  setRescheduleMode(
                    e.target.value as 'none' | 'overdue-and-new' | 'all-pending'
                  )
                }
              >
                <option value="overdue-and-new">
                  Rải thẻ mới từ ngày bắt đầu &amp; dọn thẻ quá hạn theo SM-2 (Khuyên dùng)
                </option>
                <option value="all-pending">
                  Dời toàn bộ thẻ đang chờ về đúng ngày bắt đầu &amp; các thứ đã chọn
                </option>
                <option value="none">
                  Giữ nguyên ngày hiện tại, chỉ áp dụng cho các lần ôn sau
                </option>
              </select>
            </label>
          )}

          <div className="toolbar-row">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResetDefault}
            >
              <RotateCcw size={14} /> Dùng mặc định
            </button>
            <div className="toolbar-group">
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={15} /> Lưu lịch SRS
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
