import React, { useMemo, useState } from 'react';
import { AlertCircle, Award, BookOpen, CheckSquare } from 'lucide-react';
import { normalizeViSearch } from '../../../../engines/knowledge/searchIndex';
import { useValuation } from '../../ValuationContext';
import { ExerciseList } from '../shared/ExerciseList';
import { MockExamRunner } from '../shared/MockExamRunner';
import { buildStandardSectionsNav, matchesSearchExercise } from '../shared/navHelpers';
import { SectionOverviewMap } from '../shared/SectionOverviewMap';
import { jumpToAnchor, SideNavPortal } from '../shared/SideNavPortal';

export const PracticeExamTab: React.FC = () => {
  const {
    activeTopicSlug,
    setActiveTopicSlug,
    topics,
    references,
    lessons,
    exercises,
    progressMap,
    examSessions,
  } = useValuation();

  const [mistakeFilter, setMistakeFilter] = useState<'all' | 'auto-wrong' | 'manual-marked'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const normQ = useMemo(() => normalizeViSearch(searchQuery), [searchQuery]);

  const mistakeExercises = useMemo(() => {
    return exercises.filter((ex) => {
      const p = progressMap.get(ex.id);
      if (!p) return false;
      const inNotebook = p.isWrong || p.isMarked;
      if (!inNotebook) return false;
      if (mistakeFilter === 'auto-wrong' && !p.isWrong) return false;
      if (mistakeFilter === 'manual-marked' && !p.isMarked) return false;
      if (topicFilter !== 'all' && ex.topicSlug !== topicFilter) return false;
      return matchesSearchExercise(ex, normQ);
    });
  }, [exercises, progressMap, mistakeFilter, topicFilter, normQ]);

  const totalMistakesCount = useMemo(
    () =>
      exercises.filter((ex) => {
        const p = progressMap.get(ex.id);
        return Boolean(p?.isWrong || p?.isMarked);
      }).length,
    [exercises, progressMap]
  );

  const practicedCount = useMemo(
    () => Array.from(progressMap.values()).filter((p) => p.attempts > 0).length,
    [progressMap]
  );

  const submittedExams = useMemo(
    () => examSessions.filter((s) => s.status === 'submitted'),
    [examSessions]
  );

  const { mapRows, navGroups } = useMemo(
    () =>
      buildStandardSectionsNav({
        refs: [],
        lessons: [],
        exercises: mistakeExercises,
        showTheory: false,
        showExercises: true,
        refGroupLabel: '',
      }),
    [mistakeExercises]
  );

  if (activeTopicSlug === 'on-luyen-phong-thi') {
    return <MockExamRunner />;
  }

  const sideControls = (
    <>
      <div className="val-side-section-label">Lọc Sổ tay lỗi sai</div>
      <div className="val-side-pill-grid">
        <button
          type="button"
          className={`val-side-pill ${mistakeFilter === 'all' ? 'active' : ''}`}
          onClick={() => setMistakeFilter('all')}
        >
          Tất cả ({totalMistakesCount})
        </button>
        <button
          type="button"
          className={`val-side-pill ${mistakeFilter === 'auto-wrong' ? 'active' : ''}`}
          onClick={() => setMistakeFilter('auto-wrong')}
        >
          MCQ làm sai
        </button>
        <button
          type="button"
          className={`val-side-pill ${mistakeFilter === 'manual-marked' ? 'active' : ''}`}
          onClick={() => setMistakeFilter('manual-marked')}
        >
          Đã ghim thủ công
        </button>
      </div>

      <select
        value={topicFilter}
        onChange={(e) => setTopicFilter(e.target.value)}
        style={{ width: '100%', padding: '0.38rem 0.55rem', fontSize: '0.78rem' }}
      >
        <option value="all">Mọi chuyên đề</option>
        {topics
          .filter((t) => t.templateKind !== 'reference-only' && t.templateKind !== 'exam-hub')
          .map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.title}
            </option>
          ))}
      </select>
    </>
  );

  return (
    <div className="stack-md">
      <SideNavPortal
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Tìm câu trong sổ tay..."
        controls={sideControls}
        groups={navGroups}
        onSelectAnchor={jumpToAnchor}
      />

      {/* 4 Summary Metrics */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '0.8rem',
        }}
      >
        <div className="card stack-xs" style={{ padding: '1rem 1.15rem' }}>
          <span className="small-text muted-text">
            <BookOpen size={14} style={{ verticalAlign: 'middle' }} /> Kho Tri thức Định giá
          </span>
          <strong style={{ fontSize: '1.25rem' }}>
            {references.length} thẻ · {lessons.length} bài
          </strong>
          <span className="small-text muted-text">Luật, Chuẩn mực, Công thức &amp; Lý thuyết</span>
        </div>

        <div className="card stack-xs" style={{ padding: '1rem 1.15rem' }}>
          <span className="small-text muted-text">
            <CheckSquare size={14} style={{ verticalAlign: 'middle' }} /> Tiến độ Ngân hàng bài tập
          </span>
          <strong style={{ fontSize: '1.25rem' }}>
            {practicedCount} / {exercises.length} câu
          </strong>
          <span className="small-text muted-text">Đã luyện tập ít nhất 1 lần</span>
        </div>

        <div className="card stack-xs" style={{ padding: '1rem 1.15rem' }}>
          <span className="small-text muted-text">
            <AlertCircle size={14} style={{ verticalAlign: 'middle', color: 'var(--rose)' }} /> Sổ tay lỗi sai hiện tại
          </span>
          <strong style={{ fontSize: '1.25rem', color: totalMistakesCount > 0 ? 'var(--rose)' : 'var(--teal)' }}>
            {totalMistakesCount} bài cần ôn
          </strong>
          <span className="small-text muted-text">Làm lại đúng MCQ sẽ tự động gỡ ra</span>
        </div>

        <div className="card stack-xs" style={{ padding: '1rem 1.15rem' }}>
          <span className="small-text muted-text">
            <Award size={14} style={{ verticalAlign: 'middle' }} /> Phòng thi thử
          </span>
          <strong style={{ fontSize: '1.25rem' }}>{submittedExams.length} đề đã nộp</strong>
          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveTopicSlug('on-luyen-phong-thi')}
            >
              Vào Phòng thi thử →
            </button>
          </div>
        </div>
      </div>

      <div className="card stack-xs" style={{ padding: '1rem 1.25rem' }}>
        <h3>Sổ tay lỗi sai &amp; Bài tập đánh dấu cần ôn</h3>
        <p className="small-text muted-text">
          Trắc nghiệm làm sai tự động thêm vào đây và tự gỡ khi bạn kiểm tra lại đúng; bài Tự luận quản lý qua nút "Đánh dấu cần ôn".
        </p>
      </div>

      {mistakeExercises.length > 0 && (
        <SectionOverviewMap
          title="Bản đồ các câu cần ôn"
          rows={mapRows}
          onJump={jumpToAnchor}
        />
      )}

      {mistakeExercises.length === 0 ? (
        <div className="card" style={{ padding: '2.2rem', textAlign: 'center' }}>
          <strong>Sổ tay lỗi sai đang trống!</strong>
          <p className="small-text muted-text" style={{ marginTop: '0.35rem' }}>
            Khi bạn làm sai câu Trắc nghiệm hoặc bấm "Đánh dấu cần ôn" ở bài Tự luận, câu hỏi sẽ tự động tập hợp về đây để bạn ôn dứt điểm.
          </p>
        </div>
      ) : (
        <ExerciseList
          topicSlug="ts-bds"
          exercises={mistakeExercises}
          hideAddButton
        />
      )}
    </div>
  );
};
