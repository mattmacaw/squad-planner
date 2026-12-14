import type { Player } from '../model/types';

/**
 * Temporary, dated changes layered on top of the built-in roster, e.g.
 * "Goog is only playing 5v5 this weekend". Each one applies up to and
 * including its `until` date (local time), then switches itself off — no
 * redeploy needed. Remove old entries whenever convenient.
 */
export interface Override {
  playerId: string;
  /** Last day it applies, as YYYY-MM-DD (inclusive, viewer's local time). */
  until: string;
  apply: (p: Player) => Player;
}

/*
 * None active right now. Example (Goog, 5–6 Dec 2026):
 *   {
 *     playerId: 'goog',
 *     until: '2026-12-06',
 *     apply: (p) => ({
 *       ...p,
 *       status: '5v5 only this weekend.',
 *       modes: { ...p.modes, '6v6': 'never', mystery: 'never' },
 *       cantJoinNote: 'is only playing 5v5 this weekend.',
 *     }),
 *   },
 */
export const OVERRIDES: readonly Override[] = [];

/** Today's date as YYYY-MM-DD in local time. */
export function localDate(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The roster with every override that's still in date applied. */
export function withOverrides(
  roster: readonly Player[],
  today: string = localDate(),
  overrides: readonly Override[] = OVERRIDES,
): readonly Player[] {
  const active = overrides.filter((o) => today <= o.until);
  if (active.length === 0) return roster;
  return roster.map((p) => active.filter((o) => o.playerId === p.id).reduce((acc, o) => o.apply(acc), p));
}
