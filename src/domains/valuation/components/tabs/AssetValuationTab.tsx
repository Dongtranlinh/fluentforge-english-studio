import React, { useEffect, useMemo, useState } from 'react';
import { KbExerciseType, KbReference, KbValuationApproach } from '../../../../engines/knowledge/types';
import { useValuation } from '../../ValuationContext';
import { ModelRegistrySlot } from '../models/ModelRegistrySlot';
import { ExerciseList } from '../shared/ExerciseList';
import { LessonSection } from '../shared/LessonSection';
import { LinkedReferenceStrip } from '../shared/LinkedReferenceStrip';

type AssetSubTab = 'theory' | 'exercises' | 'model';

const APPROACH_FILTERS: Array<{ id: KbValuationApproach | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả cách tiếp cận' },
  { id: 'market', label: 'Thị trường' },
  { id: 'cost', label: 'Chi phí' },
  { id: 'income', label: 'Thu nhập' },
  { id: 'general', label: 'Tổng hợp / Chung' },
];

export const AssetValuationTab: React.FC = () => {
  const { activeTopicSlug, topics, references, lessons, exercises } = useValuation();

  const [subTab, setSubTab] = useState<AssetSubTab>('theory');
  const [theoryApproach, setTheoryApproach] = useState<KbValuationApproach | 'all'>('all');
  const [exerciseApproach, setExerciseApproach] = useState<KbValuationApproach | 'all'>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<KbExerciseType | 'all'>('all');

  const assetTopic =
    topics.find((t) => t.slug === activeTopicSlug && t.tabGroup === 'assets') ??
    topics.find((t) => t.tabGroup === 'assets');

  const topicSlug = assetTopic?.slug ?? 'ts-bds';
  const assetMethods = assetTopic?.meta?.methods ?? [];

  useEffect(() => {
    setMethodFilter('all');
  }, [topicSlug]);

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      if (l.topicSlug !== topicSlug) return false;
      if (theoryApproach !== 'all' && l.approach !== theoryApproach) return false;
      return true;
    });
  }, [lessons, topicSlug, theoryApproach]);

  const allAssetExercises = useMemo(
    () => exercises.filter((e) => e.topicSlug === topicSlug),
    [exercises, topicSlug]
  );

  const inferRefApproach = (r: KbReference, citedApproaches: Map<string, Set<KbValuationApproach>>): KbValuationApproach | 'untagged' => {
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
      return true;
    });
  }, [references, lessons, allAssetExercises, topicSlug, assetTopic?.assetType, theoryApproach]);

  const filteredExercises = useMemo(() => {
    return allAssetExercises.filter((e) => {
      if (exerciseApproach !== 'all' && e.approach !== exerciseApproach) return false;
      if (methodFilter !== 'all' && e.methodTag !== methodFilter) return false;
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      return true;
    });
  }, [allAssetExercises, exerciseApproach, methodFilter, typeFilter]);

  if (!assetTopic) return null;

  return (
    <div className="stack-md">
      {/* Asset Header + Fixed 3 Sub-Tabs (Lý thuyết · Bài tập · Model) */}
      <div className="card stack-md" style={{ padding: '1.15rem 1.25rem' }}>
        <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
          <div>
            <div className="toolbar-group" style={{ gap: '0.45rem' }}>
              <h3>Thẩm định giá {assetTopic.title}</h3>
              {assetTopic.meta?.badge && (
                <span className="pill pill-amber">{assetTopic.meta.badge}</span>
              )}
            </div>
            <p className="small-text muted-text">{assetTopic.description}</p>
          </div>

          <div className="segmented">
            <button
              type="button"
              className={subTab === 'theory' ? 'active' : ''}
              onClick={() => setSubTab('theory')}
            >
              Lý thuyết &amp; Bài tập ({lessons.filter((l) => l.topicSlug === topicSlug).length + allAssetExercises.length})
            </button>
            <button
              type="button"
              className={subTab === 'exercises' ? 'active' : ''}
              onClick={() => setSubTab('exercises')}
            >
              Lọc Bài tập ({allAssetExercises.length})
            </button>
            <button
              type="button"
              className={subTab === 'model' ? 'active' : ''}
              onClick={() => setSubTab('model')}
            >
              Model
            </button>
          </div>
        </div>

        {/* Sub-filters for Theory (3 Valuation Approaches) */}
        {subTab === 'theory' && (
          <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
            {APPROACH_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`course-pill ${theoryApproach === f.id ? 'active' : ''}`}
                onClick={() => setTheoryApproach(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* Sub-filters for Exercises (Approach + Specific Method + Tổng hợp + MCQ/Essay) */}
        {subTab === 'exercises' && (
          <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
              {APPROACH_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`course-pill ${exerciseApproach === f.id ? 'active' : ''}`}
                  onClick={() => {
                    setExerciseApproach(f.id);
                    setMethodFilter('all');
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="toolbar-group" style={{ flexWrap: 'wrap', gap: '0.45rem' }}>
              {assetMethods.length > 0 && (
                <select
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  style={{ width: 'auto', padding: '0.38rem 0.65rem', fontSize: '0.82rem' }}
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
                style={{ width: 'auto', padding: '0.38rem 0.65rem', fontSize: '0.82rem' }}
              >
                <option value="all">MCQ &amp; Tự luận</option>
                <option value="mcq">Chỉ Trắc nghiệm</option>
                <option value="essay">Chỉ Tự luận</option>
              </select>
            </div>
          </div>
        )}
      </div>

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
          />
          <LessonSection
            topicSlug={topicSlug}
            lessons={filteredLessons}
            presetApproach={theoryApproach === 'all' ? 'market' : theoryApproach}
          />
          <ExerciseList
            topicSlug={topicSlug}
            exercises={allAssetExercises.filter(
              (e) => theoryApproach === 'all' || e.approach === theoryApproach
            )}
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
