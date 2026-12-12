import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  Cloud,
  GraduationCap,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  Settings,
  Sun,
  Upload,
} from 'lucide-react';
import './styles/valuation.css';
import { BRAND_DEFAULT_NAME, BrandCatIcon } from '../../core/components/BrandMark';
import { StudioSwitcher } from '../../core/components/StudioSwitcher';
import { usePlatform } from '../../core/PlatformContext';
import { GlobalSearchModal } from '../../engines/knowledge/components/GlobalSearchModal';
import { QuickRefDrawer } from '../../engines/knowledge/components/QuickRefDrawer';
import { GlobalSearchHit } from '../../engines/knowledge/searchIndex';
import { AdminImportModal } from './components/AdminImportModal';
import { InlineCrudModal } from './components/InlineCrudModal';
import { FullLegalDocModal } from './components/shared/FullLegalDocModal';
import { resolveLegalFullText } from './legalFullTextRegistry';
import { AssetValuationTab } from './components/tabs/AssetValuationTab';
import { FoundationTab } from './components/tabs/FoundationTab';
import { LawStandardsTab } from './components/tabs/LawStandardsTab';
import { PracticeExamTab } from './components/tabs/PracticeExamTab';
import { ValuationTabGroup } from './taxonomySeed';
import { useValuation, ValuationProvider } from './ValuationContext';

const TOP_TABS: Array<{
  id: ValuationTabGroup;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'law',
    label: '1. Luật & Chuẩn mực',
    shortLabel: 'Luật & CM',
    icon: <Scale size={16} />,
  },
  {
    id: 'foundation',
    label: '2. Nền tảng',
    shortLabel: 'Nền tảng',
    icon: <Calculator size={16} />,
  },
  {
    id: 'assets',
    label: '3. Thẩm định tài sản',
    shortLabel: 'Tài sản',
    icon: <Building2 size={16} />,
  },
  {
    id: 'practice',
    label: '4. Ôn luyện',
    shortLabel: 'Ôn luyện',
    icon: <GraduationCap size={16} />,
  },
];

