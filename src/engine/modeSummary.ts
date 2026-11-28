import { MODES, MODE_ORDER } from '../config/modes';
import { WEIGHTS, type Weights } from '../config/weights';
import type { ModeId, Player } from '../model/types';
import { modeEligibility, type IneligibleReason } from './eligibility';
import { modePreferenceMiss, type Compromise } from './combinations';
import { assignRoles, type RoleAssignment } from './roles';
import { roleCoverage, type RoleCoverage } from './queue';

/**
 * The Assemble screen's view: one summary per mode, built from EVERYONE
 * online who can play it. The app never picks a subset of people here
 * (user decision) — if too many can play, it just says so.
 */

export type ModeExclusionReason = IneligibleReason | 'last-resort';

export interface ModeSummary {
  mode: ModeId;
  capacity: number;
  /** Everyone online who can play this mode, in the order given. */
  playerIds: string[];
  /** Online players who can't play this mode, and why. */
  excluded: { playerId: string; reason: ModeExclusionReason }[];
  /** Slots left for random players (0 when full or over). */
  openSlots: number;
  /** How many more players can play than there are slots. */
  tooMany: number;
  /**
   * Suggested role split for the whole group, best first. Only when the
   * group fits and the mode has a role queue; null for flexible modes or
   * when there are too many players.
   */
  assignments: RoleAssignment[] | null;
  /** False when the group fits a role queue but their queues can't make a valid split. */
  rolesWork: boolean;
  /** What the group's role queues cover (role-queue modes only, else null). */
  coverage: RoleCoverage[] | null;
  compromises: Compromise[];
  /** 0–100: how strongly this mode is recommended for the people online. */
  percent: number;
  /** At least one person online can play it (role-queue problems are warnings). */
  viable: boolean;
}

export interface AssembleResult {
  onlineCount: number;
  /** In mode order (5v5, 6v6, Mystery Heroes). */
  modes: ModeSummary[];
  /**
   * The top mode (opened by default). When it's tied, this is just the
   * first of `tiedModes` and the UI shows a tie instead of RECOMMENDED.
   */
  recommended: ModeId | null;
  /** Two or more modes sharing the top %, in mode order; otherwise empty. */
  tiedModes: ModeId[];
  /** 2+ online but no two of them share a mode: "Just have fun! :)". */
  noGroupPossible: boolean;
}

/** How happy a player is to be in this mode, 0–1. */
function modeHappiness(player: Player, mode: ModeId): number {
  if (player.modes[mode] === 'last-resort') return 0.4;
  const miss = modePreferenceMiss(player, mode);
  if (miss?.kind === 'mode-preference') return miss.strong ? 0.6 : 0.8;
  return 1;
}

/** Share of the recommendation that preferences can move (rest is headcount). */
const PREFERENCE_SHARE = 0.3;
/** Mystery Heroes is always the bottom of the list (user decision). */
const BOTTOM_MODE_FACTOR = 0.75;
/**
 * Queues can't make a valid split (e.g. nobody queues tank in a five-stack).
 * Still playable if someone agrees to switch, so it's a warning with a
 * moderate mark-down — everyone playing beats leaving a friend out
 * (user decision).
 */
const ROLES_BROKEN_FACTOR = 0.75;

/**
 * 0–100 recommendation for a group playing a mode: mostly how many of the
 * people online get to play, adjusted for how happy they'd be with the
 * mode and their roles. Shared by the mode tiles and the Combinations list
 * so the same group always shows the same number.
 */
export function recommendationPercent(
  group: readonly Player[],
  onlineCount: number,
  mode: ModeId,
  bestAssignment: RoleAssignment | undefined,
  rolesWork = true,
  weights: Weights = WEIGHTS,
): number {
  const n = group.length;
  if (n === 0 || onlineCount === 0) return 0;
  // Squared so leaving a friend out hurts: 4 of 5 playing → 64%, not 80%.
  const coverage = (Math.min(n, MODES[mode].capacity) / onlineCount) ** 2;
  const happiness = group.reduce((sum, p) => sum + modeHappiness(p, mode), 0) / n;
  const maxRoleCost = weights.roleNoAutoAssign + weights.roleStronglyPreferredMissed;
  const roleFactor = bestAssignment ? Math.max(0, 1 - bestAssignment.cost / (n * maxRoleCost)) : 1;
  let raw = coverage * (1 - PREFERENCE_SHARE + PREFERENCE_SHARE * happiness * roleFactor);
  if (!rolesWork) raw *= ROLES_BROKEN_FACTOR;
  if (MODES[mode].alwaysLast) raw *= BOTTOM_MODE_FACTOR;
  return Math.round(100 * raw);
}

