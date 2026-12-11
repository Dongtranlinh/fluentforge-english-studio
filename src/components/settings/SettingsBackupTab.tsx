import React, { useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  KeyRound,
  LogOut,
  RefreshCw,
  RotateCcw,
  Upload,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { usePlatform } from '../../core/PlatformContext';
import { FocusExpandBox } from '../common/FocusExpandBox';
import {
  CANONICAL_WEB_URL,
  diagnoseSupabaseConnectivity,
  encodeSupabaseShareHash,
  getPublicAppUrl,
  getSupabaseConfig,
  isLocalOrLanHost,
} from '../../lib/supabase';

export const SettingsBackupTab: React.FC<{ onOpenAuth: () => void }> = ({ onOpenAuth }) => {
  const {
    state,
    user,
    isSupabaseConfigured,
    syncStatus,
    syncNow,
    pullNow,
    signOut,
    updateSettings,
    exportBackup,
    importBackup,
    resetToSampleData,
    openReviewSchedule,
  } = useApp();

  const { setGlobalModal } = usePlatform();
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [checkingConn, setCheckingConn] = useState(false);
  const supabaseCheck = getSupabaseConfig(
    state.settings.customSupabaseUrl,
    state.settings.customSupabaseAnonKey
  );
  const hasCustomOverride = Boolean(
    state.settings.customSupabaseUrl.trim() || state.settings.customSupabaseAnonKey.trim()
  );
  const isLocalHost =
    typeof window !== 'undefined' && isLocalOrLanHost(window.location.hostname);
  const publicAppUrl = getPublicAppUrl();

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMessage('');
    setErrorMessage('');

    const reader = new FileReader();
    reader.onload = () => {
      try {
        importBackup(String(reader.result ?? ''));
        setStatusMessage('Khôi phục dữ liệu từ file JSON thành công!');
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'File JSON không hợp lệ.');
      }
    };
    reader.readAsText(file);
  };

  const handleSync = async () => {
    setStatusMessage('');
    setErrorMessage('');
    try {
      await syncNow();
      setStatusMessage('Đã đồng bộ lên Supabase thành công!');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Đồng bộ thất bại.';
      setErrorMessage(msg);
    }
  };

  const handlePull = async () => {
    setStatusMessage('');
    setErrorMessage('');
    try {
      const applied = await pullNow();
      setStatusMessage(
        applied
          ? 'Đã tải bản dữ liệu mới nhất từ Supabase về máy này!'
          : 'Trên Cloud hiện chưa có bản dữ liệu nào để tải.'
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Tải dữ liệu thất bại.';
      setErrorMessage(msg);
    }
  };

  const handleCopyUniversalLink = async () => {
    setStatusMessage('');
    setErrorMessage('');
    if (!supabaseCheck.isConfigured) {
      setErrorMessage('Cấu hình Supabase chưa hợp lệ.');
      return;
    }
    const shareUrl = supabaseCheck.isUsingCustom
      ? `${publicAppUrl}${encodeSupabaseShareHash(supabaseCheck.url, supabaseCheck.anonKey)}`
      : publicAppUrl;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMessage(
        `Đã copy link dùng chung mọi thiết bị (${shareUrl})! Mở link này trên cả laptop & điện thoại và đăng nhập cùng 1 tài khoản để luôn đồng bộ.`
      );
    } catch {
      window.prompt('Copy link dùng chung cho cả laptop và điện thoại:', shareUrl);
    }
  };

  const handleTestCloudConnection = async () => {
    setCheckingConn(true);
    setStatusMessage('');
    setErrorMessage('');
    try {
      const check = await diagnoseSupabaseConnectivity(
        state.settings.customSupabaseUrl,
        state.settings.customSupabaseAnonKey
      );
      if (check.ok) {
        setStatusMessage(check.message);
      } else if (check.defaultAlsoOk) {
        setErrorMessage(
          `${check.message} Cấu hình mặc định vẫn hoạt động — bấm "Khôi phục cấu hình mặc định" bên dưới.`
        );
      } else {
        setErrorMessage(check.message);
      }
    } finally {
      setCheckingConn(false);
    }
  };

  const handleResetDefaultSupabase = () => {
    updateSettings({
      customSupabaseUrl: '',
      customSupabaseAnonKey: '',
    });
    setErrorMessage('');
    setStatusMessage('Đã khôi phục cấu hình Cloud Supabase mặc định.');
  };

  return (
    <FocusExpandBox
      title="Cài đặt & Sao lưu dữ liệu"
      subtitle="Supabase Cloud, Xuất/Nhập JSON, TTS & Gemini AI"
    >
      {({ expandButton }) => (
        <div className="stack-lg">
          <div className="toolbar-row">
            <div>
              <strong className="small-text muted-text">Thiết lập hệ thống &amp; đồng bộ</strong>
            </div>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setGlobalModal('settings')}
              >
                <Database size={14} /> Sao lưu Tổng Studio (Tiếng Anh + Định giá)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => openReviewSchedule({ tab: 'overall' })}
              >
                <CalendarClock size={14} /> Sắp xếp lịch học
              </button>
              {expandButton}
            </div>
          </div>
          {statusMessage && (
        <div className="feedback-box is-success">
          <CheckCircle2 size={16} />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && <div className="feedback-box is-error">{errorMessage}</div>}

      <div className="grid-2">
        {/* JSON Backup & Restore */}
        <div className="card stack-md">
          <div>
            <h3>
              <Download size={18} /> Sao lưu &amp; Khôi phục JSON
            </h3>
            <p className="muted-text small-text">
              Xuất toàn bộ Topics, Flashcards, lịch sử SRS và bài Luyện tư duy thành file <code>.json</code> để lưu trữ an toàn trên máy hoặc chuyển sang điện thoại/máy khác.
            </p>
          </div>

          <div className="backup-stats-box">
            <div>
              <strong>{state.topics.length}</strong> chủ đề
            </div>
            <div>
              <strong>{state.cards.length}</strong> flashcards
            </div>
            <div>
              <strong>{state.thinkingSessions.length}</strong> bài luyện tư duy
            </div>
          </div>

          <div className="toolbar-row">
            <button className="btn btn-primary" onClick={exportBackup}>
              <Download size={16} /> Xuất JSON sao lưu
            </button>

            <label className="btn btn-secondary file-upload-btn">
              <Upload size={16} /> Nhập JSON khôi phục
              <input type="file" accept=".json,application/json" onChange={handleImportFile} hidden />
            </label>
          </div>

          <hr className="divider" />

          <div className="toolbar-row">
            <span className="small-text muted-text">Muốn thử lại dữ liệu mẫu ban đầu?</span>
            <button
              className="btn btn-danger-ghost btn-sm"
              onClick={() => {
                if (window.confirm('Đặt lại toàn bộ dữ liệu về bộ mẫu ban đầu? (Hãy xuất JSON trước nếu cần giữ dữ liệu hiện tại)')) {
                  resetToSampleData();
                  setStatusMessage('Đã khôi phục dữ liệu mẫu ban đầu.');
                }
              }}
            >
              <RotateCcw size={14} /> Reset dữ liệu mẫu
            </button>
          </div>
        </div>

        {/* Supabase Cloud & Auth */}
        <div className="card stack-md">
          <div className="card-header">
            <div>
              <h3>
                <Database size={18} /> Đồng bộ Cloud Supabase (Tự nhớ phiên)
              </h3>
              <p className="muted-text small-text">
                Đăng nhập <strong>1 lần trên laptop</strong> và <strong>1 lần trên điện thoại</strong>: trình duyệt tự nhớ phiên, lần sau bấm link vào thẳng và tự đồng bộ mọi nơi (kể cả 4G).
              </p>
            </div>
            <span className={`pill ${user ? 'pill-teal' : 'pill-soft'}`}>
              {user ? 'Đã kết nối Cloud' : 'Chưa kết nối'}
            </span>
          </div>

          {user ? (
            <div className="context-banner stack-sm">
              <div>
                Tài khoản: <strong>{user.email}</strong>
              </div>
              <div className="small-text muted-text">
                Lần đồng bộ cuối:{' '}
                {syncStatus.lastSyncedAt
                  ? new Date(syncStatus.lastSyncedAt).toLocaleString('vi-VN')
                  : 'Chưa đồng bộ'}
              </div>
              {syncStatus.error && <div className="small-text error-text">{syncStatus.error}</div>}
              <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={handleSync}
                    disabled={syncStatus.isSyncing}
                  >
                    <RefreshCw size={14} /> {syncStatus.isSyncing ? 'Đang đồng bộ...' : 'Đẩy lên Cloud'}
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={handlePull}
                    disabled={syncStatus.isSyncing}
                  >
                    <Cloud size={14} /> Tải từ Cloud
                  </button>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={signOut}>
                  <LogOut size={14} /> Đăng xuất
                </button>
              </div>
            </div>
          ) : (
            <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={onOpenAuth}
                disabled={!isSupabaseConfigured}
              >
                <Cloud size={15} /> Đăng nhập Supabase (1 lần)
              </button>
              {!isSupabaseConfigured && (
                <span className="small-text muted-text">
                  Dán URL &amp; Anon Key bên dưới (hoặc dùng GitHub Secrets) để bật.
                </span>
              )}
            </div>
          )}

          {isLocalHost && (
            <div className="feedback-box is-warning toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="small-text">
                Đang chạy cục bộ (<code>localhost/LAN</code>). Dữ liệu trình duyệt tách riêng với link Git online; hãy dùng chung link GitHub Pages trên cả laptop &amp; điện thoại để đồng bộ mọi nơi:
              </span>
              <a
                href={CANONICAL_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink size={13} /> Mở link Git chuẩn
              </a>
            </div>
          )}

          {supabaseCheck.isConfigured && (
            <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCopyUniversalLink}
                >
                  <Copy size={14} /> Copy link dùng chung (Laptop ↔ ĐT)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleTestCloudConnection}
                  disabled={checkingConn}
                >
                  <Activity size={14} /> {checkingConn ? 'Đang kiểm tra...' : 'Kiểm tra kết nối Cloud'}
                </button>
                {hasCustomOverride && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleResetDefaultSupabase}
                  >
                    <RotateCcw size={14} /> Khôi phục cấu hình mặc định
                  </button>
                )}
              </div>
              <span className="small-text muted-text">
                Link chuẩn: <code>{publicAppUrl}</code>
              </span>
            </div>
          )}

          <label className="field">
            <span>Supabase Project URL (dạng https://xxxx.supabase.co)</span>
            <input
              placeholder="https://xxxxx.supabase.co"
              value={state.settings.customSupabaseUrl}
              onChange={(e) => updateSettings({ customSupabaseUrl: e.target.value })}
            />
            {supabaseCheck.warning && (
              <span className="small-text highlight-text">{supabaseCheck.warning}</span>
            )}
          </label>
          <label className="field">
            <span>Supabase Anon Public Key</span>
            <input
              type="password"
              placeholder="eyJhbGciOi..."
              value={state.settings.customSupabaseAnonKey}
              onChange={(e) => updateSettings({ customSupabaseAnonKey: e.target.value })}
            />
          </label>
        </div>
      </div>

      {/* Speech & AI Coach Settings */}
      <div className="grid-2">
        {/* Speech & Daily Limit Settings */}
        <div className="card stack-md">
          <h3>
            <Volume2 size={18} /> Học tập &amp; Giọng đọc phát âm
          </h3>
          <label className="field">
            <span>Giới hạn thẻ mới mỗi ngày ({state.settings.dailyNewLimit} thẻ)</span>
            <input
              type="number"
              min={1}
              max={100}
              value={state.settings.dailyNewLimit}
              onChange={(e) =>
                updateSettings({
                  dailyNewLimit: Math.max(1, Math.min(100, Number(e.target.value) || 10)),
                })
              }
            />
          </label>
          <div className="grid-2">
            <label className="field">
              <span>Giọng tiếng Anh</span>
              <select
                value={state.settings.ttsLang}
                onChange={(e) =>
                  updateSettings({ ttsLang: e.target.value as 'en-US' | 'en-GB' })
                }
              >
                <option value="en-US">Anh - Mỹ (en-US)</option>
                <option value="en-GB">Anh - Anh (en-GB)</option>
              </select>
            </label>
            <label className="field">
              <span>Tốc độ đọc ({state.settings.ttsRate}x)</span>
              <input
                type="range"
                min={0.65}
                max={1.3}
                step={0.05}
                value={state.settings.ttsRate}
                onChange={(e) => updateSettings({ ttsRate: Number(e.target.value) })}
              />
            </label>
          </div>
        </div>

        <div className="card stack-md">
          <h3>
            <KeyRound size={18} /> Gemini AI Coach (Tùy chọn BYOK)
          </h3>
          <p className="muted-text small-text">
            Nhập Gemini API Key cá nhân (chỉ lưu trong trình duyệt của bạn, không đồng bộ lên server) để mở khóa chấm bài Rewrite và Roleplay hội thoại với AI.
          </p>
          <label className="field">
            <span>Gemini API Key</span>
            <input
              type="password"
              placeholder="AIzaSy..."
              value={state.settings.geminiApiKey}
              onChange={(e) => updateSettings({ geminiApiKey: e.target.value })}
            />
          </label>
        </div>
      </div>
        </div>
      )}
    </FocusExpandBox>
  );
};
