import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { availabilityReducer, initialAvailability, selectedPlayers } from './availability';
import { playableModes, preferredRoles } from '../ui/playerSummary';

const reduce = (state: ReturnType<typeof initialAvailability>, ...actions: Parameters<typeof availabilityReducer>[1][]) =>
  actions.reduce((s, a) => availabilityReducer(s, a, ROSTER), state);

describe('availability', () => {
  const start = initialAvailability(ROSTER);

  it('starts with nobody online', () => {
    expect(selectedPlayers(ROSTER, start)).toEqual([]);
  });

  it('toggling sets online and selected together, and back', () => {
    const on = reduce(start, { type: 'toggle', id: 'sini' });
    expect(on.sini).toEqual({ online: true, selected: true });
    expect(reduce(on, { type: 'toggle', id: 'sini' }).sini).toEqual({ online: false, selected: false });
  });

  it('forgets a removed player', () => {
    const on = reduce(start, { type: 'toggle', id: 'jamie' });
    expect(reduce(on, { type: 'forget', id: 'jamie' }).jamie).toBeUndefined();
  });

  it('cannot select Ray', () => {
    const state = reduce(start, { type: 'toggle', id: 'ray' });
    expect(state).toBe(start);
  });

  it('select all picks the seven unlocked players; clear resets', () => {
    const all = reduce(start, { type: 'select-all' });
    expect(selectedPlayers(ROSTER, all).map((p) => p.id)).toEqual([
      'luvios', 'staple', 'jamie', 'sairussy', 'sini', 'salad', 'goog',
    ]);
    expect(all.ray).toEqual({ online: false, selected: false });
    expect(selectedPlayers(ROSTER, reduce(all, { type: 'clear' }))).toEqual([]);
  });
});

describe('player summary', () => {
  const byId = Object.fromEntries(ROSTER.map((p) => [p.id, p]));

  it('lists confirmed modes with notes', () => {
    expect(playableModes(byId.staple!)).toEqual([
      { mode: '5v5', label: '5v5', note: null },
      { mode: '6v6', label: '6v6', note: 'preferred' },
    ]);
    expect(playableModes(byId.sairussy!).at(-1)).toEqual({ mode: 'mystery', label: 'Mystery Heroes', note: 'last-resort' });
    expect(playableModes(byId.ray!)).toEqual([]);
  });

  it('lists preferred roles across modes', () => {
    expect(preferredRoles(byId.jamie!)).toEqual(['tank', 'support']);
    expect(preferredRoles(byId.sini!)).toEqual(['damage']);
    expect(preferredRoles(byId.goog!)).toEqual([]);
  });
});
