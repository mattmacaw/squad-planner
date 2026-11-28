import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { MODES, MODE_ORDER } from '../config/modes';
import {
  PRIORITIES,
  queuedRoles,
  recommend,
  recommendationPercent,
  roleCoverage,
  type Combination,
  type Priority,
} from '../engine';
import type { ModeId, Player } from '../model/types';
import { ROLE_LABEL } from '../ui/playerSummary';
import { compromiseNote, coverageNote, exclusionText, type Note } from '../ui/text';
import { WarningList } from './WarningStrip';
import { PlayerAvatar } from './PlayerAvatar';

interface Props {
  online: readonly Player[];
  playersById: Record<string, Player>;
}

/**
 * Secondary view: every possible line-up, grouped by mode. Solo line-ups
 * are hidden when more than one person is online, to cut the noise.
 */
export function CombinationsScreen({ online, playersById }: Props) {
  const [priority, setPriority] = useState<Priority>('most-friends');
  const [filter, setFilter] = useState<ModeId | 'all'>('all');
  const rec = useMemo(() => recommend(online, priority), [online, priority]);

  const visible = (list: Combination[]) => (online.length > 1 ? list.filter((c) => c.size > 1) : list);
  const modes = filter === 'all' ? MODE_ORDER : [filter];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-5xl font-bold uppercase italic md:text-6xl">Combinations</h1>

      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-xs tracking-wider uppercase">
          Sort by
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className="border-2 border-panel-2 bg-panel px-2 py-1.5 text-base normal-case focus-visible:outline-2 focus-visible:outline-highlight"
          >
            {(Object.keys(PRIORITIES) as Priority[]).map((p) => (
              <option key={p} value={p}>
                {PRIORITIES[p].label}
              </option>
            ))}
          </select>
        </label>
        <div role="group" aria-label="Filter by mode" className="flex gap-1">
          {(['all', ...MODE_ORDER] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={filter === m}
              onClick={() => setFilter(m)}
              className={`border-2 px-3 py-1.5 font-display text-sm font-bold tracking-wider uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-highlight ${
                filter === m ? 'border-highlight bg-active' : 'border-panel-2 bg-panel hover:border-highlight/60'
              }`}
            >
              {m === 'all' ? 'All' : MODES[m].label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-text-dark/70">{PRIORITIES[priority].description}</p>

      {online.length === 0 ? (
        <p className="text-lg">Nobody's online yet.</p>
      ) : rec.noGroupPossible ? (
        <p className="font-display text-3xl font-bold">Just have fun! :)</p>
      ) : (
        modes.map((mode) => {
          const list = visible(rec.byMode[mode]);
          return (
            <section key={mode} aria-labelledby={`combo-${mode}`} className="flex flex-col gap-2">
              <h2 id={`combo-${mode}`} className="font-display text-2xl font-bold uppercase italic">
                {MODES[mode].label} <span className="text-highlight">{list.length}</span>
              </h2>
              {list.length === 0 ? (
                <p className="text-sm text-text-dark/70">No line-ups for this mode.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {list.map((c) => (
                    <CombinationRow key={c.key} combo={c} playersById={playersById} onlineCount={online.length} />
                  ))}
                </ul>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}

function CombinationRow({
  combo,
  playersById,
  onlineCount,
}: {
  combo: Combination;
  playersById: Record<string, Player>;
  onlineCount: number;
}) {
  const [open, setOpen] = useState(false);
  const group = combo.playerIds.map((id) => playersById[id]).filter((p): p is Player => Boolean(p));
  const percent = recommendationPercent(group, onlineCount, combo.mode, combo.assignment);
  // Role Queue: the game hands out roles, so show queues/coverage instead of
  // the engine's internal role split and its role compromises.
  const coverage = roleCoverage(group, combo.mode);
  const compromises = coverage
    ? combo.compromises.filter((c) => c.kind === 'mode-preference' || c.kind === 'last-resort')
    : combo.compromises;
  const name = (id: string) => playersById[id]?.name ?? id;
  const detailsId = `details-${combo.key.replace(/[^a-z0-9]/gi, '-')}`;

  return (
    <li className="border-2 border-panel-2 bg-panel">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setOpen(!open)}
        className="flex w-full flex-wrap items-center gap-3 p-2 text-left hover:bg-panel-2/60 focus-visible:outline-2 focus-visible:outline-highlight"
      >
        <span className="flex gap-1">
          {combo.playerIds.map((id) => {
            const p = playersById[id];
            return p ? <PlayerAvatar key={id} player={p} size={36} /> : null;
          })}
        </span>
        <span className="min-w-0 flex-1 font-display text-lg font-bold uppercase">
          {combo.playerIds.map(name).join(' · ')}
        </span>
        <span className="text-sm uppercase">
          {combo.size} / {combo.capacity}
          {combo.emptySlots > 0 && <span className="text-text-dark/70"> · {combo.emptySlots} open</span>}
        </span>
        <span className="w-14 text-right font-display text-2xl font-bold italic" title="Recommendation">
          {percent}%
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id={detailsId} className="flex flex-col gap-2 border-t border-panel-2 p-3 text-sm">
          {coverage && (
            <>
              <p>
                <strong className="uppercase">Queues: </strong>
                {group
                  .map((p) => `${p.name} (${queuedRoles(p, combo.mode).map((r) => ROLE_LABEL[r]).join('/')})`)
                  .join(', ')}
              </p>
            </>
          )}
          <WarningList
            compact
            label="Line-up notes"
            notes={[
              ...(coverage ?? []).map((c) => coverageNote(c, (id) => playersById[id], combo.size)),
              ...compromises.map((c) => compromiseNote(c, name)),
            ].filter((n): n is Note => n !== null)}
          />
          {combo.exclusions.map((e) => {
            const p = playersById[e.playerId];
            return p ? (
              <p key={e.playerId} className="text-text-dark/70">
                {exclusionText(p, combo.mode, e.reason)}
              </p>
            ) : null;
          })}
          {compromises.length === 0 && combo.exclusions.length === 0 && !coverage && <p>No compromises.</p>}
        </div>
      )}
    </li>
  );
}
