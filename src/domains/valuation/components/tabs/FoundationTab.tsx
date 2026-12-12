import React, { useMemo, useState } from 'react';
import { normalizeViSearch } from '../../../../engines/knowledge/searchIndex';
import { KbRefType } from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';
import { ExerciseList } from '../shared/ExerciseList';
import { LessonSection } from '../shared/LessonSection';
import { LinkedReferenceStrip } from '../shared/LinkedReferenceStrip';
import {
  buildStandardSectionsNav,
  matchesSearchExercise,
  matchesSearchLesson,
  matchesSearchRef,
} from '../shared/navHelpers';
import { ReferenceTable } from '../shared/ReferenceTable';
import { SectionOverviewMap } from '../shared/SectionOverviewMap';
import { jumpToAnchor, SideNavPortal } from '../shared/SideNavPortal';

export const FoundationTab: React.FC = () => {
  const { activeTopicSlug, topics, references, lessons, exercises } = useValuation();
  const [viewMode, setViewMode] = useState<'combined' | 'theory' | 'exercises'>('combined');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRefId, setExpandedRefId] = useState<string | null>(null);

  const currentTopic = topics.find((t) => t.slug === activeTopicSlug);
  const normQ = useMemo(() => normalizeViSearch(searchQuery), [searchQuery]);

  const topicLessons = useMemo(
    () =>
      lessons.filter(
        (l) => l.topicSlug === activeTopicSlug && matchesSearchLesson(l, normQ)
      ),
    [lessons, activeTopicSlug, normQ]
  );

  const topicExercises = useMemo(
    () =>
      exercises.filter(
        (e) => e.topicSlug === activeTopicSlug && matchesSearchExercise(e, normQ)
      ),
    [exercises, activeTopicSlug, normQ]
  );

  const linkedRefs = useMemo(() => {
    const base =
      activeTopicSlug === 'nen-tang-nguyen-ly'
        ? references.filter(
            (r) => r.refType === 'principle' || r.tags.includes('nen-tang-nguyen-ly')
          )
        : activeTopicSlug === 'nen-tang-toan-tai-chinh'
          ? references.filter(
              (r) =>
                r.refType === 'formula' ||
                r.refType === 'symbol' ||
                r.tags.includes('nen-tang-toan-tai-chinh')
            )
          : [];
    return base.filter((r) => matchesSearchRef(r, normQ));
  }, [references, activeTopicSlug, normQ]);

  const showTheory = viewMode === 'combined' || viewMode === 'theory';
  const showExercises = viewMode === 'combined' || viewMode === 'exercises';

  const { mapRows, navGroups } = useMemo(
    () =>
      buildStandardSectionsNav({
        refs: linkedRefs,
        lessons: topicLessons,
        exercises: topicExercises,
        showTheory,
        showExercises,
        refGroupLabel:
          activeTopicSlug === 'nen-tang-nguyen-ly'
            ? 'Nguyên lý & Khái niệm chuẩn'
            : 'Công thức & Ký hiệu chuẩn',
      }),
    [linkedRefs, topicLessons, topicExercises, showTheory, showExercises, activeTopicSlug]
  );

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

  const handleSelectAnchor = (anchorId: string) => {
    if (anchorId.startsWith('ref-card-')) {
      setExpandedRefId(anchorId.slice('ref-card-'.length));
    }
    jumpToAnchor(anchorId);
  };

  const sideControls = (
    <>
      <div className="val-side-section-label">Chế độ hiển thị</div>
      <div className="val-side-pill-grid">
        <button
          type="button"
          className={`val-side-pill ${viewMode === 'combined' ? 'active' : ''}`}
          onClick={() => setViewMode('combined')}
        >
          Lý thuyết + Bài tập
        </button>
        <button
          type="button"
          className={`val-side-pill ${viewMode === 'theory' ? 'active' : ''}`}
          onClick={() => setViewMode('theory')}
        >
          Chỉ Lý thuyết ({linkedRefs.length + topicLessons.length})
        </button>
        <button
          type="button"
          className={`val-side-pill ${viewMode === 'exercises' ? 'active' : ''}`}
          onClick={() => setViewMode('exercises')}
        >
          Chỉ Bài tập ({topicExercises.length})
        </button>
      </div>
    </>
  );

  return (
    <div className="stack-md">
      <SideNavPortal
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Tìm nguyên lý, công thức, bài tập..."
        controls={sideControls}
        groups={navGroups}
        onSelectAnchor={handleSelectAnchor}
      />

      <div className="card stack-xs" style={{ padding: '1rem 1.25rem' }}>
        <h3>{currentTopic.title}</h3>
        <p className="small-text muted-text">{currentTopic.description}</p>
      </div>

      <SectionOverviewMap
        title={`Bản đồ: ${currentTopic.title}`}
        rows={mapRows}
        onJump={handleSelectAnchor}
      />

      {showTheory && (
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
            expandedOverrideId={expandedRefId}
          />
          <LessonSection topicSlug={currentTopic.slug} lessons={topicLessons} />
        </>
      )}

      {showExercises && (
        <ExerciseList topicSlug={currentTopic.slug} exercises={topicExercises} />
      )}
    </div>
  );
};
