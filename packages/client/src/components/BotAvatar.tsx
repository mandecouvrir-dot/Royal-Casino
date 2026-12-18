import React from 'react';

export type BotMood = 'idle' | 'thinking' | 'happy' | 'angry' | 'passed';
export type BotGender = 'male' | 'female';

interface BotAvatarProps {
  name: string;
  gender: BotGender;
  mood: BotMood;
  active?: boolean;
  bubble?: string;
  hairColor?: string;
  shirtColor?: string;
}

const MOOD_BADGE: Record<BotMood, string | null> = {
  idle: null,
  thinking: '🤔',
  happy: '😎',
  angry: '😤',
  passed: '💤',
};

export const BotAvatar: React.FC<BotAvatarProps> = ({
  name,
  gender,
  mood,
  active = false,
  bubble,
}) => {
  const isSecondFemale = name.includes('Châu') || name.includes('Hà') || name.includes('Linh');
  const moodEmoji = MOOD_BADGE[mood];

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        perspective: 520,
      }}
    >
      {/* Speech / Reaction Bubble */}
      {bubble && (
        <div
          className="pop-in"
          style={{
            position: 'absolute',
            top: -28,
            left: '50%',
            transform: 'translateX(-50%) translateZ(24px)',
            background: 'linear-gradient(135deg, #fef08a, #f5c542)',
            color: '#1c1917',
            fontSize: 11,
            fontWeight: 800,
            padding: '3px 10px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
            boxShadow: '0 6px 14px rgba(0,0,0,0.55)',
            zIndex: 20,
          }}
        >
          {bubble}
        </div>
      )}

      {/* 3D Pedestal Bust Frame */}
      <div
        style={{
          position: 'relative',
          width: 74,
          height: 74,
          borderRadius: '50%',
          overflow: 'hidden',
          border: active ? '3.5px solid #f5c542' : '2.5px solid rgba(245, 197, 66, 0.5)',
          boxShadow: active
            ? '0 8px 0 #78350f, 0 16px 26px rgba(245, 197, 66, 0.58)'
            : '0 7px 0 #1e293b, 0 14px 22px rgba(0,0,0,0.72)',
          background: 'radial-gradient(circle at 40% 25%, #27324a 0%, #090d16 90%)',
          transform:
            mood === 'happy'
              ? 'rotateX(10deg) scale(1.08)'
              : mood === 'angry'
              ? 'rotateX(12deg) rotateZ(-3deg)'
              : 'rotateX(12deg)',
          transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease',
        }}
      >
        {gender === 'female' ? (
          <img
            src="/assets/hero-lee-casino.jpg"
            alt={name}
            style={{
              width: '215%',
              height: '215%',
              objectFit: 'cover',
              objectPosition: isSecondFemale ? '76% 14%' : '22% 14%',
              transform: isSecondFemale ? 'translate(-44%, -10%)' : 'translate(-8%, -10%)',
              filter: mood === 'passed' ? 'grayscale(0.45) brightness(0.8)' : 'contrast(1.05)',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              background: 'radial-gradient(circle at 35% 25%, #334155 0%, #090d16 85%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fde047',
            }}
          >
            <span style={{ fontSize: 30, lineHeight: 1 }}>🤵</span>
            <span style={{ fontSize: 9, fontWeight: 900, letterSpacing: 1, color: '#cbd5e1', marginTop: 2 }}>
              VIP ♂
            </span>
          </div>
        )}
      </div>

      {/* Mood Reaction Badge */}
      {moodEmoji && (
        <span
          className="pop-in"
          style={{
            position: 'absolute',
            right: -2,
            bottom: 22,
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: '#0f172a',
            border: '1.5px solid #f5c542',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 13,
            boxShadow: '0 3px 8px rgba(0,0,0,0.6)',
          }}
        >
          {moodEmoji}
        </span>
      )}

      {/* 3D Nameplate */}
      <div
        style={{
          marginTop: 7,
          padding: '2px 10px',
          borderRadius: 999,
          background: active ? 'linear-gradient(135deg, #fde047, #ca8a04)' : 'rgba(15, 23, 42, 0.9)',
          border: '1px solid rgba(245, 197, 66, 0.45)',
          fontSize: 12,
          fontWeight: 800,
          color: active ? '#1c1917' : '#f8fafc',
          boxShadow: '0 4px 10px rgba(0,0,0,0.5)',
        }}
      >
        {name}
      </div>
    </div>
  );
};
