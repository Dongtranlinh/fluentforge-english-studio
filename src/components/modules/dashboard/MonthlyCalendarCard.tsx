import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getScopedData } from '../../../lib/analytics';
import { getCardDueDateBangkok } from '../../../lib/srs';
import { getBangkokDateString, getBangkokMonthParts } from '../../../lib/time';

export const MonthlyCalendarCard: React.FC = () => {
  const { state, selectedCourseId, openTopicReview } = useApp();
  const todayStr = getBangkokDateString();
  const [todayYear, todayMonth] = todayStr.split('-').map(Number);

  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth0, setViewMonth0] = useState(todayMonth - 1);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const { topics, cards, logs } = useMemo(
    () => getScopedData(state, selectedCourseId),
    [state, selectedCourseId]
  );

  const monthMeta = useMemo(
    () => getBangkokMonthParts(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  // Past reviews per day + future due cards per day
  const calendarData = useMemo(() => {
    const reviewsByDay = new Map<string, number>();
    const practicedTopicsByDay = new Map<string, Map<string, number>>();

    for (const log of logs) {
      reviewsByDay.set(log.date, (reviewsByDay.get(log.date) ?? 0) + log.itemsCount);
      if (log.topicId) {
        let tMap = practicedTopicsByDay.get(log.date);
        if (!tMap) {
          tMap = new Map();
          practicedTopicsByDay.set(log.date, tMap);
        }
        tMap.set(log.topicId, (tMap.get(log.topicId) ?? 0) + log.itemsCount);
      }
    }

    const dueByDay = new Map<string, number>();
    const dueTopicsByDay = new Map<string, Map<string, number>>();
    for (const card of cards) {
      const dueDate = getCardDueDateBangkok(card);
      dueByDay.set(dueDate, (dueByDay.get(dueDate) ?? 0) + 1);
      let tMap = dueTopicsByDay.get(dueDate);
      if (!tMap) {
        tMap = new Map();
        dueTopicsByDay.set(dueDate, tMap);
      }
      tMap.set(card.topicId, (tMap.get(card.topicId) ?? 0) + 1);
    }

    return { reviewsByDay, practicedTopicsByDay, dueByDay, dueTopicsByDay };
  }, [logs, cards]);

  const topicMap = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);

  const selectedDayDetails = useMemo(() => {
    const isPast = selectedDate < todayStr;
    const map = isPast
      ? calendarData.practicedTopicsByDay.get(selectedDate)
      : calendarData.dueTopicsByDay.get(selectedDate);

    const rows = map
      ? Array.from(map.entries())
          .map(([topicId, count]) => ({
            topicId,
            topic: topicMap.get(topicId),
            count,
          }))
          .filter((r) => Boolean(r.topic))
          .sort((a, b) => b.count - a.count)
      : [];

    const reviewsCount = calendarData.reviewsByDay.get(selectedDate) ?? 0;
    const dueCount = calendarData.dueByDay.get(selectedDate) ?? 0;

    return { isPast, rows, reviewsCount, dueCount };
  }, [selectedDate, todayStr, calendarData, topicMap]);

  const changeMonth = (delta: number) => {
    const d = new Date(Date.UTC(viewYear, viewMonth0 + delta, 1));
    setViewYear(d.getUTCFullYear());
    setViewMonth0(d.getUTCMonth());
  };

  const getHeatLevel = (count: number) => {
    if (count <= 0) return 0;
    if (count <= 3) return 1;
    if (count <= 8) return 2;
    if (count <= 15) return 3;
    return 4;
  };

  const cells: (number | null)[] = [];
  for (let i = 0; i < monthMeta.firstWeekdayMon0; i += 1) cells.push(null);
  for (let day = 1; day <= monthMeta.daysInMonth; day += 1) cells.push(day);

  return (
    <section className="card stack-md dashboard-region-calendar">
      <div className="card-header">
        <div>
          <h3>
            <Calendar size={17} /> Lịch tháng
          </h3>
          <p className="small-text muted-text">
            Ngày đã qua: độ đậm theo lượt ôn • Ngày tới: số thẻ dự kiến đến hạn
          </p>
        </div>
        <div className="toolbar-group">
          <button className="icon-btn" onClick={() => changeMonth(-1)} title="Tháng trước">
            <ChevronLeft size={16} />
          </button>
          <strong className="small-text">
            Tháng {viewMonth0 + 1}/{viewYear}
          </strong>
          <button className="icon-btn" onClick={() => changeMonth(1)} title="Tháng sau">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="calendar-weekdays">
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="calendar-grid">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="calendar-cell is-empty" />;
          }
          const dateStr = `${monthMeta.monthPrefix}-${String(day).padStart(2, '0')}`;
          const isToday = dateStr === todayStr;
          const isPast = dateStr < todayStr;
          const isFuture = dateStr > todayStr;
          const isSelected = dateStr === selectedDate;

          const reviewCount = calendarData.reviewsByDay.get(dateStr) ?? 0;
          const dueCount = calendarData.dueByDay.get(dateStr) ?? 0;
          const heatLevel = !isFuture ? getHeatLevel(reviewCount) : 0;

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => setSelectedDate(dateStr)}
              className={`calendar-cell heat-${heatLevel} ${isToday ? 'is-today' : ''} ${
                isSelected ? 'is-selected' : ''
              } ${isFuture ? 'is-future' : ''}`}
              title={
                isPast
                  ? `${dateStr}: ${reviewCount} lượt ôn`
                  : `${dateStr}: ${dueCount} thẻ đến hạn`
              }
            >
              <span className="calendar-day-num">{day}</span>
              {(isFuture || isToday) && dueCount > 0 && (
                <span className="calendar-due-tag">{dueCount}</span>
              )}
              {isPast && reviewCount > 0 && (
                <span className="calendar-rev-dot">{reviewCount}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="calendar-legend-row">
        <span className="small-text muted-text">Ít</span>
        {[0, 1, 2, 3, 4].map((lv) => (
          <span key={lv} className={`legend-swatch heat-${lv}`} />
        ))}
        <span className="small-text muted-text">Nhiều lượt ôn</span>
      </div>

      <div className="calendar-detail-box">
        <div className="toolbar-row">
          <strong className="small-text">
            Ngày {selectedDate.split('-').reverse().join('/')}{' '}
            {selectedDate === todayStr && '(Hôm nay)'}
          </strong>
          <span className="small-text muted-text">
            {selectedDayDetails.isPast
              ? `${selectedDayDetails.reviewsCount} lượt đã ôn`
              : `${selectedDayDetails.dueCount} thẻ đến hạn`}
          </span>
        </div>

        {selectedDayDetails.rows.length === 0 ? (
          <p className="small-text muted-text">
            {selectedDayDetails.isPast
              ? 'Không có nhật ký ôn tập trong ngày này.'
              : 'Không có thẻ đến hạn vào ngày này.'}
          </p>
        ) : (
          <div className="calendar-topic-list">
            {selectedDayDetails.rows.map((r) => (
              <div key={r.topicId} className="calendar-topic-item">
                <span
                  className="topic-dot"
                  style={{ backgroundColor: r.topic?.color ?? '#2563eb' }}
                />
                <span className="calendar-topic-name">{r.topic?.title}</span>
                <span className="pill">{r.count} thẻ</span>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => openTopicReview(r.topicId)}
                >
                  Ôn
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
