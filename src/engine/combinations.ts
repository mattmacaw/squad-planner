import { MODES, MODE_ORDER } from '../config/modes';
import { WEIGHTS, type Weights } from '../config/weights';
import type { ModeId, Player, Role } from '../model/types';
import { modeEligibility, type IneligibleReason } from './eligibility';
import type { RoleAssignment } from './roles';
import { checkSquad } from './squad';

/** A compromise someone in the squad is making. Display text is generated elsewhere. */
export type Compromise =
  | { kind: 'mode-preference'; playerId: string; preferred: ModeId[]; strong: boolean }
  | { kind: 'last-resort'; playerId: string }
  | { kind: 'role-preference'; playerId: string; role: Role }
  | { kind: 'reluctant-role'; playerId: string; role: Role }
  | { kind: 'unconfirmed-role'; playerId: string; role: Role }
  | { kind: 'rotation'; playerId: string; role: Role };

/** Why a selected player isn't in this squad. */
export type ExclusionReason =
  | IneligibleReason
  /** Can play the mode, but only as a last resort and something else works. */
  | 'last-resort'
  /** Can play the mode, but the squad is already at capacity. */
  | 'squad-full'
  /** Can play the mode; this particular combination just doesn't include them. */
  | 'not-in-squad';

export interface Exclusion {
  playerId: string;
  reason: ExclusionReason;
}

export interface Combination {
  /** `mode:id1,id2,…` with ids sorted — the dedupe key. */
  key: string;
  mode: ModeId;
  /** Sorted player ids. */
  playerIds: string[];
  size: number;
  capacity: number;
  emptySlots: number;
  /** Best role assignment, then the other valid ones. */
  assignment: RoleAssignment;
  alternativeAssignments: RoleAssignment[];
  compromises: Compromise[];
  exclusions: Exclusion[];
  /** Number of preferences (mode and role) that go unfulfilled. */
  unfulfilled: number;
  /** Slots that are reluctant, unconfirmed or need a rotation agreement. */
  roleConflicts: number;
  /** Weighted cost of every compromise; lower is better. */
  penalty: number;
  /** 0–100 preference compatibility. Not a win probability. */
  satisfaction: number;
}

const PREFERRED_MODE = new Set(['strongly-preferred', 'preferred']);

const ROLE_CONFLICT_KINDS = new Set<Compromise['kind']>(['rotation', 'reluctant-role', 'unconfirmed-role']);

/** Role-related compromises in an assignment (none for flexible modes). */
export function roleCompromises(assignment: RoleAssignment): Compromise[] {
  const out: Compromise[] = [];
  for (const slot of assignment.slots) {
    if (!slot.role) continue;
    const { playerId, role } = slot;
    if (slot.status === 'rotation') out.push({ kind: 'rotation', playerId, role });
    if (slot.status === 'reluctant') out.push({ kind: 'reluctant-role', playerId, role });
    if (slot.status === 'unconfirmed') out.push({ kind: 'unconfirmed-role', playerId, role });
    if (slot.missedPreference) out.push({ kind: 'role-preference', playerId, role });
  }
  return out;
}

/** The player is in this mode while they (strongly) prefer another one. */
export function modePreferenceMiss(player: Player, mode: ModeId): Compromise | null {
  if (PREFERRED_MODE.has(player.modes[mode])) return null;
  const strongly = MODE_ORDER.filter((m) => player.modes[m] === 'strongly-preferred');
  const preferred = MODE_ORDER.filter((m) => player.modes[m] === 'preferred');
  if (strongly.length > 0) return { kind: 'mode-preference', playerId: player.id, preferred: strongly, strong: true };
  if (preferred.length > 0) return { kind: 'mode-preference', playerId: player.id, preferred, strong: false };
  return null;
}

