import React, { useState } from 'react';
import { Check, Cloud, Copy, Download, ExternalLink, RefreshCw, Settings, User, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CANONICAL_WEB_URL, getPublicAppUrl, isLocalOrLanHost } from '../../lib/supabase';

export const PersonalProfileModal: React.FC<{
  onClose: () => void;
  onOpenAuth: () => void;
}> = ({ onClose, onOpenAuth }) => {
  const {
    state,
    user,
    isSupabaseConfigured,
    updateSettings,
    exportBackup,
    setActiveTab,
    syncNow,
    pullNow,
    lanSyncConnected,
    syncLanNow,
  } = useApp();
  const [name, setName] = useState(state.settings.personalName?.trim() || 'Cá nhân');
  const [savedNotice, setSavedNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');
  const [syncing, setSyncing] = useState(false);
  const isLocalHost =
    typeof window !== 'undefined' && isLocalOrLanHost(window.location.hostname);
  const publicUrl = getPublicAppUrl();

  const handleCopyWebLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setSavedNotice(`Đã copy link web dùng chung mọi thiết bị: ${publicUrl}`);
      setErrorNotice('');
    } catch {
      window.prompt('Copy link truy cập trên cả laptop & điện thoại:', publicUrl);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ personalName: name.trim() || 'Cá nhân' });
    setSavedNotice('Đã lưu tên hồ sơ cá nhân!');
    setErrorNotice('');
    setTimeout(() => {
      onClose();
    }, 350);
  };

  const handleCloudPush = async () => {
    setSyncing(true);
    setSavedNotice('');
    setErrorNotice('');
    try {
      await syncNow();
      setSavedNotice('Đã đẩy dữ liệu máy này lên Cloud thành công!');
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Đồng bộ Cloud thất bại.');
    } finally {
      setSyncing(false);
    }
  };

  const handleCloudPull = async () => {
    setSyncing(true);
    setSavedNotice('');
    setErrorNotice('');
    try {
      const applied = await pullNow();
      setSavedNotice(
        applied
          ? 'Đã tải bản dữ liệu mới nhất từ Cloud về máy này!'
          : 'Cloud chưa có dữ liệu mới hơn máy này.'
      );
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Tải từ Cloud thất bại.');
    } finally {
      setSyncing(false);
    }
  };

  const handleForceLanSync = async () => {
    setSyncing(true);
    setSavedNotice('');
    setErrorNotice('');
    try {
      const ok = await syncLanNow(true);
      setSavedNotice(
        ok
          ? 'Đã đặt dữ liệu máy này làm bản chuẩn — các thiết bị cùng mạng sẽ tự cập nhật!'
          : 'Không kết nối được server LAN.'
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <h3>
              <User size={18} /> Hồ sơ cá nhân
            </h3>
            <p className="muted-text small-text">
              {user
                ? 'Đã bật Cloud tự nhớ phiên — bấm link là vào thẳng và tự đồng bộ giữa laptop & điện thoại.'
                : lanSyncConnected
                  ? 'Đang tự động đồng bộ qua mạng nội bộ (Máy tính ↔ Điện thoại).'
                  : 'Sử dụng trực tiếp trên máy này. Muốn đồng bộ khi ra ngoài 4G, hãy bật Cloud 1 lần bên dưới.'}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="stack-md">
          <label className="field">
            <span>Tên hiển thị của bạn</span>
            <input
              type="text"
              placeholder="Ví dụ: Linh, Cá nhân..."
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSavedNotice('');
              }}
              maxLength={40}
            />
          </label>

          <div className="backup-stats-box">
            <div>
              <strong>{state.topics.length}</strong> chủ đề
            </div>
            <div>
              <strong>{state.cards.length}</strong> flashcards
            </div>
            <div>
              <strong>{state.listeningVideos.length}</strong> bài nghe
            </div>
          </div>

          {user ? (
            <div className="context-banner stack-sm">
              <div className="small-text">
                Cloud đã ghi nhớ phiên: <strong>{user.email}</strong>
              </div>
              <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCloudPush}
                  disabled={syncing}
                >
                  <RefreshCw size={14} /> Đẩy máy này lên Cloud
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCloudPull}
                  disabled={syncing}
                >
                  <Cloud size={14} /> Kéo bản mới từ Cloud
                </button>
              </div>
            </div>
          ) : (
            <div className="context-banner toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="small-text">
                {isSupabaseConfigured
                  ? 'Đăng nhập 1 lần để đồng bộ laptop ↔ điện thoại ngoài 4G:'
                  : 'Chưa kết nối Cloud để đồng bộ ngoài đường (4G).'}
              </span>
              {isSupabaseConfigured ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={onOpenAuth}
                >
                  <Cloud size={14} /> Đăng nhập Cloud (1 lần)
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setActiveTab('settings');
                    onClose();
                  }}
                >
                  <Settings size={14} /> Kết nối Cloud trong Cài đặt
                </button>
              )}
            </div>
          )}

          {lanSyncConnected && !user && (
            <div className="context-banner toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="small-text">
                Nếu 2 máy trong cùng Wi-Fi lệch dữ liệu, bấm ở máy có dữ liệu đúng:
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleForceLanSync}
                disabled={syncing}
              >
                <RefreshCw size={14} /> {syncing ? 'Đang đồng bộ...' : 'Lấy dữ liệu máy này làm chuẩn'}
              </button>
            </div>
          )}

          {isLocalHost && (
            <div className="feedback-box is-warning stack-sm">
              <div className="small-text">
                Bạn đang dùng bản cục bộ (<code>localhost/LAN</code>). Hãy mở đúng{' '}
                <strong>1 link Git chuẩn</strong> trên cả laptop và điện thoại để dùng mọi nơi (kể cả 4G):
              </div>
              <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                <a
                  href={CANONICAL_WEB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <ExternalLink size={13} /> Mở link Git chuẩn
                </a>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyWebLink}>
                  <Copy size={13} /> Copy link
                </button>
              </div>
            </div>
          )}

          {savedNotice && (
            <div className="feedback-box is-success">
              <Check size={15} /> {savedNotice}
            </div>
          )}
          {errorNotice && <div className="feedback-box is-error">{errorNotice}</div>}

          <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={exportBackup}
              >
                <Download size={14} /> Xuất JSON sao lưu
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setActiveTab('settings');
                  onClose();
                }}
              >
                <Settings size={14} /> Cài đặt
              </button>
            </div>

            <button type="submit" className="btn btn-primary">
              <Check size={16} /> Lưu &amp; Sử dụng
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
