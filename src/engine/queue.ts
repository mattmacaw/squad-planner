import { MODES } from '../config/modes';
import { ROLES, type ModeId, type Player, type Role } from '../model/types';
import { roleWillingness } from './roles';

/**
 * Role Queue view (5v5): players queue for roles and the game decides, so
 * the app reports what the group's queues cover rather than handing out
 * roles.
 */

/** Roles this player queues for in this mode (anything not `never`/`unknown`). */
export function queuedRoles(player: Player, mode: ModeId): Role[] {
  return ROLES.filter((role) => {
    const w = roleWillingness(player, mode, role);
    return w !== 'never' && w !== 'unknown';
  });
}

/**
 * - `none`: nobody queues it — a random fills it (or a full stack can't queue).
 * - `thin`: exactly as many queuers as slots, so they're locked in.
 * - `ok`: some choice.
 * - `crowded`: more than twice as many queuers as slots.
 */
export type CoverageStatus = 'none' | 'thin' | 'ok' | 'crowded';

export interface RoleCoverage {
  role: Role;
  slots: number;
  /** Everyone in the group who queues this role, in group order. */
  queuers: string[];
  /** Of those, who queues ONLY this role. */
  onlyThisRole: string[];
  status: CoverageStatus;
}

/** Coverage per role, or null for modes without a role queue. */
export function roleCoverage(group: readonly Player[], mode: ModeId): RoleCoverage[] | null {
  const queue = MODES[mode].roleQueue;
  if (!queue) return null;

  return ROLES.map((role) => {
    const slots = queue[role];
    const queuers = group.filter((p) => queuedRoles(p, mode).includes(role));
    const n = queuers.length;
    const status: CoverageStatus = n === 0 ? 'none' : n <= slots ? 'thin' : n > slots * 2 ? 'crowded' : 'ok';
    return {
      role,
      slots,
      queuers: queuers.map((p) => p.id),
      onlyThisRole: queuers.filter((p) => queuedRoles(p, mode).length === 1).map((p) => p.id),
      status,
    };
  });
}
