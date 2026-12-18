import React, { useState } from 'react';
import { GameId } from '@casino/core';
import { SpecialEffect, SpecialEffectsOverlay } from '../components/SpecialEffectsOverlay';
import { MegaFishingCanvas } from '../components/MegaFishingCanvas';
import { useI18n } from '../utils/i18n';
import { GameTableProps } from './types';
import {
  SuperAceMachine,
  FortuneGemsMachine,
  GoldenEmpireMachine,
  BoxingKingMachine,
} from './JiliSlotsMachines';

export type JiliGameId = Extract<
  GameId,
  'jili-super-ace' | 'jili-fortune-gems' | 'jili-golden-empire' | 'jili-boxing-king' | 'jili-mega-fishing'
>;

interface JiliGamesViewProps extends GameTableProps {
  gameId: JiliGameId;
}

export const JiliGamesView: React.FC<JiliGamesViewProps> = ({
  gameId,
  balance,
  winRateBias,
  onWager,
  onSettle,
  onOutcome,
}) => {
  const { lang } = useI18n();
  const [specialFx, setSpecialFx] = useState<SpecialEffect | null>(null);

  const triggerFx = (title: string, subtitle: string) => {
    const id = Date.now();
    setSpecialFx({ id, type: 'dragon-phoenix', title, subtitle });
    setTimeout(() => setSpecialFx((c) => (c?.id === id ? null : c)), 2550);
  };

  if (gameId === 'jili-mega-fishing') {
    return (
      <div className="club-poker-stage">
        <SpecialEffectsOverlay effect={specialFx} />
        <div className="vip-betting-table">
          <MegaFishingCanvas
            balance={balance}
            onWager={onWager}
            onSettle={onSettle}
            onBigWin={(title, sub) => {
              triggerFx(title, sub);
              onOutcome('win', title, sub);
            }}
          />
        </div>
      </div>
    );
  }

  const machineProps = {
    balance,
    winRateBias,
    lang,
    onWager,
    onSettle,
    onOutcome,
    onBigWin: triggerFx,
  };

  return (
    <div className="club-poker-stage">
      <SpecialEffectsOverlay effect={specialFx} />
      <div style={{ width: '100%', maxWidth: 1080, margin: '0 auto' }}>
        {gameId === 'jili-super-ace' && <SuperAceMachine {...machineProps} />}
        {gameId === 'jili-fortune-gems' && <FortuneGemsMachine {...machineProps} />}
        {gameId === 'jili-golden-empire' && <GoldenEmpireMachine {...machineProps} />}
        {gameId === 'jili-boxing-king' && <BoxingKingMachine {...machineProps} />}
      </div>
    </div>
  );
};
