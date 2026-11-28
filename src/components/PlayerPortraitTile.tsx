import type { SlotStatus } from '../engine';
import type { Player, Role } from '../model/types';
import { ROLE_LABEL } from '../ui/playerSummary';
import { SLOT_STATUS_LABEL } from '../ui/text';
import { PlayerAvatar } from './PlayerAvatar';
import { RoleIcon } from './RoleIcon';

interface Props {
  /** null = an open slot for a random player. */
  player: Player | null;
  role: Role | null;
  status?: SlotStatus;
  /** Roles this player queues for (Role Queue modes). */
  queued?: Role[];
}

/**
 * Portrait tile in a lineup. Anything not settled (unconfirmed, reluctant,
 * take-turns) gets a dashed orange border so it never looks final.
 */
export function PlayerPortraitTile({ player, role, status = 'confirmed', queued }: Props) {
  const unsettled = status === 'unconfirmed' || status === 'reluctant' || status === 'rotation';
  const badge = SLOT_STATUS_LABEL[status];

  return (
    <li
      className={[
        'flex w-36 shrink-0 flex-col items-center gap-2 border-2 p-3',
        player ? 'bg-panel' : 'border-dashed border-offline/60 bg-panel/40',
        player && (unsettled ? 'border-dashed border-warning' : 'border-panel-2'),
      ].join(' ')}
    >
      {role && (
        <span className="font-display text-sm font-bold tracking-wider text-highlight uppercase">{ROLE_LABEL[role]}</span>
      )}
      {player ? (
        <>
          <PlayerAvatar player={player} size={88} />
          <span className="font-display text-lg leading-none font-bold uppercase">{player.name}</span>
          {queued && (
            <span className="flex gap-1.5 text-highlight" aria-label={`Queues ${queued.map((r) => ROLE_LABEL[r]).join(', ')}`}>
              {queued.map((r) => (
                <RoleIcon key={r} role={r} size={18} />
              ))}
            </span>
          )}
          {badge && (
            <span className="bg-warning/20 px-1.5 text-xs font-bold tracking-wide text-warning uppercase">{badge}</span>
          )}
        </>
      ) : (
        <>
          <span className="flex h-[88px] w-[88px] items-center justify-center border-2 border-dashed border-offline/60 text-3xl text-offline">
            ?
          </span>
          <span className="font-display text-lg leading-none font-bold text-offline uppercase">Open slot</span>
        </>
      )}
    </li>
  );
}
