import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Brain,
  CalendarClock,
  Clock,
  Flame,
  Headphones,
  Layers,
  Minus,
  PanelLeftOpen,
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
  computeThreePillarSummary,
  getSkillLabel,
} from '../../lib/analytics';
import { FocusExpandBox } from '../common/FocusExpandBox';
import { StudioSwitcher } from '../../core/components/StudioSwitcher';
import { MonthlyCalendarCard } from './dashboard/MonthlyCalendarCard';
import { TopicsStatusTable } from './dashboard/TopicsStatusTable';

interface DashboardTabProps {
  isSidebarHidden?: boolean;
  onShowSidebar?: () => void;
  onOpenSync?: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  isSidebarHidden = false,
  onShowSidebar,
  onOpenSync,
}) => {
  const {
    state,
    user,
    lanSyncConnected,
    syncStatus,
    selectedCourseId,
    setSelectedCourseId,
    setActiveTab,
    startTodaySession,
    openReviewSchedule,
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

  const pillars = useMemo(
    () => computeThreePillarSummary(state, selectedCourseId),
    [state, selectedCourseId]
  );

  const syncLabel = useMemo(() => {
    if (!user) {
      return lanSyncConnected ? 'Đã đồng bộ LAN (PC ↔ ĐT)' : 'Chưa đồng bộ Cloud';
    }
    if (syncStatus.isSyncing) return 'Đang lưu...';
    if (syncStatus.error) return 'Lỗi đồng bộ';
    if (syncStatus.lastSyncedAt) {
      const hhmm = new Date(syncStatus.lastSyncedAt).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Bangkok',
      });
      return `Cloud ${hhmm}`;
    }
    return 'Đã kết nối Cloud';
  }, [user, lanSyncConnected, syncStatus]);

  const totalDueDisplay = todayQueue.overdueCards.length + todayQueue.dueReviewCards.length;

  return (
    <div className="dashboard-scroll">
      {/* THANH TRÊN: Nút mở lại sidebar (nếu đang ẩn) + Bộ lọc course + Ô tìm kiếm + Trạng thái đồng bộ */}
      <header className="dashboard-topbar">
        <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
          {isSidebarHidden && onShowSidebar && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onShowSidebar}
              title="Hiện thanh điều hướng bên trái (Alt+B hoặc Ctrl+\)"
            >
              <PanelLeftOpen size={15} /> Hiện menu
            </button>
          )}
          <StudioSwitcher compact />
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
          <button
            type="button"
            onClick={onOpenSync}
            className={`pill ${
              syncStatus.error
                ? 'pill-rose'
                : user || lanSyncConnected
                  ? 'pill-teal'
                  : 'pill-amber'
            }`}
            style={{ border: 'none', cursor: onOpenSync ? 'pointer' : 'default' }}
            title={
              syncStatus.error ??
              (user ? 'Bấm để xem hoặc đồng bộ Cloud ngay' : 'Bấm để đăng nhập Supabase Cloud')
            }
          >
            {syncLabel}
          </button>
        </div>
      </header>

      <div className="dashboard-bento-grid">
        {/* ① HÔM NAY (vùng hành động duy nhất) */}
        <FocusExpandBox
          title="Phiên học Hôm nay"
          subtitle="Tổng hợp thẻ đến hạn và mục tiêu luyện tập"
          className="dashboard-region-today"
        >
          {({ expandButton }) => (
            <section className="today-hero-card">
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

                <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-light-solid today-cta-desktop"
                    onClick={startTodaySession}
                    disabled={todayQueue.allSessionCards.length === 0}
                  >
                    <Play size={17} /> Bắt đầu phiên hôm nay ({todayQueue.allSessionCards.length} thẻ)
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openReviewSchedule({ tab: 'overall' })}
                  >
                    <CalendarClock size={15} /> Sắp xếp lịch
                  </button>
                  {expandButton}
                </div>
              </div>

              <div className="today-goal-line">
                <Target size={15} />
                <span>
                  Mục tiêu luyện tập hôm nay: <strong>{insights.recommendedAction.title}</strong>, mục
                  tiêu đúng ≥ 80%
                </span>
              </div>
            </section>
          )}
        </FocusExpandBox>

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

        {/* ②B TỔNG KẾT & THEO DÕI 3 PHẦN: TỪ VỰNG · TƯ DUY · NGHE */}
        <FocusExpandBox
          title="Tổng kết theo dõi 3 phần (Từ vựng · Tư duy · Nghe)"
          subtitle="Theo dõi tiến độ độc lập từng kỹ năng"
          className="dashboard-region-pillars"
        >
          {({ expandButton }) => (
            <section className="card stack-md">
              <div className="card-header">
                <div>
                  <h3>Tổng kết theo từng phần học</h3>
                  <p className="small-text muted-text">
                    Chia tách rõ ràng để theo dõi tiến độ Từ vựng, Luyện tư duy và Luyện nghe
                  </p>
                </div>
                {expandButton}
              </div>

              <div className="dashboard-pillars-grid">
                {/* Pillar 1: Từ vựng */}
                <div className="pillar-summary-card is-vocab">
                  <div className="toolbar-row">
                    <div className="toolbar-group">
                      <span className="pillar-icon-badge is-vocab">
                        <Layers size={16} />
                      </span>
                      <div>
                        <strong>Từ vựng (Ôn thẻ SRS)</strong>
                        <div className="small-text muted-text">
                          {pillars.vocab.totalTopics} chủ đề • {pillars.vocab.totalCards} thẻ
                        </div>
                      </div>
                    </div>
                    <span className="pill pill-blue">
                      {pillars.vocab.accuracyPct !== null
                        ? `${pillars.vocab.accuracyPct}% đúng`
                        : 'Chưa ôn'}
                    </span>
                  </div>

                  <div className="pillar-stat-row">
                    <div>
                      <strong>{pillars.vocab.masteredCards}</strong>
                      <span>Đã thuộc</span>
                    </div>
                    <div>
                      <strong>{pillars.vocab.learningCards}</strong>
                      <span>Đang nhớ</span>
                    </div>
                    <div>
                      <strong className={pillars.vocab.dueTodayCount > 0 ? 'accent-text-rose' : ''}>
                        {pillars.vocab.dueTodayCount}
                      </strong>
                      <span>Cần ôn hôm nay</span>
                    </div>
                  </div>

                  <div className="toolbar-group small-text" style={{ flexWrap: 'wrap' }}>
                    <span className="pill pill-soft">Ôn thẻ: {pillars.vocab.groupCounts.review}</span>
                    <span className="pill pill-soft">Tư duy: {pillars.vocab.groupCounts.deliberate}</span>
                    <span className="pill pill-soft">Dịch: {pillars.vocab.groupCounts.translation}</span>
                    <span className="pill pill-soft">Nghe: {pillars.vocab.groupCounts.listening}</span>
                  </div>

                  <div className="toolbar-row" style={{ marginTop: 'auto', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setActiveTab('flashcards')}
                    >
                      Ôn thẻ ngay <ArrowRight size={13} />
                    </button>
                    <div className="toolbar-group">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => openReviewSchedule({ tab: 'topics-srs' })}
                      >
                        <CalendarClock size={13} /> Xếp lịch SRS
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setActiveTab('library')}
                      >
                        <BookOpen size={13} /> Thư viện
                      </button>
                    </div>
                  </div>
                </div>

                {/* Pillar 2: Tư duy & Dịch */}
                <div className="pillar-summary-card is-thinking">
                  <div className="toolbar-row">
                    <div className="toolbar-group">
                      <span className="pillar-icon-badge is-thinking">
                        <Brain size={16} />
                      </span>
                      <div>
                        <strong>Tư duy &amp; Luyện dịch</strong>
                        <div className="small-text muted-text">
                          {pillars.thinking.totalSessions} bài tư duy • {pillars.thinking.notedVocabCount} từ note
                        </div>
                      </div>
                    </div>
                    <span className="pill pill-purple">
                      {pillars.thinking.avgScorePct !== null
                        ? `${pillars.thinking.avgScorePct}% TB`
                        : `${pillars.thinking.practiceLogsCount} lượt`}
                    </span>
                  </div>

                  <div className="pillar-stat-row">
                    <div>
                      <strong>{pillars.thinking.inProgressCount}</strong>
                      <span>Chưa xong</span>
                    </div>
                    <div>
                      <strong className="accent-text-teal">{pillars.thinking.completedCount}</strong>
                      <span>Hoàn thành</span>
                    </div>
                    <div>
                      <strong>{pillars.thinking.archivedCount}</strong>
                      <span>Chờ lưu trữ</span>
                    </div>
                  </div>

                  <div className="small-text muted-text">
                    Bài luyện dịch đoạn văn hoàn thành:{' '}
                    <strong>
                      {pillars.thinking.translationDoneCount}/{pillars.thinking.translationTotalCount}
                    </strong>{' '}
                    bài
                  </div>

                  <div className="toolbar-row" style={{ marginTop: 'auto', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setActiveTab('practice')}
                    >
                      Mở Luyện tư duy <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openReviewSchedule({ tab: 'overall', pillar: 'thinking' })}
                    >
                      <CalendarClock size={13} /> Sắp xếp lịch
                    </button>
                  </div>
                </div>

                {/* Pillar 3: Nghe */}
                <div className="pillar-summary-card is-listening">
                  <div className="toolbar-row">
                    <div className="toolbar-group">
                      <span className="pillar-icon-badge is-listening">
                        <Headphones size={16} />
                      </span>
                      <div>
                        <strong>Luyện nghe (Listening)</strong>
                        <div className="small-text muted-text">
                          {pillars.listening.myVideosCount} bài của tôi / {pillars.listening.totalVideos} video
                        </div>
                      </div>
                    </div>
                    <span className="pill pill-teal">
                      {pillars.listening.avgQuizScorePct !== null
                        ? `Quiz ${pillars.listening.avgQuizScorePct}%`
                        : `${pillars.listening.listeningMinutes} phút`}
                    </span>
                  </div>

                  <div className="pillar-stat-row">
                    <div>
                      <strong>{pillars.listening.inProgressCount}</strong>
                      <span>Đang nghe</span>
                    </div>
                    <div>
                      <strong className="accent-text-teal">{pillars.listening.completedCount}</strong>
                      <span>Hoàn thành</span>
                    </div>
                    <div>
                      <strong>{pillars.listening.archivedCount}</strong>
                      <span>Chờ lưu trữ</span>
                    </div>
                  </div>

                  <div className="small-text muted-text">
                    Đã chép <strong>{pillars.listening.dictatedLines}</strong> câu Dictation • Nói{' '}
                    <strong>{pillars.listening.shadowedLines}</strong> câu Shadowing
                  </div>

                  <div className="toolbar-row" style={{ marginTop: 'auto', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setActiveTab('listening')}
                    >
                      Mở Luyện nghe <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openReviewSchedule({ tab: 'overall', pillar: 'listening' })}
                    >
                      <CalendarClock size={13} /> Sắp xếp lịch
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}
        </FocusExpandBox>

        {/* ③ LỊCH THÁNG (bên trái trên máy tính) */}
        <FocusExpandBox
          title="Lịch học theo tháng"
          subtitle="Bấm vào ngày để xem chi tiết & sắp lịch ôn"
          className="dashboard-region-calendar"
        >
          <MonthlyCalendarCard />
        </FocusExpandBox>

        {/* ⑤ LUYỆN TẬP CÓ CHỦ ĐÍCH (bên phải trên máy tính) */}
        <FocusExpandBox
          title="Luyện tập có chủ đích (Deliberate Practice)"
          subtitle="Tổng hợp từ dữ liệu làm bài thực tế"
          className="dashboard-region-deliberate"
        >
          {({ expandButton }) => (
            <section className="card stack-md">
              <div className="card-header">
                <div>
                  <h3>Luyện tập có chủ đích (Deliberate Practice)</h3>
                  <p className="small-text muted-text">Tổng hợp từ dữ liệu làm bài thực tế</p>
                </div>
                {expandButton}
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
          )}
        </FocusExpandBox>

        {/* ④ BẢNG TẤT CẢ CHỦ ĐỀ (full width ở dưới trên desktop; thứ 3 trên mobile) */}
        <FocusExpandBox
          title="Bảng trạng thái tất cả Chủ đề"
          subtitle="Theo dõi hạn ôn & tiến độ từng chủ đề"
          className="dashboard-region-table"
        >
          <TopicsStatusTable searchQuery={searchQuery} />
        </FocusExpandBox>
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
