import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { MODES } from '../config/modes';
import type { Player } from '../model/types';
import { assignRoles, checkSquad, modeEligibility, roleWillingness, sharedModes, willingTanks } from '.';

const P = Object.fromEntries(ROSTER.map((p) => [p.id, p])) as Record<string, Player>;
const pick = (...ids: string[]) => ids.map((id) => P[id]!);
const roleOf = (slots: { playerId: string; role: string | null }[], id: string) =>
  slots.find((s) => s.playerId === id)?.role;

describe('mode eligibility', () => {
  it('blocks locked players, refusals and unknowns', () => {
    expect(modeEligibility(P.ray!, '5v5')).toEqual({ eligible: false, reason: 'locked' });
    expect(modeEligibility(P.jamie!, '5v5')).toEqual({ eligible: false, reason: 'mode-never' });
    expect(modeEligibility(P.sini!, '6v6')).toEqual({ eligible: true, lastResort: false });
    expect(modeEligibility(P.sairussy!, 'mystery')).toEqual({ eligible: true, lastResort: true });
  });
});

describe('role assignment', () => {
  it('never gives a player a role marked never', () => {
    const all = assignRoles(pick('staple', 'goog', 'sairussy'), MODES['5v5']);
    expect(all.length).toBeGreaterThan(0);
    for (const a of all) {
      expect(roleOf(a.slots, 'staple')).toBe('support');
      expect(roleOf(a.slots, 'goog')).not.toBe('tank');
      expect(roleOf(a.slots, 'sairussy')).not.toBe('tank');
    }
  });

  it('respects the 1/2/2 queue and reports open slots', () => {
    for (const a of assignRoles(pick('sini', 'salad', 'goog', 'sairussy', 'luvios'), MODES['5v5'])) {
      const count = (r: string) => a.slots.filter((s) => s.role === r).length;
      expect([count('tank'), count('damage'), count('support')]).toEqual([1, 2, 2]);
      expect(a.openSlots).toEqual({ tank: 0, damage: 0, support: 0 });
    }
  });

  it('returns no roles for modes without a fixed composition', () => {
    const [only, ...rest] = assignRoles(pick('sini', 'goog'), MODES.mystery);
    expect(rest).toHaveLength(0);
    expect(only!.slots.every((s) => s.role === null && s.status === 'flex')).toBe(true);
    expect(only!.openSlots).toBeNull();
  });

  it('marks unknown willingness as unconfirmed, never confirmed', () => {
    const fake: Player = { ...P.sini!, id: 'fake', roles: {} };
    const [best] = assignRoles([fake], MODES['5v5']);
    expect(best!.slots[0]!.status).toBe('unconfirmed');
  });

  it('is deterministic', () => {
    const squad = pick('luvios', 'staple', 'sairussy', 'sini', 'salad');
    expect(assignRoles(squad, MODES['5v5'])).toEqual(assignRoles(squad, MODES['5v5']));
  });
});

describe('acceptance A — all seven active players online', () => {
  const fiveV5Pool = ['luvios', 'staple', 'sairussy', 'sini', 'salad', 'goog'];

  // Luvios and Salad both queue tank, so every five-stack can queue.
  it('every one of the six full 5v5 combinations is valid', () => {
    for (const left of fiveV5Pool) {
      const squad = pick(...fiveV5Pool.filter((id) => id !== left));
      expect(checkSquad(squad, '5v5').valid, `without ${left}`).toBe(true);
    }
  });

  it('the five eligible 6v6 players form a valid squad with one open slot', () => {
    const squad = pick('staple', 'jamie', 'sairussy', 'sini', 'goog');
    expect(checkSquad(squad, '6v6').valid).toBe(true);
    expect(MODES['6v6'].capacity - squad.length).toBe(1);
  });

  it('explains exclusions', () => {
    const check = checkSquad(pick('jamie', 'sini'), '5v5');
    expect(check.violations).toContainEqual({ kind: 'ineligible', playerId: 'jamie', reason: 'mode-never' });
  });
});

describe('acceptance B — Jamie and Luvios', () => {
  it('has no shared mode and no valid shared squad', () => {
    const duo = pick('jamie', 'luvios');
    expect(sharedModes(duo)).toEqual([]);
    for (const mode of ['5v5', '6v6', 'mystery'] as const) {
      expect(checkSquad(duo, mode).valid).toBe(false);
    }
  });
});

