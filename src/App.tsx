import React, { useState } from 'react';
import {
  Bell,
  Brain,
  Cloud,
  CloudOff,
  Download,
  Flame,
  Layers,
  LayoutDashboard,
  Moon,
  Search,
  Settings,
  Sun,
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
    setSelectedTopicId,
    user,
    syncStatus,
    updateSettings,
    exportBackup,
  } = useApp();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const dueCount = getDueCards(state.cards).length;

  const generalNav: { id: MainTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'Tổng quan', icon: <LayoutDashboard size={18} /> },
    { id: 'flashcards', label: 'Topic & Flashcard', icon: <Layers size={18} />, badge: dueCount || undefined },
    { id: 'practice', label: 'Luyện tập 7 kỹ năng', icon: <Flame size={18} /> },
    { id: 'thinking', label: 'Luyện tư duy EN', icon: <Brain size={18} /> },
  ];

  const toolNav: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    { id: 'settings', label: 'Cloud & Sao lưu', icon: <Settings size={18} /> },
  ];

  const allNav = [...generalNav, ...toolNav];

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim().toLowerCase();
    if (!q) {
      setActiveTab('flashcards');
      return;
    }
    const matchedTopic = state.topics.find((t) => t.title.toLowerCase().includes(q));
    if (matchedTopic) {
      setSelectedTopicId(matchedTopic.id);
    } else {
      const matchedCard = state.cards.find(
        (c) => c.word.toLowerCase().includes(q) || c.meaning.toLowerCase().includes(q)
      );
      if (matchedCard) setSelectedTopicId(matchedCard.topicId);
    }
    setActiveTab('flashcards');
  };

  const userInitials = user?.email ? user.email.slice(0, 2).toUpperCase() : 'FF';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">F.</div>
          <div>
            <strong>FluentForge</strong>
            <span>English Studio</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">General</div>
          {generalNav.map((item) => (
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

          <div className="sidebar-section-label" style={{ marginTop: '0.85rem' }}>
            Workspace
          </div>
          {toolNav.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="rail-action-btn" onClick={exportBackup}>
            <Download size={14} /> Xuất JSON sao lưu
          </button>

          <button className="auth-status-btn" onClick={() => setShowAuthModal(true)}>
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
          <div className="topbar-left">
            <div className="topbar-title">
              {allNav.find((n) => n.id === activeTab)?.label}
            </div>
            <form className="topbar-search" onSubmit={handleQuickSearchSubmit}>
              <Search size={15} className="muted-text" />
              <input
                placeholder="Tìm nhanh chủ đề hoặc từ vựng..."
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
              />
            </form>
          </div>

          <div className="topbar-actions">
            {user && syncStatus.isSyncing && (
              <span className="pill pill-amber">Đang tự lưu Cloud...</span>
            )}
            {user && !syncStatus.isSyncing && syncStatus.error && (
              <span className="pill pill-rose" title={syncStatus.error}>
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
              title={`${dueCount} thẻ đến hạn ôn`}
              onClick={() => setActiveTab('flashcards')}
            >
              <Bell size={17} />
              {dueCount > 0 && <span className="notif-dot" />}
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
        {allNav.map((item) => (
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
