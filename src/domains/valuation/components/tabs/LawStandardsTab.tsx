import React, { useMemo, useState } from 'react';
import { KbRefType } from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';
import { ExerciseList } from '../shared/ExerciseList';
import { LessonSection } from '../shared/LessonSection';
import { LinkedReferenceStrip } from '../shared/LinkedReferenceStrip';
import { ReferenceTable } from '../shared/ReferenceTable';

export const LawStandardsTab: React.FC = () => {
  const { activeTopicSlug, topics, references, lessons, exercises } = useValuation();
  const [viewMode, setViewMode] = useState<'combined' | 'theory' | 'exercises'>('combined');
  const [lawTypeFilter, setLawTypeFilter] = useState<KbRefType | 'all'>('all');

  const currentTopic = topics.find((t) => t.slug === activeTopicSlug);

  const topicLessons = useMemo(
    () => lessons.filter((l) => l.topicSlug === activeTopicSlug),
    [lessons, activeTopicSlug]
  );

  const topicExercises = useMemo(
    () => exercises.filter((e) => e.topicSlug === activeTopicSlug),
    [exercises, activeTopicSlug]
  );

  const linkedRefs = useMemo(() => {
    if (activeTopicSlug === 'luat-hanh-nghe') {
      return references.filter((r) => {
        const isLawFamily =
          ['law', 'decree', 'circular', 'standard'].includes(r.refType) ||
          r.tags.includes('hanh-nghe') ||
          r.tags.includes('luat-hanh-nghe');
        if (!isLawFamily) return false;
        if (lawTypeFilter !== 'all' && r.refType !== lawTypeFilter) return false;
        return true;
      });
    }
    if (activeTopicSlug === 'luat-quy-trinh') {
      return references.filter(
        (r) =>
          r.tags.includes('quy-trinh') ||
          r.tags.includes('chung-thu') ||
          r.tags.includes('luat-quy-trinh')
      );
    }
    return [];
  }, [references, activeTopicSlug, lawTypeFilter]);

  if (!currentTopic || currentTopic.templateKind === 'reference-only') {
    return (
      <ReferenceTable
        groupMode="law"
        allowedTypes={['law', 'decree', 'circular', 'standard']}
        title="Tổng quan & Tra cứu Văn bản Pháp luật - Chuẩn mực TĐG"
        subtitle="Nhập từ khóa để tra cứu nhanh Luật Giá 2023, Nghị định, Thông tư (30, 31, 32, 33, 34, 36, 37, 38, 39, 42/2024/TT-BTC) và Chuẩn mực TĐG."
      />
    );
  }

  const presetRefType: KbRefType =
    activeTopicSlug === 'luat-hanh-nghe'
      ? lawTypeFilter !== 'all'
        ? lawTypeFilter
        : 'law'
      : 'circular';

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
              Lý thuyết + Bài tập
            </button>
            <button
              type="button"
              className={viewMode === 'theory' ? 'active' : ''}
              onClick={() => setViewMode('theory')}
            >
              Chỉ Lý thuyết ({linkedRefs.length + topicLessons.length})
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

        {viewMode !== 'exercises' && activeTopicSlug === 'luat-hanh-nghe' && (
          <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
            {(
              [
                { id: 'all', label: 'Tất cả văn bản' },
                { id: 'law', label: 'Luật Giá' },
                { id: 'decree', label: 'Nghị định' },
                { id: 'circular', label: 'Thông tư BTC' },
                { id: 'standard', label: 'Chuẩn mực TĐG' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`course-pill ${lawTypeFilter === f.id ? 'active' : ''}`}
                onClick={() => setLawTypeFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {(viewMode === 'combined' || viewMode === 'theory') && (
        <>
          <LinkedReferenceStrip
            title="Văn bản Luật, Nghị định, Thông tư & Chuẩn mực TĐG"
            references={linkedRefs}
            presetGroup="law"
            presetRefType={presetRefType}
            presetTags={[activeTopicSlug]}
            addButtonLabel="+ Add Luật / Thông tư / Chuẩn mực"
          />
          <LessonSection topicSlug={currentTopic.slug} lessons={topicLessons} />
        </>
      )}

      {(viewMode === 'combined' || viewMode === 'exercises') && (
        <ExerciseList topicSlug={currentTopic.slug} exercises={topicExercises} />
      )}
    </div>
  );
};
