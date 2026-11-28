import type { SlotStatus } from '../engine';
import type { Player, Role } from '../model/types';
import { ROLE_LABEL } from '../ui/playerSummary';
import { SLOT_STATUS_LABEL } from '../ui/text';
import { PlayerAvatar } from './PlayerAvatar';
import { RoleIcon } from './RoleIcon';

interface Props {
  /** null = an open slot for a random player. */
  player: Player | null;
  /** The slot's role, or null for unlabelled slots (Mystery Heroes, unplaced). */
  role: Role | null;
  status?: SlotStatus;
  /** Roles this player queues for; 2+ gets a FLEX tag. */
  queued?: Role[];
}

/**
 * One lineup slot, filling its grid column. Placement is a best fit, not an
 * instruction: anything not settled (unconfirmed, reluctant, take turns)
 * gets a dashed orange border so it never looks final.
 */
export function PlayerPortraitTile({ player, role, status = 'confirmed', queued }: Props) {
  const unsettled = status === 'unconfirmed' || status === 'reluctant' || status === 'rotation';
  const badge = SLOT_STATUS_LABEL[status];
  const flex = (queued?.length ?? 0) > 1;

  return (
    <li
      className={[
        'flex min-w-0 flex-col items-center gap-2 border-2 p-2 text-text-dark sm:p-3',
        player ? 'bg-panel' : 'border-dashed border-panel/50 bg-panel/70',
        player && (unsettled ? 'border-dashed border-warning' : 'border-panel-2'),
      ].join(' ')}
    >
      {role && (
        <span className="flex items-center gap-1 font-display text-sm font-bold tracking-wider text-highlight uppercase">
          <RoleIcon role={role} size={14} />
          {ROLE_LABEL[role]}
        </span>
      )}

      {player ? (
        <>
          <span className="relative w-full">
            <PlayerAvatar player={player} size="fill" />
            {flex && (
              <span className="absolute top-1 right-1 bg-nav/85 px-1.5 font-display text-xs font-bold tracking-wider text-highlight uppercase">
                Flex
              </span>
            )}
          </span>
          <span className="max-w-full truncate font-display text-lg leading-none font-bold uppercase">{player.name}</span>
          {queued && (
            <span
              className="flex gap-1.5 text-text-dark/70"
              aria-label={`Queues ${queued.map((r) => ROLE_LABEL[r]).join(', ')}`}
            >
              {queued.map((r) => (
                <RoleIcon key={r} role={r} size={16} className={r === role ? 'text-highlight' : ''} />
              ))}
            </span>
          )}
          {badge && (
            <span className="bg-warning/20 px-1.5 text-xs font-bold tracking-wide text-warning uppercase">{badge}</span>
          )}
        </>
      ) : (
        <>
          <span className="flex aspect-square w-full items-center justify-center border-2 border-dashed border-offline/60 text-3xl text-offline">
            ?
          </span>
          <span className="font-display text-base leading-none font-bold text-offline uppercase sm:text-lg">Open slot</span>
        </>
      )}
    </li>
  );
}
