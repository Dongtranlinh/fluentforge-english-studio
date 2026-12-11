import React, { useMemo, useState } from 'react';
import { useValuation } from '../../ValuationContext';
import { ExerciseList } from '../shared/ExerciseList';
import { LessonSection } from '../shared/LessonSection';
import { ReferenceTable } from '../shared/ReferenceTable';

export const LawStandardsTab: React.FC = () => {
  const { activeTopicSlug, topics, lessons, exercises } = useValuation();
  const [subView, setSubView] = useState<'theory' | 'exercises'>('theory');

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
        groupMode="law"
        allowedTypes={['law', 'decree', 'circular', 'standard']}
        title="Tổng quan & Tra cứu Văn bản Pháp luật - Chuẩn mực TĐG"
        subtitle="Hệ thống hóa Luật Giá 2023, các Nghị định và Thông tư hướng dẫn (30, 31, 32, 36, 37, 42/2024/TT-BTC). Mọi thẻ ở đây dùng làm nguồn tra cứu nhanh (ref_ids) cho toàn hệ thống."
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
              className={subView === 'theory' ? 'active' : ''}
              onClick={() => setSubView('theory')}
            >
              Lý thuyết ({topicLessons.length})
            </button>
            <button
              type="button"
              className={subView === 'exercises' ? 'active' : ''}
              onClick={() => setSubView('exercises')}
            >
              Bài tập ({topicExercises.length})
            </button>
          </div>
        </div>
      </div>

      {subView === 'theory' ? (
        <LessonSection topicSlug={currentTopic.slug} lessons={topicLessons} />
      ) : (
        <ExerciseList topicSlug={currentTopic.slug} exercises={topicExercises} />
      )}
    </div>
  );
};
