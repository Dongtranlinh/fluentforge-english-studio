import React, { useState } from 'react';
import { LogIn, UserPlus, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AuthModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { signInWithEmail, signUpWithEmail, isSupabaseConfigured } = useApp();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        onClose();
      } else {
        const msg = await signUpWithEmail(email, password);
        setNotice(msg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực Supabase thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <h3>{mode === 'login' ? 'Đăng nhập Supabase Cloud' : 'Tạo tài khoản mới'}</h3>
            <p className="muted-text small-text">
              Đồng bộ toàn bộ từ vựng, lịch SRS và bài luyện tư duy giữa mọi thiết bị
            </p>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <div className="feedback-box is-warning">
            Bạn chưa nhập <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code>. Hãy
            vào tab <strong>Cài đặt &amp; Sao lưu</strong> để dán thông tin project Supabase của bạn.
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

            {error && <div className="feedback-box is-error">{error}</div>}
            {notice && <div className="feedback-box is-success">{notice}</div>}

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
