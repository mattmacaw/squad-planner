import type { RoleCoverage } from '../engine';
import type { Player } from '../model/types';
import { ROLE_LABEL } from '../ui/playerSummary';
import { RoleIcon } from './RoleIcon';

interface Props {
  coverage: RoleCoverage[];
  playersById: Record<string, Player>;
}

const STATUS_STYLE = {
  none: 'border-warning text-warning',
  thin: 'border-warning/70',
  ok: 'border-highlight/60',
  crowded: 'border-warning/70',
} as const;

/** Role Queue check: who queues each role against the slots available. */
export function RoleCoverageStrip({ coverage, playersById }: Props) {
  return (
    <ul className="grid gap-2 sm:grid-cols-3" aria-label="Role queue coverage">
      {coverage.map((c) => (
        <li
          key={c.role}
          className={`flex flex-col gap-1 border-l-4 bg-panel px-3 py-2 text-text-dark ${STATUS_STYLE[c.status]}`}
        >
          <span className="flex items-center gap-2 font-display text-lg font-bold tracking-wide uppercase">
            <RoleIcon role={c.role} size={18} />
            {ROLE_LABEL[c.role]}
            <span className="ml-auto text-sm text-text-dark/70">
              {c.queuers.length} queueing · {c.slots} {c.slots === 1 ? 'slot' : 'slots'}
            </span>
          </span>
          <span className="text-sm text-text-dark">
            {c.queuers.length > 0 ? c.queuers.map((id) => playersById[id]?.name ?? id).join(', ') : 'Nobody'}
          </span>
        </li>
      ))}
    </ul>
  );
}
