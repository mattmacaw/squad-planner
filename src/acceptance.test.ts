/**
 * Step 10 — acceptance scenarios A–H from the spec, as adjusted by the
 * user's decisions (see the notes on each). Everything here goes through
 * the same public functions the screens use.
 */
import { describe, expect, it } from 'vitest';
import { ROSTER } from './data/roster';
import { assemble, recommend, sharedModes } from './engine';
import type { ModeId, Player } from './model/types';
import { availabilityReducer, initialAvailability, selectedPlayers } from './state/availability';
import { exclusionText, squadNotes, tankNote } from './ui/text';

const P = Object.fromEntries(ROSTER.map((p) => [p.id, p])) as Record<string, Player>;
const pick = (...ids: string[]) => ids.map((id) => P[id]!);
const ACTIVE = ROSTER.filter((p) => !p.locked);

const tile = (online: Player[], mode: ModeId) => assemble(online).modes.find((m) => m.mode === mode)!;
const notes = (online: Player[], mode: ModeId) => {
  const t = tile(online, mode);
  const group = t.playerIds.map((id) => P[id]!);
  return squadNotes(group, mode, t.coverage, t.compromises, { quips: true });
};

describe('A — all seven active players online', () => {
  it('six distinct full 5v5 combinations', () => {
    const full = recommend(ACTIVE).byMode['5v5'].filter((c) => c.size === 5);
    expect(full).toHaveLength(6);
    expect(new Set(full.map((c) => c.key)).size).toBe(6);
  });

  it('five eligible 6v6 players', () => {
    expect(tile(ACTIVE, '6v6').playerIds).toEqual(['staple', 'jamie', 'sairussy', 'sini', 'goog']);
  });

  it('explains exclusions', () => {
    expect(tile(ACTIVE, '5v5').excluded).toEqual([{ playerId: 'jamie', reason: 'mode-never' }]);
    expect(tile(ACTIVE, '6v6').excluded.map((e) => e.playerId)).toEqual(['luvios', 'salad']);
    expect(exclusionText(P.jamie!, '5v5', 'mode-never')).toBe("Jamie doesn't play 5v5.");
  });

  it('5v5 has too many players and nobody is picked to sit out (user decision)', () => {
    const fiveV5 = tile(ACTIVE, '5v5');
    expect(fiveV5.tooMany).toBe(1);
    expect(fiveV5.assignments).toBeNull();
  });

  it('6v6 is recommended over 5v5 (user confirmed)', () => {
    expect(assemble(ACTIVE).recommended).toBe('6v6');
  });
});

describe('B — Jamie and Luvios online', () => {
  it('no shared mode and no shared stack suggested ("Just have fun! :)")', () => {
    const r = assemble(pick('jamie', 'luvios'));
    expect(sharedModes(pick('jamie', 'luvios'))).toEqual([]);
    expect(r.noGroupPossible).toBe(true);
    expect(r.recommended).toBeNull();
  });
});

describe('C — Staple and Salad in 5v5', () => {
  it('Staple must support; Salad supports in the best fit', () => {
    const t = tile(pick('staple', 'salad'), '5v5');
    for (const a of t.assignments!) expect(a.slots.find((s) => s.playerId === 'staple')!.role).toBe('support');
    expect(t.assignments![0]!.slots.find((s) => s.playerId === 'salad')!.role).toBe('support');
  });

  it('reduced flexibility: both support slots taken, Staple locked to support', () => {
    const support = tile(pick('staple', 'salad'), '5v5').coverage!.find((c) => c.role === 'support')!;
    expect(support.status).toBe('thin');
    expect(support.onlyThisRole).toEqual(['staple']);
  });
});

describe('D — Luvios in a full five-stack', () => {
  it('Luvios is not made tank when another willing tank (Salad) is there', () => {
    const t = tile(pick('luvios', 'staple', 'sairussy', 'salad', 'goog'), '5v5');
    const best = t.assignments![0]!;
    expect(best.slots.find((s) => s.playerId === 'luvios')!.role).not.toBe('tank');
    expect(best.slots.find((s) => s.playerId === 'salad')!.role).toBe('tank');
  });

  it('when Luvios is the only tank, it is flagged as shared responsibility', () => {
    const online = pick('luvios', 'staple', 'sairussy', 'sini', 'goog');
    const best = tile(online, '5v5').assignments![0]!;
    expect(best.slots.find((s) => s.playerId === 'luvios')!.status).toBe('rotation');
    expect(notes(online, '5v5').map((n) => n.title)).toContain('Tank rotation required');
  });
});

describe('E — Sini and Goog online', () => {
  it('every mutually confirmed mode, with flexibility and Goog’s tank rule explained', () => {
    const online = pick('sini', 'goog');
    expect(sharedModes(online)).toEqual(['5v5', '6v6', 'mystery']);
    expect(notes(online, '5v5').map((n) => n.message)).toContain(
      'Sini and Goog will play any mode. Pick whatever you like.',
    );
    for (const a of tile(online, '5v5').assignments!) {
      expect(a.slots.find((s) => s.playerId === 'goog')!.role).not.toBe('tank');
    }
    expect(tankNote(online, '6v6')!.message).toContain('Goog will tank if needed, but would rather not.');
  });
});

describe('F — Ray (permanently locked, no Doomfist toggle by user decision)', () => {
  it('cannot be selected and is never placed', () => {
    let state = initialAvailability(ROSTER);
    state = availabilityReducer(state, { type: 'toggle', id: 'ray' }, ROSTER);
    state = availabilityReducer(state, { type: 'select-all' }, ROSTER);
    expect(selectedPlayers(ROSTER, state).map((p) => p.id)).not.toContain('ray');
    for (const m of assemble(pick('ray', 'sini')).modes) {
      expect(m.playerIds).not.toContain('ray');
    }
    expect(P.ray!.locked).toBe('Doomfist exists.');
  });
});

describe('G — nobody online', () => {
  it('useful empty state, no recommendations', () => {
    const r = assemble([]);
    expect(r.onlineCount).toBe(0);
    expect(r.recommended).toBeNull();
    expect(r.modes.every((m) => m.percent === 0)).toBe(true);
    // The screen shows an empty 5v5 lineup: five open slots.
    expect(r.modes.find((m) => m.mode === '5v5')!.openSlots).toBe(5);
    expect(recommend([]).combinations).toEqual([]);
  });
});

describe('H — conditional preferences', () => {
  it('Staple never plays Mystery Heroes (user decision: no confirmation toggle)', () => {
    expect(tile(ACTIVE, 'mystery').excluded).toContainEqual({ playerId: 'staple', reason: 'mode-never' });
  });

  it('Sairussy is only a last-resort Mystery Heroes player', () => {
    expect(tile(ACTIVE, 'mystery').excluded).toContainEqual({ playerId: 'sairussy', reason: 'last-resort' });
    const mysteryOnly: Player = { ...P.sini!, id: 'mh-only', modes: { '5v5': 'never', '6v6': 'never', mystery: 'yes' } };
    expect(tile([P.sairussy!, mysteryOnly], 'mystery').playerIds).toContain('sairussy');
  });

  it('Staple never tanks 6v6 (updated by user); Goog will tank 6v6 if needed', () => {
    const msg = tankNote(pick('staple', 'goog'), '6v6')!.message;
    expect(msg).toBe('Only Goog will tank — and would rather not.');
  });

  it('Mystery Heroes always ranks last (user decision)', () => {
    for (const online of [ACTIVE, pick('sini', 'goog'), pick('sini')]) {
      const r = assemble(online);
      expect(r.recommended).not.toBe('mystery');
    }
  });
});
