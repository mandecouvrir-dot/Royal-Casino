import React, { useState } from 'react';
import { CalendarCheck, CheckCircle2, X } from 'lucide-react';
import { useI18n } from '../utils/i18n';

const CHECKIN_KEY = 'royal_casino_checkin_v1';
const DAILY_REWARDS = [500, 1000, 2000, 5000, 10000, 20000, 50000];

interface CheckInState {
  streak: number;
  lastDate: string;
}

function loadCheckIn(): CheckInState {
  try {
    const raw = localStorage.getItem(CHECKIN_KEY);
    if (raw) return JSON.parse(raw) as CheckInState;
  } catch {
    // ignore
  }
  return { streak: 0, lastDate: '' };
}

interface DailyCheckInModalProps {
  onClose: () => void;
  onClaimCoins: (amount: number, reason: string) => void;
}

export const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({ onClose, onClaimCoins }) => {
  const { lang } = useI18n();
  const [state, setState] = useState<CheckInState>(loadCheckIn);
  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = state.lastDate === today;

  const handleClaim = () => {
    if (claimedToday) return;
    const dayIdx = state.streak % 7;
    const reward = DAILY_REWARDS[dayIdx];
    const next: CheckInState = { streak: state.streak + 1, lastDate: today };
    setState(next);
    try {
      localStorage.setItem(CHECKIN_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onClaimCoins(reward, `Daily Check-In Day ${dayIdx + 1}`);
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
        zIndex: 130,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pop-in"
        style={{
          width: '100%',
          maxWidth: 520,
          background: 'linear-gradient(160deg, #111827 0%, #1e1b4b 100%)',
          border: '2px solid rgba(245, 197, 66, 0.6)',
          borderRadius: 22,
          padding: 24,
          boxShadow: '0 24px 60px rgba(0,0,0,0.85)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fde047', fontWeight: 900, fontSize: 19 }}>
            <CalendarCheck size={22} /> {lang === 'zh' ? '每日签到领大奖' : '7-Day Daily Check-In'}
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 8, padding: 6 }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ fontSize: 13, color: '#cbd5e1' }}>
          {lang === 'zh'
            ? `已连续签到 ${state.streak} 天 • 每天登录即可领取阶梯金币奖励！`
            : `Current Streak: ${state.streak} day(s) • Check in daily to unlock up to 50,000 Coins!`}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          {DAILY_REWARDS.map((amt, idx) => {
            const done = idx < (state.streak % 7) || (claimedToday && idx === (state.streak - 1) % 7);
            const isCurrent = !claimedToday && idx === state.streak % 7;
            return (
              <div
                key={idx}
                style={{
                  gridColumn: idx === 6 ? 'span 2' : undefined,
                  padding: 12,
                  borderRadius: 14,
                  background: isCurrent
                    ? 'linear-gradient(135deg, rgba(245,158,11,0.35), rgba(15,23,42,0.9))'
                    : done
                    ? 'rgba(34, 197, 94, 0.16)'
                    : 'rgba(15, 23, 42, 0.72)',
                  border: isCurrent
                    ? '2px solid #fde047'
                    : done
                    ? '1.5px solid #4ade80'
                    : '1px solid rgba(255,255,255,0.12)',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8' }}>
                  {lang === 'zh' ? `第 ${idx + 1} 天` : `Day ${idx + 1}`}
                </span>
                <span style={{ fontSize: 16, fontWeight: 900, color: '#fde047' }}>
                  +{amt.toLocaleString()}
                </span>
                {done && <CheckCircle2 size={15} color="#4ade80" />}
              </div>
            );
          })}
        </div>

        <button className="gold-btn" disabled={claimedToday} onClick={handleClaim} style={{ padding: '12px 20px', fontSize: 15 }}>
          {claimedToday
            ? lang === 'zh'
              ? '✅ 今日已签到，明天再来！'
              : '✅ Checked In Today — Come Back Tomorrow!'
            : lang === 'zh'
            ? `🎁 立即签到 (+${DAILY_REWARDS[state.streak % 7].toLocaleString()} 金币)`
            : `🎁 Claim Day ${(state.streak % 7) + 1} (+${DAILY_REWARDS[state.streak % 7].toLocaleString()} Coins)`}
        </button>
      </div>
    </div>
  );
};