function summarise(mode: ModeId, online: readonly Player[], weights: Weights): ModeSummary {
  const { capacity, roleQueue } = MODES[mode];
  const excluded: ModeSummary['excluded'] = [];
  const canPlay: Player[] = [];

  for (const p of online) {
    const e = modeEligibility(p, mode);
    if (!e.eligible) excluded.push({ playerId: p.id, reason: e.reason });
    else canPlay.push(p);
  }

  // Last-resort gate (option A): out of this mode if everyone here could
  // play another mode where this player isn't a last resort.
  const group = canPlay.filter((p) => {
    if (p.modes[mode] !== 'last-resort') return true;
    const elsewhere = MODE_ORDER.some(
      (other) =>
        other !== mode &&
        p.modes[other] !== 'last-resort' &&
        canPlay.every((q) => modeEligibility(q, other).eligible),
    );
    if (elsewhere) excluded.push({ playerId: p.id, reason: 'last-resort' });
    return !elsewhere;
  });

  const n = group.length;
  const tooMany = Math.max(0, n - capacity);
  const fits = n > 0 && tooMany === 0;

  let assignments: RoleAssignment[] | null = null;
  let rolesWork = true;
  if (fits && roleQueue) {
    assignments = assignRoles(group, MODES[mode], weights);
    rolesWork = assignments.length > 0;
    if (!rolesWork) assignments = null;
  }

  const compromises: Compromise[] = [];
  for (const p of group) {
    const miss = modePreferenceMiss(p, mode);
    if (miss) compromises.push(miss);
    if (p.modes[mode] === 'last-resort') compromises.push({ kind: 'last-resort', playerId: p.id });
  }
  // Roles aren't handed out in Role Queue (the game decides), so role
  // compromises aren't listed; the coverage strip covers roles instead.
  // The best possible split still feeds the percentage.
  const best = assignments?.[0];

  const percent = recommendationPercent(group, online.length, mode, best, rolesWork, weights);

  return {
    mode,
    capacity,
    playerIds: group.map((p) => p.id),
    excluded,
    openSlots: Math.max(0, capacity - n),
    tooMany,
    assignments,
    rolesWork,
    coverage: roleCoverage(group, mode),
    compromises,
    percent,
    // Broken role queues are a warning ("someone has to tank"), not a fail.
    viable: n > 0,
  };
}

export function assemble(online: readonly Player[], weights: Weights = WEIGHTS): AssembleResult {
  const unique = [...new Map(online.map((p) => [p.id, p])).values()];
  const modes = MODE_ORDER.map((m) => summarise(m, unique, weights));

  // Bottom modes must never out-score a viable regular mode.
  const topRegular = Math.max(0, ...modes.filter((s) => s.viable && !MODES[s.mode].alwaysLast).map((s) => s.percent));
  for (const s of modes) {
    if (MODES[s.mode].alwaysLast && topRegular > 0) s.percent = Math.min(s.percent, topRegular - 1);
  }

  const noGroupPossible = unique.length >= 2 && modes.every((s) => s.playerIds.length <= 1);
  let recommended: ModeId | null = null;
  if (!noGroupPossible) {
    // Highest percent; ties go to the earlier mode (5v5, then 6v6).
    for (const s of modes) {
      if (!s.viable) continue;
      const current = modes.find((m) => m.mode === recommended);
      if (!current || s.percent > current.percent) recommended = s.mode;
    }
  }

  // A tie for the top spot is shown as a tie rather than quietly picking
  // the earlier mode (user decision).
  const top = modes.find((m) => m.mode === recommended);
  const tiedModes =
    top && top.percent > 0 ? modes.filter((s) => s.viable && s.percent === top.percent).map((s) => s.mode) : [];

  return {
    onlineCount: unique.length,
    modes,
    recommended,
    tiedModes: tiedModes.length >= 2 ? tiedModes : [],
    noGroupPossible,
  };
}
