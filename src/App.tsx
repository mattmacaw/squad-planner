import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { PanelRightClose, PanelRightOpen, Users, X } from 'lucide-react';
import { ROSTER } from './data/roster';
import { assemble } from './engine';
import { availabilityReducer, initialAvailability, selectedPlayers, type AvailabilityAction } from './state/availability';
import { SocialPanel } from './components/SocialPanel';
import { AssembleScreen } from './components/AssembleScreen';
import { CombinationsScreen } from './components/CombinationsScreen';

type Screen = 'assemble' | 'combinations';
const SCREENS: { id: Screen; label: string }[] = [
  { id: 'assemble', label: 'Assemble' },
  { id: 'combinations', label: 'Combinations' },
];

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

  const [screen, setScreen] = useState<Screen>('assemble');
  const playersById = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p])), [players]);
  const selected = useMemo(() => selectedPlayers(players, availability), [players, availability]);
  // Recalculates immediately on every availability change.
  const assembled = useMemo(() => assemble(selected), [selected]);

  const panelProps = {
    players,
    availability,
    onToggle: (id: string) => dispatch({ type: 'toggle', id }),
    onSelectAll: () => dispatch({ type: 'select-all' }),
    onClear: () => dispatch({ type: 'clear' }),
  };

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 items-center bg-nav px-4">
        <span className="hidden font-display text-xl font-bold tracking-wide uppercase italic sm:block">
          Squad Planner
        </span>
        {/* Temporary tabs; the full angular navigation comes in the styling pass. */}
        <nav aria-label="Main" className="flex h-full sm:ml-8">
          {SCREENS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={screen === s.id ? 'page' : undefined}
              onClick={() => setScreen(s.id)}
              className={`h-full px-4 font-display text-lg font-bold tracking-wide uppercase focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-highlight ${
                screen === s.id ? 'bg-active text-text-dark' : 'text-text-dark/70 hover:text-text-dark'
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>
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

      <div className="flex min-h-0 flex-1">
        {/* Content scrolls; the disclaimer footer stays fixed at the bottom-left. */}
        <div className="flex min-w-0 flex-1 flex-col bg-gradient-to-br from-panel-2 to-nav">
          <main className="flex-1 overflow-y-auto p-6 md:p-10">
            {screen === 'assemble' ? (
              <AssembleScreen result={assembled} playersById={playersById} />
            ) : (
              <CombinationsScreen online={selected} playersById={playersById} />
            )}
          </main>
          <footer className="shrink-0 px-4 py-2 text-xs text-offline md:px-10">
            Unofficial fan project. Not affiliated with Blizzard Entertainment. Don't sue me Blizzard.
          </footer>
        </div>

        {/* Desktop: persistent right-hand panel, collapsible to a rail. */}
        {panelOpen ? (
          <aside className="hidden w-[26vw] min-w-80 max-w-md overflow-y-auto border-l border-panel-2 bg-panel md:block">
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
