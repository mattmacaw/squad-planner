import { Cross, Shield, Swords } from 'lucide-react';
import type { Role } from '../model/types';
import { ROLE_LABEL } from '../ui/playerSummary';

const ICONS = { tank: Shield, damage: Swords, support: Cross } as const;

/** Original simple role glyphs (not game assets). Labelled for screen readers. */
export function RoleIcon({ role, size = 16, className = '' }: { role: Role; size?: number; className?: string }) {
  const Icon = ICONS[role];
  return <Icon size={size} className={className} role="img" aria-label={ROLE_LABEL[role]} />;
}
