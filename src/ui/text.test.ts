import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { assemble } from '../engine';
import type { ModeId, Player } from '../model/types';
import { exclusionText, squadNotes, tankNote } from './text';

const P = Object.fromEntries(ROSTER.map((p) => [p.id, p])) as Record<string, Player>;
const pick = (...ids: string[]) => ids.map((id) => P[id]!);

/** Notes for the Assemble view of one mode, as the screen builds them. */
function notesFor(ids: string[], mode: ModeId) {
  const summary = assemble(pick(...ids)).modes.find((m) => m.mode === mode)!;
  const group = summary.playerIds.map((id) => P[id]!);
  return squadNotes(group, mode, summary.coverage, summary.compromises, { quips: true });
}
const titles = (ids: string[], mode: ModeId) => notesFor(ids, mode).map((n) => n.title);
const messages = (ids: string[], mode: ModeId) => notesFor(ids, mode).map((n) => n.message);

describe('exclusion text', () => {
  it('single-mode players have left the conversation', () => {
    expect(exclusionText(P.jamie!, '5v5', 'mode-never')).toBe('Jamie has left the 5v5 conversation.');
    expect(exclusionText(P.luvios!, '6v6', 'mode-never')).toBe('Luvios has left the 6v6 conversation.');
    expect(exclusionText(P.salad!, 'mystery', 'mode-never')).toBe('Salad has left the Mystery Heroes conversation.');
  });

  it('multi-mode players just don’t play it', () => {
    expect(exclusionText(P.staple!, 'mystery', 'mode-never')).toBe("Staple doesn't play Mystery Heroes.");
  });
});

describe('squad notes', () => {
  it('Luvios as only tank: rotation warning; crowded support names who only queues support', () => {
    const notes = notesFor(['luvios', 'staple', 'salad', 'sini'], '5v5');
    expect(notes.map((n) => n.title)).toContain('Tank rotation required');
    const support = notes.find((n) => n.title === 'Support congestion');
    // Four players queue support for two slots: not "crowded" (needs > 4).
    expect(support).toBeUndefined();

    const everyone = notesFor(['luvios', 'staple', 'sairussy', 'sini', 'salad', 'goog'], '5v5');
    expect(everyone.find((n) => n.title === 'Support congestion')?.message).toBe(
      'The support queue is looking suspiciously crowded. Staple and Salad only queue support.',
    );
  });

  it('"locked in" notes only appear for a full stack', () => {
    expect(titles(['sini', 'goog'], '5v5')).not.toContain('Damage is locked in');
    expect(titles(['sini', 'goog'], '5v5')).toContain('No tank'); // a random will tank
  });

  it('Staple in 5v5 would rather be playing 6v6', () => {
    expect(messages(['staple', 'sini'], '5v5')).toContain('Staple would rather be playing 6v6.');
  });

  it('acceptance E: Sini and Goog are flexible and happy', () => {
    const notes = messages(['sini', 'goog'], '5v5');
    expect(notes).toContain('Sini and Goog will play any mode. Pick whatever you like.');
    expect(notes).toContain('Sini has no objections.');
    expect(notes).toContain('Goog is just happy to be here.');
  });

  it('Goog is the only one excited about Mystery Heroes', () => {
    expect(messages(['sini', 'goog'], 'mystery')).toContain('Goog is the only one excited about this.');
  });

  it('no happy quip for someone who is compromising', () => {
    // Staple is compromising in 5v5 and has no quip anyway; Goog isn't.
    const notes = messages(['staple', 'goog'], '5v5');
    expect(notes).toContain('Goog is just happy to be here.');
    expect(notes.some((m) => m.startsWith('Staple') && m.includes('happy'))).toBe(false);
  });

  it('warnings sort ahead of good news in a stable order', () => {
    expect(titles(['luvios', 'sini', 'goog'], '5v5')).toEqual(
      titles(['luvios', 'sini', 'goog'], '5v5'),
    );
  });
});

describe('6v6 tank note (acceptance H)', () => {
  it('Jamie prefers tank; Goog will if needed; Staple never appears', () => {
    const note = tankNote(pick('staple', 'jamie', 'goog'), '6v6')!;
    expect(note.title).toBe('Tank options');
    expect(note.message).toBe('Jamie prefers tank. Goog will tank if needed, but would rather not.');
    expect(note.message).not.toContain('Staple');
  });

  it('only reluctant tanks: a warning', () => {
    expect(tankNote(pick('staple', 'goog'), '6v6')).toMatchObject({
      tone: 'warning',
      title: 'Reluctant tank',
      message: 'Only Goog will tank — and would rather not.',
    });
  });

  it('nobody will tank: someone is going to have to', () => {
    expect(tankNote(pick('staple'), '6v6')?.message).toBe('Someone is going to have to play tank.');
  });

  it('not shown for Role Queue or Mystery Heroes', () => {
    expect(tankNote(pick('sini', 'goog'), '5v5')).toBeNull();
    expect(tankNote(pick('sini', 'goog'), 'mystery')).toBeNull();
  });
});
