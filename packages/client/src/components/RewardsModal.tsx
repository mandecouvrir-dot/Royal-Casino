import React, { useState } from 'react';
import { Gift, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useI18n } from '../utils/i18n';

const REWARDS_KEY = 'royal_casino_claimed_rewards_v1';

interface RewardItem {
  id: string;
  enTitle: string;
  zhTitle: string;
  enDesc: string;
  zhDesc: string;
  amount: number;
  icon: string;
}

const REWARDS: RewardItem[] = [
  {
    id: 'welcome-vip',
    enTitle: 'VIP Welcome Treasure',
    zhTitle: '新会员迎新大礼包',
    enDesc: 'Instant starter bonus for all Royal Casino members.',
    zhDesc: 'Royal Casino 会员专属迎新金币奖励。',
    amount: 5000,
    icon: '🎁',
  },
  {
    id: 'follow-channel',
    enTitle: 'Follow Official Channel',
    zhTitle: '关注官方频道领奖',
    enDesc: 'Claim bonus for following the official Royal Casino channel.',
    zhDesc: '关注官方频道即可立即领取推广金币。',
    amount: 3000,
    icon: '📢',
  },
  {
    id: 'jili-spin-gift',
    enTitle: 'JILI 5-Game Trial Bonus',
    zhTitle: 'JILI 电子试玩红利',
    enDesc: 'Extra coins to try Super Ace, Fortune Gems & Mega Fishing.',
    zhDesc: '畅玩超级王牌、迦罗宝石与王者捕鱼专属红利。',
    amount: 8888,
    icon: '🎰',
  },
  {
    id: 'vip-rebate',
    enTitle: 'Daily VIP Cashback',
    zhTitle: '每日 VIP 返水礼金',
    enDesc: 'High-roller daily rebate directly into your coin wallet.',
    zhDesc: '每日高额返水直接派发至您的金币钱包。',
    amount: 12000,
    icon: '💎',
  },
];

interface RewardsModalProps {
  onClose: () => void;
  onClaimCoins: (amount: number, reason: string) => void;
}

export const RewardsModal: React.FC<RewardsModalProps> = ({ onClose, onClaimCoins }) => {
  const { lang } = useI18n();
  const [claimed, setClaimed] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(REWARDS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const handleClaim = (item: RewardItem) => {
    if (claimed.includes(item.id)) return;
    const next = [...claimed, item.id];
    setClaimed(next);
    try {
      localStorage.setItem(REWARDS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onClaimCoins(item.amount, item.enTitle);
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
          background: 'linear-gradient(160deg, #111827 0%, #3b0764 100%)',
          border: '2px solid rgba(245, 197, 66, 0.6)',
          borderRadius: 22,
          padding: 24,
          boxShadow: '0 24px 60px rgba(0,0,0,0.85)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fde047', fontWeight: 900, fontSize: 19 }}>
            <Gift size={22} /> {lang === 'zh' ? 'VIP 领奖与活动中心' : 'VIP Rewards & Bonus Center'}
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 8, padding: 6 }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {REWARDS.map((item) => {
            const isClaimed = claimed.includes(item.id);
            return (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: 'rgba(15, 23, 42, 0.78)',
                  border: isClaimed ? '1px solid rgba(74,222,128,0.45)' : '1px solid rgba(253,224,71,0.35)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 28 }}>{item.icon}</span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14, color: '#fff' }}>
                      {lang === 'zh' ? item.zhTitle : item.enTitle}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                      {lang === 'zh' ? item.zhDesc : item.enDesc}
                    </div>
                  </div>
                </div>
                <button
                  className={isClaimed ? 'secondary-btn' : 'gold-btn'}
                  disabled={isClaimed}
                  onClick={() => handleClaim(item)}
                  style={{ padding: '7px 14px', fontSize: 12, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  {isClaimed ? (
                    <>
                      <CheckCircle2 size={14} color="#4ade80" /> {lang === 'zh' ? '已领取' : 'Claimed'}
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} /> +{item.amount.toLocaleString()}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
