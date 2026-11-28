import { MODES } from '../config/modes';
import type { Compromise, ExclusionReason, ModeExclusionReason, RoleCoverage, SlotStatus } from '../engine';
import type { ModeId, Player, Role } from '../model/types';
import { ROLE_LABEL } from './playerSummary';

/**
 * Display text generated from engine results. Deterministic: same input,
 * same words. (Step 6 adds the full humorous warning set.)
 */

export function exclusionText(
  player: Player,
  mode: ModeId,
  reason: ModeExclusionReason | ExclusionReason,
): string {
  const modeLabel = MODES[mode].label;
  switch (reason) {
    case 'locked':
      return `${player.name} is awaiting a balance patch of unprecedented proportions.`;
    case 'mode-never':
      return `${player.name} doesn't play ${modeLabel}.`;
    case 'mode-unknown':
      return `${player.name} hasn't said whether they play ${modeLabel}.`;
    case 'last-resort':
      return `${player.name} only plays ${modeLabel} as a last resort — and there are better options.`;
    case 'squad-full':
      return `${player.name} can play, but this line-up is full.`;
    case 'not-in-squad':
      return `${player.name} can play, but isn't in this line-up.`;
  }
}

/**
 * A notification-strip note: icon, short uppercase heading, one-line
 * message. `warning` (orange) needs attention; `info` (cyan) is softer.
 */
export type NoteIcon = Role | 'none' | 'crowded' | 'rotation' | 'mode' | 'last-resort';

export interface Note {
  key: string;
  tone: 'warning' | 'info';
  icon: NoteIcon;
  title: string;
  message: string;
}

const listNames = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

export function compromiseNote(c: Compromise, name: (id: string) => string): Note {
  const who = name(c.playerId);
  const key = `${c.kind}-${c.playerId}`;
  switch (c.kind) {
    case 'mode-preference':
      return {
        key,
        tone: 'info',
        icon: 'mode',
        title: 'Game mode preference',
        message: `${who} would rather be playing ${c.preferred.map((m) => MODES[m].label).join(' or ')}.`,
      };
    case 'last-resort':
      return { key, tone: 'warning', icon: 'last-resort', title: 'Last resort', message: `${who} is only here as a last resort.` };
    case 'role-preference':
      return { key, tone: 'info', icon: c.role, title: 'Role preference', message: `${who} isn't on their preferred role.` };
    case 'reluctant-role':
      return {
        key,
        tone: 'warning',
        icon: c.role,
        title: 'Reluctant',
        message: `${who} would rather not play ${ROLE_LABEL[c.role].toLowerCase()}.`,
      };
    case 'unconfirmed-role':
      return {
        key,
        tone: 'info',
        icon: c.role,
        title: 'Unconfirmed',
        message: `${who} hasn't confirmed they'll play ${ROLE_LABEL[c.role].toLowerCase()}.`,
      };
    case 'rotation':
      return {
        key,
        tone: 'warning',
        icon: 'rotation',
        title: `${ROLE_LABEL[c.role]} rotation required`,
        message: `${who} is not your designated ${ROLE_LABEL[c.role].toLowerCase()} — take turns.`,
      };
  }
}

/** A note about one role's queue coverage, or null when there's nothing to say. */
export function coverageNote(
  c: RoleCoverage,
  player: (id: string) => Player | undefined,
  groupSize: number,
): Note | null {
  const name = (id: string) => player(id)?.name ?? id;
  const label = ROLE_LABEL[c.role];
  const role = label.toLowerCase();
  const names = c.queuers.map(name);
  const key = `coverage-${c.role}`;

  switch (c.status) {
    case 'none':
      if (c.role === 'tank' && groupSize >= 5) {
        return {
          key,
          tone: 'warning',
          icon: 'none',
          title: 'No tank — can’t queue',
          message: "Nobody's queueing tank, so this five-stack can't queue. Someone is going to have to play tank.",
        };
      }
      return {
        key,
        tone: 'info',
        icon: c.role,
        title: `No ${role}`,
        message:
          c.role === 'tank'
            ? "Nobody's queueing tank — a random will be your tank."
            : `Nobody's queueing ${role} — randoms will fill it.`,
      };
    case 'thin':
      // e.g. Luvios: queues tank, but must never be treated as the tank.
      if (names.length === 1 && player(c.queuers[0]!)?.noAutoAssign.includes(c.role)) {
        return {
          key,
          tone: 'warning',
          icon: 'rotation',
          title: `${label} rotation required`,
          message: `${names[0]} is your only ${role} — and ${names[0]} is not your designated ${role}.`,
        };
      }
      return {
        key,
        tone: 'info',
        icon: c.role,
        title: names.length === 1 ? `Only one ${role}` : `${label} is locked in`,
        message:
          names.length === 1 ? `${names[0]} is your only ${role}.` : `Only ${listNames(names)} are queueing ${role}.`,
      };
    case 'crowded': {
      const only = c.onlyThisRole.map(name);
      return {
        key,
        tone: 'warning',
        icon: 'crowded',
        title: `${label} congestion`,
        message:
          `The ${role} queue is looking suspiciously crowded.` +
          (only.length > 0 ? ` ${listNames(only)} only ${only.length === 1 ? 'queues' : 'queue'} ${role}.` : ''),
      };
    }
    case 'ok':
      return null;
  }
}

export const SLOT_STATUS_LABEL: Record<SlotStatus, string | null> = {
  confirmed: null,
  flex: null,
  reluctant: 'Reluctant',
  unconfirmed: 'Unconfirmed',
  rotation: 'Take turns',
};
