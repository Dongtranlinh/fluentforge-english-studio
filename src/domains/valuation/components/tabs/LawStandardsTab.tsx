import React, { useMemo, useState } from 'react';
import { KbRefType } from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';
import { ExerciseList } from '../shared/ExerciseList';
import { LessonSection } from '../shared/LessonSection';
import { LinkedReferenceStrip } from '../shared/LinkedReferenceStrip';
import { ReferenceTable } from '../shared/ReferenceTable';

export const LawStandardsTab: React.FC = () => {
  const { activeTopicSlug, topics, references, lessons, exercises } = useValuation();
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

  const linkedRefs = useMemo(() => {
    if (activeTopicSlug === 'luat-hanh-nghe') {
      return references.filter(
        (r) =>
          r.refType === 'law' ||
          r.refType === 'decree' ||
          r.tags.includes('hanh-nghe') ||
          r.tags.includes('luat-hanh-nghe')
      );
    }
    if (activeTopicSlug === 'luat-quy-trinh') {
      return references.filter(
        (r) =>
          r.tags.includes('quy-trinh') ||
          r.tags.includes('chung-thu') ||
          r.tags.includes('luat-quy-trinh')
      );
    }
    if (activeTopicSlug === 'luat-chuan-muc-tiep-can') {
      return references.filter(
        (r) =>
          r.refType === 'standard' ||
          r.tags.includes('tt31') ||
          r.tags.includes('tt32') ||
          r.tags.includes('chi-phi') ||
          r.tags.includes('thi-truong') ||
          r.tags.includes('thu-nhap') ||
          r.tags.includes('luat-chuan-muc-tiep-can')
      );
    }
    return [];
  }, [references, activeTopicSlug]);

  if (!currentTopic || currentTopic.templateKind === 'reference-only') {
    return (
      <ReferenceTable
        groupMode="law"
        allowedTypes={['law', 'decree', 'circular', 'standard']}
        title="Tổng quan & Tra cứu Văn bản Pháp luật - Chuẩn mực TĐG"
        subtitle="Tổng hợp tự động toàn bộ Luật Giá 2023, Nghị định, Thông tư (30, 31, 32, 36, 37, 42/2024/TT-BTC) và Chuẩn mực đã nhập ở các mục bên dưới."
      />
    );
  }

  const presetRefType: KbRefType =
    activeTopicSlug === 'luat-hanh-nghe'
      ? 'law'
      : activeTopicSlug === 'luat-chuan-muc-tiep-can'
        ? 'standard'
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
              className={subView === 'theory' ? 'active' : ''}
              onClick={() => setSubView('theory')}
            >
              Lý thuyết ({linkedRefs.length + topicLessons.length})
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
        <>
          <LinkedReferenceStrip
            title="Điều luật & Chuẩn mực liên quan (Đồng bộ với tab Tra cứu & Quick Drawer)"
            references={linkedRefs}
            presetGroup="law"
            presetRefType={presetRefType}
            presetTags={[activeTopicSlug]}
            addButtonLabel="+ Add Điều luật / Chuẩn mực"
          />
          <LessonSection topicSlug={currentTopic.slug} lessons={topicLessons} />
        </>
      ) : (
        <ExerciseList topicSlug={currentTopic.slug} exercises={topicExercises} />
      )}
    </div>
  );
};
