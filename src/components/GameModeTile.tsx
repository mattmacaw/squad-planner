import { Dices, Shield, Users } from 'lucide-react';
import { MODES } from '../config/modes';
import type { ModeSummary } from '../engine';
import type { ModeId } from '../model/types';

const ICONS: Record<ModeId, typeof Users> = {
  '5v5': Shield,
  '6v6': Users,
  mystery: Dices,
};

interface Props {
  summary: ModeSummary;
  recommended: boolean;
  /** Shares the top % with another mode: shows TIE instead of RECOMMENDED. */
  tied?: boolean;
  selected: boolean;
  onSelect: (mode: ModeId) => void;
}

/**
 * One prominent mode tile: icon, name, players / capacity, % recommendation
 * and state. Unplayable modes stay visible but muted, with a reason.
 */
export function GameModeTile({ summary, recommended, tied = false, selected, onSelect }: Props) {
  const { mode, playerIds, capacity, tooMany, percent, viable, rolesWork } = summary;
  const Icon = ICONS[mode];
  const count = playerIds.length;

  let state: string;
  const missingRole = summary.coverage?.find((c) => c.status === 'none');
  if (!viable) state = 'Nobody online plays this';
  else if (!rolesWork)
    state = missingRole ? `Someone has to queue ${missingRole.role}` : 'Someone has to switch roles';
  else if (tooMany > 0) state = `Too many players — ${count} can play, ${capacity} slots`;
  else if (count < capacity) state = `${capacity - count} open ${capacity - count === 1 ? 'slot' : 'slots'} for randoms`;
  else state = 'Full squad';

  return (
    <button
      type="button"
      onClick={() => onSelect(mode)}
      aria-pressed={selected}
      className={[
        'group relative flex min-w-56 flex-1 flex-col gap-2 border-2 p-4 text-left',
        '[clip-path:polygon(0_0,100%_0,100%_calc(100%-14px),calc(100%-14px)_100%,0_100%)]',
        'transition-colors duration-200 motion-reduce:transition-none',
        // The clipped corner hides outlines, so focus shows as a white border.
        'focus-visible:outline-none focus-visible:border-white',
        selected
          ? 'border-highlight bg-gradient-to-br from-active to-[#004a85] text-text-dark'
          : viable
            ? 'border-panel-2 bg-panel text-text-dark hover:border-highlight/60'
            : 'border-panel-2 bg-panel/85 text-text-dark/60 saturate-0 hover:border-offline',
      ].join(' ')}
    >
      <span className="flex items-center gap-2">
        <Icon size={26} aria-hidden="true" className={viable ? 'text-highlight' : ''} />
        <span className="font-display text-3xl leading-none font-bold uppercase italic">{MODES[mode].label}</span>
        {tied ? (
          <span className="ml-auto border-2 border-highlight px-2 font-display text-sm font-bold tracking-wider text-highlight uppercase">
            Tie
          </span>
        ) : (
          recommended && (
            <span className="ml-auto bg-highlight px-2 py-0.5 font-display text-sm font-bold tracking-wider text-nav uppercase">
              Recommended
            </span>
          )
        )}
      </span>

      <span className="flex items-end justify-between gap-4">
        <span className="font-display text-xl font-bold uppercase">
          {Math.min(count, capacity)} / {capacity} <span className="text-base text-text-dark/70">players</span>
        </span>
        <span className="text-right">
          <span className="block font-display text-4xl leading-none font-bold italic">{percent}%</span>
          <span className="text-xs tracking-wider text-text-dark/70 uppercase">recommendation</span>
        </span>
      </span>

      <span
        className={`text-sm font-semibold uppercase ${tooMany > 0 || !rolesWork ? 'text-warning' : viable ? 'text-highlight' : ''}`}
      >
        {state}
      </span>
    </button>
  );
}
