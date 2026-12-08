import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Mic,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDueCards, isCardMastered } from '../../lib/srs';

export const DashboardTab: React.FC = () => {
  const { state, setActiveTab, setSelectedTopicId } = useApp();

  const stats = useMemo(() => {
    const dueCards = getDueCards(state.cards);
    const masteredCount = state.cards.filter(isCardMastered).length;
    const today = new Date().toISOString().slice(0, 10);
    const todayActions = state.practiceLogs
      .filter((l) => l.date === today)
      .reduce((sum, l) => sum + l.itemsCount, 0);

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

    return {
      totalCards: state.cards.length,
      dueCount: dueCards.length,
      masteredCount,
      todayActions,
      streak,
      sessionsCount: state.thinkingSessions.length,
    };
  }, [state.cards, state.practiceLogs, state.thinkingSessions.length]);

  const openTopicInFlashcards = (topicId: string) => {
    setSelectedTopicId(topicId);
    setActiveTab('flashcards');
  };

  return (
    <div className="stack-lg">
      <section className="hero-banner">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> Spaced Repetition &amp; Deliberate Practice
          </span>
          <h1>Hệ thống học tiếng Anh chủ động cá nhân</h1>
          <p className="muted-text">
            Kết hợp lặp lại ngắt quãng (SM-2) cho từ vựng theo chủ đề với quy trình luyện tư duy 4 bước:
            Input thực tế → Note từ mới (tạo Topic riêng) → Speak out loud → Rewrite.
          </p>
        </div>
        <div className="hero-actions">
          <button className="btn btn-primary" onClick={() => setActiveTab('flashcards')}>
            <Layers size={17} />
            Ôn {stats.dueCount} thẻ đến hạn
          </button>
          <button className="btn btn-secondary" onClick={() => setActiveTab('thinking')}>
            <Brain size={17} />
            Vào Luyện Tư Duy
          </button>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon accent-amber">
            <Clock size={20} />
          </div>
          <div>
            <div className="stat-value">{stats.dueCount}</div>
            <div className="stat-label">Thẻ cần ôn hôm nay (SRS)</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon accent-teal">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="stat-value">
              {stats.masteredCount}/{stats.totalCards}
            </div>
            <div className="stat-label">Từ vựng đã thành thạo</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon accent-blue">
            <Flame size={20} />
          </div>
          <div>
            <div className="stat-value">{stats.streak} ngày</div>
            <div className="stat-label">Chuỗi luyện tập liên tục</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon accent-purple">
            <Brain size={20} />
          </div>
          <div>
            <div className="stat-value">{stats.sessionsCount}</div>
            <div className="stat-label">Bài luyện tư duy (Input → Output)</div>
          </div>
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2>Chủ đề từ vựng &amp; Tiến độ</h2>
              <p className="muted-text">Bao gồm cả Topic tự động tạo từ tab Luyện tư duy</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setActiveTab('flashcards')}>
              Quản lý <ArrowRight size={14} />
            </button>
          </div>
          <div className="topic-list">
            {state.topics.map((topic) => {
              const topicCards = state.cards.filter((c) => c.topicId === topic.id);
              const due = getDueCards(state.cards, topic.id).length;
              const mastered = topicCards.filter(isCardMastered).length;
              const pct = topicCards.length ? Math.round((mastered / topicCards.length) * 100) : 0;

              return (
                <div
                  key={topic.id}
                  className="topic-row"
                  onClick={() => openTopicInFlashcards(topic.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') openTopicInFlashcards(topic.id);
                  }}
                >
                  <div className="topic-dot" style={{ backgroundColor: topic.color }} />
                  <div className="topic-row-main">
                    <div className="topic-row-title">
                      <span>{topic.title}</span>
                      {topic.category === 'thinking-studio' && (
                        <span className="pill pill-amber">Từ Luyện Tư Duy</span>
                      )}
                    </div>
                    <div className="muted-text small-text">
                      {topicCards.length} từ • {due} cần ôn • {pct}% thành thạo
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, backgroundColor: topic.color }}
                      />
                    </div>
                  </div>
                  <ArrowRight size={16} className="muted-text" />
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2>Lộ trình Deliberate Practice</h2>
              <p className="muted-text">Hôm nay bạn đã hoàn thành {stats.todayActions} lượt luyện tập</p>
            </div>
          </div>

          <div className="quick-modules">
            <button className="quick-module-btn" onClick={() => setActiveTab('practice')}>
              <Mic size={18} />
              <div>
                <strong>Speaking, Hội thoại &amp; Nghe chép</strong>
                <span>Shadowing phát âm, roleplay tình huống, chép chính tả audio</span>
              </div>
              <ArrowRight size={15} />
            </button>

            <button className="quick-module-btn" onClick={() => setActiveTab('practice')}>
              <BookOpen size={18} />
              <div>
                <strong>Học, Ngữ pháp, Đọc hiểu &amp; Test/Game</strong>
                <span>Gõ lại từ, sửa lỗi ngữ pháp, đọc bài có highlight từ mới</span>
              </div>
              <ArrowRight size={15} />
            </button>

            <button className="quick-module-btn" onClick={() => setActiveTab('thinking')}>
              <Brain size={18} />
              <div>
                <strong>Luyện tư duy bằng tiếng Anh</strong>
                <span>Podcast / Bài báo / Video → Note từ thành Topic riêng → Nói &amp; Viết lại</span>
              </div>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
