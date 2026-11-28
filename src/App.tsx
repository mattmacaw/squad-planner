import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { PanelRightClose, PanelRightOpen, Users, X } from 'lucide-react';
import { ROSTER } from './data/roster';
import { MODES } from './config/modes';
import { recommend } from './engine';
import { availabilityReducer, initialAvailability, selectedPlayers, type AvailabilityAction } from './state/availability';
import { SocialPanel } from './components/SocialPanel';

export default function App() {
  const players = ROSTER;
  const [availability, dispatch] = useReducer(
    (state: ReturnType<typeof initialAvailability>, action: AvailabilityAction) =>
      availabilityReducer(state, action, players),
    players,
    initialAvailability,
  );
  const [panelOpen, setPanelOpen] = useState(true); // desktop collapse
  const [drawerOpen, setDrawerOpen] = useState(false); // mobile drawer
  // Stable, so the drawer's focus/Escape effect doesn't re-run on every toggle.
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const selected = useMemo(() => selectedPlayers(players, availability), [players, availability]);
  // Recalculates immediately on every availability change.
  const recommendation = useMemo(() => recommend(selected), [selected]);

  const panelProps = {
    players,
    availability,
    onToggle: (id: string) => dispatch({ type: 'toggle', id }),
    onSelectAll: () => dispatch({ type: 'select-all' }),
    onClear: () => dispatch({ type: 'clear' }),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-14 items-center bg-nav px-4">
        <span className="font-display text-xl font-bold tracking-wide uppercase italic">Squad Planner</span>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="ml-auto flex items-center gap-2 border-2 border-highlight bg-active px-3 py-1 font-display font-bold uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight md:hidden"
          aria-haspopup="dialog"
        >
          <Users size={18} aria-hidden="true" />
          Players {selected.length}
        </button>
      </header>

      <div className="flex flex-1">
        <main className="flex-1 bg-gradient-to-br from-panel-2 to-nav p-6 md:p-10">
          <ResultsPreview recommendation={recommendation} selectedCount={selected.length} />
          <p className="mt-12 text-xs text-offline">
            Unofficial fan project. Not affiliated with Blizzard Entertainment.
          </p>
        </main>

        {/* Desktop: persistent right-hand panel, collapsible to a rail. */}
        {panelOpen ? (
          <aside className="hidden w-[26vw] min-w-80 max-w-md border-l border-panel-2 bg-panel md:block">
            <SocialPanel
              {...panelProps}
              headerAction={
                <IconButton label="Collapse player panel" onClick={() => setPanelOpen(false)}>
                  <PanelRightClose size={20} />
                </IconButton>
              }
            />
          </aside>
        ) : (
          <aside className="hidden flex-col items-center gap-3 border-l border-panel-2 bg-panel p-2 md:flex">
            <IconButton label="Expand player panel" onClick={() => setPanelOpen(true)}>
              <PanelRightOpen size={20} />
            </IconButton>
            <span className="font-display text-xl font-bold text-highlight" aria-label={`${selected.length} online`}>
              {selected.length}
            </span>
          </aside>
        )}
      </div>

      {drawerOpen && (
        <MobileDrawer onClose={closeDrawer}>
          <SocialPanel
            {...panelProps}
            headerAction={
              <IconButton label="Close player panel" onClick={closeDrawer}>
                <X size={20} />
              </IconButton>
            }
          />
        </MobileDrawer>
      )}
    </div>
  );
}

/** Temporary read-out proving live recalculation. Replaced by the Assemble screen in step 5. */
function ResultsPreview({
  recommendation,
  selectedCount,
}: {
  recommendation: ReturnType<typeof recommend>;
  selectedCount: number;
}) {
  const { best, noGroupPossible, combinations } = recommendation;
  const name = (id: string) => ROSTER.find((p) => p.id === id)?.name ?? id;

  return (
    <div aria-live="polite">
      <h1 className="font-display text-5xl font-bold uppercase italic">Assemble</h1>
      {selectedCount === 0 ? (
        <p className="mt-4 text-lg">Nobody's online yet. Pick who's playing from the squad panel.</p>
      ) : noGroupPossible ? (
        <p className="mt-4 text-2xl font-bold">Just have fun! :)</p>
      ) : best ? (
        <div className="mt-4 space-y-1 text-lg">
          <p>
            Recommended: <strong className="text-highlight">{MODES[best.mode].label}</strong> — {best.size} /{' '}
            {best.capacity} players, {best.satisfaction}% compatible
          </p>
          <p>{best.playerIds.map(name).join(', ')}</p>
          <p className="text-sm text-offline">{combinations.length} valid combinations</p>
        </div>
      ) : null}
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center text-text-dark/80 transition-colors duration-150 hover:text-highlight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight motion-reduce:transition-none"
    >
      {children}
    </button>
  );
}

/** Accessible mobile drawer: modal dialog, Escape closes, focus moves in and back. */
function MobileDrawer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-nav/70" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Squad players"
        className="absolute inset-y-0 right-0 w-[88vw] max-w-sm overflow-y-auto bg-panel shadow-2xl"
      >
        {children}
      </div>
    </div>
  );
}
