import { WEIGHTS, type Weights } from '../config/weights';
import { ROLES, type ModeConfig, type ModeId, type Player, type Role, type RoleWillingness } from '../model/types';

/**
 * - `confirmed`: player is happy to play it (willing or better).
 * - `reluctant`: allowed, but they'd rather not.
 * - `unconfirmed`: willingness unknown — must not look settled in the UI.
 * - `rotation`: a role the player must never be auto-assigned (Luvios/tank);
 *   shown as "needs agreement / rotate", never as settled.
 * - `flex`: the mode has no fixed composition, so no role is assigned.
 */
export type SlotStatus = 'confirmed' | 'reluctant' | 'unconfirmed' | 'rotation' | 'flex';

export interface RoleSlot {
  playerId: string;
  role: Role | null;
  status: SlotStatus;
  /** True when the player has a preferred role in this mode and this isn't it. */
  missedPreference: boolean;
}

export interface RoleAssignment {
  /** One slot per squad member, in the same order as the input players. */
  slots: RoleSlot[];
  /** Unfilled role-queue slots (for randoms), or null for flexible modes. */
  openSlots: Record<Role, number> | null;
  /** Unfulfilled-preference cost; lower is better. */
  cost: number;
}

const PREFERRED: readonly RoleWillingness[] = ['strongly-preferred', 'preferred'];

export function roleWillingness(player: Player, mode: ModeId, role: Role): RoleWillingness {
  return player.roles[mode]?.[role] ?? 'unknown';
}

/** Players (other than no-auto-assign tanks) who are happy to tank in this mode. */
export function willingTanks(players: readonly Player[], mode: ModeId): string[] {
  return players
    .filter((p) => !p.noAutoAssign.includes('tank'))
    .filter((p) => {
      const w = roleWillingness(p, mode, 'tank');
      return w === 'willing' || PREFERRED.includes(w);
    })
    .map((p) => p.id);
}

function slotFor(player: Player, mode: ModeId, role: Role, weights: Weights): { slot: RoleSlot; cost: number } {
  const willingness = roleWillingness(player, mode, role);
  let status: SlotStatus;
  let cost = 0;

  if (player.noAutoAssign.includes(role)) {
    status = 'rotation';
    cost += weights.roleNoAutoAssign;
  } else if (willingness === 'reluctant') {
    status = 'reluctant';
    cost += weights.roleReluctant;
  } else if (willingness === 'unknown') {
    status = 'unconfirmed';
    cost += weights.roleUnknown;
  } else {
    status = 'confirmed';
  }

  // Missed role preference: only when the assigned role isn't one they prefer.
  let missedPreference = false;
  if (!PREFERRED.includes(willingness)) {
    const prefs = ROLES.map((r) => roleWillingness(player, mode, r));
    if (prefs.includes('strongly-preferred')) {
      cost += weights.roleStronglyPreferredMissed;
      missedPreference = true;
    } else if (prefs.includes('preferred')) {
      cost += weights.rolePreferredMissed;
      missedPreference = true;
    }
  }

  return { slot: { playerId: player.id, role, status, missedPreference }, cost };
}

/**
 * Every valid role assignment for these players in this mode, best first.
 *
 * Hard rules: a player is never given a role marked `never`, and role counts
 * never exceed the queue. Unfilled slots are left open for random players.
 * Ordering is deterministic: by cost, then by the role sequence.
 *
 * Modes without a role queue return a single flexible assignment.
 * Returns [] when no valid assignment exists.
 */
export function assignRoles(
  players: readonly Player[],
  mode: ModeConfig,
  weights: Weights = WEIGHTS,
): RoleAssignment[] {
  const queue = mode.roleQueue;
  if (!queue) {
    return [
      {
        slots: players.map((p) => ({ playerId: p.id, role: null, status: 'flex', missedPreference: false })),
        openSlots: null,
        cost: 0,
      },
    ];
  }

  const results: { assignment: RoleAssignment; key: string }[] = [];
  const counts: Record<Role, number> = { tank: 0, damage: 0, support: 0 };
  const chosen: { slot: RoleSlot; cost: number }[] = [];

  const walk = (index: number) => {
    if (index === players.length) {
      results.push({
        assignment: {
          slots: chosen.map((c) => c.slot),
          openSlots: {
            tank: queue.tank - counts.tank,
            damage: queue.damage - counts.damage,
            support: queue.support - counts.support,
          },
          cost: chosen.reduce((sum, c) => sum + c.cost, 0),
        },
        key: chosen.map((c) => ROLES.indexOf(c.slot.role!)).join(''),
      });
      return;
    }
    const player = players[index]!;
    for (const role of ROLES) {
      if (counts[role] >= queue[role]) continue;
      if (roleWillingness(player, mode.id, role) === 'never') continue;
      counts[role]++;
      chosen.push(slotFor(player, mode.id, role, weights));
      walk(index + 1);
      chosen.pop();
      counts[role]--;
    }
  };
  walk(0);

  results.sort((a, b) => a.assignment.cost - b.assignment.cost || a.key.localeCompare(b.key));
  return results.map((r) => r.assignment);
}
