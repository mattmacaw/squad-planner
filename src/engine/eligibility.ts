import { MODE_ORDER } from '../config/modes';
import type { ModeId, Player } from '../model/types';

/** Why a player can't be in a squad for a mode. Display text is generated elsewhere. */
export type IneligibleReason = 'locked' | 'mode-never' | 'mode-unknown';

export type ModeEligibility =
  | { eligible: true; lastResort: boolean }
  | { eligible: false; reason: IneligibleReason };

/**
 * Hard mode restrictions for one player. `unknown` is not treated as
 * willingness: the player can't be placed in that mode until confirmed.
 */
export function modeEligibility(player: Player, mode: ModeId): ModeEligibility {
  if (player.locked) return { eligible: false, reason: 'locked' };
  const willingness = player.modes[mode];
  if (willingness === 'never') return { eligible: false, reason: 'mode-never' };
  if (willingness === 'unknown') return { eligible: false, reason: 'mode-unknown' };
  return { eligible: true, lastResort: willingness === 'last-resort' };
}

export function isEligible(player: Player, mode: ModeId): boolean {
  return modeEligibility(player, mode).eligible;
}

/** Modes every given player can play, in ranking order. Empty input → none. */
export function sharedModes(players: readonly Player[]): ModeId[] {
  if (players.length === 0) return [];
  return MODE_ORDER.filter((mode) => players.every((p) => isEligible(p, mode)));
}
