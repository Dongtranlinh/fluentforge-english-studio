import React, { Suspense, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Brain,
  CalendarClock,
  Cloud,
  Headphones,
  Layers,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { AuthModal } from '../../components/auth/AuthModal';
import { PersonalProfileModal } from '../../components/auth/PersonalProfileModal';
import { DashboardTab } from '../../components/modules/DashboardTab';
import { AppProvider, useApp } from '../../context/AppContext';
import { BRAND_DEFAULT_NAME, BrandCatIcon } from '../../core/components/BrandMark';
import { StudioSwitcher } from '../../core/components/StudioSwitcher';
import { usePlatform } from '../../core/PlatformContext';
import { buildTodaySessionQueue } from '../../lib/analytics';
import { MainTab } from '../../types';

// Lazy-load heavy English modules so initial Studio boot stays light (~280-320 kB)
const TopicsFlashcardTab = React.lazy(() =>
  import('../../components/modules/TopicsFlashcardTab').then((m) => ({
    default: m.TopicsFlashcardTab,
  }))
);
const PracticeHubTab = React.lazy(() =>
  import('../../components/modules/PracticeHubTab').then((m) => ({
    default: m.PracticeHubTab,
  }))
);
const ListeningStudioTab = React.lazy(() =>
  import('../../components/modules/ListeningStudioTab').then((m) => ({
    default: m.ListeningStudioTab,
  }))
);
const LibraryTab = React.lazy(() =>
  import('../../components/modules/LibraryTab').then((m) => ({
    default: m.LibraryTab,
  }))
);
const SettingsBackupTab = React.lazy(() =>
  import('../../components/settings/SettingsBackupTab').then((m) => ({
    default: m.SettingsBackupTab,
  }))
);

const EnglishShellInner: React.FC = () => {
  const {
    state,
    activeTab,
    setActiveTab,
    reviewFocusActive,
    setReviewFocusActive,
    selectedCourseId,
    practiceMainTab,
    startTodaySession,
    openReviewSchedule,
    user,
    lanSyncConnected,
    syncStatus,
    updateSettings,
  } = useApp();

  const {
    platformSettings,
    updatePlatformSettings,
    reportDomainSync,
    setGlobalModal,
  } = usePlatform();

  const [modalMode, setModalMode] = useState<'none' | 'profile' | 'supabase-auth'>('none');
  const [sidebarHidden, setSidebarHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fluentforge_sidebar_hidden') === '1';
    } catch {
      return false;
    }
  });

  // Two-way non-looping sync between PlatformSettings and English UserSettings
  const prevEnRef = useRef(state.settings);
  const syncingFromPlatformRef = useRef(false);

  // 1. Platform -> English
  useEffect(() => {
    const s = state.settings;
    const patch: Partial<typeof s> = {};
    if (s.theme !== platformSettings.theme) patch.theme = platformSettings.theme;
    if ((s.personalName || 'Cá nhân') !== platformSettings.personalName) {
      patch.personalName = platformSettings.personalName;
    }
    if (s.geminiApiKey !== platformSettings.geminiApiKey) {
      patch.geminiApiKey = platformSettings.geminiApiKey;
    }
    if (s.customSupabaseUrl !== platformSettings.customSupabaseUrl) {
      patch.customSupabaseUrl = platformSettings.customSupabaseUrl;
    }
    if (s.customSupabaseAnonKey !== platformSettings.customSupabaseAnonKey) {
      patch.customSupabaseAnonKey = platformSettings.customSupabaseAnonKey;
    }
    if (Object.keys(patch).length > 0) {
      syncingFromPlatformRef.current = true;
      updateSettings(patch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    platformSettings.theme,
    platformSettings.personalName,
    platformSettings.geminiApiKey,
    platformSettings.customSupabaseUrl,
    platformSettings.customSupabaseAnonKey,
  ]);

  // 2. English -> Platform (when edited inside English SettingsBackupTab or PersonalProfileModal)
  useEffect(() => {
    if (syncingFromPlatformRef.current) {
      syncingFromPlatformRef.current = false;
      prevEnRef.current = state.settings;
      return;
    }
    const prev = prevEnRef.current;
    const cur = state.settings;
    const patch: Partial<typeof platformSettings> = {};
    if (cur.theme !== prev.theme && cur.theme !== platformSettings.theme) {
      patch.theme = cur.theme;
    }
    if (
      cur.personalName !== prev.personalName &&
      cur.personalName &&
      cur.personalName !== platformSettings.personalName
    ) {
      patch.personalName = cur.personalName;
    }
    if (
      cur.geminiApiKey !== prev.geminiApiKey &&
      cur.geminiApiKey !== platformSettings.geminiApiKey
    ) {
      patch.geminiApiKey = cur.geminiApiKey;
    }
    if (
      cur.customSupabaseUrl !== prev.customSupabaseUrl &&
      cur.customSupabaseUrl !== platformSettings.customSupabaseUrl
    ) {
      patch.customSupabaseUrl = cur.customSupabaseUrl;
    }
    if (
      cur.customSupabaseAnonKey !== prev.customSupabaseAnonKey &&
      cur.customSupabaseAnonKey !== platformSettings.customSupabaseAnonKey
    ) {
      patch.customSupabaseAnonKey = cur.customSupabaseAnonKey;
    }
    prevEnRef.current = cur;
    if (Object.keys(patch).length > 0) {
      updatePlatformSettings(patch);
    }
  }, [state.settings, platformSettings, updatePlatformSettings]);

  // Report English sync health up to Platform
  useEffect(() => {
    reportDomainSync({
      domainId: 'english',
      mode: syncStatus.mode,
      isSyncing: syncStatus.isSyncing,
      lastSyncedAt: syncStatus.lastSyncedAt,
      error: syncStatus.error,
    });
  }, [syncStatus, reportDomainSync]);

  const toggleSidebar = () => {
    setSidebarHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('fluentforge_sidebar_hidden', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.key === '\\') || (e.altKey && e.key.toLowerCase() === 'b')) {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab, reviewFocusActive]);

  const todayCount = buildTodaySessionQueue(state, selectedCourseId).allSessionCards.length;

  const navItems: {
    id: MainTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'dashboard',
      label: 'Tổng quan',
      mobileLabel: 'Tổng quan',
      icon: <LayoutDashboard size={18} />,
    },
    {
      id: 'flashcards',
      label: 'Ôn thẻ',
      mobileLabel: 'Ôn thẻ',
      icon: <Layers size={18} />,
      badge: todayCount || undefined,
    },
    {
      id: 'practice',
      label: 'Luyện tư duy',
      mobileLabel: 'Tư duy',
      icon: <Brain size={18} />,
    },
    {
      id: 'listening',
      label: 'Luyện nghe',
      mobileLabel: 'Nghe',
      icon: <Headphones size={18} />,
    },
    {
      id: 'library',
      label: 'Thư viện',
      mobileLabel: 'Thư viện',
      icon: <BookOpen size={18} />,
    },
    {
      id: 'settings',
      label: 'Cài đặt',
      mobileLabel: 'Cài đặt',
      icon: <Settings size={18} />,
    },
  ];

  const personalName = platformSettings.personalName?.trim() || 'Cá nhân';
  const studioTitle = platformSettings.studioTitle?.trim() || BRAND_DEFAULT_NAME;
  const userInitials = user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : personalName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') || 'PS';

  return (
    <div className={`app-shell ${sidebarHidden ? 'sidebar-collapsed' : ''}`}>
      {!sidebarHidden && (
        <aside className="sidebar">
          <div className="stack-sm">
            <div className="toolbar-row" style={{ gap: '0.4rem' }}>
              <div className="brand">
                <BrandCatIcon size={36} />
                <div>
                  <strong>{studioTitle}</strong>
                  <span>Học tập &amp; Lưu trữ cá nhân</span>
                </div>
              </div>
              <button
                type="button"
                className="rail-collapse-btn"
                onClick={toggleSidebar}
                title="Ẩn thanh điều hướng bên trái (Alt+B hoặc Ctrl+\\)"
                aria-label="Ẩn thanh điều hướng"
              >
                <PanelLeftClose size={16} />
              </button>
            </div>
            <StudioSwitcher compact />
          </div>

          <nav className="sidebar-nav">
            <div className="sidebar-section-label">Tiếng Anh</div>
            {navItems.map((item) => (
              <button
                key={item.id}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'flashcards') {
                    setReviewFocusActive(false);
                  }
                }}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && <span className="nav-badge">{item.badge}</span>}
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            <button className="auth-status-btn" onClick={() => setModalMode('profile')}>
              {user ? (
                <Cloud size={15} className="accent-text-teal" />
              ) : (
                <User size={15} className="accent-text-teal" />
              )}
              <div className="auth-status-text">
                <strong>{user ? 'Đã kết nối Cloud' : personalName}</strong>
                <span>
                  {user
                    ? user.email
                    : lanSyncConnected
                      ? 'Đồng bộ LAN (PC ↔ ĐT)'
                      : 'Chưa bật Cloud (Nhấn để đăng nhập)'}
                </span>
              </div>
            </button>
            <button
              type="button"
              className="rail-action-btn"
              onClick={() => setGlobalModal('settings')}
            >
              <Settings size={14} /> Sao lưu Tổng Studio
            </button>
          </div>
        </aside>
      )}

      <div className="main-area">
        {activeTab !== 'dashboard' && (
          <header className="topbar">
            <div className="topbar-left" style={{ gap: '0.55rem', flexWrap: 'wrap' }}>
              {sidebarHidden && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={toggleSidebar}
                  title="Hiện thanh điều hướng bên trái (Alt+B hoặc Ctrl+\)"
                  aria-label="Hiện thanh điều hướng"
                >
                  <PanelLeftOpen size={17} />
                </button>
              )}
              <StudioSwitcher compact />
              <div className="topbar-title">
                {navItems.find((n) => n.id === activeTab)?.label}
              </div>
            </div>

            <div className="topbar-actions">
              {user && syncStatus.isSyncing && (
                <span className="pill pill-amber">Đang lưu...</span>
              )}
              {user && !syncStatus.isSyncing && syncStatus.error && (
                <span className="pill pill-rose" title={syncStatus.error}>
                  Lỗi đồng bộ
                </span>
              )}
              {user && !syncStatus.isSyncing && !syncStatus.error && syncStatus.lastSyncedAt && (
                <span className="pill pill-teal hide-mobile">
                  Đã lưu{' '}
                  {new Date(syncStatus.lastSyncedAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Asia/Bangkok',
                  })}
                </span>
              )}

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                title="Mở Sắp xếp lịch học & SRS"
                onClick={() => {
                  if (activeTab === 'practice') {
                    openReviewSchedule({ tab: 'overall', pillar: practiceMainTab });
                  } else if (activeTab === 'listening') {
                    openReviewSchedule({ tab: 'overall', pillar: 'listening' });
                  } else if (activeTab === 'library') {
                    openReviewSchedule({ tab: 'topics-srs' });
                  } else {
                    openReviewSchedule({ tab: 'overall' });
                  }
                }}
              >
                <CalendarClock size={15} />
                <span className="hide-mobile">Sắp xếp lịch</span>
              </button>

              <button
                className="icon-btn"
                title={`${todayCount} thẻ phiên hôm nay`}
                onClick={startTodaySession}
              >
                <Bell size={17} />
                {todayCount > 0 && <span className="notif-dot" />}
              </button>

              <button
                className="icon-btn"
                title="Đổi giao diện Sáng / Tối"
                onClick={() =>
                  updatePlatformSettings({
                    theme: platformSettings.theme === 'light' ? 'dark' : 'light',
                  })
                }
              >
                {platformSettings.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
              </button>

              <button className="avatar-pill" onClick={() => setModalMode('profile')}>
                <span className="avatar-circle">{userInitials}</span>
                <span className="hide-mobile">
                  {user ? personalName : 'Chưa đồng bộ Cloud'}
                </span>
              </button>
            </div>
          </header>
        )}

        <main className="content-container">
          <Suspense
            fallback={
              <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
                <span className="muted-text">Đang tải không gian học tập...</span>
              </div>
            }
          >
            <div key={activeTab} className="view-enter">
              {activeTab === 'dashboard' && (
                <DashboardTab
                  isSidebarHidden={sidebarHidden}
                  onShowSidebar={toggleSidebar}
                  onOpenSync={() => setModalMode(user ? 'profile' : 'supabase-auth')}
                />
              )}
              {activeTab === 'flashcards' && <TopicsFlashcardTab />}
              {activeTab === 'practice' && <PracticeHubTab />}
              {activeTab === 'listening' && <ListeningStudioTab />}
              {activeTab === 'library' && <LibraryTab />}
              {activeTab === 'settings' && (
                <SettingsBackupTab onOpenAuth={() => setModalMode('supabase-auth')} />
              )}
            </div>
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="Điều hướng di động">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`mobile-nav-item ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(item.id);
              if (item.id === 'flashcards') {
                setReviewFocusActive(false);
              }
            }}
          >
            {item.icon}
            <span>{item.mobileLabel}</span>
          </button>
        ))}
      </nav>

      {modalMode === 'profile' && (
        <PersonalProfileModal
          onClose={() => setModalMode('none')}
          onOpenAuth={() => setModalMode('supabase-auth')}
        />
      )}
      {modalMode === 'supabase-auth' && <AuthModal onClose={() => setModalMode('none')} />}
    </div>
  );
};

export const EnglishWorkspace: React.FC = () => {
  return (
    <AppProvider>
      <EnglishShellInner />
    </AppProvider>
  );
};

export default EnglishWorkspace;
