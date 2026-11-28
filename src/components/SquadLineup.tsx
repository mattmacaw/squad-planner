import { MODES } from '../config/modes';
import { queuedRoles, type ModeSummary, type SlotStatus } from '../engine';
import { ROLES, type Player, type Role } from '../model/types';
import { PlayerPortraitTile } from './PlayerPortraitTile';
import { RoleCoverageStrip } from './RoleCoverageStrip';

interface Props {
  summary: ModeSummary;
  playersById: Record<string, Player>;
}

interface Slot {
  key: string;
  role: Role | null;
  playerId: string | null;
  status?: SlotStatus;
}

/**
 * Full-width lineup: one equal column per slot, whatever the mode.
 * Role Queue modes show fixed role slots (5v5: T D D S S; 6v6: T T D D S S)
 * with players placed by best fit. If nobody can be placed fairly (too
 * many players, or the queues can't make a valid split), the slots stay
 * empty and everyone is listed below — the app never picks who sits out.
 */
export function SquadLineup({ summary, playersById }: Props) {
  const { mode, capacity, playerIds } = summary;
  const queue = MODES[mode].roleQueue;
  const best = summary.assignments?.[0];
  const queuedFor = (p: Player) => (queue ? queuedRoles(p, mode) : undefined);

  const slots: Slot[] = [];
  if (queue) {
    for (const role of ROLES) {
      const placed = best ? best.slots.filter((s) => s.role === role) : [];
      for (let i = 0; i < queue[role]; i++) {
        const s = placed[i];
        slots.push({ key: `${role}-${i}`, role, playerId: s?.playerId ?? null, status: s?.status });
      }
    }
  } else {
    for (let i = 0; i < capacity; i++) {
      slots.push({ key: `slot-${i}`, role: null, playerId: playerIds[i] ?? null });
    }
  }

  const unplaced = queue && !best ? playerIds : [];
  const player = (id: string | null) => (id ? (playersById[id] ?? null) : null);

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto pb-1">
        <ul
          className="grid min-w-full gap-2 sm:gap-3"
          style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(5.5rem, 1fr))` }}
          aria-label={`${MODES[mode].label} lineup`}
        >
          {slots.map((s) => {
            const p = player(s.playerId);
            return (
              <PlayerPortraitTile
                key={s.key}
                player={p}
                role={s.role}
                status={s.status}
                queued={p ? queuedFor(p) : undefined}
              />
            );
          })}
        </ul>
      </div>

      {unplaced.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="font-display text-lg font-bold tracking-wide text-text-light/80 uppercase">
            {unplaced.length > capacity ? 'Everyone who can play' : 'Not placed yet'}
          </h3>
          <ul
            className="grid gap-2 sm:gap-3"
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(6.5rem, 1fr))` }}
            aria-label="Players not placed in a slot"
          >
            {unplaced.map((id) => {
              const p = player(id);
              return p ? <PlayerPortraitTile key={id} player={p} role={null} queued={queuedFor(p)} /> : null;
            })}
          </ul>
        </div>
      )}

      {summary.coverage && playerIds.length > 0 && (
        <RoleCoverageStrip coverage={summary.coverage} playersById={playersById} />
      )}
    </div>
  );
}
