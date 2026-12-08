import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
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
import { Topic } from '../../types';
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

  return (
    <div className="card stack-md">
      {/* Header + View Switcher (Ngày / Tuần / Tháng) */}
      <div className="card-header">
        <div>
          <h3>
            <Calendar size={17} style={{ display: 'inline', verticalAlign: '-2px' }} /> Lịch học
            chung (Ngày / Tuần / Tháng)
          </h3>
          <p className="small-text muted-text">
            Xem trước từng ngày/tuần/tháng sẽ học chủ đề nào và điều chỉnh trực tiếp
          </p>
        </div>

        <div className="toolbar-group">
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
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenPlanner}>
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
          <div className="toolbar-group">
            <span className={`pill ${workloadBadge(daySchedule.workloadLevel).cls}`}>
              {workloadBadge(daySchedule.workloadLevel).text}
            </span>
            <span className="small-text muted-text">
              {daySchedule.activeTopics.length} chủ đề • {daySchedule.totalCards} thẻ (~
              {daySchedule.totalEstimatedMinutes} phút)
            </span>
          </div>
        )}
      </div>

      {/* =====================================================
          VIEW 1: NGÀY (DAY VIEW)
          ===================================================== */}
      {viewMode === 'day' && (
        <div className="stack-md">
          {daySchedule.activeTopics.length === 0 ? (
            <div className="empty-box" style={{ padding: '1.5rem 1rem' }}>
              <p className="muted-text">
                {daySchedule.isPast
                  ? 'Không có nhật ký ôn tập trong ngày này.'
                  : 'Chưa có chủ đề nào được xếp vào ngày này.'}
              </p>
            </div>
          ) : (
            <div className="planner-day-list">
              {daySchedule.activeTopics.map((item) => (
                <div key={item.topic.id} className="planner-topic-row">
                  <div className="planner-topic-main">
                    <div className="table-topic-cell">
                      <span
                        className="topic-dot"
                        style={{ backgroundColor: item.topic.color }}
                      />
                      <strong>{item.topic.title}</strong>
                      {item.isPinned && <span className="pill pill-purple">Đã ghim</span>}
                    </div>
                    <div className="toolbar-group small-text muted-text">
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

                  <div className="toolbar-group">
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
                            Dời hôm sau <ArrowRight size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-btn"
                          title="Chỉnh lịch SRS chủ đề"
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

          {/* Quick Add Topic to this Day */}
          {allowEdit && !daySchedule.isPast && daySchedule.availableTopics.length > 0 && (
            <div className="inline-input-row">
              <select
                aria-label="Chọn chủ đề thêm vào ngày"
                value={addingTopicForDate}
                onChange={(e) => setAddingTopicForDate(e.target.value)}
              >
                <option value="">+ Thêm chủ đề vào ngày {formatViShortDate(selectedDate)}...</option>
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
                <Plus size={14} /> Thêm vào ngày này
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
                  {day.totalCards > 0 && (
                    <span className={`pill ${badge.cls}`}>{day.totalCards} thẻ</span>
                  )}
                </button>

                <div className="week-day-topics">
                  {day.activeTopics.length === 0 ? (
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
                          <span className="week-topic-name">{item.topic.title}</span>
                          {item.totalPlannedCards > 0 && (
                            <span className="week-topic-count">{item.totalPlannedCards}</span>
                          )}
                        </button>

                        {allowEdit && !day.isPast && (
                          <div className="week-topic-actions">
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
              const totalCount = summary?.totalCards ?? 0;

              const heatLevel =
                isPast || isToday
                  ? totalCount <= 0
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
                  title={`${formatViFullDate(dateStr)}: ${activeTopics
                    .map((t: { topic: Topic }) => t.topic.title)
                    .join(', ')}`}
                >
                  <div className="calendar-cell-top">
                    <span className="calendar-day-num">{day}</span>
                    {totalCount > 0 && (
                      <span className={isPast ? 'calendar-rev-dot' : 'calendar-due-tag'}>
                        {totalCount}
                      </span>
                    )}
                  </div>

                  {activeTopics.length > 0 && (
                    <div className="calendar-topic-dots-row">
                      {activeTopics.slice(0, compactDashboard ? 3 : 2).map((item: { topic: Topic }) => (
                        <span
                          key={item.topic.id}
                          className="calendar-mini-topic-pill"
                          style={{ borderLeftColor: item.topic.color }}
                        >
                          {item.topic.title}
                        </span>
                      ))}
                      {activeTopics.length > (compactDashboard ? 3 : 2) && (
                        <span className="calendar-more-tag">
                          +{activeTopics.length - (compactDashboard ? 3 : 2)}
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
            <div className="toolbar-row">
              <strong className="small-text">
                Ngày {formatViFullDate(selectedDate)} {selectedDate === todayStr && '(Hôm nay)'}
              </strong>
              <div className="toolbar-group">
                <span className="small-text muted-text">
                  {daySchedule.isPast
                    ? `${daySchedule.totalCards} lượt đã ôn`
                    : `${daySchedule.activeTopics.length} chủ đề • ${daySchedule.totalCards} thẻ`}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setViewMode('day')}
                >
                  Xem chi tiết ngày
                </button>
              </div>
            </div>

            {daySchedule.activeTopics.length === 0 ? (
              <p className="small-text muted-text">
                {daySchedule.isPast
                  ? 'Không có nhật ký ôn tập trong ngày này.'
                  : 'Chưa có chủ đề nào xếp vào ngày này.'}
              </p>
            ) : (
              <div className="calendar-topic-list">
                {daySchedule.activeTopics.map((r) => (
                  <div key={r.topic.id} className="calendar-topic-item">
                    <span
                      className="topic-dot"
                      style={{ backgroundColor: r.topic.color }}
                    />
                    <span className="calendar-topic-name">{r.topic.title}</span>
                    <span className="pill">{r.totalPlannedCards} thẻ</span>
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
