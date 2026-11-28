import type { Player, RolePreferences } from '../model/types';

/**
 * The built-in roster. Nothing is saved anywhere (user decision): the app
 * always starts from this list, and in-app edits last until refresh.
 * To change someone permanently, edit this file and redeploy.
 *
 * Sources: spec section 3, plus the user's answers on 28 Nov 2026.
 * `unknown` means "not stated" — the app shows it as unconfirmed.
 *
 * 5v5 is Role Queue: each player's 5v5 roles are exactly what they QUEUE
 * for. A role they don't queue is `never` (they can't be given it there).
 *   Luvios: all · Sairussy: damage, support · Staple: support
 *   Goog: damage, support · Sini: damage, support · Salad: tank, support
 */

const any = (over: Partial<RolePreferences> = {}): RolePreferences => ({
  tank: 'willing',
  damage: 'willing',
  support: 'willing',
  ...over,
});

export const ROSTER: readonly Player[] = [
  {
    id: 'luvios',
    name: 'Luvios',
    status: 'Not your designated tank.',
    modes: { '5v5': 'yes', '6v6': 'never', mystery: 'never' },
    roles: {
      // Flex player who often tanks because nobody else volunteers.
      '5v5': any(),
    },
    noAutoAssign: ['tank'],
    notes:
      'Only plays 5v5 and queues for every role. Frequently ends up tanking because nobody else queues for it.',
    appearance: { initials: 'LU', avatarColor: '#3a7bd5', bannerColor: '#24406b' },
  },
  {
    id: 'staple',
    name: 'Staple',
    status: 'Would rather be playing 6v6.',
    modes: { '5v5': 'yes', '6v6': 'strongly-preferred', mystery: 'never' },
    roles: {
      '5v5': { tank: 'never', damage: 'never', support: 'preferred' },
      '6v6': { tank: 'never', damage: 'willing', support: 'preferred' },
    },
    noAutoAssign: [],
    notes:
      'Plays 5v5 and 6v6; strongly prefers 6v6. Support only in 5v5. Damage or support in 6v6, mostly support — no tanking. Does not play Mystery Heroes.',
    appearance: { initials: 'ST', avatarColor: '#7b4fd1', bannerColor: '#38285e' },
  },
  {
    id: 'jamie',
    name: 'Jamie',
    status: '6v6 or nothing.',
    modes: { '5v5': 'never', '6v6': 'yes', mystery: 'never' },
    roles: {
      '6v6': { tank: 'preferred', damage: 'willing', support: 'preferred' },
    },
    noAutoAssign: [],
    notes: 'Exclusively plays 6v6. Will play any role; prefers tank and support.',
    appearance: { initials: 'JA', avatarColor: '#d9822b', bannerColor: '#5a3a1c' },
  },
  {
    id: 'sairussy',
    name: 'Sairussy',
    status: 'Mystery Heroes? Only if we must.',
    modes: { '5v5': 'yes', '6v6': 'yes', mystery: 'last-resort' },
    roles: {
      '5v5': { tank: 'never', damage: 'preferred', support: 'preferred' },
      '6v6': { tank: 'reluctant', damage: 'willing', support: 'willing' },
    },
    noAutoAssign: [],
    notes:
      'Plays 5v5 and 6v6. Damage or support in 5v5 — no tanking. Might tank in 6v6. Mystery Heroes only as a last resort — when no 5v5 or 6v6 squad works for them.',
    appearance: { initials: 'SA', avatarColor: '#2bb3a3', bannerColor: '#1d4f4a' },
  },
  {
    id: 'sini',
    name: 'Sini',
    status: 'Has no objections.',
    modes: { '5v5': 'yes', '6v6': 'yes', mystery: 'yes' },
    roles: {
      '5v5': { tank: 'never', damage: 'preferred', support: 'willing' },
      '6v6': any({ damage: 'preferred' }),
      mystery: any({ damage: 'preferred' }),
    },
    noAutoAssign: [],
    notes: 'Will play any mode. Queues damage and support in 5v5; any role elsewhere. Prefers damage.',
    quips: { any: 'has no objections.' },
    appearance: { initials: 'SI', avatarColor: '#c94f6d', bannerColor: '#55243a' },
  },
  {
    id: 'salad',
    name: 'Salad',
    status: 'Support main (mostly).',
    modes: { '5v5': 'yes', '6v6': 'never', mystery: 'never' },
    roles: {
      '5v5': { tank: 'willing', damage: 'never', support: 'strongly-preferred' },
    },
    noAutoAssign: [],
    notes: '5v5 only. Queues tank and support; strongly prefers support.',
    appearance: { initials: 'SL', avatarColor: '#6aa84f', bannerColor: '#2c4a22' },
  },
  {
    id: 'goog',
    name: 'Goog',
    status: 'Just happy to be here.',
    modes: { '5v5': 'yes', '6v6': 'yes', mystery: 'yes' },
    roles: {
      '5v5': { tank: 'never', damage: 'willing', support: 'willing' },
      '6v6': { tank: 'reluctant', damage: 'willing', support: 'willing' },
      mystery: any(),
    },
    noAutoAssign: [],
    notes:
      'Will play any mode — the only one who actually enjoys Mystery Heroes. Damage or support anywhere. Will not tank in 5v5; prefers not to tank in 6v6 but will.',
    quips: { any: 'is just happy to be here.', mystery: 'is the only one excited about this.' },
    appearance: { initials: 'GO', avatarColor: '#e0b33a', bannerColor: '#5c4a1a' },
  },
  {
    id: 'ray',
    name: 'Ray',
    status: 'Doomfist exists.',
    modes: { '5v5': 'unknown', '6v6': 'unknown', mystery: 'unknown' },
    roles: {},
    noAutoAssign: [],
    locked: 'Doomfist exists.',
    notes: 'Only plays if Doomfist is deleted. Awaiting a balance patch of unprecedented proportions.',
    appearance: { initials: 'RA', avatarColor: '#6b7280', bannerColor: '#2d3340' },
  },
];
