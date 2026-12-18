import React, { useState } from 'react';
import { Lock, User, X, ShieldCheck, Eye, EyeOff, Sparkles } from 'lucide-react';
import { loginAccountAsync, registerAccountAsync, SessionUser } from '../utils/auth';
import { useI18n } from '../utils/i18n';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (user: SessionUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onSuccess }) => {
  const { lang } = useI18n();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      if (tab === 'login') {
        const res = await loginAccountAsync(username, password);
        if (!res.ok) setError(res.error);
        else onSuccess(res.user);
      } else {
        const res = await registerAccountAsync(username, password, displayName);
        if (!res.ok) setError(res.error);
        else onSuccess(res.user);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 120,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pop-in"
        style={{
          width: '100%',
          maxWidth: 400,
          background: 'linear-gradient(160deg, #0f172a 0%, #071b15 100%)',
          border: '1.5px solid rgba(245, 197, 66, 0.45)',
          borderRadius: 20,
          padding: 24,
          boxShadow: '0 24px 60px rgba(0,0,0,0.75)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f5c542', fontWeight: 900, fontSize: 18 }}>
            <ShieldCheck size={22} /> {lang === 'zh' ? 'Royal Casino 会员账户' : 'Royal Casino VIP Account'}
          </div>
          <button
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 8, padding: 6 }}
          >
            <X size={18} />
          </button>
        </div>
        <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 14 }}>
          {lang === 'zh'
            ? '登录以同步您的金币钱包、签到记录与在线房间。'
            : 'Sign in to sync your Coin wallet, Check-In streak & Online rooms.'}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 18 }}>
          <button
            className={tab === 'login' ? 'gold-btn' : 'secondary-btn'}
            onClick={() => {
              setTab('login');
              setError('');
            }}
          >
            {lang === 'zh' ? '登录' : 'Login'}
          </button>
          <button
            className={tab === 'register' ? 'gold-btn' : 'secondary-btn'}
            onClick={() => {
              setTab('register');
              setError('');
            }}
          >
            {lang === 'zh' ? '注册账号' : 'Register'}
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <User size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#94a3b8' }} />
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={lang === 'zh' ? '用户名 (例: admin)' : 'Username (e.g. admin)'}
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px 10px 36px',
                borderRadius: 10,
                background: '#0b1220',
                border: '1px solid rgba(255,255,255,0.18)',
                color: '#fff',
                fontSize: 14,
              }}
            />
          </div>

          {tab === 'register' && (
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={lang === 'zh' ? '昵称 (可选)' : 'Display Name (optional)'}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: 10,
                background: '#0b1220',
                border: '1px solid rgba(255,255,255,0.18)',
                color: '#fff',
                fontSize: 14,
              }}
            />
          )}

          <div style={{ position: 'relative' }}>
            <Lock size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#94a3b8' }} />
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={lang === 'zh' ? '密码' : 'Password'}
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 38px 10px 36px',
                borderRadius: 10,
                background: '#0b1220',
                border: '1px solid rgba(255,255,255,0.18)',
                color: '#fff',
                fontSize: 14,
              }}
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              style={{
                position: 'absolute',
                right: 10,
                top: 9,
                background: 'transparent',
                color: '#94a3b8',
                padding: 2,
              }}
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {error && (
            <div style={{ color: '#f87171', fontSize: 13, fontWeight: 600, textAlign: 'center' }}>
              {error}
            </div>
          )}

          <button type="submit" className="gold-btn" disabled={loading} style={{ marginTop: 4 }}>
            {loading
              ? lang === 'zh'
                ? '验证中...'
                : 'Authenticating...'
              : tab === 'login'
              ? lang === 'zh'
                ? '立即登录'
                : 'Sign In Now'
              : lang === 'zh'
              ? '创建账户'
              : 'Create Account'}
          </button>
        </form>

        {tab === 'login' && (
          <div
            style={{
              marginTop: 14,
              padding: 12,
              borderRadius: 12,
              background: 'rgba(245, 197, 66, 0.1)',
              border: '1px dashed rgba(245, 197, 66, 0.35)',
              fontSize: 12,
              color: '#fde047',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <div>
              Admin: <strong>admin</strong> / Password: <strong>admin</strong>
            </div>
            <button
              type="button"
              disabled={loading}
              className="secondary-btn"
              style={{ padding: '5px 12px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              onClick={async () => {
                setLoading(true);
                const res = await loginAccountAsync('admin', 'admin');
                setLoading(false);
                if (res.ok) onSuccess(res.user);
              }}
            >
              <Sparkles size={13} color="#fde047" /> {lang === 'zh' ? '一键登录 VIP 管理员' : 'Quick Admin VIP Login'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
