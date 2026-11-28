import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import type { ModeId, Player } from '../model/types';
import { assemble, recommend, recommendationPercent } from '.';

const P = Object.fromEntries(ROSTER.map((p) => [p.id, p])) as Record<string, Player>;
const pick = (...ids: string[]) => ids.map((id) => P[id]!);
const ACTIVE = ROSTER.filter((p) => !p.locked);
const tile = (r: ReturnType<typeof assemble>, mode: ModeId) => r.modes.find((m) => m.mode === mode)!;

describe('assemble — mode tiles', () => {
  it('everyone online: 6v6 recommended; 5v5 has too many and nobody is picked', () => {
    const r = assemble(ACTIVE);
    expect(r.recommended).toBe('6v6');

    const fiveV5 = tile(r, '5v5');
    expect(fiveV5.playerIds).toHaveLength(6);
    expect(fiveV5.tooMany).toBe(1);
    expect(fiveV5.assignments).toBeNull(); // no role split = no one chosen to sit out
    expect(fiveV5.excluded).toEqual([{ playerId: 'jamie', reason: 'mode-never' }]);

    const sixV6 = tile(r, '6v6');
    expect(sixV6.playerIds).toEqual(['staple', 'jamie', 'sairussy', 'sini', 'goog']);
    expect(sixV6.openSlots).toBe(1);
    expect(sixV6.percent).toBeGreaterThan(fiveV5.percent);
  });

  it('Sairussy is kept out of the Mystery Heroes tile as a last resort', () => {
    const mh = tile(assemble(ACTIVE), 'mystery');
    expect(mh.playerIds).toEqual(['sini', 'goog']);
    expect(mh.excluded).toContainEqual({ playerId: 'sairussy', reason: 'last-resort' });
    expect(mh.excluded).toContainEqual({ playerId: 'staple', reason: 'mode-never' });
  });

  it('Mystery Heroes never out-scores a playable regular mode', () => {
    for (const ids of [['sini', 'goog'], ['sini'], ['goog', 'staple'], ACTIVE.map((p) => p.id)]) {
      const r = assemble(pick(...ids));
      const best = Math.max(...r.modes.filter((m) => m.mode !== 'mystery' && m.viable).map((m) => m.percent));
      expect(tile(r, 'mystery').percent).toBeLessThan(best);
    }
  });

  it('Sini and Goog: every mode playable, 5v5 recommended with a role split', () => {
    const r = assemble(pick('sini', 'goog'));
    expect(r.modes.every((m) => m.viable)).toBe(true);
    expect(r.recommended).toBe('5v5');
    const best = tile(r, '5v5').assignments![0]!;
    expect(best.slots.find((s) => s.playerId === 'goog')!.role).not.toBe('tank');
    expect(best.openSlots).toMatchObject({ tank: 1 });
  });

  it('Staple and Salad: 5v5 recommended, Staple on support', () => {
    const r = assemble(pick('staple', 'salad'));
    expect(r.recommended).toBe('5v5');
    const best = tile(r, '5v5').assignments![0]!;
    expect(best.slots.find((s) => s.playerId === 'staple')!.role).toBe('support');
  });

  it('Jamie and Luvios: no recommendation, just fun', () => {
    const r = assemble(pick('jamie', 'luvios'));
    expect(r.noGroupPossible).toBe(true);
    expect(r.recommended).toBeNull();
  });

  it('nobody online: every tile at 0%, nothing recommended', () => {
    const r = assemble([]);
    expect(r.recommended).toBeNull();
    expect(r.noGroupPossible).toBe(false);
    expect(r.modes.every((m) => m.percent === 0 && !m.viable)).toBe(true);
  });

  it('a tile and the matching combination show the same percentage', () => {
    const online = pick('luvios', 'staple', 'sini', 'goog');
    const fiveV5 = tile(assemble(online), '5v5');
    const combo = recommend(online).byMode['5v5'].find((c) => c.size === 4)!;
    const group = combo.playerIds.map((id) => P[id]!);
    expect(recommendationPercent(group, online.length, '5v5', combo.assignment)).toBe(fiveV5.percent);
  });

  it('shows a tie when two modes share the top % (Jamie out of 5v5, Salad out of 6v6)', () => {
    const r = assemble(pick('jamie', 'sairussy', 'sini', 'salad', 'goog'));
    expect(r.tiedModes).toEqual(['5v5', '6v6']);
    expect(tile(r, '5v5').percent).toBe(tile(r, '6v6').percent);
  });

  it('no tie when one mode is clearly ahead', () => {
    expect(assemble(ACTIVE).tiedModes).toEqual([]); // 6v6 51% vs 5v5 50%
    expect(assemble([]).tiedModes).toEqual([]);
  });

  it('percentages stay within 0–100', () => {
    for (const m of assemble(ACTIVE).modes) {
      expect(m.percent).toBeGreaterThanOrEqual(0);
      expect(m.percent).toBeLessThanOrEqual(100);
    }
  });
});
