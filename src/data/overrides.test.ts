import { describe, expect, it } from 'vitest';
import { ROSTER } from './roster';
import { localDate, withOverrides } from './overrides';
import { assemble } from '../engine';
import { exclusionText } from '../ui/text';

const goog = (roster: ReturnType<typeof withOverrides>) => roster.find((p) => p.id === 'goog')!;

describe('temporary overrides', () => {
  it('this weekend, Goog only plays 5v5', () => {
    const roster = withOverrides(ROSTER, '2026-12-05');
    expect(goog(roster).modes).toEqual({ '5v5': 'yes', '6v6': 'never', mystery: 'never' });
    expect(goog(roster).status).toBe('5v5 only this weekend.');

    const sixV6 = assemble(roster.filter((p) => ['goog', 'sini'].includes(p.id))).modes.find((m) => m.mode === '6v6')!;
    expect(sixV6.excluded).toEqual([{ playerId: 'goog', reason: 'mode-never' }]);
    expect(exclusionText(goog(roster), '6v6', 'mode-never')).toBe('Goog is only playing 5v5 this weekend.');
  });

  it('switches itself off after Sunday', () => {
    expect(withOverrides(ROSTER, '2026-12-07')).toBe(ROSTER);
    expect(goog(withOverrides(ROSTER, '2026-12-06')).modes['6v6']).toBe('never'); // Sunday still applies
  });

  it('leaves everyone else and the base roster untouched', () => {
    const roster = withOverrides(ROSTER, '2026-12-05');
    expect(roster.find((p) => p.id === 'sini')).toBe(ROSTER.find((p) => p.id === 'sini'));
    expect(ROSTER.find((p) => p.id === 'goog')!.modes['6v6']).toBe('yes');
  });

  it('formats local dates', () => {
    expect(localDate(new Date(2026, 11, 5))).toBe('2026-12-05');
  });
});
