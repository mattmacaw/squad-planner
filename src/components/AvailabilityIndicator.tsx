export type AvailabilityStatus = 'online' | 'offline' | 'locked';

const COLOURS: Record<AvailabilityStatus, string> = {
  online: 'bg-online',
  offline: 'bg-offline',
  locked: 'bg-warning',
};

/** Round status dot that overlaps the avatar's bottom-right corner. */
export function AvailabilityIndicator({ status }: { status: AvailabilityStatus }) {
  return (
    <span
      className={`absolute -right-1 -bottom-1 h-4 w-4 rounded-full border-2 border-panel ${COLOURS[status]}`}
      aria-hidden="true"
    />
  );
}
