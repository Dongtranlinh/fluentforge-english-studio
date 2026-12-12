import React, { useMemo, useState } from 'react';
import { KbRefType } from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';
import { ExerciseList } from '../shared/ExerciseList';
import { LessonSection } from '../shared/LessonSection';
import { LinkedReferenceStrip } from '../shared/LinkedReferenceStrip';
import { ReferenceTable } from '../shared/ReferenceTable';

export const FoundationTab: React.FC = () => {
  const { activeTopicSlug, topics, references, lessons, exercises } = useValuation();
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

  const linkedRefs = useMemo(() => {
    if (activeTopicSlug === 'nen-tang-nguyen-ly') {
      return references.filter(
        (r) => r.refType === 'principle' || r.tags.includes('nen-tang-nguyen-ly')
      );
    }
    if (activeTopicSlug === 'nen-tang-toan-tai-chinh') {
      return references.filter(
        (r) =>
          r.refType === 'formula' ||
          r.refType === 'symbol' ||
          r.tags.includes('nen-tang-toan-tai-chinh')
      );
    }
    return [];
  }, [references, activeTopicSlug]);

  if (!currentTopic || currentTopic.templateKind === 'reference-only') {
    return (
      <ReferenceTable
        groupMode="foundation"
        allowedTypes={['principle', 'formula', 'symbol']}
        title="Tra cứu Nguyên lý, Công thức & Ký hiệu Toán Tài Chính"
        subtitle="Tổng hợp tự động toàn bộ Nguyên lý, Công thức và Ký hiệu (PV, FV, PMT, IO, VO, Re...) đã nhập trong phần Nền tảng."
      />
    );
  }

  const presetRefType: KbRefType =
    activeTopicSlug === 'nen-tang-nguyen-ly' ? 'principle' : 'formula';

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
      </div>

      {(viewMode === 'combined' || viewMode === 'theory') && (
        <>
          <LinkedReferenceStrip
            title={
              activeTopicSlug === 'nen-tang-nguyen-ly'
                ? 'Nguyên lý & Khái niệm chuẩn (Đồng bộ với tab Tra cứu & Quick Drawer)'
                : 'Công thức & Ký hiệu chuẩn (Đồng bộ với tab Tra cứu & Quick Drawer)'
            }
            references={linkedRefs}
            presetGroup="foundation"
            presetRefType={presetRefType}
            presetTags={[activeTopicSlug]}
            addButtonLabel={
              activeTopicSlug === 'nen-tang-nguyen-ly'
                ? '+ Add Nguyên lý chuẩn'
                : '+ Add Công thức / Ký hiệu'
            }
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
