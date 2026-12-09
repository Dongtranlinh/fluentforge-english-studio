import React from 'react';
import { BarChart3, BookOpen, Calendar, Clock, Play, RotateCcw, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getTopicGroupKey,
  TOPIC_GROUP_META,
  TopicStudyStats,
} from '../../lib/analytics';
import { isCardMastered } from '../../lib/srs';
import { Topic } from '../../types';

interface TopicStudyStatsModalProps {
  topic: Topic;
  stats: TopicStudyStats;
  onClose: () => void;
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '—';
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${mins}p ${rem}s` : `${mins}p`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Chưa có';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const TopicStudyStatsModal: React.FC<TopicStudyStatsModalProps> = ({
  topic,
  stats,
  onClose,
}) => {
  const { state, openTopicReview } = useApp();
  const groupMeta = TOPIC_GROUP_META[getTopicGroupKey(topic.category)];
  const masteredCount = state.cards.filter(
    (c) => c.topicId === topic.id && isCardMastered(c)
  ).length;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className="card modal-card modal-card-lg stack-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header">
          <div className="stack-sm" style={{ gap: '0.3rem' }}>
            <div className="toolbar-group">
              <span className="topic-dot" style={{ backgroundColor: topic.color }} />
              <h3>{topic.title}</h3>
              <span className="pill pill-soft">{groupMeta.shortLabel}</span>
            </div>
            <p className="small-text muted-text" style={{ margin: 0 }}>
              Thống kê số lần học, số lần ôn và lịch sử luyện tập của chủ đề này
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        {/* 4 Summary Metrics */}
        <div className="stats-modal-grid">
          <div className="stats-modal-kpi">
            <span className="small-text muted-text">
              <BookOpen size={13} style={{ verticalAlign: '-2px' }} /> Số lần học
            </span>
            <strong>{stats.learnCount} lần</strong>
            <span className="small-text muted-text">Học thẻ mới &amp; luyện kỹ năng</span>
          </div>
          <div className="stats-modal-kpi">
            <span className="small-text muted-text">
              <RotateCcw size={13} style={{ verticalAlign: '-2px' }} /> Số lần ôn
            </span>
            <strong>{stats.reviewCount} lần</strong>
            <span className="small-text muted-text">{stats.totalCardReviews} lượt trả lời thẻ</span>
          </div>
          <div className="stats-modal-kpi">
            <span className="small-text muted-text">
              <BarChart3 size={13} style={{ verticalAlign: '-2px' }} /> Tiến độ thẻ
            </span>
            <strong>
              {stats.learnedCardsCount}/{stats.totalCards}
            </strong>
            <span className="small-text muted-text">{masteredCount} thẻ đã thuộc</span>
          </div>
          <div className="stats-modal-kpi">
            <span className="small-text muted-text">
              <Calendar size={13} style={{ verticalAlign: '-2px' }} /> Ngày học &amp; Độ nhớ
            </span>
            <strong>{stats.studyDaysCount} ngày</strong>
            <span className="small-text muted-text">
              Độ nhớ: {stats.retentionPct !== null ? `${stats.retentionPct}%` : '—'}
            </span>
          </div>
        </div>

        <div className="small-text muted-text">
          <Clock size={13} style={{ verticalAlign: '-2px' }} /> Hoạt động gần nhất:{' '}
          <strong>{formatDateTime(stats.lastStudiedAt)}</strong>
        </div>

        {/* Breakdown by Mode */}
        {stats.modeBreakdown.length > 0 && (
          <div className="stack-sm">
            <strong className="small-text">Phân bố theo hình thức học &amp; ôn:</strong>
            <div className="noted-chips">
              {stats.modeBreakdown.map((m) => (
                <span key={m.mode} className="noted-chip">
                  <strong>{m.label}:</strong>
                  <span>{m.sessionsCount} lần</span>
                  <span className="muted-text">({m.itemsCount} mục)</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Recent Session Logs */}
        <div className="stack-sm">
          <strong className="small-text">
            Lịch sử các lần học &amp; ôn gần đây ({stats.recentSessions.length})
          </strong>
          {stats.recentSessions.length === 0 ? (
            <div className="context-banner small-text muted-text">
              Chủ đề này chưa có lịch sử học hoặc ôn nào. Nhấn <strong>Ôn ngay</strong> để bắt đầu!
            </div>
          ) : (
            <div className="topic-table-wrap" style={{ maxHeight: 240, overflowY: 'auto' }}>
              <table className="topic-table">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Phân loại</th>
                    <th>Hình thức</th>
                    <th>Số mục</th>
                    <th>Thời lượng</th>
                    <th>Chính xác</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentSessions.map((s) => (
                    <tr key={s.id}>
                      <td className="small-text">{formatDateTime(s.startedAt)}</td>
                      <td>
                        <span
                          className={`pill ${
                            s.kind === 'review'
                              ? 'pill-blue'
                              : s.kind === 'mixed'
                                ? 'pill-amber'
                                : 'pill-teal'
                          }`}
                        >
                          {s.kind === 'review'
                            ? 'Ôn tập'
                            : s.kind === 'mixed'
                              ? 'Học & Ôn'
                              : 'Học / Luyện'}
                        </span>
                      </td>
                      <td className="small-text">{s.modeLabel}</td>
                      <td className="small-text">{s.itemsCount}</td>
                      <td className="small-text muted-text">{formatDuration(s.durationSec)}</td>
                      <td className="small-text">
                        {s.accuracyPct !== null ? `${s.accuracyPct}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={stats.totalCards === 0}
            onClick={() => {
              onClose();
              openTopicReview(topic.id);
            }}
          >
            <Play size={14} /> Ôn chủ đề này ngay
          </button>
        </div>
      </div>
    </div>
  );
};
