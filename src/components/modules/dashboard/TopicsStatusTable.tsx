import React, { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { buildTopicSummaries, TopicUrgencyStatus } from '../../../lib/analytics';
import { TOPIC_PRIORITY_PRESETS } from '../../../lib/srs';
import { Topic } from '../../../types';
import { TopicSrsScheduleModal } from '../../common/TopicSrsScheduleModal';

interface TopicsStatusTableProps {
  searchQuery: string;
}

export const TopicsStatusTable: React.FC<TopicsStatusTableProps> = ({ searchQuery }) => {
  const { state, selectedCourseId, setSelectedCourseId, openTopicReview, openReviewSchedule } = useApp();
  const [statusFilter, setStatusFilter] = useState<'all' | TopicUrgencyStatus>('all');
  const [scheduleTopic, setScheduleTopic] = useState<Topic | null>(null);

  const rows = useMemo(() => {
    const base = buildTopicSummaries(state, selectedCourseId);
    const q = searchQuery.trim().toLowerCase();
    return base.filter((row) => {
      const matchStatus = statusFilter === 'all' || row.status === statusFilter;
      const matchQuery =
        !q ||
        row.topic.title.toLowerCase().includes(q) ||
        (row.course?.title.toLowerCase().includes(q) ?? false);
      return matchStatus && matchQuery;
    });
  }, [state, selectedCourseId, statusFilter, searchQuery]);

  const statusPillClass = (status: TopicUrgencyStatus) => {
    if (status === 'Quá hạn') return 'pill-rose';
    if (status === 'Hôm nay') return 'pill-amber';
    if (status === 'Sắp tới') return 'pill-blue';
    return 'pill-teal';
  };

  const formatNextDue = (days: number | null) => {
    if (days === null) return '—';
    if (days < 0) return `Quá ${Math.abs(days)} ngày`;
    if (days === 0) return 'Hôm nay';
    return `${days} ngày`;
  };

  return (
    <section className="card stack-md dashboard-region-table">
      <div className="card-header">
        <div>
          <h3>Bảng tất cả chủ đề</h3>
          <p className="small-text muted-text">
            Sắp xếp theo mức khẩn cấp: Quá hạn → Hôm nay → Sắp tới → Ổn
          </p>
        </div>

        <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openReviewSchedule({ tab: 'topics-srs' })}
          >
            <CalendarClock size={14} /> Sắp xếp toàn bộ SRS
          </button>
          <select
            aria-label="Lọc theo course"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="compact-select"
          >
            <option value="all">Tất cả course</option>
            {state.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TopicUrgencyStatus)}
            className="compact-select"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="Quá hạn">Quá hạn</option>
            <option value="Hôm nay">Hôm nay</option>
            <option value="Sắp tới">Sắp tới</option>
            <option value="Ổn">Ổn</option>
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="empty-box">
          <p className="muted-text">Không có chủ đề nào khớp bộ lọc hiện tại.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="topic-table-wrap">
            <table className="topic-table">
              <thead>
                <tr>
                  <th>Chủ đề</th>
                  <th>Course</th>
                  <th>Phân bố (Mới / Học / Thuộc)</th>
                  <th>Đến hạn hôm nay</th>
                  <th>Hạn kế tiếp</th>
                  <th>Độ nhớ</th>
                  <th>Lịch SRS</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const total = Math.max(row.totalCards, 1);
                  const newPct = (row.newCount / total) * 100;
                  const learnPct = (row.learningCount / total) * 100;
                  const masterPct = (row.masteredCount / total) * 100;

                  return (
                    <tr key={row.topic.id}>
                      <td>
                        <div className="table-topic-cell">
                          <span
                            className="topic-dot"
                            style={{ backgroundColor: row.topic.color }}
                          />
                          <div>
                            <strong>{row.topic.title}</strong>
                            <div className="small-text muted-text">{row.totalCards} thẻ</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="pill">{row.course?.title ?? 'Tiếng Anh'}</span>
                      </td>
                      <td>
                        <div className="dist-cell">
                          <div className="stacked-bar" title={`Mới: ${row.newCount} | Đang học: ${row.learningCount} | Đã thuộc: ${row.masteredCount}`}>
                            <div className="seg-new" style={{ width: `${newPct}%` }} />
                            <div className="seg-learning" style={{ width: `${learnPct}%` }} />
                            <div className="seg-mastered" style={{ width: `${masterPct}%` }} />
                          </div>
                          <span className="small-text muted-text">
                            {row.newCount} / {row.learningCount} / {row.masteredCount}
                          </span>
                        </div>
                      </td>
                      <td>
                        <strong>{row.dueTodayCount}</strong>
                      </td>
                      <td>{formatNextDue(row.nextDueDays)}</td>
                      <td>{row.retentionPct !== null ? `${row.retentionPct}%` : '—'}</td>
                      <td>
                        <button
                          type="button"
                          className={`pill ${row.topic.srsSchedule?.enabled ? 'pill-blue' : 'pill-soft'}`}
                          style={{ border: 'none', cursor: 'pointer' }}
                          onClick={() => setScheduleTopic(row.topic)}
                          title="Điều chỉnh lịch Spaced Repetition cho chủ đề này"
                        >
                          <CalendarClock size={12} />{' '}
                          {row.topic.srsSchedule?.enabled
                            ? `${TOPIC_PRIORITY_PRESETS[row.topic.srsSchedule.priority].shortLabel} (${row.topic.srsSchedule.dailyNewLimit}/ng)`
                            : 'Mặc định'}
                        </button>
                      </td>
                      <td>
                        <span className={`pill ${statusPillClass(row.status)}`}>{row.status}</span>
                      </td>
                      <td>
                        <div className="toolbar-group">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setScheduleTopic(row.topic)}
                            title="Điều chỉnh lịch SRS"
                          >
                            Lịch
                          </button>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => openTopicReview(row.topic.id)}
                          >
                            Ôn
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="topic-mobile-cards">
            {rows.map((row) => {
              const total = Math.max(row.totalCards, 1);
              return (
                <div key={row.topic.id} className="topic-mobile-card">
                  <div className="toolbar-row">
                    <div className="table-topic-cell">
                      <span
                        className="topic-dot"
                        style={{ backgroundColor: row.topic.color }}
                      />
                      <strong>{row.topic.title}</strong>
                    </div>
                    <span className={`pill ${statusPillClass(row.status)}`}>{row.status}</span>
                  </div>

                  <div className="small-text muted-text">
                    {row.course?.title ?? 'Tiếng Anh'} • Đến hạn: <strong>{row.dueTodayCount}</strong> •
                    Hạn kế: {formatNextDue(row.nextDueDays)} • Độ nhớ:{' '}
                    {row.retentionPct !== null ? `${row.retentionPct}%` : '—'}
                  </div>

                  <div className="stacked-bar">
                    <div className="seg-new" style={{ width: `${(row.newCount / total) * 100}%` }} />
                    <div
                      className="seg-learning"
                      style={{ width: `${(row.learningCount / total) * 100}%` }}
                    />
                    <div
                      className="seg-mastered"
                      style={{ width: `${(row.masteredCount / total) * 100}%` }}
                    />
                  </div>

                  <div className="toolbar-row">
                    <span className="small-text muted-text">
                      Mới {row.newCount} / Học {row.learningCount} / Thuộc {row.masteredCount}
                    </span>
                    <div className="toolbar-group">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setScheduleTopic(row.topic)}
                      >
                        <CalendarClock size={13} /> Lịch
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => openTopicReview(row.topic.id)}
                      >
                        Ôn
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
      {scheduleTopic && (
        <TopicSrsScheduleModal
          topic={scheduleTopic}
          onClose={() => setScheduleTopic(null)}
        />
      )}
    </section>
  );
};
