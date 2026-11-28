import { MODE_ORDER } from '../config/modes';
import type { ModeId, Player, RolePreferences } from '../model/types';

/**
 * In-app roster editing. Session only (user decision): nothing is saved,
 * a refresh brings back the built-in roster in data/roster.ts.
 */

export type RosterAction =
  | { type: 'add'; player: Player }
  | { type: 'update'; id: string; patch: (p: Player) => Player }
  | { type: 'remove'; id: string }
  | { type: 'reset'; roster: readonly Player[] };

export function rosterReducer(state: readonly Player[], action: RosterAction): readonly Player[] {
  switch (action.type) {
    case 'add': {
      // New players go before locked ones, so Ray stays at the bottom.
      const firstLocked = state.findIndex((p) => p.locked);
      if (firstLocked === -1) return [...state, action.player];
      return [...state.slice(0, firstLocked), action.player, ...state.slice(firstLocked)];
    }
    case 'update':
      return state.map((p) => (p.id === action.id ? action.patch(p) : p));
    case 'remove':
      return state.filter((p) => p.id !== action.id);
    case 'reset':
      return action.roster;
  }
}

export const UNKNOWN_ROLES: RolePreferences = { tank: 'unknown', damage: 'unknown', support: 'unknown' };

/** Up to two letters from the name: "Big Tank" → "BT", "Sini" → "SI". */
export function initialsFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0]![0]! + words[1]![0]!).toUpperCase();
  return (words[0] ?? '?').slice(0, 2).toUpperCase();
}

/** A stable id from the name, unique among existing ids. */
export function uniqueId(name: string, existing: readonly string[]): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'player';
  let id = base;
  for (let n = 2; existing.includes(id); n++) id = `${base}-${n}`;
  return id;
}

const PLACEHOLDER_COLOURS = ['#3a7bd5', '#7b4fd1', '#d9822b', '#2bb3a3', '#c94f6d', '#6aa84f', '#e0b33a'];

/**
 * A new player: everything unknown, so the app treats them as unconfirmed
 * (not willing, not refusing) until someone fills them in.
 */
export function newPlayer(name: string, existing: readonly Player[]): Player {
  const colour = PLACEHOLDER_COLOURS[existing.length % PLACEHOLDER_COLOURS.length]!;
  return {
    id: uniqueId(name, existing.map((p) => p.id)),
    name,
    status: 'Fresh off the bus.',
    modes: Object.fromEntries(MODE_ORDER.map((m) => [m, 'unknown'])) as Record<ModeId, 'unknown'>,
    roles: {},
    noAutoAssign: [],
    notes: '',
    appearance: { initials: initialsFor(name), avatarColor: colour, bannerColor: '#26354e' },
  };
}
