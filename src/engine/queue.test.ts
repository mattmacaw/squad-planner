import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import type { Player } from '../model/types';
import { assemble, queuedRoles, roleCoverage } from '.';

const P = Object.fromEntries(ROSTER.map((p) => [p.id, p])) as Record<string, Player>;
const pick = (...ids: string[]) => ids.map((id) => P[id]!);

describe('5v5 role queue', () => {
  it('matches the queue lists', () => {
    expect(queuedRoles(P.luvios!, '5v5')).toEqual(['tank', 'damage', 'support']);
    expect(queuedRoles(P.sairussy!, '5v5')).toEqual(['damage', 'support']);
    expect(queuedRoles(P.staple!, '5v5')).toEqual(['support']);
    expect(queuedRoles(P.goog!, '5v5')).toEqual(['damage', 'support']);
    expect(queuedRoles(P.sini!, '5v5')).toEqual(['damage', 'support']);
    expect(queuedRoles(P.salad!, '5v5')).toEqual(['support']);
  });

  it('everyone online: Luvios is the only tank and support is crowded', () => {
    const fiveV5 = assemble(ROSTER.filter((p) => !p.locked)).modes.find((m) => m.mode === '5v5')!;
    const [tank, damage, support] = fiveV5.coverage!;
    expect(tank).toMatchObject({ role: 'tank', queuers: ['luvios'], status: 'thin' });
    expect(damage).toMatchObject({ role: 'damage', status: 'ok' });
    expect(damage!.queuers).toEqual(['luvios', 'sairussy', 'sini', 'goog']);
    expect(support).toMatchObject({ role: 'support', status: 'crowded', onlyThisRole: ['staple', 'salad'] });
  });

  it('nobody queueing tank: flagged, but 5v5 still beats a 6v6 that leaves Salad out', () => {
    const squad = pick('staple', 'sairussy', 'sini', 'salad', 'goog');
    expect(roleCoverage(squad, '5v5')![0]).toMatchObject({ role: 'tank', status: 'none' });
    const result = assemble(squad);
    const fiveV5 = result.modes.find((m) => m.mode === '5v5')!;
    const sixV6 = result.modes.find((m) => m.mode === '6v6')!;
    expect(fiveV5.rolesWork).toBe(false);
    expect(fiveV5.viable).toBe(true);
    expect(sixV6.percent).toBe(64); // 4 of 5 can play, squared
    expect(result.recommended).toBe('5v5');
  });

  it('6v6 and Mystery Heroes have no role slots or coverage', () => {
    expect(roleCoverage(pick('sini'), '6v6')).toBeNull();
    expect(roleCoverage(pick('sini'), 'mystery')).toBeNull();
    const sixV6 = assemble(pick('staple', 'jamie')).modes.find((m) => m.mode === '6v6')!;
    expect(sixV6.assignments).toBeNull();
  });
});

describe('six-player modes', () => {
  it('Mystery Heroes is a six-player mode', () => {
    const mh = assemble(pick('sini', 'goog')).modes.find((m) => m.mode === 'mystery')!;
    expect(mh.capacity).toBe(6);
    expect(mh.openSlots).toBe(4);
  });
});
