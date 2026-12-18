import React from 'react';
import { GameId } from '@casino/core';
import { Star } from 'lucide-react';

interface GameThumbnailProps {
  gameId: GameId;
  name: string;
  players: string;
  accentColor: string;
  isFavorite?: boolean;
  onToggleFavorite?: (e: React.MouseEvent) => void;
}

const IMAGE_COVERS: Partial<Record<GameId, string>> = {
  'jili-super-ace': '/assets/jili/01_JILI_Super_Ace_Icon.gif',
  'jili-fortune-gems': '/assets/jili/02_JILI_Fortune_Gems_Icon.gif',
  'jili-golden-empire': '/assets/jili/03_JILI_Golden_Empire_Icon.gif',
  'jili-boxing-king': '/assets/jili/04_JILI_Boxing_King_Icon.gif',
  'jili-mega-fishing': '/assets/jili/05_JILI_Mega_Fishing_Icon.gif',
  'dragon-tiger': '/assets/thumb-baccarat.jpg',
  poker: '/assets/thumb-poker.jpg',
  blackjack: '/assets/thumb-blackjack.jpg',
  'tai-xiu': '/assets/thumb-tai-xiu.jpg',
  baccarat: '/assets/thumb-baccarat.jpg',
  roulette: '/assets/thumb-roulette.jpg',
  slot: '/assets/thumb-slot.jpg',
};

const HOT_GAMES = new Set<GameId>([
  'jili-super-ace',
  'jili-fortune-gems',
  'jili-mega-fishing',
  'dragon-tiger',
  'tai-xiu',
  'roulette',
]);

export const GameThumbnail: React.FC<GameThumbnailProps> = ({
  gameId,
  name,
  players,
  accentColor,
  isFavorite = false,
  onToggleFavorite,
}) => {
  const imgSrc = IMAGE_COVERS[gameId];
  const isHot = HOT_GAMES.has(gameId);

  return (
    <div
      className="game-tile-thumb"
      style={{
        aspectRatio: '3 / 4',
        background:
          gameId === 'roulette'
            ? 'radial-gradient(circle at 50% 45%, #7f1d1d 0%, #0f172a 100%)'
            : gameId === 'slot'
            ? 'radial-gradient(circle at 50% 45%, #b45309 0%, #1e1b4b 100%)'
            : '#0f172a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
    >
      {imgSrc ? (
        <img
          src={imgSrc}
          alt={name}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform 0.3s ease',
          }}
        />
      ) : gameId === 'roulette' ? (
        <div
          style={{
            width: 84,
            height: 84,
            borderRadius: '50%',
            border: '6px solid #f5c542',
            background:
              'conic-gradient(#dc2626 0 45deg, #0f172a 45deg 90deg, #dc2626 90deg 135deg, #16a34a 135deg 180deg, #0f172a 180deg 225deg, #dc2626 225deg 270deg, #0f172a 270deg 315deg, #dc2626 315deg 360deg)',
            transform: 'perspective(300px) rotateX(32deg)',
            boxShadow: '0 14px 26px rgba(0,0,0,0.75)',
          }}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            gap: 8,
            padding: '12px 16px',
            borderRadius: 14,
            background: 'linear-gradient(180deg, #1e293b, #090d16)',
            border: '2.5px solid #f5c542',
            boxShadow: '0 12px 24px rgba(0,0,0,0.7)',
            fontSize: 26,
          }}
        >
          <span>7️⃣</span>
          <span>💎</span>
          <span>7️⃣</span>
        </div>
      )}

      {/* Top-Left HOT / VIP Badge */}
      <span
        style={{
          position: 'absolute',
          top: 8,
          left: 8,
          background: isHot ? 'linear-gradient(135deg, #f97316, #ef4444)' : 'rgba(15, 23, 42, 0.88)',
          border: isHot ? '1px solid #fed7aa' : `1px solid ${accentColor}`,
          color: '#fff',
          fontSize: 9.5,
          fontWeight: 900,
          padding: '2px 7px',
          borderRadius: 6,
          letterSpacing: 0.5,
          zIndex: 2,
        }}
      >
        {isHot ? 'HOT' : '3D VIP'}
      </span>

      {/* Top-Right 5G5G-style Favorite Star Button */}
      {onToggleFavorite && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(e);
          }}
          title="Favorite"
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            width: 28,
            height: 28,
            borderRadius: '50%',
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(255,255,255,0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 4,
            padding: 0,
          }}
        >
          <Star
            size={14}
            color={isFavorite ? '#facc15' : '#e2e8f0'}
            fill={isFavorite ? '#facc15' : 'none'}
          />
        </button>
      )}

      {/* Bottom Gradient Overlay + Title */}
      <div
        style={{
          position: 'absolute',
          inset: 'auto 0 0 0',
          padding: '28px 10px 10px',
          background: 'linear-gradient(180deg, transparent 0%, rgba(9, 13, 24, 0.94) 80%)',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          zIndex: 2,
        }}
      >
        <span style={{ fontWeight: 800, fontSize: 13.5, color: '#fff' }}>{name}</span>
        <span style={{ fontSize: 10.5, color: '#93c5fd', fontWeight: 600 }}>{players}</span>
      </div>

      <div className="game-tile-play" style={{ zIndex: 3 }}>
        <span className="gold-btn" style={{ padding: '7px 16px', fontSize: 12.5 }}>
          ▶ Chơi
        </span>
      </div>
    </div>
  );
};
