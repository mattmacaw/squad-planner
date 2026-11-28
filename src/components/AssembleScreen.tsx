import { useState } from 'react';
import { MODES } from '../config/modes';
import type { AssembleResult } from '../engine';
import type { ModeId, Player } from '../model/types';
import { exclusionText, squadNotes, tieNote } from '../ui/text';
import { WarningList, WarningStrip } from './WarningStrip';
import { CantJoinCard } from './CantJoinCard';
import { GameModeTile } from './GameModeTile';
import { SquadLineup } from './SquadLineup';

interface Props {
  result: AssembleResult;
  playersById: Record<string, Player>;
}

export function AssembleScreen({ result, playersById }: Props) {
  // null = follow the recommendation as availability changes.
  const [picked, setPicked] = useState<ModeId | null>(null);
  const { onlineCount, modes, recommended, tiedModes, noGroupPossible } = result;
  const tie = tiedModes.length > 0 ? tieNote(modes.filter((m) => tiedModes.includes(m.mode)), playersById) : null;
  // Nobody online yet: show an empty 5v5 lineup as the starting point.
  const activeMode = picked ?? recommended ?? (onlineCount === 0 ? '5v5' : null);
  const active = modes.find((m) => m.mode === activeMode);
  const group = active ? active.playerIds.map((id) => playersById[id]).filter((p): p is Player => Boolean(p)) : [];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-5xl font-bold uppercase italic md:text-6xl">Build Team</h1>

      <div aria-live="polite" className="text-lg">
        {onlineCount === 0 ? (
          <p>Nobody's online yet. Pick who's playing from the squad panel.</p>
        ) : noGroupPossible ? (
          <p className="font-display text-3xl font-bold">Just have fun! :)</p>
        ) : null}
      </div>

      {tie && !noGroupPossible && (
        <ul aria-label="Recommendation">
          <WarningStrip note={tie} />
        </ul>
      )}

      <div className="flex gap-3 overflow-x-auto pb-2 md:flex-wrap md:overflow-visible" role="group" aria-label="Game modes">
        {modes.map((m) => (
          <GameModeTile
            key={m.mode}
            summary={m}
            recommended={m.mode === recommended}
            tied={tiedModes.includes(m.mode)}
            selected={m.mode === activeMode}
            onSelect={(mode) => setPicked(mode === recommended ? null : mode)}
          />
        ))}
      </div>

      {/* Who can't join the selected mode — right under the tiles. */}
      {active && onlineCount > 0 && !noGroupPossible && active.excluded.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-xl font-bold tracking-wide text-text-light/80 uppercase">
            Can't join {MODES[active.mode].label}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {active.excluded.map((e) => {
              const p = playersById[e.playerId];
              return p ? (
                <CantJoinCard key={e.playerId} player={p} reason={exclusionText(p, active.mode, e.reason)} />
              ) : null;
            })}
          </ul>
        </div>
      )}

      {active && !noGroupPossible && (
        <section aria-labelledby="lineup-heading" className="flex flex-col gap-4">
          <h2 id="lineup-heading" className="font-display text-3xl font-bold uppercase italic">
            {MODES[active.mode].label} squad
          </h2>

          {active.tooMany > 0 && (
            <p className="border-l-4 border-warning bg-panel px-4 py-2 text-text-dark">
              <strong className="font-display tracking-wide text-warning uppercase">Too many players</strong> —{' '}
              {active.playerIds.length} can play and there are only {active.capacity} slots. Someone sits out, or try
              another mode.
            </p>
          )}

          {/* Empty slots even when nobody's in this mode yet. */}
          <SquadLineup summary={active} playersById={playersById} />

          {group.length > 0 && (
            <WarningList
              label="Squad notes"
              notes={squadNotes(group, active.mode, active.coverage, active.compromises, { quips: true })}
            />
          )}
        </section>
      )}
    </div>
  );
}
