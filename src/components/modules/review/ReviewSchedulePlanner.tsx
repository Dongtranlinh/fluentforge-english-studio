import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { TOPIC_PRIORITY_PRESETS } from '../../../lib/srs';
import {
  buildDaySchedule,
  buildSrsDailyRecommendations,
  SrsTopicRecommendation,
} from '../../../lib/srsPlanner';
import { addDaysToBangkokDate, getBangkokDateString } from '../../../lib/time';
import { Topic } from '../../../types';
import { MasterScheduleCalendar } from '../../common/MasterScheduleCalendar';
import { TopicSrsScheduleModal } from '../../common/TopicSrsScheduleModal';

interface ReviewSchedulePlannerProps {
  onStartTodayFlashcards: () => void;
}

function formatViShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

export const ReviewSchedulePlanner: React.FC<ReviewSchedulePlannerProps> = ({
  onStartTodayFlashcards,
}) => {
  const {
    state,
    selectedCourseId,
    openTopicReview,
    scheduleTopicForDate,
    autoOptimizeSrsSchedule,
  } = useApp();

  const todayStr = getBangkokDateString();
  const tomorrowStr = addDaysToBangkokDate(todayStr, 1);

  const [selectedCalDate, setSelectedCalDate] = useState<string>(todayStr);
  const [recDateMode, setRecDateMode] = useState<'today' | 'tomorrow' | 'calendar'>('today');
  const [addTodayTopicId, setAddTodayTopicId] = useState<string>('');
  const [customAssignTopicId, setCustomAssignTopicId] = useState<string>('');
  const [customAssignDate, setCustomAssignDate] = useState<string>(todayStr);
  const [moveTargetByTopic, setMoveTargetByTopic] = useState<Record<string, string>>({});
  const [scheduleTopic, setScheduleTopic] = useState<Topic | null>(null);
  const [optimizeFeedback, setOptimizeFeedback] = useState<string>('');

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

  const tomorrowPlan = useMemo(
    () => buildDaySchedule(state, selectedCourseId, tomorrowStr, todayStr),
    [state, selectedCourseId, tomorrowStr, todayStr]
  );

  const recTargetDate =
    recDateMode === 'today'
      ? todayStr
      : recDateMode === 'tomorrow'
        ? tomorrowStr
        : selectedCalDate;

  const recommendations = useMemo(
    () => buildSrsDailyRecommendations(state, selectedCourseId, recTargetDate, todayStr),
    [state, selectedCourseId, recTargetDate, todayStr]
  );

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

  const handleAutoOptimize = () => {
    autoOptimizeSrsSchedule(selectedCourseId);
    setOptimizeFeedback(
      'Đã tối ưu nhịp độ & phân bổ thẻ quá hạn/thẻ mới vào các ngày học phù hợp theo SM-2.'
    );
    window.setTimeout(() => setOptimizeFeedback(''), 5000);
  };

  return (
    <div className="stack-lg">
      {/* Top Planner Banner */}
      <div className="card planner-hero-card">
        <div className="card-header">
          <div className="stack-sm">
            <span className="pill pill-purple">
              <Sparkles size={13} /> Sắp xếp &amp; Điều phối chủ đề theo SRS
            </span>
            <h3>
              Hôm nay ({formatViShortDate(todayStr)}): {todayPlan.activeTopics.length} chủ đề •{' '}
              {todayPlan.totalCards} thẻ (~{todayPlan.totalEstimatedMinutes} phút)
            </h3>
            <p className="small-text muted-text">
              Quyết định chủ đề nào học hôm nào, kéo bài hôm sau sang hôm nay, xem gợi ý theo SM-2
              và theo dõi lịch chung Ngày / Tuần / Tháng.
            </p>
          </div>

          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleAutoOptimize}
            >
              <Wand2 size={15} /> Tự động tối ưu theo SRS
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onStartTodayFlashcards}
              disabled={todayPlan.totalCards === 0}
            >
              <Play size={15} /> Ôn phiên hôm nay ({todayPlan.totalCards} thẻ)
            </button>
          </div>
        </div>

        {optimizeFeedback && (
          <div className="feedback-box is-success" style={{ marginTop: '0.65rem' }}>
            <CheckCircle2 size={16} />
            <span>{optimizeFeedback}</span>
          </div>
        )}
      </div>

      {/* Section 1: Today <-> Tomorrow Quick Switcher + Assign Topic to Any Day */}
      <div className="grid-2">
        {/* LEFT: TODAY */}
        <section className="card stack-md">
          <div className="card-header">
            <div>
              <h3>Học Hôm nay ({formatViShortDate(todayStr)})</h3>
              <p className="small-text muted-text">
                {todayPlan.totalCards} thẻ • ~{todayPlan.totalEstimatedMinutes} phút
              </p>
            </div>
            <span className="pill pill-teal">{todayPlan.activeTopics.length} chủ đề</span>
          </div>

          {todayPlan.activeTopics.length === 0 ? (
            <div className="empty-box" style={{ padding: '1.35rem 1rem' }}>
              <p className="muted-text">
                Hôm nay chưa có chủ đề nào. Hãy thêm từ bên dưới hoặc kéo chủ đề từ Hôm sau sang!
              </p>
            </div>
          ) : (
            <div className="stack-sm">
              {todayPlan.activeTopics.map((item) => {
                const chosenMoveDate = moveTargetByTopic[item.topic.id] ?? tomorrowStr;
                return (
                  <div key={item.topic.id} className="planner-topic-card">
                    <div className="toolbar-row">
                      <div className="table-topic-cell">
                        <span
                          className="topic-dot"
                          style={{ backgroundColor: item.topic.color }}
                        />
                        <strong>{item.topic.title}</strong>
                      </div>
                      <div className="toolbar-group">
                        {item.topic.srsSchedule?.enabled && (
                          <span className="pill pill-blue">
                            {TOPIC_PRIORITY_PRESETS[item.topic.srsSchedule.priority].shortLabel}
                          </span>
                        )}
                        <span className="pill pill-soft">{item.totalPlannedCards} thẻ</span>
                      </div>
                    </div>

                    <div className="toolbar-group small-text muted-text">
                      {item.overdueCount > 0 && (
                        <span className="pill pill-rose">{item.overdueCount} quá hạn</span>
                      )}
                      {item.dueReviewCount > 0 && (
                        <span className="pill pill-amber">{item.dueReviewCount} ôn SRS</span>
                      )}
                      {item.newCount > 0 && (
                        <span className="pill pill-blue">{item.newCount} thẻ mới</span>
                      )}
                      <span>{item.sourceLabel}</span>
                    </div>

                    <div className="toolbar-row">
                      <div className="toolbar-group">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openTopicReview(item.topic.id)}
                        >
                          <Play size={13} /> Ôn
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            scheduleTopicForDate(item.topic.id, tomorrowStr, {
                              sourceDate: todayStr,
                              mode: 'move',
                            })
                          }
                          title="Dời chủ đề này sang ngày mai"
                        >
                          Dời hôm sau <ArrowRight size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Chỉnh lịch SRS"
                          onClick={() => setScheduleTopic(item.topic)}
                        >
                          <CalendarClock size={14} />
                        </button>
                      </div>

                      <div className="toolbar-group">
                        <input
                          type="date"
                          aria-label={`Chọn ngày dời cho ${item.topic.title}`}
                          className="compact-date-input"
                          value={chosenMoveDate}
                          min={tomorrowStr}
                          onChange={(e) =>
                            setMoveTargetByTopic((prev) => ({
                              ...prev,
                              [item.topic.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            scheduleTopicForDate(item.topic.id, chosenMoveDate, {
                              sourceDate: todayStr,
                              mode: 'move',
                            })
                          }
                        >
                          Dời ngày
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add any topic to Today */}
          {todayPlan.availableTopics.length > 0 && (
            <div className="inline-input-row">
              <select
                aria-label="Chọn chủ đề thêm vào hôm nay"
                value={addTodayTopicId}
                onChange={(e) => setAddTodayTopicId(e.target.value)}
              >
                <option value="">+ Thêm chủ đề vào Hôm nay...</option>
                {todayPlan.availableTopics.map((item) => (
                  <option key={item.topic.id} value={item.topic.id}>
                    {item.topic.title} ({item.totalCardsInTopic} thẻ)
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!addTodayTopicId}
                onClick={() => {
                  if (!addTodayTopicId) return;
                  scheduleTopicForDate(addTodayTopicId, todayStr, {
                    mode: 'add-or-pull',
                  });
                  setAddTodayTopicId('');
                }}
              >
                <Plus size={14} /> Thêm hôm nay
              </button>
            </div>
          )}

          {todayPlan.skippedTopics.length > 0 && (
            <div className="small-text muted-text toolbar-group">
              <span>Đã dời khỏi hôm nay:</span>
              {todayPlan.skippedTopics.map((sk) => (
                <button
                  key={sk.topic.id}
                  type="button"
                  className="pill pill-soft"
                  style={{ border: 'none', cursor: 'pointer' }}
                  onClick={() =>
                    scheduleTopicForDate(sk.topic.id, todayStr, { mode: 'add-or-pull' })
                  }
                  title="Nhấn để khôi phục vào Hôm nay"
                >
                  <RotateCcw size={11} /> {sk.topic.title}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* RIGHT: TOMORROW (PULL TO TODAY) + CUSTOM DATE ALLOCATOR */}
        <section className="card stack-md">
          <div className="card-header">
            <div>
              <h3>Hôm sau ({formatViShortDate(tomorrowStr)}) &amp; Xếp ngày</h3>
              <p className="small-text muted-text">
                {tomorrowPlan.totalCards} thẻ dự kiến ngày mai • Có thể kéo sang học Hôm nay
              </p>
            </div>
            <span className="pill pill-blue">{tomorrowPlan.activeTopics.length} chủ đề</span>
          </div>

          {tomorrowPlan.activeTopics.length === 0 ? (
            <div className="empty-box" style={{ padding: '1.25rem 1rem' }}>
              <p className="muted-text">Ngày mai chưa có chủ đề nào đến hạn hoặc được xếp.</p>
            </div>
          ) : (
            <div className="stack-sm">
              {tomorrowPlan.activeTopics.map((item) => (
                <div key={item.topic.id} className="planner-topic-card">
                  <div className="toolbar-row">
                    <div className="table-topic-cell">
                      <span
                        className="topic-dot"
                        style={{ backgroundColor: item.topic.color }}
                      />
                      <strong>{item.topic.title}</strong>
                    </div>
                    <span className="pill pill-soft">{item.totalPlannedCards} thẻ</span>
                  </div>

                  <div className="toolbar-group small-text muted-text">
                    {item.dueReviewCount > 0 && (
                      <span className="pill pill-amber">{item.dueReviewCount} ôn SRS</span>
                    )}
                    {item.newCount > 0 && (
                      <span className="pill pill-blue">{item.newCount} thẻ mới</span>
                    )}
                    <span>{item.sourceLabel}</span>
                  </div>

                  <div className="toolbar-row">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        scheduleTopicForDate(item.topic.id, todayStr, {
                          sourceDate: tomorrowStr,
                          mode: 'move',
                        })
                      }
                    >
                      <ArrowLeft size={14} /> Hôm sau học Hôm nay
                    </button>
                    <div className="toolbar-group">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setScheduleTopic(item.topic)}
                      >
                        <CalendarClock size={14} /> Lịch SRS
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Custom Date Assignment Form */}
          <div className="planner-assign-box stack-sm">
            <strong className="small-text">
              <CalendarPlus size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Quyết
              định thêm chủ đề học vào ngày cụ thể
            </strong>
            <div className="grid-2" style={{ gap: '0.55rem' }}>
              <select
                aria-label="Chọn chủ đề"
                value={customAssignTopicId}
                onChange={(e) => setCustomAssignTopicId(e.target.value)}
              >
                <option value="">Chọn chủ đề...</option>
                {scopedTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <input
                type="date"
                aria-label="Chọn ngày học"
                value={customAssignDate}
                min={todayStr}
                onChange={(e) => setCustomAssignDate(e.target.value)}
              />
            </div>
            <div className="toolbar-row">
              <div className="toolbar-group">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setCustomAssignDate(todayStr)}
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setCustomAssignDate(tomorrowStr)}
                >
                  Ngày mai
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setCustomAssignDate(addDaysToBangkokDate(todayStr, 2))}
                >
                  2 ngày tới
                </button>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!customAssignTopicId || !customAssignDate}
                onClick={() => {
                  if (!customAssignTopicId || !customAssignDate) return;
                  scheduleTopicForDate(customAssignTopicId, customAssignDate, {
                    mode: 'add-or-pull',
                  });
                  setSelectedCalDate(customAssignDate);
                }}
              >
                <Plus size={14} /> Xếp vào ngày {formatViShortDate(customAssignDate)}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Section 2: SRS Topic Recommendations per Day */}
      <section className="card stack-md">
        <div className="card-header">
          <div>
            <h3>
              <Sparkles size={17} style={{ display: 'inline', verticalAlign: '-2px' }} /> Gợi ý
              chọn chủ đề theo SRS (SM-2)
            </h3>
            <p className="small-text muted-text">
              Hệ thống phân tích số thẻ quá hạn, hạn lặp lại SM-2, độ nhớ và tải học ngày mai để
              gợi ý chủ đề nên học cho từng hôm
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
              className={recDateMode === 'calendar' ? 'active' : ''}
              onClick={() => setRecDateMode('calendar')}
            >
              Ngày chọn ({formatViShortDate(selectedCalDate)})
            </button>
          </div>
        </div>

        {recommendations.length === 0 ? (
          <p className="small-text muted-text">
            Không có gợi ý bổ sung cho ngày này — tất cả chủ đề đã ở trạng thái ổn định.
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
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Master General Calendar (Ngày / Tuần / Tháng) */}
      <MasterScheduleCalendar
        initialViewMode="week"
        selectedDate={selectedCalDate}
        onSelectDate={(d) => setSelectedCalDate(d)}
        allowEdit={true}
      />

      {scheduleTopic && (
        <TopicSrsScheduleModal
          topic={scheduleTopic}
          onClose={() => setScheduleTopic(null)}
        />
      )}
    </div>
  );
};
