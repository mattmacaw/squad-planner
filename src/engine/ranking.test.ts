import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import type { Player } from '../model/types';
import { generateCombinations, recommend } from '.';

const P = Object.fromEntries(ROSTER.map((p) => [p.id, p])) as Record<string, Player>;
const pick = (...ids: string[]) => ids.map((id) => P[id]!);
const ACTIVE = ROSTER.filter((p) => !p.locked);

describe('combination generation', () => {
  it('acceptance A (queue lists): five full 5v5 squads, all with Luvios, and one five-player 6v6 squad', () => {
    const { byMode } = recommend(ACTIVE);
    const full5v5 = byMode['5v5'].filter((c) => c.size === 5);
    expect(full5v5).toHaveLength(5);
    expect(full5v5.every((c) => c.playerIds.includes('luvios'))).toBe(true);
    expect(new Set(full5v5.map((c) => c.key)).size).toBe(5);

    const top6v6 = byMode['6v6'][0]!;
    expect(top6v6.playerIds).toEqual(['goog', 'jamie', 'sairussy', 'sini', 'staple']);
    expect(top6v6.emptySlots).toBe(1);
    // Exclusions are explained.
    expect(top6v6.exclusions).toEqual([
      { playerId: 'luvios', reason: 'mode-never' },
      { playerId: 'salad', reason: 'mode-never' },
    ]);
  });

  it('deduplicates and ignores selection order', () => {
    const a = recommend(pick('sini', 'goog', 'staple'));
    const b = recommend(pick('staple', 'goog', 'sini', 'goog'));
    expect(b.combinations.map((c) => c.key)).toEqual(a.combinations.map((c) => c.key));
    expect(new Set(b.combinations.map((c) => c.key)).size).toBe(b.combinations.length);
  });

  it('never includes Sairussy in Mystery Heroes with this roster (last-resort gate)', () => {
    const combos = generateCombinations(ACTIVE);
    expect(combos.some((c) => c.mode === 'mystery' && c.playerIds.includes('sairussy'))).toBe(false);
  });

  it('keeps satisfaction within 0–100', () => {
    for (const c of generateCombinations(ACTIVE)) {
      expect(c.satisfaction).toBeGreaterThanOrEqual(0);
      expect(c.satisfaction).toBeLessThanOrEqual(100);
    }
  });
});

describe('scoring', () => {
  it('flags Staple wanting 6v6 when in 5v5', () => {
    const combo = recommend(pick('staple', 'sini')).byMode['5v5'].find((c) => c.size === 2)!;
    expect(combo.compromises).toContainEqual({
      kind: 'mode-preference',
      playerId: 'staple',
      preferred: ['6v6'],
      strong: true,
    });
  });

  it('a squad with no compromises scores 100', () => {
    const combo = recommend(pick('staple', 'jamie')).byMode['6v6'][0]!;
    expect(combo.compromises).toEqual([]);
    expect(combo.satisfaction).toBe(100);
  });
});

describe('ranking', () => {
  it('most friends together: the biggest squad wins', () => {
    const { best } = recommend(ACTIVE, 'most-friends');
    expect(best!.size).toBe(5);
    // Ties on size break on fewest unfulfilled preferences: the 6v6 squad
    // keeps Staple happy and has no role compromises.
    expect(best!.mode).toBe('6v6');
  });

  it('fullest team: no empty slots first', () => {
    const { best } = recommend(ACTIVE, 'fullest');
    expect(best!.emptySlots).toBe(0);
    expect(best!.mode).toBe('5v5');
  });

  it('happiest squad: satisfaction never increases down the list (outside Mystery Heroes)', () => {
    const list = recommend(ACTIVE, 'happiest').combinations.filter((c) => c.mode !== 'mystery');
    for (let i = 1; i < list.length; i++) {
      expect(list[i]!.satisfaction).toBeLessThanOrEqual(list[i - 1]!.satisfaction);
    }
  });

  it('Mystery Heroes always ranks below the other modes', () => {
    for (const priority of ['most-friends', 'happiest', 'fullest'] as const) {
      const modes = recommend(pick('sini', 'goog'), priority).combinations.map((c) => c.mode);
      const firstMystery = modes.indexOf('mystery');
      expect(firstMystery).toBeGreaterThan(0);
      expect(modes.slice(firstMystery).every((m) => m === 'mystery')).toBe(true);
    }
  });

  it('is deterministic', () => {
    expect(recommend(ACTIVE)).toEqual(recommend(ACTIVE));
  });
});

describe('edge cases', () => {
  it('acceptance B: Jamie and Luvios get no recommendation, just fun', () => {
    const r = recommend(pick('jamie', 'luvios'));
    expect(r.noGroupPossible).toBe(true);
    expect(r.best).toBeNull();
    expect(r.combinations).toEqual([]);
  });

  it('acceptance G: nobody online gives an empty result', () => {
    const r = recommend([]);
    expect(r.best).toBeNull();
    expect(r.noGroupPossible).toBe(false);
    expect(r.combinations).toEqual([]);
  });

  it('a lone player gets their best mode with randoms', () => {
    const { best } = recommend(pick('sini'));
    expect(best!.mode).toBe('5v5');
    expect(best!.emptySlots).toBe(4);
  });

  it('acceptance E: Sini and Goog get every mutually confirmed mode', () => {
    const { byMode } = recommend(pick('sini', 'goog'));
    for (const mode of ['5v5', '6v6', 'mystery'] as const) {
      expect(byMode[mode].some((c) => c.size === 2)).toBe(true);
    }
  });
});
