import { Check } from 'lucide-react';
import type { Player } from '../model/types';
import type { Availability } from '../state/availability';
import { playableModes, preferredRoles, ROLE_LABEL } from '../ui/playerSummary';
import { AvailabilityIndicator } from './AvailabilityIndicator';
import { LockedPlayerState } from './LockedPlayerState';
import { PlayerAvatar } from './PlayerAvatar';

interface Props {
  player: Player;
  availability: Availability;
  onToggle: (id: string) => void;
}

/**
 * Compact horizontal namecard: square avatar with status dot, uppercase
 * name, modes and preferred roles, status line, selection box.
 * Click (or Enter/Space) toggles. Locked players stay focusable so the
 * reason is announced, but can't be toggled.
 */
export function PlayerNamecard({ player, availability, onToggle }: Props) {
  const locked = Boolean(player.locked);
  const selected = !locked && availability.selected;
  const status = locked ? 'locked' : availability.online ? 'online' : 'offline';
  const modes = playableModes(player);
  const roles = preferredRoles(player);

  const modeText = modes
    .map((m) => (m.note === 'preferred' ? `${m.label}★` : m.note === 'last-resort' ? `${m.label} (last resort)` : m.label))
    .join(' · ');

  return (
    <button
      type="button"
      aria-pressed={locked ? undefined : selected}
      aria-disabled={locked || undefined}
      aria-label={`${player.name}${locked ? `, locked: ${player.locked}` : selected ? ', online' : ', offline'}`}
      onClick={() => !locked && onToggle(player.id)}
      className={[
        'group relative flex w-full items-stretch text-left',
        'border-2 transition-colors duration-200 motion-reduce:transition-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight',
        locked
          ? 'cursor-not-allowed border-transparent bg-panel/70'
          : selected
            ? 'border-highlight bg-active'
            : 'border-transparent bg-panel-2 hover:border-highlight/50',
      ].join(' ')}
      style={
        player.appearance.bannerUrl && !locked
          ? {
              // Custom banner image, faded in from the left so text stays readable.
              backgroundImage: `linear-gradient(90deg, rgba(27,35,54,0.95) 35%, rgba(27,35,54,0.35)), url("${player.appearance.bannerUrl}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : !locked && !selected
            ? { backgroundImage: `linear-gradient(90deg, transparent 40%, ${player.appearance.bannerColor})` }
            : undefined
      }
    >
      <span className="relative m-1.5 shrink-0">
        <PlayerAvatar player={player} size={56} className={locked || !selected ? 'saturate-50' : ''} />
        <AvailabilityIndicator status={status} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-2 py-1.5">
        <span className={`font-display text-lg leading-none font-bold tracking-wide uppercase ${locked ? 'text-offline' : ''}`}>
          {player.name}
        </span>
        {locked ? (
          <LockedPlayerState reason={player.locked!} />
        ) : (
          <>
            <span className="truncate text-sm text-highlight">{player.status}</span>
            <span className="truncate text-xs text-text-dark/70 uppercase">
              {modeText}
              {roles.length > 0 && ` — ${roles.map((r) => ROLE_LABEL[r]).join(' / ')}`}
            </span>
          </>
        )}
      </span>

      {!locked && (
        <span
          className={`m-2 flex h-6 w-6 shrink-0 items-center justify-center self-center border-2 ${
            selected ? 'border-highlight bg-highlight text-nav' : 'border-offline'
          }`}
          aria-hidden="true"
        >
          {selected && <Check size={16} strokeWidth={3} />}
        </span>
      )}
    </button>
  );
}