/** Largest penalty one player can carry; used to normalise satisfaction. */
function maxPenaltyPerPlayer(w: Weights): number {
  return (
    w.modeStronglyPreferredMissed +
    w.lastResort +
    Math.max(w.roleNoAutoAssign, w.roleReluctant, w.roleUnknown) +
    w.roleStronglyPreferredMissed
  );
}

/** Score an already-validated squad. */
function scoreSquad(
  squad: readonly Player[],
  mode: ModeId,
  assignments: RoleAssignment[],
  selected: readonly Player[],
  weights: Weights,
): Combination {
  const config = MODES[mode];
  const [best, ...alternatives] = assignments as [RoleAssignment, ...RoleAssignment[]];
  const compromises: Compromise[] = [];
  let penalty = best.cost;

  for (const p of squad) {
    const miss = modePreferenceMiss(p, mode);
    if (miss) {
      compromises.push(miss);
      penalty += miss.kind === 'mode-preference' && miss.strong
        ? weights.modeStronglyPreferredMissed
        : weights.modePreferredMissed;
    }
    if (p.modes[mode] === 'last-resort') {
      compromises.push({ kind: 'last-resort', playerId: p.id });
      penalty += weights.lastResort;
    }
  }

  const roles = roleCompromises(best);
  compromises.push(...roles);
  const roleConflicts = roles.filter((c) => ROLE_CONFLICT_KINDS.has(c.kind)).length;
  const roleMisses = roles.filter((c) => c.kind === 'role-preference').length;

  const unfulfilled =
    compromises.filter((c) => c.kind === 'mode-preference' || c.kind === 'last-resort').length + roleMisses;

  const inSquad = new Set(squad.map((p) => p.id));
  const exclusions: Exclusion[] = selected
    .filter((p) => !inSquad.has(p.id))
    .map((p) => {
      const e = modeEligibility(p, mode);
      if (!e.eligible) return { playerId: p.id, reason: e.reason };
      if (e.lastResort) return { playerId: p.id, reason: 'last-resort' };
      if (squad.length >= config.capacity) return { playerId: p.id, reason: 'squad-full' };
      return { playerId: p.id, reason: 'not-in-squad' };
    });

  const playerIds = squad.map((p) => p.id);
  const satisfaction = Math.max(
    0,
    Math.min(100, Math.round(100 * (1 - penalty / (squad.length * maxPenaltyPerPlayer(weights))))),
  );

  return {
    key: `${mode}:${playerIds.join(',')}`,
    mode,
    playerIds,
    size: squad.length,
    capacity: config.capacity,
    emptySlots: config.capacity - squad.length,
    assignment: best,
    alternativeAssignments: alternatives,
    compromises,
    exclusions,
    unfulfilled,
    roleConflicts,
    penalty,
    satisfaction,
  };
}

function* subsets<T>(items: readonly T[], maxSize: number): Generator<T[]> {
  const n = items.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    const subset: T[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) subset.push(items[i]!);
    if (subset.length <= maxSize) yield subset;
  }
}

/**
 * Every valid squad (non-empty subset within capacity) for every mode,
 * unranked. Hard restrictions and conditional gates are applied before
 * scoring; results are deduplicated by mode + sorted player ids.
 */
export function generateCombinations(selected: readonly Player[], weights: Weights = WEIGHTS): Combination[] {
  // Canonical order (by id) so results never depend on click order.
  const unique = [...new Map(selected.map((p) => [p.id, p])).values()].sort((a, b) =>
    a.id.localeCompare(b.id),
  );
  const seen = new Map<string, Combination>();

  for (const mode of MODE_ORDER) {
    const eligible = unique.filter((p) => modeEligibility(p, mode).eligible);
    for (const squad of subsets(eligible, MODES[mode].capacity)) {
      const check = checkSquad(squad, mode);
      if (!check.valid) continue;
      const combo = scoreSquad(squad, mode, check.assignments, unique, weights);
      if (!seen.has(combo.key)) seen.set(combo.key, combo);
    }
  }
  return [...seen.values()];
}
