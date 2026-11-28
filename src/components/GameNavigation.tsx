import type { ReactNode } from 'react';
import { Settings as SettingsIcon, Users } from 'lucide-react';

export type Screen = 'assemble' | 'combinations' | 'settings';

interface Props {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
}

/**
 * Angular top navigation. Side tabs are parallelograms; BUILD TEAM is the
 * big centre tab that hangs below the bar with a blue gradient and cyan
 * edge, inspired by the PLAY button (spec 11.5). Original geometry only —
 * no game logos or assets.
 */
export function GameNavigation({ screen, onNavigate }: Props) {
  return (
    // Centred group: Combinations | BUILD TEAM | Settings. The side tabs sit
    // against the big centre tab (which is 18rem wide).
    <nav aria-label="Main" className="relative h-full flex-1">
      <div className="absolute inset-y-0 right-[calc(50%+9.25rem)] flex items-stretch">
        <SideTab
          label="Combinations"
          icon={<Users size={16} />}
          active={screen === 'combinations'}
          onClick={() => onNavigate('combinations')}
        />
      </div>

      <AssembleTab active={screen === 'assemble'} onClick={() => onNavigate('assemble')} />

      <div className="absolute inset-y-0 left-[calc(50%+9.25rem)] flex items-stretch">
        <SideTab
          label="Settings"
          icon={<SettingsIcon size={16} />}
          active={screen === 'settings'}
          onClick={() => onNavigate('settings')}
        />
      </div>
    </nav>
  );
}

function SideTab({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={[
        'group relative flex items-center gap-2 px-6 font-display text-lg font-bold tracking-wider uppercase italic',
        '[clip-path:polygon(14px_0,100%_0,calc(100%-14px)_100%,0_100%)]',
        'transition-colors duration-200 motion-reduce:transition-none',
        // clip-path hides outlines, so focus is a strong cyan fill instead.
        'focus-visible:outline-none focus-visible:bg-highlight/35 focus-visible:text-white',
        active
          ? 'bg-gradient-to-b from-[#0a86e6] to-active text-text-dark'
          : 'text-text-dark/65 hover:bg-panel-2 hover:text-text-dark',
      ].join(' ')}
    >
      <span aria-hidden="true" className={active ? 'text-highlight' : 'text-text-dark/50 group-hover:text-highlight'}>
        {icon}
      </span>
      {label}
      {/* Selected underline in cyan. */}
      {active && <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-0.5 bg-highlight" />}
    </button>
  );
}

/** The big centre tab. Outer shape is the cyan border; inner shape the fill. */
function AssembleTab({ active, onClick }: { active: boolean; onClick: () => void }) {
  const shape = '[clip-path:polygon(0_0,100%_0,calc(100%-30px)_100%,30px_100%)]';
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={[
        'group absolute top-0 left-1/2 h-[68px] w-72 -translate-x-1/2 p-[2px]',
        shape,
        'transition-[filter,background-color] duration-200 motion-reduce:transition-none',
        // clip-path hides outlines, so focus turns the edge white instead.
        'focus-visible:outline-none focus-visible:bg-white',
        active ? 'bg-highlight drop-shadow-[0_0_10px_rgba(0,229,255,0.45)]' : 'bg-highlight/60 hover:bg-highlight',
      ].join(' ')}
    >
      <span
        className={[
          'flex h-full w-full items-center justify-center',
          shape,
          'font-display text-4xl font-bold tracking-wide text-white uppercase italic',
          'transition-[filter] duration-200 motion-reduce:transition-none',
          active
            ? 'bg-gradient-to-b from-[#1a9bff] via-[#0a7ad6] to-active'
            : 'bg-gradient-to-b from-[#0d5fa3] to-[#0b3f6e] group-hover:brightness-125',
        ].join(' ')}
      >
        Build Team
      </span>
    </button>
  );
}
