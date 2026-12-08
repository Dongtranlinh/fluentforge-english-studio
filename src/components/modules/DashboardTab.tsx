import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Flame,
  Minus,
  Play,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildDeliberateInsights,
  buildTodaySessionQueue,
  computeFourMetrics,
  getSkillLabel,
} from '../../lib/analytics';
import { MonthlyCalendarCard } from './dashboard/MonthlyCalendarCard';
import { TopicsStatusTable } from './dashboard/TopicsStatusTable';

export const DashboardTab: React.FC = () => {
  const {
    state,
    user,
    syncStatus,
    selectedCourseId,
    setSelectedCourseId,
    startTodaySession,
    openPracticeSkill,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');

  const todayQueue = useMemo(
    () => buildTodaySessionQueue(state, selectedCourseId),
    [state, selectedCourseId]
  );

  const metrics = useMemo(
    () => computeFourMetrics(state, selectedCourseId),
    [state, selectedCourseId]
  );

  const insights = useMemo(
    () => buildDeliberateInsights(state, selectedCourseId),
    [state, selectedCourseId]
  );

  const syncLabel = useMemo(() => {
    if (!user) return 'Chế độ Local';
    if (syncStatus.isSyncing) return 'Đang lưu...';
    if (syncStatus.error) return 'Lỗi đồng bộ';
    if (syncStatus.lastSyncedAt) {
      const hhmm = new Date(syncStatus.lastSyncedAt).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Bangkok',
      });
      return `Đã lưu ${hhmm}`;
    }
    return 'Đã kết nối Cloud';
  }, [user, syncStatus]);

  const totalDueDisplay = todayQueue.overdueCards.length + todayQueue.dueReviewCards.length;

  return (
    <div className="dashboard-scroll">
      {/* THANH TRÊN: Bộ lọc course + Ô tìm kiếm + Trạng thái đồng bộ */}
      <header className="dashboard-topbar">
        <div className="course-filter-strip" role="tablist" aria-label="Lọc theo course">
          <button
            className={`course-pill ${selectedCourseId === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedCourseId('all')}
          >
            Tất cả
          </button>
          {state.courses.map((course) => (
            <button
              key={course.id}
              className={`course-pill ${selectedCourseId === course.id ? 'active' : ''}`}
              onClick={() => setSelectedCourseId(course.id)}
            >
              {course.title}
            </button>
          ))}
        </div>

        <div className="dashboard-top-right">
          <div className="topbar-search">
            <Search size={15} className="muted-text" />
            <input
              placeholder="Tìm chủ đề..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <span
            className={`pill ${
              syncStatus.error ? 'pill-rose' : user ? 'pill-teal' : 'pill-soft'
            }`}
            title={syncStatus.error ?? undefined}
          >
            {syncLabel}
          </span>
        </div>
      </header>

      <div className="dashboard-bento-grid">
        {/* ① HÔM NAY (vùng hành động duy nhất) */}
        <section className="today-hero-card dashboard-region-today">
          <div className="today-hero-main">
            <div className="today-counts-row">
              <div className="today-count-item">
                <strong>{totalDueDisplay}</strong>
                <span>Đến hạn hôm nay</span>
              </div>
              <div className="today-count-item">
                <strong>{todayQueue.newToLearnCards.length}</strong>
                <span>Thẻ mới sẽ học</span>
              </div>
              <div className="today-count-item">
                <strong className={todayQueue.overdueCards.length > 0 ? 'error-text' : ''}>
                  {todayQueue.overdueCards.length}
                </strong>
                <span>Quá hạn</span>
              </div>
              <div className="today-count-item">
                <strong>{todayQueue.estimatedMinutes} phút</strong>
                <span>Thời gian ước tính</span>
              </div>
            </div>

            <button
              className="btn btn-light-solid today-cta-desktop"
              onClick={startTodaySession}
              disabled={todayQueue.allSessionCards.length === 0}
            >
              <Play size={17} /> Bắt đầu phiên hôm nay ({todayQueue.allSessionCards.length} thẻ)
            </button>
          </div>

          <div className="today-goal-line">
            <Target size={15} />
            <span>
              Mục tiêu luyện tập hôm nay: <strong>{insights.recommendedAction.title}</strong>, mục
              tiêu đúng ≥ 80%
            </span>
          </div>
        </section>

        {/* ② BỐN CHỈ SỐ */}
        <section className="four-metrics-grid dashboard-region-metrics">
          <div className="metric-card">
            <span className="metric-label">Độ nhớ 30 ngày</span>
            <strong className="metric-value">
              {metrics.retention30d !== null ? `${metrics.retention30d}%` : '—'}
            </strong>
          </div>
          <div className="metric-card">
            <span className="metric-label">Giờ học tuần này</span>
            <strong className="metric-value">{metrics.weeklyHoursLabel}</strong>
          </div>
          <div className="metric-card">
            <span className="metric-label">Chuỗi ngày học liên tiếp</span>
            <strong className="metric-value">
              <Flame size={17} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
              {metrics.streakDays} ngày
            </strong>
          </div>
          <div className="metric-card">
            <span className="metric-label">Tồn đọng (quá hạn)</span>
            <strong className={`metric-value ${metrics.overdueCount > 0 ? 'error-text' : ''}`}>
              {metrics.overdueCount} thẻ
            </strong>
          </div>
        </section>

        {/* ③ LỊCH THÁNG (bên trái trên máy tính) */}
        <MonthlyCalendarCard />

        {/* ⑤ LUYỆN TẬP CÓ CHỦ ĐÍCH (bên phải trên máy tính) */}
        <section className="card stack-md dashboard-region-deliberate">
          <div className="card-header">
            <div>
              <h3>Luyện tập có chủ đích (Deliberate Practice)</h3>
              <p className="small-text muted-text">Tổng hợp từ dữ liệu làm bài thực tế</p>
            </div>
          </div>

          {/* Top 3 kỹ năng yếu nhất */}
          <div className="stack-sm">
            <span className="small-text muted-text" style={{ fontWeight: 700 }}>
              Top 3 kỹ năng yếu nhất
            </span>
            {insights.weakestSkills.map((sk) => (
              <button
                key={sk.mode}
                className="deliberate-row-btn"
                onClick={() => openPracticeSkill(sk.mode)}
              >
                <div className="deliberate-row-main">
                  <strong>{sk.label}</strong>
                  <span className="small-text muted-text">
                    {sk.accuracy !== null
                      ? `Độ chính xác ${sk.accuracy}% (${sk.attempts} lượt)`
                      : 'Chưa có lượt luyện'}
                  </span>
                </div>
                <span className="trend-chip">
                  {sk.trend === 'up' && (
                    <>
                      <ArrowUpRight size={14} className="accent-text-teal" /> Tăng
                    </>
                  )}
                  {sk.trend === 'down' && (
                    <>
                      <ArrowDownRight size={14} className="error-text" /> Giảm
                    </>
                  )}
                  {sk.trend === 'flat' && (
                    <>
                      <Minus size={14} /> Ổn định
                    </>
                  )}
                  {sk.trend === 'none' && <ArrowRight size={14} />}
                </span>
              </button>
            ))}
          </div>

          {/* Các lỗi lặp lại gần đây */}
          <div className="stack-sm">
            <span className="small-text muted-text" style={{ fontWeight: 700 }}>
              Lỗi lặp lại gần đây
            </span>
            {insights.repeatedMistakes.length === 0 ? (
              <p className="small-text muted-text">
                Chưa ghi nhận lỗi sai gần đây. Hãy làm bài luyện tập để hệ thống theo dõi lỗi.
              </p>
            ) : (
              insights.repeatedMistakes.map((err) => (
                <button
                  key={err.key}
                  className="deliberate-row-btn"
                  onClick={() =>
                    openPracticeSkill(
                      err.mode === 'flashcard' ? 'learn' : err.mode,
                      err.topicId
                    )
                  }
                >
                  <AlertCircle size={15} className="error-text" />
                  <div className="deliberate-row-main">
                    <strong>{err.target}</strong>
                    <span className="small-text muted-text">
                      {getSkillLabel(err.mode)} • {err.reason}
                    </span>
                  </div>
                  <span className="pill pill-rose">{err.count}x</span>
                </button>
              ))
            )}
          </div>

          {/* Gợi ý bài luyện tiếp theo */}
          <button
            className="next-practice-card"
            onClick={() =>
              openPracticeSkill(
                insights.recommendedAction.mode,
                insights.recommendedAction.topicId
              )
            }
          >
            <div className="stack-sm" style={{ textAlign: 'left', flex: 1 }}>
              <span className="small-text" style={{ fontWeight: 700 }}>
                <Sparkles size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Gợi ý bài
                luyện tiếp theo
              </span>
              <strong>{insights.recommendedAction.title}</strong>
              <span className="small-text muted-text">{insights.recommendedAction.detail}</span>
            </div>
            <ArrowRight size={16} />
          </button>
        </section>

        {/* ④ BẢNG TẤT CẢ CHỦ ĐỀ (full width ở dưới trên desktop; thứ 3 trên mobile) */}
        <TopicsStatusTable searchQuery={searchQuery} />
      </div>

      {/* Mobile fixed CTA button at bottom */}
      <div className="mobile-fixed-cta">
        <button
          className="btn btn-primary full-width"
          onClick={startTodaySession}
          disabled={todayQueue.allSessionCards.length === 0}
        >
          <Clock size={16} /> Bắt đầu phiên hôm nay ({todayQueue.allSessionCards.length} thẻ •{' '}
          {todayQueue.estimatedMinutes}p)
        </button>
      </div>
    </div>
  );
};
