import React, { useState } from 'react';
import {
  Brain,
  Cloud,
  CloudOff,
  Download,
  Flame,
  Layers,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
  UserCheck,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { MainTab } from './types';
import { getDueCards } from './lib/srs';
import { DashboardTab } from './components/modules/DashboardTab';
import { TopicsFlashcardTab } from './components/modules/TopicsFlashcardTab';
import { PracticeHubTab } from './components/modules/PracticeHubTab';
import { ThinkingStudioTab } from './components/modules/ThinkingStudioTab';
import { SettingsBackupTab } from './components/settings/SettingsBackupTab';
import { AuthModal } from './components/auth/AuthModal';

const Shell: React.FC = () => {
  const {
    state,
    activeTab,
    setActiveTab,
    user,
    syncStatus,
    updateSettings,
    exportBackup,
  } = useApp();
  const [showAuthModal, setShowAuthModal] = useState(false);

  const dueCount = getDueCards(state.cards).length;

  const navItems: { id: MainTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'Tổng quan', icon: <LayoutDashboard size={18} /> },
    { id: 'flashcards', label: 'Topic & Flashcard', icon: <Layers size={18} />, badge: dueCount || undefined },
    { id: 'practice', label: 'Luyện tập 7 kỹ năng', icon: <Flame size={18} /> },
    { id: 'thinking', label: 'Luyện tư duy EN', icon: <Brain size={18} /> },
    { id: 'settings', label: 'Cloud & Sao lưu', icon: <Settings size={18} /> },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">FF</div>
          <div>
            <strong>FluentForge</strong>
            <span>Deliberate English</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && <span className="nav-badge">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className="btn btn-secondary btn-sm full-width"
            onClick={exportBackup}
          >
            <Download size={14} /> Xuất JSON nhanh
          </button>

          <button
            className="auth-status-btn"
            onClick={() => setShowAuthModal(true)}
          >
            {user ? <Cloud size={15} className="accent-text-teal" /> : <CloudOff size={15} />}
            <div className="auth-status-text">
              <strong>{user ? 'Supabase Cloud' : 'Chế độ Local'}</strong>
              <span>{user ? user.email : 'Nhấn để đăng nhập'}</span>
            </div>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            {navItems.find((n) => n.id === activeTab)?.label}
          </div>
          <div className="topbar-actions">
            {user && syncStatus.isSyncing && (
              <span className="pill pill-amber">Đang tự lưu Cloud...</span>
            )}
            {user && !syncStatus.isSyncing && syncStatus.error && (
              <span className="pill" style={{ color: 'var(--danger)' }} title={syncStatus.error}>
                Lỗi đồng bộ Cloud
              </span>
            )}
            {user && !syncStatus.isSyncing && !syncStatus.error && syncStatus.lastSyncedAt && (
              <span className="pill pill-teal hide-mobile">
                Đã tự lưu Supabase{' '}
                {new Date(syncStatus.lastSyncedAt).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
            <button
              className="icon-btn"
              title="Đổi giao diện Sáng / Tối"
              onClick={() =>
                updateSettings({
                  theme: state.settings.theme === 'light' ? 'dark' : 'light',
                })
              }
            >
              {state.settings.theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowAuthModal(true)}
            >
              <UserCheck size={16} />
              <span className="hide-mobile">{user ? 'Tài khoản' : 'Đăng nhập'}</span>
            </button>
          </div>
        </header>

        <main className="content-container">
          {activeTab === 'dashboard' && <DashboardTab />}
          {activeTab === 'flashcards' && <TopicsFlashcardTab />}
          {activeTab === 'practice' && <PracticeHubTab />}
          {activeTab === 'thinking' && <ThinkingStudioTab />}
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
            <span>{item.label.split(' ')[0]}</span>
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
