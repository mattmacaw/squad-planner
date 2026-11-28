import type { Player } from '../model/types';

interface Props {
  player: Player;
  /** Square size in pixels. */
  size?: number;
  className?: string;
}

/** Square avatar: custom image if supplied, otherwise initials on the player's colour. */
export function PlayerAvatar({ player, size = 64, className = '' }: Props) {
  const { avatarUrl, avatarColor, initials } = player.appearance;
  return (
    <div
      className={`relative shrink-0 overflow-hidden ${className}`}
      style={{ width: size, height: size, background: avatarColor }}
      aria-hidden="true"
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center font-display font-bold italic text-white/90"
          style={{ fontSize: size * 0.4 }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}
