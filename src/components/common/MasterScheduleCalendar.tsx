import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Calendar,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  Layers,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { buildDaySchedule, buildMonthSchedule, buildWeekSchedule } from '../../lib/srsPlanner';
import {
  addDaysToBangkokDate,
  getBangkokDateString,
  getBangkokMonthParts,
  getStartOfBangkokWeekDateString,
} from '../../lib/time';
import { StudyPlanTask, StudyTaskPillar, Topic } from '../../types';
import { TopicSrsScheduleModal } from './TopicSrsScheduleModal';

export type CalendarViewMode = 'day' | 'week' | 'month';

interface MasterScheduleCalendarProps {
  initialViewMode?: CalendarViewMode;
  selectedDate?: string;
  onSelectDate?: (dateStr: string) => void;
  allowEdit?: boolean;
  compactDashboard?: boolean;
  onOpenPlanner?: () => void;
}

const WEEKDAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const PILLAR_META: Record<
  StudyTaskPillar,
  { label: string; pillCls: string; icon: React.ReactNode }
> = {
  flashcard: { label: 'Ôn thẻ', pillCls: 'pill-blue', icon: <Layers size={12} /> },
  thinking: { label: 'Tư duy', pillCls: 'pill-purple', icon: <Brain size={12} /> },
  translation: { label: 'Luyện dịch', pillCls: 'pill-amber', icon: <BookOpen size={12} /> },
  listening: { label: 'Luyện nghe', pillCls: 'pill-teal', icon: <Headphones size={12} /> },
};

function formatViShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
}

function formatViFullDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export const MasterScheduleCalendar: React.FC<MasterScheduleCalendarProps> = ({
  initialViewMode = 'week',
  selectedDate: controlledDate,
  onSelectDate,
  allowEdit = true,
  compactDashboard = false,
  onOpenPlanner,
}) => {
  const {
    state,
    selectedCourseId,
    openTopicReview,
    scheduleTopicForDate,
    toggleStudyTaskDone,
    deleteStudyTask,
    launchStudyTask,
    openReviewSchedule,
  } = useApp();

  const todayStr = getBangkokDateString();
  const tomorrowStr = addDaysToBangkokDate(todayStr, 1);
  const [todayYear, todayMonth] = todayStr.split('-').map(Number);

  const [viewMode, setViewMode] = useState<CalendarViewMode>(initialViewMode);
  const [internalSelectedDate, setInternalSelectedDate] = useState<string>(todayStr);
  const selectedDate = controlledDate ?? internalSelectedDate;

  const setSelectedDate = (dateStr: string) => {
    setInternalSelectedDate(dateStr);
    onSelectDate?.(dateStr);
  };

  const [weekStart, setWeekStart] = useState<string>(() =>
    getStartOfBangkokWeekDateString(selectedDate)
  );
  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth0, setViewMonth0] = useState(todayMonth - 1);
  const [addingTopicForDate, setAddingTopicForDate] = useState<string>('');
  const [scheduleTopic, setScheduleTopic] = useState<Topic | null>(null);

  useEffect(() => {
    if (!controlledDate) return;
    setWeekStart(getStartOfBangkokWeekDateString(controlledDate));
    const [y, m] = controlledDate.split('-').map(Number);
    if (Number.isFinite(y) && Number.isFinite(m)) {
      setViewYear(y);
      setViewMonth0(m - 1);
    }
  }, [controlledDate]);

  const daySchedule = useMemo(
    () => buildDaySchedule(state, selectedCourseId, selectedDate, todayStr),
    [state, selectedCourseId, selectedDate, todayStr]
  );

  const weekSchedule = useMemo(
    () =>
      viewMode === 'week'
        ? buildWeekSchedule(state, selectedCourseId, weekStart, todayStr)
        : [],
    [viewMode, state, selectedCourseId, weekStart, todayStr]
  );

  const monthMeta = useMemo(
    () => getBangkokMonthParts(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  const monthScheduleMap = useMemo(
    () =>
      viewMode === 'month'
        ? buildMonthSchedule(state, selectedCourseId, viewYear, viewMonth0, todayStr)
        : new Map(),
    [viewMode, state, selectedCourseId, viewYear, viewMonth0, todayStr]
  );

  const handleStep = (delta: number) => {
    if (viewMode === 'day') {
      const next = addDaysToBangkokDate(selectedDate, delta);
      setSelectedDate(next);
      setWeekStart(getStartOfBangkokWeekDateString(next));
      const [y, m] = next.split('-').map(Number);
      setViewYear(y);
      setViewMonth0(m - 1);
    } else if (viewMode === 'week') {
      setWeekStart((prev) => addDaysToBangkokDate(prev, delta * 7));
    } else {
      const d = new Date(Date.UTC(viewYear, viewMonth0 + delta, 1));
      setViewYear(d.getUTCFullYear());
      setViewMonth0(d.getUTCMonth());
    }
  };

  const jumpToToday = () => {
    setSelectedDate(todayStr);
    setWeekStart(getStartOfBangkokWeekDateString(todayStr));
    setViewYear(todayYear);
    setViewMonth0(todayMonth - 1);
  };

  const rangeLabel = useMemo(() => {
    if (viewMode === 'day') {
      const dayLabel = WEEKDAY_NAMES[daySchedule.weekdayIdx];
      return `${dayLabel}, ${formatViFullDate(selectedDate)}`;
    }
    if (viewMode === 'week') {
      const weekEnd = addDaysToBangkokDate(weekStart, 6);
      return `${formatViShortDate(weekStart)} – ${formatViFullDate(weekEnd)}`;
    }
    return `Tháng ${viewMonth0 + 1}/${viewYear}`;
  }, [viewMode, daySchedule.weekdayIdx, selectedDate, weekStart, viewMonth0, viewYear]);

  const workloadBadge = (level: typeof daySchedule.workloadLevel) => {
    if (level === 'overload') return { text: 'Quá tải', cls: 'pill-rose' };
    if (level === 'heavy') return { text: 'Khá nặng', cls: 'pill-amber' };
    if (level === 'balanced') return { text: 'Cân bằng', cls: 'pill-teal' };
    if (level === 'light') return { text: 'Nhẹ nhàng', cls: 'pill-blue' };
    return { text: 'Trống', cls: 'pill-soft' };
  };

  const monthCells: (number | null)[] = [];
  if (viewMode === 'month') {
    for (let i = 0; i < monthMeta.firstWeekdayMon0; i += 1) monthCells.push(null);
    for (let day = 1; day <= monthMeta.daysInMonth; day += 1) monthCells.push(day);
  }

  const renderTaskRow = (task: StudyPlanTask, dateStr: string) => {
    const done = task.completedDates.includes(dateStr);
    const meta = PILLAR_META[task.pillar];
    return (
      <div
        key={task.id}
        className={`planner-topic-row is-task-row ${done ? 'is-task-done' : ''}`}
      >
        <div className="planner-topic-main">
          <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`task-check-btn ${done ? 'checked' : ''}`}
              onClick={() => toggleStudyTaskDone(task.id, dateStr)}
              title={done ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu đã hoàn thành'}
            >
              {done && <Check size={12} />}
            </button>
            {task.startTime && <code className="schedule-time-tag">{task.startTime}</code>}
            <span className={`pill ${meta.pillCls}`}>
              {meta.icon} {meta.label}
            </span>
            <strong className={done ? 'task-title-done' : ''}>{task.title}</strong>
          </div>
          <div className="toolbar-group small-text muted-text">
            <span>~{task.durationMin} phút</span>
            {task.repeatDays && task.repeatDays.length > 0 && (
              <span>
                • Lặp lại: {task.repeatDays.map((d) => WEEKDAY_NAMES[d]).join(', ')}
              </span>
            )}
          </div>
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => launchStudyTask(task)}
          >
            <Play size={13} /> Vào học
          </button>
          {allowEdit && (
            <button
              type="button"
              className="icon-btn danger"
              title="Xóa nhiệm vụ"
              onClick={() => deleteStudyTask(task.id, dateStr)}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="card stack-md">
      {/* Header + View Switcher (Ngày / Tuần / Tháng) */}
      <div className="card-header">
        <div>
          <h3>
            <Calendar size={17} style={{ display: 'inline', verticalAlign: '-2px' }} /> Lịch học
            tổng hợp (Ngày / Tuần / Tháng)
          </h3>
          <p className="small-text muted-text">
            Theo dõi đồng thời lịch thẻ SRS và nhiệm vụ Luyện tư duy, Luyện dịch, Luyện nghe
          </p>
        </div>

        <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
          <div className="segmented" role="tablist" aria-label="Chế độ xem lịch">
            <button
              type="button"
              className={viewMode === 'day' ? 'active' : ''}
              onClick={() => setViewMode('day')}
            >
              Ngày
            </button>
            <button
              type="button"
              className={viewMode === 'week' ? 'active' : ''}
              onClick={() => {
                setWeekStart(getStartOfBangkokWeekDateString(selectedDate));
                setViewMode('week');
              }}
            >
              Tuần
            </button>
            <button
              type="button"
              className={viewMode === 'month' ? 'active' : ''}
              onClick={() => {
                const [y, m] = selectedDate.split('-').map(Number);
                setViewYear(y);
                setViewMonth0(m - 1);
                setViewMode('month');
              }}
            >
              Tháng
            </button>
          </div>

          {onOpenPlanner && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openReviewSchedule({ tab: 'overall', date: selectedDate })}
            >
              <CalendarClock size={14} /> Sắp xếp lịch
            </button>
          )}
        </div>
      </div>

      {/* Navigation bar */}
      <div className="toolbar-row">
        <div className="toolbar-group">
          <button type="button" className="icon-btn" onClick={() => handleStep(-1)} title="Trước">
            <ChevronLeft size={16} />
          </button>
          <strong className="small-text">{rangeLabel}</strong>
          <button type="button" className="icon-btn" onClick={() => handleStep(1)} title="Sau">
            <ChevronRight size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={jumpToToday}>
            Hôm nay
          </button>
        </div>

        {viewMode === 'day' && (
          <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
            <span className={`pill ${workloadBadge(daySchedule.workloadLevel).cls}`}>
              {workloadBadge(daySchedule.workloadLevel).text}
            </span>
            <span className="small-text muted-text">
              {daySchedule.activeTopics.length} topic SRS ({daySchedule.totalCards} thẻ) •{' '}
              {daySchedule.dayTasks.length} task (~
              {daySchedule.totalEstimatedMinutes + daySchedule.totalTaskMinutes} phút)
            </span>
          </div>
        )}
      </div>

      {/* =====================================================
          VIEW 1: NGÀY (DAY VIEW)
          ===================================================== */}
      {viewMode === 'day' && (
        <div className="stack-md">
          {daySchedule.dayTasks.length === 0 && daySchedule.activeTopics.length === 0 ? (
            <div className="empty-box" style={{ padding: '1.5rem 1rem' }}>
              <p className="muted-text">
                {daySchedule.isPast
                  ? 'Không có nhật ký ôn tập trong ngày này.'
                  : 'Chưa có chủ đề SRS hoặc nhiệm vụ kỹ năng nào trong ngày này.'}
              </p>
            </div>
          ) : (
            <div className="planner-day-list">
              {daySchedule.dayTasks.map((task) => renderTaskRow(task, selectedDate))}

              {daySchedule.activeTopics.map((item) => (
                <div key={item.topic.id} className="planner-topic-row">
                  <div className="planner-topic-main">
                    <div className="table-topic-cell" style={{ flexWrap: 'wrap' }}>
                      {item.startTime && (
                        <code className="schedule-time-tag">
                          <Clock size={11} style={{ verticalAlign: '-1px' }} /> {item.startTime}
                        </code>
                      )}
                      <span
                        className="topic-dot"
                        style={{ backgroundColor: item.topic.color }}
                      />
                      <strong>{item.topic.title}</strong>
                      <span className="pill pill-soft">SRS</span>
                      {item.isPinned && <span className="pill pill-purple">Đã ghim</span>}
                    </div>
                    <div className="toolbar-group small-text muted-text" style={{ flexWrap: 'wrap' }}>
                      <span>{item.sourceLabel}</span>
                      {!daySchedule.isPast && (
                        <>
                          {item.overdueCount > 0 && (
                            <span className="pill pill-rose">{item.overdueCount} quá hạn</span>
                          )}
                          {item.dueReviewCount > 0 && (
                            <span className="pill pill-amber">{item.dueReviewCount} ôn SRS</span>
                          )}
                          {item.newCount > 0 && (
                            <span className="pill pill-blue">{item.newCount} thẻ mới</span>
                          )}
                          <span>~{item.estimatedMinutes} phút</span>
                        </>
                      )}
                      {daySchedule.isPast && (
                        <span className="pill pill-teal">{item.pastReviewsCount} lượt ôn</span>
                      )}
                    </div>
                  </div>

                  <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                    {allowEdit && !daySchedule.isPast && (
                      <>
                        {selectedDate > todayStr && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            title="Kéo chủ đề này về học Hôm nay"
                            onClick={() =>
                              scheduleTopicForDate(item.topic.id, todayStr, {
                                sourceDate: selectedDate,
                                mode: 'move',
                              })
                            }
                          >
                            <ArrowLeft size={14} /> Học hôm nay
                          </button>
                        )}
                        {selectedDate === todayStr && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            title="Dời chủ đề này sang ngày mai"
                            onClick={() =>
                              scheduleTopicForDate(item.topic.id, tomorrowStr, {
                                sourceDate: todayStr,
                                mode: 'move',
                              })
                            }
                          >
                            Dời mai <ArrowRight size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-btn"
                          title="Chỉnh lịch SRS & thời gian bắt đầu"
                          onClick={() => setScheduleTopic(item.topic)}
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
              ))}
            </div>
          )}

          {/* Quick Add Topic or Task to this Day */}
          {allowEdit && !daySchedule.isPast && (
            <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              {daySchedule.availableTopics.length > 0 && (
                <div className="inline-input-row" style={{ flex: 1, minWidth: 240 }}>
                  <select
                    aria-label="Chọn chủ đề thêm vào ngày"
                    value={addingTopicForDate}
                    onChange={(e) => setAddingTopicForDate(e.target.value)}
                  >
                    <option value="">
                      + Thêm chủ đề SRS vào {formatViShortDate(selectedDate)}...
                    </option>
                    {daySchedule.availableTopics.map((item) => (
                      <option key={item.topic.id} value={item.topic.id}>
                        {item.topic.title} ({item.totalCardsInTopic} thẻ)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={!addingTopicForDate}
                    onClick={() => {
                      if (!addingTopicForDate) return;
                      scheduleTopicForDate(addingTopicForDate, selectedDate, {
                        mode: 'add-or-pull',
                      });
                      setAddingTopicForDate('');
                    }}
                  >
                    <Plus size={14} /> Thêm topic
                  </button>
                </div>
              )}

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => openReviewSchedule({ tab: 'overall', date: selectedDate })}
              >
                <Plus size={14} /> Thêm task Ôn thẻ / Tư duy / Nghe
              </button>
            </div>
          )}
        </div>
      )}

      {/* =====================================================
          VIEW 2: TUẦN (WEEK VIEW)
          ===================================================== */}
      {viewMode === 'week' && (
        <div className={`week-schedule-grid ${compactDashboard ? 'is-compact' : ''}`}>
          {weekSchedule.map((day) => {
            const isSelected = day.dateStr === selectedDate;
            const badge = workloadBadge(day.workloadLevel);
            return (
              <div
                key={day.dateStr}
                className={`week-day-col ${day.isToday ? 'is-today' : ''} ${
                  isSelected ? 'is-selected' : ''
                }`}
              >
                <button
                  type="button"
                  className="week-day-head"
                  onClick={() => setSelectedDate(day.dateStr)}
                >
                  <div>
                    <strong>{WEEKDAY_NAMES[day.weekdayIdx]}</strong>{' '}
                    <span className="small-text muted-text">{formatViShortDate(day.dateStr)}</span>
                  </div>
                  <div className="toolbar-group" style={{ gap: '0.2rem' }}>
                    {day.totalCards > 0 && (
                      <span className={`pill ${badge.cls}`}>{day.totalCards} thẻ</span>
                    )}
                    {day.dayTasks.length > 0 && (
                      <span className="pill pill-purple">{day.dayTasks.length} task</span>
                    )}
                  </div>
                </button>

                <div className="week-day-topics">
                  {day.dayTasks.map((task) => {
                    const done = task.completedDates.includes(day.dateStr);
                    const meta = PILLAR_META[task.pillar];
                    return (
                      <div key={task.id} className={`week-topic-chip is-task-chip ${done ? 'is-done' : ''}`}>
                        <button
                          type="button"
                          className="week-topic-title-btn"
                          onClick={() => launchStudyTask(task)}
                          title={`${meta.label}: ${task.title} (~${task.durationMin}p)`}
                        >
                          {meta.icon}
                          <span className="week-topic-name">
                            {task.startTime ? `${task.startTime} ` : ''}
                            {task.title}
                          </span>
                        </button>
                        {allowEdit && (
                          <div className="week-topic-actions">
                            <button
                              type="button"
                              className="week-mini-btn"
                              onClick={() => toggleStudyTaskDone(task.id, day.dateStr)}
                            >
                              {done ? '✓ Xong' : 'Đánh dấu'}
                            </button>
                            <button
                              type="button"
                              className="week-mini-btn danger"
                              onClick={() => deleteStudyTask(task.id, day.dateStr)}
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {day.activeTopics.length === 0 && day.dayTasks.length === 0 ? (
                    <span className="small-text muted-text" style={{ opacity: 0.75 }}>
                      {day.isPast ? 'Không ôn' : 'Trống'}
                    </span>
                  ) : (
                    day.activeTopics.map((item) => (
                      <div key={item.topic.id} className="week-topic-chip">
                        <button
                          type="button"
                          className="week-topic-title-btn"
                          onClick={() => openTopicReview(item.topic.id)}
                          title={`${item.topic.title} — ${item.sourceLabel} (Nhấn để ôn)`}
                        >
                          <span
                            className="topic-dot"
                            style={{ backgroundColor: item.topic.color }}
                          />
                          <span className="week-topic-name">
                            {item.startTime ? `${item.startTime} ` : ''}
                            {item.topic.title}
                          </span>
                          {item.totalPlannedCards > 0 && (
                            <span className="week-topic-count">{item.totalPlannedCards}</span>
                          )}
                        </button>

                        {allowEdit && !day.isPast && (
                          <div className="week-topic-actions">
                            <button
                              type="button"
                              className="week-mini-btn"
                              title="Chỉnh lịch SRS chủ đề"
                              onClick={() => setScheduleTopic(item.topic)}
                            >
                              SRS
                            </button>
                            {day.dateStr > todayStr && (
                              <button
                                type="button"
                                className="week-mini-btn"
                                title="Kéo về học Hôm nay"
                                onClick={() =>
                                  scheduleTopicForDate(item.topic.id, todayStr, {
                                    sourceDate: day.dateStr,
                                    mode: 'move',
                                  })
                                }
                              >
                                ← Nay
                              </button>
                            )}
                            {day.dateStr === todayStr && (
                              <button
                                type="button"
                                className="week-mini-btn"
                                title="Dời sang ngày mai"
                                onClick={() =>
                                  scheduleTopicForDate(item.topic.id, tomorrowStr, {
                                    sourceDate: todayStr,
                                    mode: 'move',
                                  })
                                }
                              >
                                Mai →
                              </button>
                            )}
                            <button
                              type="button"
                              className="week-mini-btn danger"
                              title="Bỏ khỏi ngày này"
                              onClick={() =>
                                scheduleTopicForDate(item.topic.id, day.dateStr, {
                                  mode: 'remove',
                                })
                              }
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {allowEdit && !day.isPast && day.availableTopics.length > 0 && (
                  <select
                    aria-label={`Thêm chủ đề vào ${formatViShortDate(day.dateStr)}`}
                    className="week-add-select"
                    value=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      scheduleTopicForDate(e.target.value, day.dateStr, {
                        mode: 'add-or-pull',
                      });
                    }}
                  >
                    <option value="">+ Thêm topic</option>
                    {day.availableTopics.map((avail) => (
                      <option key={avail.topic.id} value={avail.topic.id}>
                        {avail.topic.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* =====================================================
          VIEW 3: THÁNG (MONTH VIEW)
          ===================================================== */}
      {viewMode === 'month' && (
        <div className="stack-md">
          <div className="calendar-weekdays">
            {WEEKDAY_NAMES.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="calendar-grid calendar-grid-topics">
            {monthCells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="calendar-cell is-empty" />;
              }
              const dateStr = `${monthMeta.monthPrefix}-${String(day).padStart(2, '0')}`;
              const summary = monthScheduleMap.get(dateStr);
              const isToday = dateStr === todayStr;
              const isPast = dateStr < todayStr;
              const isSelected = dateStr === selectedDate;
              const activeTopics = summary?.activeTopics ?? [];
              const dayTasks: StudyPlanTask[] = summary?.dayTasks ?? [];
              const totalCount = summary?.totalCards ?? 0;
              const totalItems = activeTopics.length + dayTasks.length;

              const heatLevel =
                isPast || isToday
                  ? totalCount + dayTasks.length <= 0
                    ? 0
                    : totalCount <= 3
                      ? 1
                      : totalCount <= 8
                        ? 2
                        : totalCount <= 15
                          ? 3
                          : 4
                  : 0;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`calendar-cell calendar-cell-rich heat-${heatLevel} ${
                    isToday ? 'is-today' : ''
                  } ${isSelected ? 'is-selected' : ''}`}
                  title={`${formatViFullDate(dateStr)}: ${totalCount} thẻ • ${dayTasks.length} task`}
                >
                  <div className="calendar-cell-top">
                    <span className="calendar-day-num">{day}</span>
                    {(totalCount > 0 || dayTasks.length > 0) && (
                      <span className={isPast ? 'calendar-rev-dot' : 'calendar-due-tag'}>
                        {totalCount > 0 ? `${totalCount}` : ''}
                        {dayTasks.length > 0 ? `${totalCount > 0 ? '+' : ''}${dayTasks.length}t` : ''}
                      </span>
                    )}
                  </div>

                  {totalItems > 0 && (
                    <div className="calendar-topic-dots-row">
                      {dayTasks.slice(0, 1).map((t) => (
                        <span
                          key={t.id}
                          className="calendar-mini-topic-pill"
                          style={{ borderLeftColor: 'var(--purple)' }}
                        >
                          {t.startTime ? `${t.startTime} ` : ''}
                          {t.title}
                        </span>
                      ))}
                      {activeTopics
                        .slice(0, Math.max(0, (compactDashboard ? 3 : 2) - Math.min(1, dayTasks.length)))
                        .map((item: { topic: Topic; startTime?: string }) => (
                          <span
                            key={item.topic.id}
                            className="calendar-mini-topic-pill"
                            style={{ borderLeftColor: item.topic.color }}
                          >
                            {item.startTime ? `${item.startTime} ` : ''}
                            {item.topic.title}
                          </span>
                        ))}
                      {totalItems > (compactDashboard ? 3 : 2) && (
                        <span className="calendar-more-tag">
                          +{totalItems - (compactDashboard ? 3 : 2)}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Day Detail right below Month Grid */}
          <div className="calendar-detail-box">
            <div className="toolbar-row" style={{ flexWrap: 'wrap' }}>
              <strong className="small-text">
                Ngày {formatViFullDate(selectedDate)} {selectedDate === todayStr && '(Hôm nay)'}
              </strong>
              <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                <span className="small-text muted-text">
                  {daySchedule.isPast
                    ? `${daySchedule.totalCards} lượt đã ôn`
                    : `${daySchedule.activeTopics.length} chủ đề (${daySchedule.totalCards} thẻ) • ${daySchedule.dayTasks.length} task`}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setViewMode('day')}
                >
                  Chi tiết ngày
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openReviewSchedule({ tab: 'overall', date: selectedDate })}
                >
                  <CalendarClock size={13} /> Mở Tổng sắp xếp
                </button>
              </div>
            </div>

            {daySchedule.dayTasks.length === 0 && daySchedule.activeTopics.length === 0 ? (
              <p className="small-text muted-text">
                {daySchedule.isPast
                  ? 'Không có nhật ký ôn tập trong ngày này.'
                  : 'Chưa có chủ đề hay nhiệm vụ nào xếp vào ngày này.'}
              </p>
            ) : (
              <div className="calendar-topic-list">
                {daySchedule.dayTasks.map((task) => {
                  const meta = PILLAR_META[task.pillar];
                  const done = task.completedDates.includes(selectedDate);
                  return (
                    <div key={task.id} className="calendar-topic-item">
                      {task.startTime && <code className="schedule-time-tag">{task.startTime}</code>}
                      <span className={`pill ${meta.pillCls}`}>
                        {meta.icon} {meta.label}
                      </span>
                      <span className={`calendar-topic-name ${done ? 'task-title-done' : ''}`}>
                        {task.title}
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => toggleStudyTaskDone(task.id, selectedDate)}
                      >
                        {done ? '✓ Xong' : 'Hoàn thành'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => launchStudyTask(task)}
                      >
                        Vào học
                      </button>
                    </div>
                  );
                })}

                {daySchedule.activeTopics.map((r) => (
                  <div key={r.topic.id} className="calendar-topic-item">
                    {r.startTime && <code className="schedule-time-tag">{r.startTime}</code>}
                    <span
                      className="topic-dot"
                      style={{ backgroundColor: r.topic.color }}
                    />
                    <span className="calendar-topic-name">{r.topic.title}</span>
                    <span className="pill">{r.totalPlannedCards} thẻ</span>
                    {allowEdit && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setScheduleTopic(r.topic)}
                      >
                        SRS
                      </button>
                    )}
                    {allowEdit && !daySchedule.isPast && selectedDate > todayStr && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          scheduleTopicForDate(r.topic.id, todayStr, {
                            sourceDate: selectedDate,
                            mode: 'move',
                          })
                        }
                      >
                        ← Học hôm nay
                      </button>
                    )}
                    {allowEdit && selectedDate === todayStr && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          scheduleTopicForDate(r.topic.id, tomorrowStr, {
                            sourceDate: todayStr,
                            mode: 'move',
                          })
                        }
                      >
                        Dời mai →
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openTopicReview(r.topic.id)}
                    >
                      Ôn
                    </button>
                  </div>
                ))}
              </div>
            )}

            {allowEdit && !daySchedule.isPast && daySchedule.availableTopics.length > 0 && (
              <div className="inline-input-row" style={{ marginTop: '0.25rem' }}>
                <select
                  aria-label="Thêm topic vào ngày đang chọn"
                  value={addingTopicForDate}
                  onChange={(e) => setAddingTopicForDate(e.target.value)}
                >
                  <option value="">
                    + Thêm chủ đề vào ngày {formatViShortDate(selectedDate)}...
                  </option>
                  {daySchedule.availableTopics.map((item) => (
                    <option key={item.topic.id} value={item.topic.id}>
                      {item.topic.title} ({item.totalCardsInTopic} thẻ)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!addingTopicForDate}
                  onClick={() => {
                    if (!addingTopicForDate) return;
                    scheduleTopicForDate(addingTopicForDate, selectedDate, {
                      mode: 'add-or-pull',
                    });
                    setAddingTopicForDate('');
                  }}
                >
                  <Plus size={14} /> Thêm
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {scheduleTopic && (
        <TopicSrsScheduleModal
          topic={scheduleTopic}
          onClose={() => setScheduleTopic(null)}
        />
      )}
    </div>
  );
};
