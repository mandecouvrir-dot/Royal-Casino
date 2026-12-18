import { Difficulty } from './types.js';

export interface AdminGameConfig {
  /** 0..100: 50 = công bằng chuẩn, >50 tăng tỉ lệ người chơi thắng, <50 tăng tỉ lệ nhà cái thắng */
  winRateBias: number;
  /** Độ khó mặc định của Bot cho các game bài đối kháng */
  botDifficulty: Difficulty;
  /** 0..100: Mức độ thông minh/chặt chẽ của Bot */
  botSmartness: number;
}

export const DEFAULT_ADMIN_CONFIG: AdminGameConfig = {
  winRateBias: 50,
  botDifficulty: 'medium',
  botSmartness: 65,
};

/**
 * Helper to apply winRateBias (0..100) over a pure round generator.
 * At 50, executes once (100% fair).
 * Above 50, retries up to 4 times to favor a winning outcome (net > 0).
 * Below 50, retries up to 4 times to favor a house outcome (net <= 0).
 */
export function runWithWinBias<T extends { net: number }>(
  generator: () => T,
  winRateBias = 50
): T {
  const first = generator();
  if (winRateBias === 50) return first;

  if (winRateBias > 50) {
    const chance = (winRateBias - 50) / 50;
    if (first.net > 0 || Math.random() > chance) return first;
    for (let i = 0; i < 4; i++) {
      const candidate = generator();
      if (candidate.net > 0) return candidate;
    }
    return first;
  }

  // winRateBias < 50 -> favor house
  const houseChance = (50 - winRateBias) / 50;
  if (first.net <= 0 || Math.random() > houseChance) return first;
  for (let i = 0; i < 4; i++) {
    const candidate = generator();
    if (candidate.net <= 0) return candidate;
  }
  return first;
}

export function resolveEffectiveDifficulty(
  config: AdminGameConfig
): Difficulty {
  const roll = Math.random() * 100;
  if (roll > config.botSmartness) return 'easy';
  return config.botDifficulty;
}
