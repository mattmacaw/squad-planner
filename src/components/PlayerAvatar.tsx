import type { Player } from '../model/types';

interface Props {
  player: Player;
  /** Square size in pixels, or 'fill' to take the container's full width. */
  size?: number | 'fill';
  className?: string;
}

/** Square avatar: custom image if supplied, otherwise initials on the player's colour. */
export function PlayerAvatar({ player, size = 64, className = '' }: Props) {
  const { avatarUrl, avatarColor, initials } = player.appearance;
  const fill = size === 'fill';
  return (
    <div
      className={`relative shrink-0 overflow-hidden ${fill ? 'aspect-square w-full [container-type:inline-size]' : ''} ${className}`}
      style={fill ? { background: avatarColor } : { width: size, height: size, background: avatarColor }}
      aria-hidden="true"
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center font-display font-bold italic text-white/90"
          style={{ fontSize: fill ? '40cqw' : (size as number) * 0.4 }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}
