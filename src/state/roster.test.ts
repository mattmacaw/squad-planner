import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { assemble } from '../engine';
import { initialsFor, newPlayer, rosterReducer, uniqueId } from './roster';

describe('roster editing', () => {
  it('adds a new player with everything unknown', () => {
    const p = newPlayer('Big Tank', ROSTER);
    expect(p.id).toBe('big-tank');
    expect(p.appearance.initials).toBe('BT');
    expect(Object.values(p.modes).every((m) => m === 'unknown')).toBe(true);
    const next = rosterReducer(ROSTER, { type: 'add', player: p });
    expect(next).toHaveLength(9);
    expect(next.map((x) => x.id).slice(-2)).toEqual(['big-tank', 'ray']); // locked Ray stays last
    // Unknown modes mean they can't be placed until filled in.
    expect(assemble([p]).modes.every((m) => m.playerIds.length === 0)).toBe(true);
  });

  it('keeps ids unique', () => {
    expect(uniqueId('Sini', ROSTER.map((p) => p.id))).toBe('sini-2');
    expect(uniqueId('  !!  ', [])).toBe('player');
  });

  it('renames and edits without touching other players', () => {
    const next = rosterReducer(ROSTER, { type: 'update', id: 'goog', patch: (p) => ({ ...p, name: 'Googly' }) });
    expect(next.find((p) => p.id === 'goog')!.name).toBe('Googly');
    expect(next.find((p) => p.id === 'sini')).toBe(ROSTER.find((p) => p.id === 'sini'));
    expect(ROSTER.find((p) => p.id === 'goog')!.name).toBe('Goog'); // original untouched
  });

  it('removes and resets', () => {
    const removed = rosterReducer(ROSTER, { type: 'remove', id: 'jamie' });
    expect(removed.map((p) => p.id)).not.toContain('jamie');
    expect(rosterReducer(removed, { type: 'reset', roster: ROSTER })).toBe(ROSTER);
  });

  it('makes initials', () => {
    expect(initialsFor('Sini')).toBe('SI');
    expect(initialsFor('mega ray')).toBe('MR');
    expect(initialsFor('')).toBe('?');
  });
});
