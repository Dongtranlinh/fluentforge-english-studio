import React, { useMemo, useState } from 'react';
import { useValuation } from '../../ValuationContext';
import { ExerciseList } from '../shared/ExerciseList';
import { LessonSection } from '../shared/LessonSection';
import { ReferenceTable } from '../shared/ReferenceTable';

export const FoundationTab: React.FC = () => {
  const { activeTopicSlug, topics, lessons, exercises } = useValuation();
  const [viewMode, setViewMode] = useState<'combined' | 'theory' | 'exercises'>('combined');

  const currentTopic = topics.find((t) => t.slug === activeTopicSlug);

  const topicLessons = useMemo(
    () => lessons.filter((l) => l.topicSlug === activeTopicSlug),
    [lessons, activeTopicSlug]
  );

  const topicExercises = useMemo(
    () => exercises.filter((e) => e.topicSlug === activeTopicSlug),
    [exercises, activeTopicSlug]
  );

  if (!currentTopic || currentTopic.templateKind === 'reference-only') {
    return (
      <ReferenceTable
        groupMode="foundation"
        allowedTypes={['principle', 'formula', 'symbol']}
        title="Tra cứu Nguyên lý, Công thức & Ký hiệu Toán Tài Chính"
        subtitle="Tổng hợp nguyên tắc kinh tế (HBU, Thay thế, Đóng góp), công thức giá trị thời gian của tiền và bộ ký hiệu chuẩn (PV, FV, PMT, IO, VO, Re...)."
      />
    );
  }

  return (
    <div className="stack-md">
      <div className="card stack-sm" style={{ padding: '1.1rem 1.25rem' }}>
        <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <div>
            <h3>{currentTopic.title}</h3>
            <p className="small-text muted-text">{currentTopic.description}</p>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={viewMode === 'combined' ? 'active' : ''}
              onClick={() => setViewMode('combined')}
            >
              Lý thuyết + Bài tập lồng ghép
            </button>
            <button
              type="button"
              className={viewMode === 'theory' ? 'active' : ''}
              onClick={() => setViewMode('theory')}
            >
              Chỉ Lý thuyết ({topicLessons.length})
            </button>
            <button
              type="button"
              className={viewMode === 'exercises' ? 'active' : ''}
              onClick={() => setViewMode('exercises')}
            >
              Chỉ Bài tập ({topicExercises.length})
            </button>
          </div>
        </div>
      </div>

      {(viewMode === 'combined' || viewMode === 'theory') && (
        <LessonSection topicSlug={currentTopic.slug} lessons={topicLessons} />
      )}

      {(viewMode === 'combined' || viewMode === 'exercises') && (
        <ExerciseList topicSlug={currentTopic.slug} exercises={topicExercises} />
      )}
    </div>
  );
};
