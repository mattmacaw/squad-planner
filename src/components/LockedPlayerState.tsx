import { Lock } from 'lucide-react';

/** The "can't be selected" line on a locked namecard (Ray: "Doomfist exists."). */
export function LockedPlayerState({ reason }: { reason: string }) {
  return (
    <span className="flex items-center gap-1 text-sm font-semibold text-warning">
      <Lock size={14} aria-hidden="true" />
      {reason}
    </span>
  );
}
