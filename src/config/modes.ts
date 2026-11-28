import type { ModeConfig, ModeId } from '../model/types';

/**
 * Queue capacities are product assumptions from the brief, not verified
 * live game rules.
 */
export const MODES: Record<ModeId, ModeConfig> = {
  '5v5': {
    id: '5v5',
    label: '5v5',
    capacity: 5,
    roleQueue: { tank: 1, damage: 2, support: 2 },
    rank: 0,
  },
  '6v6': {
    id: '6v6',
    label: '6v6',
    capacity: 6,
    // No role slots for 6v6 (user decision): six unlabelled slots.
    rank: 1,
  },
  mystery: {
    id: 'mystery',
    label: 'Mystery Heroes',
    // Always played as 6v6 (user decision); heroes are random, so no roles.
    capacity: 6,
    // Always bottom of the list: nobody really cares about it except Goog.
    rank: 2,
    alwaysLast: true,
    randomHeroes: true,
  },
};

export const MODE_ORDER: readonly ModeId[] = (Object.values(MODES) as ModeConfig[])
  .sort((a, b) => a.rank - b.rank)
  .map((m) => m.id);
