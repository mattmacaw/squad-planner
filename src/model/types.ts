/**
 * Core domain types. Pure data — no React, no rules logic.
 */

export type ModeId = '5v5' | '6v6' | 'mystery';

export type Role = 'tank' | 'damage' | 'support';

export const ROLES: readonly Role[] = ['tank', 'damage', 'support'];

/**
 * How a player feels about a game mode.
 * - `never` is a hard restriction.
 * - `last-resort` is a conditional gate (only when no other mode works for them).
 * - `unknown` is neither willingness nor refusal; it must be shown as unconfirmed.
 */
export type ModeWillingness =
  | 'strongly-preferred'
  | 'preferred'
  | 'yes'
  | 'last-resort'
  | 'never'
  | 'unknown';

/**
 * How a player feels about a role within a given mode.
 * - `never` is a hard restriction.
 * - `reluctant` is a soft preference against ("rarely", "prefers not to").
 * - `unknown` must be shown as unconfirmed, never as settled.
 */
export type RoleWillingness =
  | 'strongly-preferred'
  | 'preferred'
  | 'willing'
  | 'reluctant'
  | 'never'
  | 'unknown';

export type RolePreferences = Record<Role, RoleWillingness>;

export interface PlayerAppearance {
  /** Shown on the avatar placeholder until a custom image is supplied. */
  initials: string;
  /** Original placeholder colours (not taken from the game). */
  avatarColor: string;
  bannerColor: string;
  /** Optional custom images (URLs or bundled asset paths). */
  avatarUrl?: string;
  bannerUrl?: string;
}

export interface Player {
  id: string;
  name: string;
  /** Short humorous status line shown on the namecard. */
  status: string;
  modes: Record<ModeId, ModeWillingness>;
  /**
   * Role willingness per mode. A mode missing here means the player's roles
   * in that mode are entirely unknown.
   */
  roles: Partial<Record<ModeId, RolePreferences>>;
  /**
   * Roles the player can play but must never be auto-assigned to
   * (e.g. Luvios and tank). The app suggests rotation instead.
   */
  noAutoAssign: Role[];
  /** When set, the player can't be selected; the string is shown as the reason. */
  locked?: string;
  /**
   * Optional reason shown on their "Can't join" card instead of "doesn't
   * play <mode>", completing "<Name> …" (e.g. a temporary "is only playing
   * 5v5 this weekend.").
   */
  cantJoinNote?: string;
  /** Plain-English summary from the spec, shown on the profile. */
  notes: string;
  /**
   * Optional happy one-liners (completing "<Name> …") shown when the player
   * is in a squad and making no compromises. A mode-specific line wins over
   * `any`.
   */
  quips?: Partial<Record<ModeId | 'any', string>>;
  appearance: PlayerAppearance;
}

export interface ModeConfig {
  id: ModeId;
  label: string;
  capacity: number;
  /**
   * Fixed role composition, if this queue enforces one.
   * Only 5v5 Role Queue does by default (spec section 7).
   */
  roleQueue?: Record<Role, number>;
  /** Lower = preferred when everything else ties. */
  rank: number;
  /**
   * Squads in this mode always rank below every other mode, whatever the
   * ranking priority (Mystery Heroes — user decision).
   */
  alwaysLast?: boolean;
  /** Heroes are assigned at random, so role preferences don't apply. */
  randomHeroes?: boolean;
}
