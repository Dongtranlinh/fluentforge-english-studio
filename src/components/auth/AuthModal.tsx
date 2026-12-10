import React, { useState } from 'react';
import { Activity, Copy, LogIn, RotateCcw, UserPlus, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CANONICAL_WEB_URL,
  diagnoseSupabaseConnectivity,
  getPublicAppUrl,
  getSupabaseConfig,
  isLocalOrLanHost,
} from '../../lib/supabase';

export const AuthModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    state,
    signInWithEmail,
    signUpWithEmail,
    updateSettings,
    isSupabaseConfigured,
  } = useApp();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const supabaseConfig = getSupabaseConfig(
    state.settings.customSupabaseUrl,
    state.settings.customSupabaseAnonKey
  );
  const hasCustomOverride = Boolean(
    state.settings.customSupabaseUrl.trim() || state.settings.customSupabaseAnonKey.trim()
  );
  const isLocalHost =
    typeof window !== 'undefined' && isLocalOrLanHost(window.location.hostname);
  const publicUrl = getPublicAppUrl();

  const formatAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : 'Xác thực Supabase thất bại.';
    if (/failed to fetch|networkerror|load failed|abort/i.test(raw)) {
      return `Không kết nối được tới máy chủ Cloud (${supabaseConfig.url || 'chưa rõ URL'}). Hãy bấm "Kiểm tra kết nối Cloud" bên dưới để xem nguyên nhân (chặn mạng/DNS, VPN/WARP, extension hoặc URL tùy chỉnh cũ).`;
    }
    if (/invalid login credentials/i.test(raw)) {
      return 'Sai email hoặc mật khẩu. Nếu bạn chưa từng tạo tài khoản trên hệ thống này, hãy chuyển sang "Chưa có tài khoản? Đăng ký".';
    }
    if (/email not confirmed/i.test(raw)) {
      return 'Email chưa được xác nhận. Hãy mở hộp thư (cả mục Spam) và bấm vào link xác nhận trước khi đăng nhập.';
    }
    if (/user already registered/i.test(raw)) {
      return 'Email này đã được đăng ký trước đó. Hãy chuyển sang tab "Đăng nhập".';
    }
    if (/rate limit/i.test(raw)) {
      return 'Bạn thao tác hơi nhanh (giới hạn gửi email/đăng nhập tạm thời). Vui lòng đợi 1–2 phút rồi thử lại.';
    }
    return raw;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password);
        onClose();
      } else {
        const msg = await signUpWithEmail(email.trim(), password);
        setNotice(msg);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetDefaultConfig = () => {
    updateSettings({
      customSupabaseUrl: '',
      customSupabaseAnonKey: '',
    });
    setError('');
    setNotice('Đã khôi phục cấu hình Cloud mặc định. Bạn hãy bấm Đăng nhập lại.');
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setError('');
    setNotice('');
    try {
      const check = await diagnoseSupabaseConnectivity(
        state.settings.customSupabaseUrl,
        state.settings.customSupabaseAnonKey
      );
      if (check.ok) {
        setNotice(check.message);
      } else if (check.defaultAlsoOk) {
        setError(
          `${check.message} Tuy nhiên cấu hình Cloud mặc định kết nối bình thường — hãy bấm "Khôi phục cấu hình Cloud mặc định" bên dưới.`
        );
      } else {
        setError(check.message);
      }
    } finally {
      setTestingConn(false);
    }
  };

  const handleCopyCanonicalLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setNotice(`Đã copy link dùng chung mọi thiết bị: ${publicUrl}`);
      setError('');
    } catch {
      window.prompt('Copy link truy cập trên cả laptop & điện thoại:', publicUrl);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <h3>{mode === 'login' ? 'Đăng nhập Supabase Cloud' : 'Tạo tài khoản mới'}</h3>
            <p className="muted-text small-text">
              Đăng nhập 1 lần bằng cùng tài khoản trên laptop &amp; điện thoại để tự đồng bộ mọi dữ liệu
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        {isLocalHost && (
          <div className="feedback-box is-warning stack-sm">
            <div className="small-text">
              Bạn đang mở bản chạy cục bộ (<code>localhost/LAN</code>). Để laptop và điện thoại dùng chung{' '}
              <strong>1 link duy nhất</strong> ở mọi nơi (kể cả 4G), hãy mở link GitHub Pages:
            </div>
            <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
              <a
                href={CANONICAL_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Mở link Git chuẩn
              </a>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleCopyCanonicalLink}
              >
                <Copy size={13} /> Copy link
              </button>
            </div>
          </div>
        )}

        {!isSupabaseConfigured ? (
          <div className="stack-sm">
            <div className="feedback-box is-warning">
              Cấu hình Supabase chưa hợp lệ. Bấm nút dưới để khôi phục cấu hình mặc định đã cài sẵn.
            </div>
            {hasCustomOverride && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetDefaultConfig}
              >
                <RotateCcw size={14} /> Khôi phục cấu hình mặc định
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="stack-md">
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Mật khẩu (tối thiểu 6 ký tự)</span>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            {error && (
              <div className="stack-sm">
                <div className="feedback-box is-error">{error}</div>
                {hasCustomOverride && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleResetDefaultConfig}
                  >
                    <RotateCcw size={14} /> Khôi phục cấu hình Cloud mặc định
                  </button>
                )}
              </div>
            )}
            {notice && <div className="feedback-box is-success">{notice}</div>}

            <div className="toolbar-row" style={{ flexWrap: 'wrap', gap: '0.4rem' }}>
              <div className="small-text muted-text">
                Máy chủ: <code>{supabaseConfig.url.replace(/^https?:\/\//, '')}</code>
                {supabaseConfig.isUsingCustom ? ' (tùy chỉnh)' : ' (mặc định)'}
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleTestConnection}
                disabled={testingConn || loading}
              >
                <Activity size={13} />
                {testingConn ? 'Đang kiểm tra...' : 'Kiểm tra kết nối Cloud'}
              </button>
            </div>

            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setMode((m) => (m === 'login' ? 'signup' : 'login'));
                  setError('');
                  setNotice('');
                }}
              >
                {mode === 'login' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
              </button>

              <button type="submit" className="btn btn-primary" disabled={loading}>
                {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
                {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
