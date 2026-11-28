import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Users } from 'lucide-react';
import type { Player } from '../model/types';
import type { AvailabilityState } from '../state/availability';
import { PlayerNamecard } from './PlayerNamecard';

interface Props {
  players: readonly Player[];
  availability: AvailabilityState;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
  /** Optional control rendered in the header (collapse / close button). */
  headerAction?: ReactNode;
}

const OFF = { online: false, selected: false };

/** The friends list: header with online count, select-all / clear, namecards. */
export function SocialPanel({ players, availability, onToggle, onSelectAll, onClear, headerAction }: Props) {
  const selectable = players.filter((p) => !p.locked);
  const onlineCount = selectable.filter((p) => availability[p.id]?.selected).length;

  return (
    <section aria-labelledby="squad-heading" className="flex h-full flex-col gap-3 p-4">
      <header className="flex items-center gap-2">
        <Users size={22} aria-hidden="true" className="text-text-dark" />
        <h2 id="squad-heading" className="font-display text-2xl font-bold tracking-wide uppercase">
          Squad
        </h2>
        <span className="font-display text-2xl font-bold text-highlight" aria-live="polite">
          <span className="sr-only">Online: </span>
          {onlineCount}
          <span className="text-offline"> / {selectable.length}</span>
        </span>
        <span className="ml-auto">{headerAction}</span>
      </header>

      <div className="flex gap-2">
        <PanelButton onClick={onSelectAll} disabled={onlineCount === selectable.length}>
          Select all
        </PanelButton>
        <PanelButton onClick={onClear} disabled={onlineCount === 0}>
          Clear
        </PanelButton>
      </div>

      <ul className="-mx-1 flex flex-col gap-2 overflow-y-auto px-1 pb-1">
        {players.map((p) => (
          <li key={p.id}>
            <PlayerNamecard player={p} availability={availability[p.id] ?? OFF} onToggle={onToggle} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PanelButton({ children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="flex-1 border-2 border-panel-2 bg-panel-2 px-3 py-1.5 font-display text-sm font-bold tracking-wider uppercase transition-colors duration-150 hover:border-highlight/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-panel-2 motion-reduce:transition-none"
      {...rest}
    >
      {children}
    </button>
  );
}
