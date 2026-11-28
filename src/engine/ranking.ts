import { MODES, MODE_ORDER } from '../config/modes';
import { WEIGHTS, type Weights } from '../config/weights';
import type { ModeId, Player } from '../model/types';
import { generateCombinations, type Combination } from './combinations';

export type Priority = 'most-friends' | 'happiest' | 'fullest';

export const PRIORITIES: Record<Priority, { label: string; description: string }> = {
  'most-friends': {
    label: 'Most friends together',
    description: 'Biggest squad first, then fewest unfulfilled preferences, role conflicts and empty slots.',
  },
  happiest: {
    label: 'Happiest squad',
    description: 'Highest preference compatibility first, then the biggest squad.',
  },
  fullest: {
    label: 'Fullest team',
    description: 'Fewest open slots for randoms first, then the biggest, happiest squad.',
  },
};

type Comparator = (a: Combination, b: Combination) => number;

const by =
  (pick: (c: Combination) => number, direction: 'asc' | 'desc'): Comparator =>
  (a, b) =>
    direction === 'asc' ? pick(a) - pick(b) : pick(b) - pick(a);

const chain =
  (...comparators: Comparator[]): Comparator =>
  (a, b) => {
    for (const c of comparators) {
      const result = c(a, b);
      if (result !== 0) return result;
    }
    return 0;
  };

const size = by((c) => c.size, 'desc');
const unfulfilled = by((c) => c.unfulfilled, 'asc');
const conflicts = by((c) => c.roleConflicts, 'asc');
const empty = by((c) => c.emptySlots, 'asc');
const penalty = by((c) => c.penalty, 'asc');
const satisfaction = by((c) => c.satisfaction, 'desc');

/** Modes like Mystery Heroes sit below everything else, whatever the priority. */
const bottomModesLast = by((c) => (MODES[c.mode].alwaysLast ? 1 : 0), 'asc');

/** Stable, deterministic final tie-break: mode order, then the sorted ids. */
const stable: Comparator = (a, b) =>
  MODES[a.mode].rank - MODES[b.mode].rank || a.key.localeCompare(b.key);

const COMPARATORS: Record<Priority, Comparator> = {
  'most-friends': chain(bottomModesLast, size, unfulfilled, conflicts, empty, penalty, stable),
  happiest: chain(bottomModesLast, satisfaction, size, unfulfilled, conflicts, empty, stable),
  fullest: chain(bottomModesLast, empty, size, unfulfilled, conflicts, penalty, stable),
};

export function rankCombinations(combos: readonly Combination[], priority: Priority): Combination[] {
  return [...combos].sort(COMPARATORS[priority]);
}

export interface Recommendation {
  priority: Priority;
  /** Every valid squad, best first. Empty when no group is possible. */
  combinations: Combination[];
  /** The same squads grouped by mode, each list best first. */
  byMode: Record<ModeId, Combination[]>;
  best: Combination | null;
  /**
   * Two or more players are selected but no two of them can play together
   * (e.g. only Jamie and Luvios). The UI says "Just have fun! :)" and does
   * not suggest splitting up (user decision).
   */
  noGroupPossible: boolean;
}

export function recommend(
  selected: readonly Player[],
  priority: Priority = 'most-friends',
  weights: Weights = WEIGHTS,
): Recommendation {
  const all = generateCombinations(selected, weights);
  const distinct = new Set(selected.map((p) => p.id)).size;
  const noGroupPossible = distinct >= 2 && !all.some((c) => c.size >= 2);
  const combinations = noGroupPossible ? [] : rankCombinations(all, priority);

  const byMode = Object.fromEntries(MODE_ORDER.map((m) => [m, [] as Combination[]])) as Record<
    ModeId,
    Combination[]
  >;
  for (const c of combinations) byMode[c.mode].push(c);

  return { priority, combinations, byMode, best: combinations[0] ?? null, noGroupPossible };
}