const ValuationShellInner: React.FC = () => {
  const {
    platformSettings,
    toggleTheme,
    user,
    domainSyncMap,
    setGlobalModal,
  } = usePlatform();

  const {
    ready,
    activeTabGroup,
    setActiveTabGroup,
    activeTopicSlug,
    setActiveTopicSlug,
    jumpToTopic,
    topics,
    references,
    lessons,
    exercises,
    progressMap,
    referenceMap,
    backlinkMap,
    drawerState,
    openQuickRef,
    closeQuickRef,
    crudTarget,
    openCrudEditor,
    closeCrudEditor,
    fullDocEntry,
    openFullLegalDoc,
    closeFullLegalDoc,
    setSidebarNavHost,
    isSearchOpen,
    setIsSearchOpen,
    isImportOpen,
    setIsImportOpen,
  } = useValuation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.key === '\\') || (e.altKey && e.key.toLowerCase() === 'b')) {
        e.preventDefault();
        setSidebarCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const sideTopics = useMemo(
    () => topics.filter((t) => t.tabGroup === activeTabGroup),
    [topics, activeTabGroup]
  );

  const mistakeCount = useMemo(
    () =>
      exercises.filter((e) => {
        const p = progressMap.get(e.id);
        return Boolean(p?.isWrong || p?.isMarked);
      }).length,
    [exercises, progressMap]
  );

  const getTopicCountBadge = (slug: string): number | undefined => {
    if (slug === 'luat-tra-cuu') {
      return references.filter((r) =>
        ['law', 'decree', 'circular', 'standard'].includes(r.refType)
      ).length;
    }
    if (slug === 'nen-tang-tra-cuu') {
      return references.filter((r) =>
        ['principle', 'formula', 'symbol'].includes(r.refType)
      ).length;
    }
    if (slug === 'on-luyen-so-tay') return mistakeCount || undefined;
    if (slug === 'on-luyen-phong-thi') return undefined;
    const count =
      lessons.filter((l) => l.topicSlug === slug).length +
      exercises.filter((e) => e.topicSlug === slug).length;
    return count || undefined;
  };

  const handleSearchHit = (hit: GlobalSearchHit) => {
    if (hit.kind === 'reference' && hit.refCode) {
      openQuickRef([hit.refCode], hit.refCode);
      return;
    }
    if (hit.topicSlug) {
      jumpToTopic(hit.topicSlug);
    }
  };

  const syncInfo = domainSyncMap.valuation;

  if (!ready) {
    return (
      <div className="val-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <span className="muted-text">Đang khởi tạo kho tri thức Thẩm định giá...</span>
      </div>
    );
  }

  return (
    <div className="val-shell">
      {/* ZONE 1: FIXED TOP BAR */}
      <header className="val-topbar">
        <div className="toolbar-group" style={{ gap: '0.55rem' }}>
          <button
            type="button"
            className="icon-btn hide-mobile"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title="Ẩn/hiện cây danh mục trái (Alt+B)"
          >
            {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
          <div className="toolbar-group" style={{ gap: '0.45rem' }}>
            <BrandCatIcon size={28} />
            <strong className="hide-mobile" style={{ fontSize: '0.94rem', letterSpacing: '-0.01em' }}>
              {platformSettings.studioTitle?.trim() || BRAND_DEFAULT_NAME}
            </strong>
          </div>
          <StudioSwitcher compact />
        </div>

        <nav className="val-top-tabs" aria-label="4 phân mục Thẩm định giá">
          {TOP_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`val-top-tab ${activeTabGroup === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTabGroup(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.id === 'practice' && mistakeCount > 0 && (
                <span className="pill pill-rose" style={{ padding: '0.05rem 0.42rem', fontSize: '0.72rem' }}>
                  {mistakeCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="toolbar-group" style={{ gap: '0.45rem' }}>
          <button
            type="button"
            className="val-search-trigger"
            onClick={() => setIsSearchOpen(true)}
            title="Tìm kiếm toàn trang (Ctrl+K)"
          >
            <span className="toolbar-group" style={{ gap: '0.4rem' }}>
              <Search size={14} />
              <span className="hide-mobile">Tìm luật, công thức, bài tập...</span>
            </span>
            <code className="hide-mobile">Ctrl+K</code>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsImportOpen(true)}
            title="Admin Mini — Nạp JSON hàng loạt & AI tách PDF"
          >
            <Upload size={14} />
            <span className="hide-mobile">Admin Mini</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            title="Đổi giao diện Sáng / Tối"
          >
            {platformSettings.theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          <button
            type="button"
            className={`btn btn-sm ${syncInfo?.error ? 'btn-danger' : 'btn-secondary'}`}
            onClick={() => setGlobalModal('settings')}
            title={syncInfo?.error || 'Cài đặt Cloud, Gemini API Key & Sao lưu Tổng Studio'}
          >
            {user ? <Cloud size={14} /> : <Settings size={14} />}
            <span className="hide-mobile">
              {syncInfo?.isSyncing
                ? 'Đang lưu...'
                : user
                  ? 'Cloud'
                  : 'Cài đặt'}
            </span>
          </button>
        </div>
      </header>

      <div className="val-body">
        {/* Mobile sticky Level-3 topic selector */}
        <div className="val-mobile-subbar">
          {sideTopics.map((t) => (
            <button
              key={t.slug}
              type="button"
              className={`course-pill ${activeTopicSlug === t.slug ? 'active' : ''}`}
              style={{ whiteSpace: 'nowrap' }}
              onClick={() => setActiveTopicSlug(t.slug)}
            >
              {t.title}
            </button>
          ))}
        </div>

        {/* ZONE 2: DYNAMIC LEFT SIDEBAR (Cấp 3) */}
        {!sidebarCollapsed && (
          <aside className="val-sidebar" aria-label="Danh mục Cấp 3">
            <div className="sidebar-section-label">
              {TOP_TABS.find((t) => t.id === activeTabGroup)?.label}
            </div>
            {sideTopics.map((t) => {
              const count = getTopicCountBadge(t.slug);
              return (
                <button
                  key={t.slug}
                  type="button"
                  className={`val-side-item ${activeTopicSlug === t.slug ? 'active' : ''}`}
                  onClick={() => setActiveTopicSlug(t.slug)}
                >
                  <span style={{ lineHeight: 1.35 }}>
                    {t.title}
                    {t.meta?.badge && (
                      <span
                        className="pill pill-amber"
                        style={{ marginLeft: '0.35rem', fontSize: '0.66rem', padding: '0.04rem 0.35rem' }}
                      >
                        {t.meta.badge}
                      </span>
                    )}
                  </span>
                  {count !== undefined && <span className="nav-badge">{count}</span>}
                </button>
              );
            })}
            <div
              id="val-sidebar-nav-slot"
              ref={setSidebarNavHost}
              className="val-sidebar-nav-slot"
            />
          </aside>
        )}

        {/* ZONE 3: MAIN CONTENT AREA */}
        <main className="val-main">
          {activeTabGroup === 'law' && <LawStandardsTab />}
          {activeTabGroup === 'foundation' && <FoundationTab />}
          {activeTabGroup === 'assets' && <AssetValuationTab />}
          {activeTabGroup === 'practice' && <PracticeExamTab />}
        </main>
      </div>

      {/* Mobile Bottom Nav for 4 Level-2 Tabs */}
      <nav className="val-mobile-bottom-nav" aria-label="Điều hướng di động Định giá">
        {TOP_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`val-mobile-nav-btn ${activeTabGroup === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTabGroup(tab.id)}
          >
            {tab.icon}
            <span>{tab.shortLabel}</span>
          </button>
        ))}
      </nav>

      {/* ZONE 4: QUICK DRAWER (ref_ids) */}
      <QuickRefDrawer
        isOpen={drawerState.isOpen}
        refCodes={drawerState.codes}
        initialActiveCode={drawerState.activeCode}
        referenceMap={referenceMap}
        backlinkMap={backlinkMap}
        onClose={closeQuickRef}
        onEditReference={(ref) => {
          closeQuickRef();
          openCrudEditor({ kind: 'reference', item: ref });
        }}
        canOpenFullDoc={(ref) => Boolean(resolveLegalFullText(ref))}
        onOpenFullDoc={(ref) => openFullLegalDoc(ref)}
        onCreateMissingReference={(missingCode) => {
          closeQuickRef();
          openCrudEditor({ kind: 'reference', presetCode: missingCode });
        }}
        onJumpToTopic={jumpToTopic}
      />

      {crudTarget && <InlineCrudModal target={crudTarget} onClose={closeCrudEditor} />}
      <FullLegalDocModal entry={fullDocEntry} onClose={closeFullLegalDoc} />
      {isImportOpen && <AdminImportModal onClose={() => setIsImportOpen(false)} />}

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        topics={topics}
        references={references}
        lessons={lessons}
        exercises={exercises}
        onSelectHit={handleSearchHit}
      />
    </div>
  );
};

export const ValuationWorkspace: React.FC = () => {
  return (
    <ValuationProvider>
      <ValuationShellInner />
    </ValuationProvider>
  );
};

export default ValuationWorkspace;
