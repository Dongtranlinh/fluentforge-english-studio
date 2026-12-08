import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Cloud,
  CloudOff,
  Flame,
  Layers,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { MainTab } from './types';
import { buildTodaySessionQueue } from './lib/analytics';
import { DashboardTab } from './components/modules/DashboardTab';
import { TopicsFlashcardTab } from './components/modules/TopicsFlashcardTab';
import { PracticeHubTab } from './components/modules/PracticeHubTab';
import { LibraryTab } from './components/modules/LibraryTab';
import { SettingsBackupTab } from './components/settings/SettingsBackupTab';
import { AuthModal } from './components/auth/AuthModal';

const Shell: React.FC = () => {
  const {
    state,
    activeTab,
    setActiveTab,
    setReviewFocusActive,
    selectedCourseId,
    startTodaySession,
    user,
    syncStatus,
    updateSettings,
  } = useApp();
  const [showAuthModal, setShowAuthModal] = useState(false);

  const todayCount = buildTodaySessionQueue(state, selectedCourseId).allSessionCards.length;

  const navItems: { id: MainTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'Tổng quan', icon: <LayoutDashboard size={18} /> },
    { id: 'flashcards', label: 'Ôn thẻ', icon: <Layers size={18} />, badge: todayCount || undefined },
    { id: 'practice', label: 'Luyện tập', icon: <Flame size={18} /> },
    { id: 'library', label: 'Thư viện', icon: <BookOpen size={18} /> },
    { id: 'settings', label: 'Cài đặt', icon: <Settings size={18} /> },
  ];

  const userInitials = user?.email ? user.email.slice(0, 2).toUpperCase() : 'FF';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">F.</div>
          <div>
            <strong>FluentForge</strong>
            <span>SRS &amp; Deliberate Practice</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Điều hướng</div>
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
          <button className="auth-status-btn" onClick={() => setShowAuthModal(true)}>
            {user ? <Cloud size={15} className="accent-text-teal" /> : <CloudOff size={15} />}
            <div className="auth-status-text">
              <strong>{user ? 'Đã kết nối Cloud' : 'Chế độ Local'}</strong>
              <span>{user ? user.email : 'Nhấn để đăng nhập'}</span>
            </div>
          </button>
        </div>
      </aside>

      <div className="main-area">
        {activeTab !== 'dashboard' && (
          <header className="topbar">
            <div className="topbar-left">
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
                  updateSettings({
                    theme: state.settings.theme === 'light' ? 'dark' : 'light',
                  })
                }
              >
                {state.settings.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
              </button>

              <button className="avatar-pill" onClick={() => setShowAuthModal(true)}>
                <span className="avatar-circle">{userInitials}</span>
                <span className="hide-mobile">{user ? 'Tài khoản' : 'Đăng nhập'}</span>
              </button>
            </div>
          </header>
        )}

        <main className="content-container">
          {activeTab === 'dashboard' && <DashboardTab />}
          {activeTab === 'flashcards' && <TopicsFlashcardTab />}
          {activeTab === 'practice' && <PracticeHubTab />}
          {activeTab === 'library' && <LibraryTab />}
          {activeTab === 'settings' && <SettingsBackupTab onOpenAuth={() => setShowAuthModal(true)} />}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`mobile-nav-item ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

export default App;
