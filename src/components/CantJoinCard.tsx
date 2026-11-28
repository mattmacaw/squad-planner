import { Frown } from 'lucide-react';
import type { Player } from '../model/types';
import { PlayerAvatar } from './PlayerAvatar';

interface Props {
  player: Player;
  reason: string;
}

/** A friend who can't join this mode: muted avatar, name, reason and a sad face. */
export function CantJoinCard({ player, reason }: Props) {
  return (
    <li className="flex w-full items-center gap-3 border-2 border-panel-2 bg-panel p-2 pr-4 text-text-dark sm:w-auto sm:min-w-72 sm:max-w-sm">
      <PlayerAvatar player={player} size={48} className="opacity-70 saturate-50" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-display text-lg leading-none font-bold tracking-wide uppercase">{player.name}</span>
        <span className="text-sm text-text-dark/80">{reason}</span>
      </span>
      <Frown size={30} strokeWidth={1.75} className="shrink-0 text-warning" aria-hidden="true" />
    </li>
  );
}
