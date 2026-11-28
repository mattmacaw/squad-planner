import { describe, expect, it } from 'vitest';
import { ROSTER } from './roster';
import { MODES, MODE_ORDER } from '../config/modes';
import type { ModeId } from '../model/types';

const active = ROSTER.filter((p) => !p.locked);
const canPlay = (mode: ModeId) =>
  active.filter((p) => p.modes[mode] !== 'never' && p.modes[mode] !== 'unknown').map((p) => p.id);

describe('roster data', () => {
  it('has eight players with unique ids, Ray locked', () => {
    expect(ROSTER).toHaveLength(8);
    expect(new Set(ROSTER.map((p) => p.id)).size).toBe(8);
    expect(ROSTER.find((p) => p.id === 'ray')?.locked).toBeTruthy();
    expect(active).toHaveLength(7);
  });

  it('matches acceptance A eligibility: six 5v5 players, five 6v6 players', () => {
    expect(canPlay('5v5')).toEqual(['luvios', 'staple', 'sairussy', 'sini', 'salad', 'goog']);
    expect(canPlay('6v6')).toEqual(['staple', 'jamie', 'sairussy', 'sini', 'goog']);
  });

  it('encodes hard role rules', () => {
    const byId = Object.fromEntries(ROSTER.map((p) => [p.id, p]));
    expect(byId.staple!.roles['5v5']).toMatchObject({ tank: 'never', damage: 'never' });
    expect(byId.goog!.roles['5v5']!.tank).toBe('never');
    expect(byId.sairussy!.roles['5v5']!.tank).toBe('never');
    expect(byId.staple!.roles['6v6']!.tank).toBe('never');
    expect(byId.luvios!.noAutoAssign).toContain('tank');
    expect(byId.staple!.modes.mystery).toBe('never');
  });

  it('ranks Mystery Heroes last', () => {
    expect(MODE_ORDER.at(-1)).toBe('mystery');
    expect(MODES['5v5'].roleQueue).toEqual({ tank: 1, damage: 2, support: 2 });
  });
});