describe('acceptance C — Staple and Salad in 5v5', () => {
  it('Staple must support; Salad supports in the best assignment', () => {
    const check = checkSquad(pick('staple', 'salad'), '5v5');
    expect(check.valid).toBe(true);
    for (const a of check.assignments) expect(roleOf(a.slots, 'staple')).toBe('support');
    const best = check.assignments[0]!;
    expect(roleOf(best.slots, 'salad')).toBe('support');
    expect(best.openSlots).toEqual({ tank: 1, damage: 2, support: 0 });
  });
});

describe('acceptance D — Luvios is never auto-assigned tank', () => {
  it('Salad tanks in a full five-stack; the Luvios-tank option is flagged and ranked lower', () => {
    const squad = pick('luvios', 'staple', 'sairussy', 'salad', 'goog');
    const check = checkSquad(squad, '5v5');
    expect(check.valid).toBe(true);
    expect(willingTanks(squad, '5v5')).toEqual(['salad']);
    const best = check.assignments[0]!;
    expect(roleOf(best.slots, 'luvios')).not.toBe('tank');
    expect(roleOf(best.slots, 'salad')).toBe('tank');
    const luviosTank = check.assignments.find((a) => roleOf(a.slots, 'luvios') === 'tank');
    expect(luviosTank?.slots.find((s) => s.playerId === 'luvios')?.status).toBe('rotation');
  });

  it('Luvios is still flagged when he is the only tank queuer', () => {
    const check = checkSquad(pick('luvios', 'staple', 'sairussy', 'sini', 'goog'), '5v5');
    const best = check.assignments[0]!;
    expect(roleOf(best.slots, 'luvios')).toBe('tank');
    expect(best.slots.find((s) => s.playerId === 'luvios')?.status).toBe('rotation');
  });

  it('leaves tank open for a random rather than assigning Luvios', () => {
    const best = checkSquad(pick('luvios', 'staple', 'goog'), '5v5').assignments[0]!;
    expect(roleOf(best.slots, 'luvios')).not.toBe('tank');
    expect(best.openSlots?.tank).toBe(1);
  });
});

describe('acceptance E — Sini and Goog', () => {
  it('can play every mode; Goog is not put on tank in 5v5', () => {
    const duo = pick('sini', 'goog');
    expect(sharedModes(duo)).toEqual(['5v5', '6v6', 'mystery']);
    for (const a of checkSquad(duo, '5v5').assignments) expect(roleOf(a.slots, 'goog')).not.toBe('tank');
  });
});

describe('acceptance F — Ray', () => {
  it('is permanently locked out of every mode', () => {
    for (const mode of ['5v5', '6v6', 'mystery'] as const) {
      expect(checkSquad(pick('ray', 'sini'), mode).violations).toContainEqual({
        kind: 'ineligible',
        playerId: 'ray',
        reason: 'locked',
      });
    }
  });
});

describe('acceptance G — nobody online', () => {
  it('has no shared modes and an empty squad is invalid', () => {
    expect(sharedModes([])).toEqual([]);
    expect(checkSquad([], '5v5').violations).toEqual([{ kind: 'empty' }]);
  });
});

describe('acceptance H — conditional preferences', () => {
  it('Staple never plays Mystery Heroes', () => {
    expect(checkSquad(pick('staple', 'goog'), 'mystery').valid).toBe(false);
  });

  it('Sairussy is kept out of Mystery Heroes when another mode works', () => {
    const check = checkSquad(pick('sairussy', 'sini', 'goog'), 'mystery');
    expect(check.valid).toBe(false);
    expect(check.violations).toEqual([{ kind: 'last-resort', playerId: 'sairussy', betterModes: ['5v5', '6v6'] }]);
  });

  it('Sairussy joins Mystery Heroes when nothing else works for the squad', () => {
    const mysteryOnly: Player = { ...P.sini!, id: 'mh-only', modes: { '5v5': 'never', '6v6': 'never', mystery: 'yes' } };
    expect(checkSquad([P.sairussy!, mysteryOnly], 'mystery').valid).toBe(true);
  });

  it('6v6 tank rules: Staple never, Goog reluctant, Jamie preferred', () => {
    expect(roleWillingness(P.staple!, '6v6', 'tank')).toBe('never');
    expect(roleWillingness(P.goog!, '6v6', 'tank')).toBe('reluctant');
    expect(roleWillingness(P.jamie!, '6v6', 'tank')).toBe('preferred');
  });
});
