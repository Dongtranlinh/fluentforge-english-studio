import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Clock,
  Download,
  Flame,
  Layers,
  Mic,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDueCards, isCardMastered } from '../../lib/srs';

export const DashboardTab: React.FC = () => {
  const { state, user, setActiveTab, setSelectedTopicId, exportBackup } = useApp();
  const [topicFilter, setTopicFilter] = useState<'all' | 'due' | 'thinking'>('all');

  const stats = useMemo(() => {
    const dueCards = getDueCards(state.cards);
    const masteredCount = state.cards.filter(isCardMastered).length;
    const totalReviews = state.cards.reduce((sum, c) => sum + c.totalReviews, 0);
    const today = new Date().toISOString().slice(0, 10);

    const uniqueDays = Array.from(new Set(state.practiceLogs.map((l) => l.date))).sort().reverse();
    let streak = 0;
    if (uniqueDays.length > 0) {
      const cursor = new Date();
      if (!uniqueDays.includes(today)) {
        cursor.setDate(cursor.getDate() - 1);
      }
      while (uniqueDays.includes(cursor.toISOString().slice(0, 10))) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      }
    }

    const overallMasteryPct = state.cards.length
      ? Math.round((masteredCount / state.cards.length) * 100)
      : 0;

    return {
      totalCards: state.cards.length,
      dueCount: dueCards.length,
      masteredCount,
      totalReviews,
      streak,
      sessionsCount: state.thinkingSessions.length,
      overallMasteryPct,
    };
  }, [state.cards, state.practiceLogs, state.thinkingSessions.length]);

  // Build last 7 days activity series for the smooth SVG statistics chart
  const weeklyPoints = useMemo(() => {
    const dayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const result: { label: string; count: number }[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      const dayCount = state.practiceLogs
        .filter((l) => l.date === iso)
        .reduce((sum, l) => sum + l.itemsCount, 0);
      result.push({
        label: dayLabels[d.getDay()],
        count: dayCount,
      });
    }
    return result;
  }, [state.practiceLogs]);

  const chartGeometry = useMemo(() => {
    const width = 320;
    const height = 115;
    const padX = 18;
    const padY = 22;
    const maxVal = Math.max(4, ...weeklyPoints.map((p) => p.count));
    const stepX = (width - padX * 2) / Math.max(1, weeklyPoints.length - 1);

    const coords = weeklyPoints.map((p, idx) => {
      const x = padX + idx * stepX;
      const y = height - padY - (p.count / maxVal) * (height - padY * 2);
      return { x, y, ...p };
    });

    // Smooth cubic bezier path
    let path = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i += 1) {
      const curr = coords[i];
      const next = coords[i + 1];
      const midX = (curr.x + next.x) / 2;
      path += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
    }

    return { width, height, coords, path };
  }, [weeklyPoints]);

  const featuredTopic = useMemo(() => {
    return (
      state.topics.find((t) => getDueCards(state.cards, t.id).length > 0) ??
      state.topics[0] ??
      null
    );
  }, [state.topics, state.cards]);

  const featuredStats = useMemo(() => {
    if (!featuredTopic) return { pct: 0, due: 0, total: 0 };
    const cards = state.cards.filter((c) => c.topicId === featuredTopic.id);
    const due = getDueCards(state.cards, featuredTopic.id).length;
    const mastered = cards.filter(isCardMastered).length;
    const pct = cards.length ? Math.round((mastered / cards.length) * 100) : 0;
    return { pct, due, total: cards.length };
  }, [featuredTopic, state.cards]);

  const displayedTopics = useMemo(() => {
    return state.topics.filter((t) => {
      if (topicFilter === 'due') return getDueCards(state.cards, t.id).length > 0;
      if (topicFilter === 'thinking') return t.category === 'thinking-studio';
      return true;
    });
  }, [state.topics, state.cards, topicFilter]);

  const openTopicInFlashcards = (topicId: string) => {
    setSelectedTopicId(topicId);
    setActiveTab('flashcards');
  };

  const displayName = user?.email ? user.email.split('@')[0] : 'bạn';

  return (
    <div className="bento-dashboard">
      {/* LEFT MAIN COLUMN */}
      <div className="stack-lg">
        {/* Greeting Card */}
        <section className="greeting-card">
          <div>
            <h1>Hello {displayName}!</h1>
            <p className="muted-text">
              Rất vui được gặp lại. Hôm nay bạn có <strong>{stats.dueCount} thẻ SRS</strong> cần ôn
              và <strong>{stats.sessionsCount} bài luyện tư duy</strong>.
            </p>
          </div>
          <div className="greeting-illustration" aria-hidden="true">
            <svg width="112" height="92" viewBox="0 0 112 92" fill="none">
              <circle cx="62" cy="30" r="16" stroke="currentColor" strokeWidth="2.4" fill="var(--surface)" />
              <circle cx="56" cy="28" r="2.2" fill="currentColor" />
              <circle cx="68" cy="28" r="2.2" fill="currentColor" />
              <path d="M56 36C58.5 39 65.5 39 68 36" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M40 84C40 65 49 54 62 54C75 54 84 65 84 84" fill="currentColor" />
              <path d="M42 64L24 44" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="21" cy="40" r="5" stroke="currentColor" strokeWidth="2.2" fill="var(--surface)" />
              <path d="M13 33L16 37M21 29V34" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </section>

        {/* Continue Learning Strip */}
        {featuredTopic && (
          <section className="continue-strip">
            <div
              className="continue-badge-icon"
              style={{ backgroundColor: featuredTopic.color }}
            >
              <Layers size={18} />
            </div>
            <div className="continue-info">
              <strong>{featuredTopic.title}</strong>
              <span>
                {featuredStats.due} thẻ đến hạn • {featuredStats.total} từ trong bộ
              </span>
            </div>
            <div className="ring-wrap" title={`${featuredStats.pct}% thành thạo`}>
              <svg width="46" height="46" viewBox="0 0 46 46">
                <circle
                  cx="23"
                  cy="23"
                  r="18"
                  stroke="var(--border)"
                  strokeWidth="4"
                  fill="none"
                />
                <circle
                  cx="23"
                  cy="23"
                  r="18"
                  stroke="var(--text)"
                  strokeWidth="4"
                  fill="none"
                  strokeDasharray={113}
                  strokeDashoffset={113 - (113 * featuredStats.pct) / 100}
                  strokeLinecap="round"
                  transform="rotate(-90 23 23)"
                />
              </svg>
              <span>{featuredStats.pct}%</span>
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => openTopicInFlashcards(featuredTopic.id)}
            >
              Continue <ArrowRight size={14} />
            </button>
          </section>
        )}

        {/* Courses / Topics List */}
        <section className="stack-md">
          <div className="course-tabs-header">
            <div>
              <h2>Chủ đề học tập</h2>
            </div>
            <div className="course-filter-links">
              <button
                className={`course-filter-btn ${topicFilter === 'all' ? 'active' : ''}`}
                onClick={() => setTopicFilter('all')}
              >
                Tất cả ({state.topics.length})
              </button>
              <button
                className={`course-filter-btn ${topicFilter === 'due' ? 'active' : ''}`}
                onClick={() => setTopicFilter('due')}
              >
                Đến hạn ôn
              </button>
              <button
                className={`course-filter-btn ${topicFilter === 'thinking' ? 'active' : ''}`}
                onClick={() => setTopicFilter('thinking')}
              >
                Từ Luyện Tư Duy
              </button>
            </div>
          </div>

          <div className="course-row-list">
            {displayedTopics.map((topic) => {
              const topicCards = state.cards.filter((c) => c.topicId === topic.id);
              const due = getDueCards(state.cards, topic.id).length;
              const mastered = topicCards.filter(isCardMastered).length;
              const pct = topicCards.length ? Math.round((mastered / topicCards.length) * 100) : 0;

              return (
                <div key={topic.id} className="course-row-card">
                  <div
                    className="course-row-icon"
                    style={{ color: topic.color }}
                  >
                    {topic.category === 'thinking-studio' ? (
                      <Brain size={18} />
                    ) : (
                      <BookOpen size={18} />
                    )}
                  </div>
                  <div className="course-row-title">
                    <strong>{topic.title}</strong>
                    <span className="muted-text small-text">
                      {topicCards.length} từ • {topic.description || 'Flashcard SRS'}
                    </span>
                  </div>
                  <div className="course-row-meta hide-mobile">
                    <span>
                      <Clock size={13} /> {due} due
                    </span>
                    <span>
                      <Flame size={13} /> {pct}%
                    </span>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => openTopicInFlashcards(topic.id)}
                  >
                    Học ngay
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* RIGHT BENTO COLUMN */}
      <div className="stack-lg">
        {/* Dark Obsidian Bento Overall Information Card (Image 2 style) */}
        <section className="bento-dark-card">
          <div className="bento-dark-header">
            <h3>Overall Information</h3>
            <span className="pill" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}>
              Streak {stats.streak}d
            </span>
          </div>

          <div className="bento-dark-hero-nums">
            <div className="bento-hero-stat">
              <strong>{stats.totalReviews}</strong>
              <span>
                Lượt ôn
                <br />
                đã hoàn thành
              </span>
            </div>
            <div className="bento-hero-stat">
              <strong>{stats.sessionsCount}</strong>
              <span>
                Bài luyện
                <br />
                tư duy EN
              </span>
            </div>
          </div>

          <div className="bento-inset-grid">
            <div className="bento-inset-tile">
              <strong>{stats.totalCards}</strong>
              <span>Tổng từ</span>
            </div>
            <div className="bento-inset-tile">
              <strong>{stats.dueCount}</strong>
              <span>Cần ôn</span>
            </div>
            <div className="bento-inset-tile">
              <strong>{stats.masteredCount}</strong>
              <span>Thành thạo</span>
            </div>
          </div>
        </section>

        {/* Weekly Statistics Smooth Line Chart (Image 1 & 2 style) */}
        <section className="stats-chart-card">
          <div className="toolbar-row">
            <div>
              <h3>Your statistics</h3>
              <span className="small-text muted-text">Hoạt động luyện tập 7 ngày gần đây</span>
            </div>
            <span className="pill">Weekly</span>
          </div>

          <svg
            className="svg-chart-wrap"
            viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height + 20}`}
          >
            {/* Subtle horizontal guidelines */}
            {[24, 56, 88].map((gy) => (
              <line
                key={gy}
                x1="12"
                y1={gy}
                x2={chartGeometry.width - 12}
                y2={gy}
                stroke="var(--border)"
                strokeDasharray="3 4"
              />
            ))}

            <path
              d={chartGeometry.path}
              fill="none"
              stroke="var(--text)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {chartGeometry.coords.map((pt, idx) => (
              <g key={idx}>
                <circle cx={pt.x} cy={pt.y} r="4.2" fill="var(--text)" />
                <rect
                  x={pt.x - 14}
                  y={pt.y - 22}
                  width="28"
                  height="16"
                  rx="8"
                  fill="var(--surface)"
                  stroke="var(--border)"
                />
                <text
                  x={pt.x}
                  y={pt.y - 11}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill="var(--text)"
                >
                  {pt.count}
                </text>
                <text
                  x={pt.x}
                  y={chartGeometry.height + 12}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={idx === chartGeometry.coords.length - 1 ? '700' : '500'}
                  fill={idx === chartGeometry.coords.length - 1 ? 'var(--text)' : 'var(--text-muted)'}
                >
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </section>

        {/* Bottom Deliberate Practice & Quick Export Card */}
        <section className="promo-studio-card">
          <div className="stack-sm">
            <span className="eyebrow">
              <Sparkles size={12} /> Deliberate Practice
            </span>
            <h3>Luyện tư duy &amp; Sao lưu</h3>
            <p className="small-text muted-text">
              Tiến độ làm chủ từ vựng hiện tại: <strong>{stats.overallMasteryPct}%</strong>. Vào
              nghe Podcast, Speaking hoặc xuất file JSON bất cứ lúc nào.
            </p>
            <div className="toolbar-group" style={{ marginTop: '0.25rem' }}>
              <button className="btn btn-primary btn-sm" onClick={() => setActiveTab('thinking')}>
                <Brain size={14} /> Luyện tư duy
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab('practice')}>
                <Mic size={14} /> 7 kỹ năng
              </button>
              <button className="btn btn-ghost btn-sm" onClick={exportBackup} title="Xuất JSON">
                <Download size={14} />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
