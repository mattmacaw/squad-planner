import { MODES, MODE_ORDER } from '../config/modes';
import type { ModeId, Player } from '../model/types';
import { modeEligibility, type IneligibleReason } from './eligibility';
import { assignRoles, type RoleAssignment } from './roles';

export type SquadViolation =
  | { kind: 'empty' }
  | { kind: 'over-capacity'; capacity: number; size: number }
  | { kind: 'ineligible'; playerId: string; reason: IneligibleReason }
  | { kind: 'no-role-assignment' }
  | { kind: 'last-resort'; playerId: string; betterModes: ModeId[] };

export interface SquadCheck {
  valid: boolean;
  violations: SquadViolation[];
  /** Valid role assignments, best first (empty if the squad is invalid). */
  assignments: RoleAssignment[];
}

/** Hard restrictions only: size, mode eligibility and role feasibility. */
function checkHard(players: readonly Player[], mode: ModeId): SquadCheck {
  const config = MODES[mode];
  const violations: SquadViolation[] = [];

  if (players.length === 0) violations.push({ kind: 'empty' });
  if (players.length > config.capacity) {
    violations.push({ kind: 'over-capacity', capacity: config.capacity, size: players.length });
  }
  for (const p of players) {
    const e = modeEligibility(p, mode);
    if (!e.eligible) violations.push({ kind: 'ineligible', playerId: p.id, reason: e.reason });
  }
  if (violations.length > 0) return { valid: false, violations, assignments: [] };

  const assignments = assignRoles(players, config);
  if (assignments.length === 0) {
    return { valid: false, violations: [{ kind: 'no-role-assignment' }], assignments: [] };
  }
  return { valid: true, violations: [], assignments };
}

/**
 * Last-resort gate (user decision, option A): a player who will only play
 * this mode as a last resort may join a squad here only if these same
 * players have no valid squad in another mode where that player isn't a
 * last resort. Returns the violations (empty = gate passed).
 */
function lastResortViolations(players: readonly Player[], mode: ModeId): SquadViolation[] {
  const violations: SquadViolation[] = [];
  for (const p of players) {
    if (p.modes[mode] !== 'last-resort') continue;
    const betterModes = MODE_ORDER.filter(
      (other) => other !== mode && p.modes[other] !== 'last-resort' && checkHard(players, other).valid,
    );
    if (betterModes.length > 0) violations.push({ kind: 'last-resort', playerId: p.id, betterModes });
  }
  return violations;
}

/**
 * Full check of one squad in one mode: hard restrictions first, then
 * conditional gates. Partial stacks are valid; empty spaces are for randoms.
 */
export function checkSquad(players: readonly Player[], mode: ModeId): SquadCheck {
  const hard = checkHard(players, mode);
  if (!hard.valid) return hard;
  const gated = lastResortViolations(players, mode);
  if (gated.length > 0) return { valid: false, violations: gated, assignments: [] };
  return hard;
}
