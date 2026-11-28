import { ArrowLeftRight, CircleOff, Hourglass, Scale, Smile, Sparkles, Star, UsersRound } from 'lucide-react';
import type { Note } from '../ui/text';
import { RoleIcon } from './RoleIcon';

/** Compact dark notification strip: icon block, uppercase heading, message. */
const TONE = {
  warning: { border: 'border-warning', icon: 'bg-warning/15 text-warning', title: 'text-warning' },
  info: { border: 'border-highlight', icon: 'bg-highlight/10 text-highlight', title: 'text-highlight' },
  good: { border: 'border-online', icon: 'bg-online/15 text-online', title: 'text-online' },
} as const;

const TONE_ORDER = { warning: 0, info: 1, good: 2 } as const;

export function WarningStrip({ note, compact = false }: { note: Note; compact?: boolean }) {
  const tone = TONE[note.tone];
  const iconSize = compact ? 16 : 20;

  return (
    <li
      className={[
        'flex items-stretch overflow-hidden border-l-4 bg-panel text-text-dark',
        '[clip-path:polygon(0_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%)]',
        tone.border,
      ].join(' ')}
    >
      <span
        className={`flex shrink-0 items-center justify-center ${compact ? 'w-9' : 'w-12'} ${tone.icon}`}
        aria-hidden="true"
      >
        <NoteGlyph icon={note.icon} size={iconSize} />
      </span>
      <span className={`flex min-w-0 flex-col justify-center ${compact ? 'px-2 py-1.5' : 'px-3 py-2'}`}>
        <span
          className={`font-display leading-tight font-bold tracking-wider uppercase ${compact ? 'text-sm' : 'text-base'} ${tone.title}`}
        >
          {note.title}
        </span>
        <span className={`${compact ? 'text-xs' : 'text-sm'} text-text-dark/90`}>{note.message}</span>
      </span>
    </li>
  );
}

function NoteGlyph({ icon, size }: { icon: Note['icon']; size: number }) {
  switch (icon) {
    case 'tank':
    case 'damage':
    case 'support':
      return <RoleIcon role={icon} size={size} />;
    case 'none':
      return <CircleOff size={size} />;
    case 'crowded':
      return <UsersRound size={size} />;
    case 'rotation':
      return <ArrowLeftRight size={size} />;
    case 'mode':
      return <Star size={size} />;
    case 'last-resort':
      return <Hourglass size={size} />;
    case 'happy':
      return <Smile size={size} />;
    case 'flex':
      return <Sparkles size={size} />;
    case 'tie':
      return <Scale size={size} />;
  }
}

/** A list of strips; warnings first, then info, then good news. */
export function WarningList({ notes, compact = false, label }: { notes: Note[]; compact?: boolean; label: string }) {
  if (notes.length === 0) return null;
  const sorted = [...notes].sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);
  return (
    <ul className={`grid gap-2 ${compact ? '' : 'lg:grid-cols-2'}`} aria-label={label}>
      {sorted.map((n) => (
        <WarningStrip key={n.key} note={n} compact={compact} />
      ))}
    </ul>
  );
}
