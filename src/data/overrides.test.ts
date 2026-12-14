import { describe, expect, it } from 'vitest';
import { ROSTER } from './roster';
import { OVERRIDES, localDate, withOverrides, type Override } from './overrides';
import { assemble } from '../engine';
import { exclusionText } from '../ui/text';

// A sample weekend-only override, like the one Goog had on 5–6 Dec 2026.
const WEEKEND: Override[] = [
  {
    playerId: 'goog',
    until: '2026-12-06',
    apply: (p) => ({
      ...p,
      status: '5v5 only this weekend.',
      modes: { ...p.modes, '6v6': 'never', mystery: 'never' },
      cantJoinNote: 'is only playing 5v5 this weekend.',
    }),
  },
];

const goog = (roster: ReturnType<typeof withOverrides>) => roster.find((p) => p.id === 'goog')!;

describe('temporary overrides', () => {
  it('none are active right now', () => {
    expect(OVERRIDES).toEqual([]);
    expect(withOverrides(ROSTER)).toBe(ROSTER);
  });

  it('applies while in date', () => {
    const roster = withOverrides(ROSTER, '2026-12-05', WEEKEND);
    expect(goog(roster).modes).toEqual({ '5v5': 'yes', '6v6': 'never', mystery: 'never' });

    const sixV6 = assemble(roster.filter((p) => ['goog', 'sini'].includes(p.id))).modes.find((m) => m.mode === '6v6')!;
    expect(sixV6.excluded).toEqual([{ playerId: 'goog', reason: 'mode-never' }]);
    expect(exclusionText(goog(roster), '6v6', 'mode-never')).toBe('Goog is only playing 5v5 this weekend.');
  });

  it('switches itself off after its last day', () => {
    expect(goog(withOverrides(ROSTER, '2026-12-06', WEEKEND)).modes['6v6']).toBe('never');
    expect(withOverrides(ROSTER, '2026-12-07', WEEKEND)).toBe(ROSTER);
  });

  it('leaves everyone else and the base roster untouched', () => {
    const roster = withOverrides(ROSTER, '2026-12-05', WEEKEND);
    expect(roster.find((p) => p.id === 'sini')).toBe(ROSTER.find((p) => p.id === 'sini'));
    expect(ROSTER.find((p) => p.id === 'goog')!.modes['6v6']).toBe('yes');
  });

  it('formats local dates', () => {
    expect(localDate(new Date(2026, 11, 5))).toBe('2026-12-05');
  });
});
