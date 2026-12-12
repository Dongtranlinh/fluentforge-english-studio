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

export const LawStandardsTab: React.FC = () => {
  const { activeTopicSlug, topics, references, lessons, exercises } = useValuation();
  const [viewMode, setViewMode] = useState<'combined' | 'theory' | 'exercises'>('combined');
  const [lawTypeFilter, setLawTypeFilter] = useState<KbRefType | 'all'>('all');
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
      activeTopicSlug === 'luat-hanh-nghe'
        ? references.filter((r) => {
            const isLawFamily =
              ['law', 'decree', 'circular', 'standard'].includes(r.refType) ||
              r.tags.includes('hanh-nghe') ||
              r.tags.includes('luat-hanh-nghe');
            if (!isLawFamily) return false;
            if (lawTypeFilter !== 'all' && r.refType !== lawTypeFilter) return false;
            return true;
          })
        : activeTopicSlug === 'luat-quy-trinh'
          ? references.filter(
              (r) =>
                r.tags.includes('quy-trinh') ||
                r.tags.includes('chung-thu') ||
                r.tags.includes('luat-quy-trinh')
            )
          : [];
    return base.filter((r) => matchesSearchRef(r, normQ));
  }, [references, activeTopicSlug, lawTypeFilter, normQ]);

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
        refGroupLabel: 'Văn bản Pháp luật & Chuẩn mực',
      }),
    [linkedRefs, topicLessons, topicExercises, showTheory, showExercises]
  );

  if (!currentTopic || currentTopic.templateKind === 'reference-only') {
    return (
      <ReferenceTable
        groupMode="law"
        allowedTypes={['law', 'decree', 'circular', 'standard']}
        title="Tổng quan & Tra cứu Văn bản Pháp luật - Chuẩn mực TĐG"
        subtitle="Nhập từ khóa để tra cứu nhanh 6 Luật, 3 Nghị định (78, 85, 87/2024), 10 Thông tư 2024 — bấm 'Xem toàn văn' để mở văn bản gốc."
      />
    );
  }

  const presetRefType: KbRefType =
    activeTopicSlug === 'luat-hanh-nghe'
      ? lawTypeFilter !== 'all'
        ? lawTypeFilter
        : 'law'
      : 'circular';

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

      {viewMode !== 'exercises' && activeTopicSlug === 'luat-hanh-nghe' && (
        <>
          <div className="val-side-section-label">Loại văn bản</div>
          <div className="val-side-pill-grid">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'law', label: 'Luật' },
                { id: 'decree', label: 'Nghị định' },
                { id: 'circular', label: 'Thông tư' },
                { id: 'standard', label: 'Chuẩn mực' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`val-side-pill ${lawTypeFilter === f.id ? 'active' : ''}`}
                onClick={() => setLawTypeFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );

  return (
    <div className="stack-md">
      <SideNavPortal
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Tìm luật, thông tư, bài tập..."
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
            title="Văn bản Luật, Nghị định, Thông tư & Chuẩn mực TĐG"
            references={linkedRefs}
            presetGroup="law"
            presetRefType={presetRefType}
            presetTags={[activeTopicSlug]}
            addButtonLabel="+ Add Luật / Thông tư / Chuẩn mực"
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
