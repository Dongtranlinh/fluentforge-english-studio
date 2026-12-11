import React, { useState } from 'react';
import {
  Activity,
  Cloud,
  Copy,
  Download,
  KeyRound,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  diagnoseSupabaseConnectivity,
  encodeSupabaseShareHash,
  getPublicAppUrl,
  getSupabaseConfig,
} from '../../lib/supabase';
import { downloadStudioMasterBackup, restoreStudioMasterBackup } from '../masterBackup';
import { OVERLAY_PRIORITY, useEscapeLayer } from '../overlayStack';
import { usePlatform } from '../PlatformContext';

export const GlobalSettingsModal: React.FC<{
  onClose: () => void;
  onAfterRestore?: () => void;
}> = ({ onClose, onAfterRestore }) => {
  const {
    platformSettings,
    updatePlatformSettings,
    toggleTheme,
    user,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  } = usePlatform();

  useEscapeLayer(true, onClose, OVERLAY_PRIORITY.editorModal);

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const sbConfig = getSupabaseConfig(
    platformSettings.customSupabaseUrl,
    platformSettings.customSupabaseAnonKey
  );
  const publicUrl = getPublicAppUrl();

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    try {
      if (authMode === 'login') {
        await signInWithEmail(email.trim(), password);
        setNotice('Đã đăng nhập Cloud thành công cho toàn bộ Personal Studio!');
      } else {
        const msg = await signUpWithEmail(email.trim(), password);
        setNotice(msg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi xác thực Supabase.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckConnection = async () => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const check = await diagnoseSupabaseConnectivity(
        platformSettings.customSupabaseUrl,
        platformSettings.customSupabaseAnonKey
      );
      if (check.ok) {
        setNotice(check.message);
      } else {
        setError(check.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleExportMaster = async () => {
    setNotice('');
    setError('');
    try {
      await downloadStudioMasterBackup(platformSettings);
      setNotice('Đã xuất file JSON Sao lưu Tổng (Tiếng Anh + Thẩm định giá)!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi xuất sao lưu.');
    }
  };

  const handleImportMaster = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice('');
    setError('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await restoreStudioMasterBackup(String(reader.result ?? ''));
        if (res.platformSettingsPatch) {
          updatePlatformSettings(res.platformSettingsPatch);
        }
        const parts: string[] = [];
        if (res.restoredEnglish) parts.push('Tiếng Anh');
        if (res.restoredDomains.includes('valuation')) parts.push('Thẩm định giá');
        setNotice(
          `Đã khôi phục thành công dữ liệu (${parts.join(' + ') || 'bản sao lưu'})!`
        );
        onAfterRestore?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'File sao lưu JSON không hợp lệ.');
      }
    };
    reader.readAsText(file);
  };

  const handleCopyShareLink = async () => {
    const shareUrl = sbConfig.isUsingCustom
      ? `${publicUrl}${encodeSupabaseShareHash(sbConfig.url, sbConfig.anonKey)}`
      : publicUrl;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setNotice(`Đã copy link dùng chung Laptop & Điện thoại: ${shareUrl}`);
    } catch {
      window.prompt('Copy link dùng chung:', shareUrl);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card card stack-md"
        style={{ maxWidth: '580px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header">
          <div>
            <h3>Cài đặt chung &amp; Sao lưu toàn Studio</h3>
            <p className="small-text muted-text">
              Dùng chung 1 tài khoản Cloud, Gemini API Key và bản sao lưu tổng cho mọi môn học.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        {notice && (
          <div className="pill pill-teal" style={{ padding: '0.55rem 0.85rem', width: '100%' }}>
            {notice}
          </div>
        )}
        {error && (
          <div className="pill pill-rose" style={{ padding: '0.55rem 0.85rem', width: '100%' }}>
            {error}
          </div>
        )}

        {/* 1. Hồ sơ & Giao diện */}
        <div className="stack-sm" style={{ padding: '0.85rem', borderRadius: '12px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
          <div className="toolbar-row">
            <strong className="small-text">
              <User size={14} style={{ verticalAlign: 'middle' }} /> Hồ sơ &amp; Giao diện
            </strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={toggleTheme}>
              {platformSettings.theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              {platformSettings.theme === 'light' ? 'Chuyển sang Tối' : 'Chuyển sang Sáng'}
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
            <label className="field">
              <span className="small-text muted-text">Tên Studio hiển thị</span>
              <input
                value={platformSettings.studioTitle}
                onChange={(e) => updatePlatformSettings({ studioTitle: e.target.value })}
                placeholder="Fateleanring"
              />
            </label>
            <label className="field">
              <span className="small-text muted-text">Tên người học</span>
              <input
                value={platformSettings.personalName}
                onChange={(e) => updatePlatformSettings({ personalName: e.target.value })}
                placeholder="Cá nhân"
              />
            </label>
          </div>
        </div>

        {/* 2. Gemini API Key dùng chung (BYOK) */}
        <div className="stack-sm" style={{ padding: '0.85rem', borderRadius: '12px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
          <strong className="small-text">
            <KeyRound size={14} style={{ verticalAlign: 'middle' }} /> Gemini API Key (Dùng chung Tiếng Anh &amp; Chuyển PDF sang JSON Định giá)
          </strong>
          <input
            type="password"
            value={platformSettings.geminiApiKey}
            onChange={(e) => updatePlatformSettings({ geminiApiKey: e.target.value.trim() })}
            placeholder="AIzaSy... (Lưu cục bộ trên trình duyệt của bạn)"
          />
        </div>

        {/* 3. Đồng bộ Cloud Supabase */}
        <div className="stack-sm" style={{ padding: '0.85rem', borderRadius: '12px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
          <div className="toolbar-row">
            <strong className="small-text">
              <Cloud size={14} style={{ verticalAlign: 'middle' }} /> Tài khoản Cloud đa thiết bị
            </strong>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCheckConnection}
                disabled={busy}
              >
                <Activity size={13} /> Kiểm tra kết nối
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyShareLink}>
                <Copy size={13} /> Copy link Web
              </button>
            </div>
          </div>

          {user ? (
            <div className="toolbar-row">
              <span className="small-text">
                Đang đăng nhập: <strong>{user.email}</strong>
              </span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => void signOut()}
              >
                <LogOut size={14} /> Đăng xuất
              </button>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="stack-sm">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input
                  type="email"
                  required
                  placeholder="Email đăng nhập Cloud"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Mật khẩu (>= 6 ký tự)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="toolbar-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setAuthMode((m) => (m === 'login' ? 'signup' : 'login'))}
                >
                  {authMode === 'login' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  <LogIn size={14} /> {authMode === 'login' ? 'Đăng nhập Cloud' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          )}

          {(platformSettings.customSupabaseUrl || platformSettings.customSupabaseAnonKey) && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                updatePlatformSettings({ customSupabaseUrl: '', customSupabaseAnonKey: '' })
              }
            >
              <RotateCcw size={13} /> Khôi phục máy chủ Cloud mặc định
            </button>
          )}
        </div>

        {/* 4. Master Backup v2 */}
        <div className="stack-sm" style={{ padding: '0.85rem', borderRadius: '12px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
          <strong className="small-text">Sao lưu &amp; Khôi phục Tổng (Master Backup v2)</strong>
          <p className="small-text muted-text">
            Gói gọn toàn bộ dữ liệu Tiếng Anh + Thẩm định giá vào 1 file JSON duy nhất (vẫn nhận cả file backup v1 cũ).
          </p>
          <div className="toolbar-group">
            <button type="button" className="btn btn-primary btn-sm" onClick={handleExportMaster}>
              <Download size={14} /> Xuất JSON toàn Studio
            </button>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Khôi phục từ file JSON
              <input
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleImportMaster}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
