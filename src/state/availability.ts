import type { Player } from '../model/types';

/**
 * `online` (is this friend around?) and `selected` (include them when
 * planning) are separate concepts, per spec 11.7. For now one click sets
 * both together; the model keeps them apart so they can diverge later.
 *
 * Nothing here is persisted (user decision): state resets on refresh.
 */
export interface Availability {
  online: boolean;
  selected: boolean;
}

export type AvailabilityState = Record<string, Availability>;

export type AvailabilityAction =
  | { type: 'toggle'; id: string }
  | { type: 'select-all' }
  | { type: 'clear' }
  /** A player was removed from the roster: drop their availability. */
  | { type: 'forget'; id: string };

const OFF: Availability = { online: false, selected: false };
const ON: Availability = { online: true, selected: true };

export function initialAvailability(players: readonly Player[]): AvailabilityState {
  return Object.fromEntries(players.map((p) => [p.id, OFF]));
}

export function availabilityReducer(
  state: AvailabilityState,
  action: AvailabilityAction,
  players: readonly Player[],
): AvailabilityState {
  switch (action.type) {
    case 'toggle': {
      const player = players.find((p) => p.id === action.id);
      if (!player || player.locked) return state;
      const next = !(state[action.id]?.selected ?? false);
      return { ...state, [action.id]: next ? ON : OFF };
    }
    case 'select-all':
      return Object.fromEntries(players.map((p) => [p.id, p.locked ? OFF : ON]));
    case 'clear':
      return initialAvailability(players);
    case 'forget': {
      const { [action.id]: _removed, ...rest } = state;
      return rest;
    }
  }
}

export function selectedPlayers(players: readonly Player[], state: AvailabilityState): Player[] {
  return players.filter((p) => !p.locked && state[p.id]?.selected);
}
