import { MODES } from '../config/modes';
import { queuedRoles, type ModeSummary } from '../engine';
import type { Player } from '../model/types';
import { PlayerPortraitTile } from './PlayerPortraitTile';
import { RoleCoverageStrip } from './RoleCoverageStrip';

interface Props {
  summary: ModeSummary;
  playersById: Record<string, Player>;
}

/**
 * Horizontal lineup for one mode: everyone who can play, then open slots.
 * Role Queue modes (5v5) show each player's queued roles and a coverage
 * strip — the game hands out roles, not the app. With too many players,
 * nobody is left out of the list: the app never picks who sits out.
 */
export function SquadLineup({ summary, playersById }: Props) {
  const roleQueue = Boolean(MODES[summary.mode].roleQueue);
  const players = summary.playerIds.map((id) => playersById[id]).filter((p): p is Player => Boolean(p));

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex gap-3 overflow-x-auto pb-2" aria-label={`${MODES[summary.mode].label} lineup`}>
        {players.map((p) => (
          <PlayerPortraitTile
            key={p.id}
            player={p}
            role={null}
            queued={roleQueue ? queuedRoles(p, summary.mode) : undefined}
          />
        ))}
        {Array.from({ length: summary.openSlots }, (_, i) => (
          <PlayerPortraitTile key={`open-${i}`} player={null} role={null} />
        ))}
      </ul>
      {summary.coverage && (
        <RoleCoverageStrip coverage={summary.coverage} playersById={playersById} />
      )}
    </div>
  );
}
