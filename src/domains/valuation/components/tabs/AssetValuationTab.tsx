import React, { useEffect, useMemo, useState } from 'react';
import { normalizeViSearch } from '../../../../engines/knowledge/searchIndex';
import { KbExerciseType, KbReference, KbValuationApproach } from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';
import { ModelRegistrySlot } from '../models/ModelRegistrySlot';
import { ExerciseList } from '../shared/ExerciseList';
import { LessonSection } from '../shared/LessonSection';
import { LinkedReferenceStrip } from '../shared/LinkedReferenceStrip';
import {
  buildStandardSectionsNav,
  matchesSearchExercise,
  matchesSearchLesson,
  matchesSearchRef,
} from '../shared/navHelpers';
import { SectionOverviewMap } from '../shared/SectionOverviewMap';
import { jumpToAnchor, SideNavPortal } from '../shared/SideNavPortal';

type AssetSubTab = 'theory' | 'exercises' | 'model';

const APPROACH_FILTERS: Array<{ id: KbValuationApproach | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'market', label: 'Thị trường' },
  { id: 'cost', label: 'Chi phí' },
  { id: 'income', label: 'Thu nhập' },
  { id: 'general', label: 'Tổng hợp' },
];

export const AssetValuationTab: React.FC = () => {
  const { activeTopicSlug, topics, references, lessons, exercises } = useValuation();

  const [subTab, setSubTab] = useState<AssetSubTab>('theory');
  const [theoryApproach, setTheoryApproach] = useState<KbValuationApproach | 'all'>('all');
  const [exerciseApproach, setExerciseApproach] = useState<KbValuationApproach | 'all'>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<KbExerciseType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRefId, setExpandedRefId] = useState<string | null>(null);

  const assetTopic =
    topics.find((t) => t.slug === activeTopicSlug && t.tabGroup === 'assets') ??
    topics.find((t) => t.tabGroup === 'assets');

  const topicSlug = assetTopic?.slug ?? 'ts-bds';
  const assetMethods = assetTopic?.meta?.methods ?? [];
  const normQ = useMemo(() => normalizeViSearch(searchQuery), [searchQuery]);

  useEffect(() => {
    setMethodFilter('all');
    setSearchQuery('');
  }, [topicSlug]);

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      if (l.topicSlug !== topicSlug) return false;
      if (theoryApproach !== 'all' && l.approach !== theoryApproach) return false;
      return matchesSearchLesson(l, normQ);
    });
  }, [lessons, topicSlug, theoryApproach, normQ]);

  const allAssetExercises = useMemo(
    () => exercises.filter((e) => e.topicSlug === topicSlug),
    [exercises, topicSlug]
  );

  const inferRefApproach = (
    r: KbReference,
    citedApproaches: Map<string, Set<KbValuationApproach>>
  ): KbValuationApproach => {
    const t = r.tags.map((x) => x.toLowerCase());
    if (t.some((x) => x.includes('thi-truong') || x.includes('so-sanh') || x === 'market')) {
      return 'market';
    }
    if (t.some((x) => x.includes('chi-phi') || x.includes('hao-mon') || x === 'cost')) {
      return 'cost';
    }
    if (
      t.some(
        (x) =>
          x.includes('thu-nhap') ||
          x.includes('von-hoa') ||
          x.includes('dcf') ||
          x.includes('ban-quyen') ||
          x === 'income'
      )
    ) {
      return 'income';
    }
    const cited = citedApproaches.get(r.code);
    if (cited && cited.size === 1) {
      return Array.from(cited)[0];
    }
    return 'general';
  };

  const linkedAssetRefs = useMemo(() => {
    const assetTag = assetTopic?.assetType ?? '';
    const citedApproaches = new Map<string, Set<KbValuationApproach>>();
    const citedCodes = new Set<string>();

    for (const l of lessons) {
      if (l.topicSlug === topicSlug) {
        l.refIds.forEach((c) => {
          citedCodes.add(c);
          if (!citedApproaches.has(c)) citedApproaches.set(c, new Set());
          citedApproaches.get(c)!.add(l.approach);
        });
      }
    }
    for (const ex of allAssetExercises) {
      ex.refIds.forEach((c) => {
        citedCodes.add(c);
        if (!citedApproaches.has(c)) citedApproaches.set(c, new Set());
        citedApproaches.get(c)!.add(ex.approach);
      });
    }

    return references.filter((r) => {
      const belongsToAsset =
        citedCodes.has(r.code) ||
        r.tags.includes(topicSlug) ||
        (assetTag && r.tags.includes(assetTag));
      if (!belongsToAsset) return false;

      if (theoryApproach !== 'all') {
        const refApproach = inferRefApproach(r, citedApproaches);
        const matchesCited = citedApproaches.get(r.code)?.has(theoryApproach);
        if (refApproach !== theoryApproach && !matchesCited) {
          return false;
        }
      }
      return matchesSearchRef(r, normQ);
    });
  }, [references, lessons, allAssetExercises, topicSlug, assetTopic?.assetType, theoryApproach, normQ]);

  const theoryExercises = useMemo(
    () =>
      allAssetExercises.filter(
        (e) =>
          (theoryApproach === 'all' || e.approach === theoryApproach) &&
          matchesSearchExercise(e, normQ)
      ),
    [allAssetExercises, theoryApproach, normQ]
  );

  const filteredExercises = useMemo(() => {
    return allAssetExercises.filter((e) => {
      if (exerciseApproach !== 'all' && e.approach !== exerciseApproach) return false;
      if (methodFilter !== 'all' && e.methodTag !== methodFilter) return false;
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      return matchesSearchExercise(e, normQ);
    });
  }, [allAssetExercises, exerciseApproach, methodFilter, typeFilter, normQ]);

  const { mapRows, navGroups } = useMemo(() => {
    if (subTab === 'model') {
      return { mapRows: [], navGroups: [] };
    }
    return buildStandardSectionsNav({
      refs: linkedAssetRefs,
      lessons: filteredLessons,
      exercises: subTab === 'theory' ? theoryExercises : filteredExercises,
      showTheory: subTab === 'theory',
      showExercises: true,
      refGroupLabel: 'Căn cứ pháp lý & Công thức',
    });
  }, [subTab, linkedAssetRefs, filteredLessons, theoryExercises, filteredExercises]);

  if (!assetTopic) return null;

  const handleSelectAnchor = (anchorId: string) => {
    if (anchorId.startsWith('ref-card-')) {
      setExpandedRefId(anchorId.slice('ref-card-'.length));
    }
    jumpToAnchor(anchorId);
  };

  const totalTheoryCount =
    lessons.filter((l) => l.topicSlug === topicSlug).length + allAssetExercises.length;

  const sideControls = (
    <>
      <div className="val-side-section-label">Phân mục tài sản</div>
      <div className="val-side-pill-grid">
        <button
          type="button"
          className={`val-side-pill ${subTab === 'theory' ? 'active' : ''}`}
          onClick={() => setSubTab('theory')}
        >
          Lý thuyết &amp; BT ({totalTheoryCount})
        </button>
        <button
          type="button"
          className={`val-side-pill ${subTab === 'exercises' ? 'active' : ''}`}
          onClick={() => setSubTab('exercises')}
        >
          Lọc Bài tập ({allAssetExercises.length})
        </button>
        <button
          type="button"
          className={`val-side-pill ${subTab === 'model' ? 'active' : ''}`}
          onClick={() => setSubTab('model')}
        >
          Model
        </button>
      </div>

      {subTab === 'theory' && (
        <>
          <div className="val-side-section-label">Cách tiếp cận</div>
          <div className="val-side-pill-grid">
            {APPROACH_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`val-side-pill ${theoryApproach === f.id ? 'active' : ''}`}
                onClick={() => setTheoryApproach(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </>
      )}

      {subTab === 'exercises' && (
        <>
          <div className="val-side-section-label">Cách tiếp cận &amp; Phương pháp</div>
          <div className="val-side-pill-grid">
            {APPROACH_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`val-side-pill ${exerciseApproach === f.id ? 'active' : ''}`}
                onClick={() => {
                  setExerciseApproach(f.id);
                  setMethodFilter('all');
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          {assetMethods.length > 0 && (
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              style={{ width: '100%', padding: '0.38rem 0.55rem', fontSize: '0.78rem' }}
            >
              <option value="all">Mọi phương pháp ({allAssetExercises.length})</option>
              {assetMethods.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.label}
                </option>
              ))}
            </select>
          )}

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as KbExerciseType | 'all')}
            style={{ width: '100%', padding: '0.38rem 0.55rem', fontSize: '0.78rem' }}
          >
            <option value="all">MCQ &amp; Tự luận</option>
            <option value="mcq">Chỉ Trắc nghiệm</option>
            <option value="essay">Chỉ Tự luận</option>
          </select>
        </>
      )}
    </>
  );

  return (
    <div className="stack-md">
      <SideNavPortal
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={`Tìm trong ${assetTopic.title}...`}
        controls={sideControls}
        groups={navGroups}
        onSelectAnchor={handleSelectAnchor}
      />

      <div className="card stack-xs" style={{ padding: '1rem 1.25rem' }}>
        <div className="toolbar-group" style={{ gap: '0.45rem' }}>
          <h3>Thẩm định giá {assetTopic.title}</h3>
          {assetTopic.meta?.badge && (
            <span className="pill pill-amber">{assetTopic.meta.badge}</span>
          )}
        </div>
        <p className="small-text muted-text">{assetTopic.description}</p>
      </div>

      {subTab !== 'model' && (
        <SectionOverviewMap
          title={`Bản đồ: Thẩm định giá ${assetTopic.title}`}
          rows={mapRows}
          onJump={handleSelectAnchor}
        />
      )}

      {subTab === 'theory' && (
        <>
          <LinkedReferenceStrip
            title={`Căn cứ pháp lý & Công thức áp dụng cho ${assetTopic.title}`}
            references={linkedAssetRefs}
            presetGroup="law"
            presetRefType="standard"
            presetTags={[
              topicSlug,
              ...(assetTopic.assetType ? [assetTopic.assetType] : []),
              ...(theoryApproach !== 'all' ? [theoryApproach] : []),
            ]}
            addButtonLabel="+ Add Căn cứ / Công thức"
            expandedOverrideId={expandedRefId}
          />
          <LessonSection
            topicSlug={topicSlug}
            lessons={filteredLessons}
            presetApproach={theoryApproach === 'all' ? 'market' : theoryApproach}
          />
          <ExerciseList
            topicSlug={topicSlug}
            exercises={theoryExercises}
            presetApproach={theoryApproach === 'all' ? 'market' : theoryApproach}
          />
        </>
      )}

      {subTab === 'exercises' && (
        <ExerciseList
          topicSlug={topicSlug}
          exercises={filteredExercises}
          presetApproach={exerciseApproach === 'all' ? 'cost' : exerciseApproach}
        />
      )}

      {subTab === 'model' && (
        <ModelRegistrySlot
          assetType={assetTopic.assetType ?? 'bds'}
          assetTitle={assetTopic.title}
        />
      )}
    </div>
  );
};
