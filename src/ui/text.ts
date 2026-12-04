import { MODES, MODE_ORDER } from '../config/modes';
import type {
  Compromise,
  ExclusionReason,
  ModeExclusionReason,
  ModeSummary,
  RoleCoverage,
  SlotStatus,
} from '../engine';
import type { ModeId, Player, Role } from '../model/types';
import { ROLE_LABEL, roleWord } from './playerSummary';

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
      return player.cantJoinNote
        ? `${player.name} ${player.cantJoinNote}`
        : `${player.name} doesn't play ${modeLabel}.`;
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
export type NoteIcon = Role | 'none' | 'crowded' | 'rotation' | 'mode' | 'last-resort' | 'happy' | 'flex' | 'tie';

export interface Note {
  key: string;
  /** warning = orange, info = cyan, good = green. */
  tone: 'warning' | 'info' | 'good';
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
        message: `${who} would rather not play ${roleWord(c.role)}.`,
      };
    case 'unconfirmed-role':
      return {
        key,
        tone: 'info',
        icon: c.role,
        title: 'Unconfirmed',
        message: `${who} hasn't confirmed they'll play ${roleWord(c.role)}.`,
      };
    case 'rotation':
      return {
        key,
        tone: 'warning',
        icon: 'rotation',
        title: `${ROLE_LABEL[c.role]} rotation required`,
        message: `${who} is not your designated ${roleWord(c.role)} — take turns.`,
      };
  }
}

/** A note about one role's queue coverage, or null when there's nothing to say. */
export function coverageNote(
  c: RoleCoverage,
  player: (id: string) => Player | undefined,
  groupSize: number,
  /** Squad size for a full stack in this mode (5 for 5v5). */
  capacity: number,
): Note | null {
  const name = (id: string) => player(id)?.name ?? id;
  const label = ROLE_LABEL[c.role];
  const role = roleWord(c.role);
  const names = c.queuers.map(name);
  const key = `coverage-${c.role}`;

  switch (c.status) {
    case 'none':
      if (c.role === 'tank' && groupSize >= capacity) {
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
      // In a partial stack randoms fill the gaps, so "locked in" is just noise.
      if (groupSize < capacity) return null;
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

/**
 * Who'll tank, with keenness, for open modes without role slots (6v6).
 * Not shown for Role Queue (the coverage notes cover it) or random-hero
 * modes (roles don't apply).
 */
export function tankNote(group: readonly Player[], mode: ModeId): Note | null {
  const config = MODES[mode];
  if (config.roleQueue || config.randomHeroes || group.length === 0) return null;
  const tankWillingness = (p: Player) => p.roles[mode]?.tank ?? 'unknown';
  const keen = group.filter((p) => tankWillingness(p) === 'preferred' || tankWillingness(p) === 'strongly-preferred');
  const willing = group.filter((p) => tankWillingness(p) === 'willing');
  const reluctant = group.filter((p) => tankWillingness(p) === 'reluctant');
  const key = `tank-${mode}`;
  const names = (ps: Player[]) => listNames(ps.map((p) => p.name));

  if (keen.length + willing.length === 0) {
    if (reluctant.length === 0) {
      return { key, tone: 'warning', icon: 'tank', title: 'No tank', message: 'Someone is going to have to play tank.' };
    }
    return {
      key,
      tone: 'warning',
      icon: 'tank',
      title: 'Reluctant tank',
      message: `Only ${names(reluctant)} will tank — and would rather not.`,
    };
  }

  const parts: string[] = [];
  if (keen.length) parts.push(`${names(keen)} ${keen.length === 1 ? 'prefers' : 'prefer'} tank.`);
  if (willing.length) parts.push(`${names(willing)} will tank.`);
  if (reluctant.length) parts.push(`${names(reluctant)} will tank if needed, but would rather not.`);
  return { key, tone: 'info', icon: 'tank', title: 'Tank options', message: parts.join(' ') };
}

/** Everyone here plays every mode: worth celebrating. */
export function flexibilityNote(group: readonly Player[]): Note | null {
  if (group.length < 2) return null;
  const playsAll = group.every((p) =>
    MODE_ORDER.every((m) => p.modes[m] !== 'never' && p.modes[m] !== 'unknown' && p.modes[m] !== 'last-resort'),
  );
  if (!playsAll) return null;
  return {
    key: 'flexible',
    tone: 'good',
    icon: 'flex',
    title: 'Flexible squad',
    message: `${listNames(group.map((p) => p.name))} will play any mode. Pick whatever you like.`,
  };
}

/** Happy one-liners for players in the squad who aren't compromising. */
export function quipNotes(group: readonly Player[], mode: ModeId, compromises: readonly Compromise[]): Note[] {
  const compromising = new Set(compromises.map((c) => c.playerId));
  return group.flatMap((p): Note[] => {
    const line = p.quips?.[mode] ?? p.quips?.any;
    if (!line || compromising.has(p.id)) return [];
    return [{ key: `quip-${p.id}`, tone: 'good', icon: 'happy', title: 'Good vibes', message: `${p.name} ${line}` }];
  });
}

/** Every note for one squad in one mode, in a stable order. */
export function squadNotes(
  group: readonly Player[],
  mode: ModeId,
  coverage: readonly RoleCoverage[] | null,
  compromises: readonly Compromise[],
  options: { quips?: boolean } = {},
): Note[] {
  const byId = new Map(group.map((p) => [p.id, p]));
  const name = (id: string) => byId.get(id)?.name ?? id;
  const tank = tankNote(group, mode);
  const notes: (Note | null)[] = [
    // When the tank note speaks for tank, skip the generic tank coverage note.
    ...(coverage ?? [])
      .filter((c) => !(tank && c.role === 'tank'))
      .map((c) => coverageNote(c, (id) => byId.get(id), group.length, MODES[mode].capacity)),
    tank,
    ...compromises.map((c) => compromiseNote(c, name)),
    flexibilityNote(group),
    ...(options.quips ? quipNotes(group, mode, compromises) : []),
  ];
  return notes.filter((n): n is Note => n !== null);
}

/** Two or more modes share the top %: say so, and who sits out in each. */
export function tieNote(tied: readonly ModeSummary[], playersById: Record<string, Player>): Note {
  const labels = listNames(tied.map((m) => MODES[m.mode].label));
  const sitsOut = tied
    .filter((m) => m.excluded.length > 0)
    .map((m) => `${listNames(m.excluded.map((e) => playersById[e.playerId]?.name ?? e.playerId))} in ${MODES[m.mode].label}`);
  return {
    key: 'tie',
    tone: 'info',
    icon: 'tie',
    title: "It's a tie",
    message:
      sitsOut.length > 0
        ? `${labels} are equally good. Someone sits out either way: ${listNames(sitsOut)}. Your call!`
        : `${labels} are equally good. Pick whichever you like.`,
  };
}
