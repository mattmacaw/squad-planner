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
    expect(queuedRoles(P.salad!, '5v5')).toEqual(['tank', 'support']);
  });

  it('everyone online: Luvios and Salad queue tank; support is crowded', () => {
    const fiveV5 = assemble(ROSTER.filter((p) => !p.locked)).modes.find((m) => m.mode === '5v5')!;
    const [tank, damage, support] = fiveV5.coverage!;
    expect(tank).toMatchObject({ role: 'tank', queuers: ['luvios', 'salad'], status: 'ok' });
    expect(damage).toMatchObject({ role: 'damage', status: 'ok' });
    expect(damage!.queuers).toEqual(['luvios', 'sairussy', 'sini', 'goog']);
    expect(support).toMatchObject({ role: 'support', status: 'crowded', onlyThisRole: ['staple'] });
  });

  it('Staple, Sairussy, Sini, Salad and Goog: Salad can tank, so 5v5 works and wins', () => {
    const result = assemble(pick('staple', 'sairussy', 'sini', 'salad', 'goog'));
    const fiveV5 = result.modes.find((m) => m.mode === '5v5')!;
    expect(fiveV5.rolesWork).toBe(true);
    expect(fiveV5.assignments![0]!.slots.find((s) => s.playerId === 'salad')!.role).toBe('tank');
    expect(result.recommended).toBe('5v5');
  });

  it('a five-stack nobody queues tank for is a warning, not a fail, and beats leaving a friend out', () => {
    // Hypothetical fifth DPS/support player, since everyone real who plays 5v5
    // without Luvios now includes Salad.
    const extra: Player = { ...P.goog!, id: 'goog-2', name: 'Goog 2' };
    const squad = [...pick('staple', 'sairussy', 'sini', 'goog'), extra];
    expect(roleCoverage(squad, '5v5')![0]).toMatchObject({ role: 'tank', status: 'none' });
    const fiveV5 = assemble(squad).modes.find((m) => m.mode === '5v5')!;
    expect(fiveV5.rolesWork).toBe(false);
    expect(fiveV5.viable).toBe(true);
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
