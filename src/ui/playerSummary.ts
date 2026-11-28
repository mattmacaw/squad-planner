import { MODES, MODE_ORDER } from '../config/modes';
import { ROLES, type ModeId, type Player, type Role } from '../model/types';

/** Pure display helpers — no rules logic, just reading the player data. */

export interface ModeTag {
  mode: ModeId;
  label: string;
  note: 'preferred' | 'last-resort' | null;
}

/** Modes the player has confirmed they'll play, in ranking order. */
export function playableModes(player: Player): ModeTag[] {
  return MODE_ORDER.flatMap((mode): ModeTag[] => {
    const w = player.modes[mode];
    if (w === 'never' || w === 'unknown') return [];
    const note = w === 'strongly-preferred' || w === 'preferred' ? 'preferred' : w === 'last-resort' ? 'last-resort' : null;
    return [{ mode, label: MODES[mode].label, note }];
  });
}

/** Roles the player prefers in any mode, in tank/damage/support order. */
export function preferredRoles(player: Player): Role[] {
  return ROLES.filter((role) =>
    Object.values(player.roles).some(
      (prefs) => prefs?.[role] === 'preferred' || prefs?.[role] === 'strongly-preferred',
    ),
  );
}

export const ROLE_LABEL: Record<Role, string> = {
  tank: 'Tank',
  damage: 'DPS',
  support: 'Support',
};

/** The role as it reads mid-sentence: "tank", "DPS", "support". */
export function roleWord(role: Role): string {
  return role === 'damage' ? 'DPS' : ROLE_LABEL[role].toLowerCase();
}
