import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { MODES, MODE_ORDER } from '../config/modes';
import { ROLES, type ModeId, type ModeWillingness, type Player, type Role, type RoleWillingness } from '../model/types';
import { UNKNOWN_ROLES, initialsFor, newPlayer } from '../state/roster';
import { ROLE_LABEL } from '../ui/playerSummary';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerNamecard } from './PlayerNamecard';

interface Props {
  players: readonly Player[];
  onAdd: (player: Player) => void;
  onUpdate: (id: string, patch: (p: Player) => Player) => void;
  onRemove: (id: string) => void;
  onReset: () => void;
}

const MODE_OPTIONS: { value: ModeWillingness; label: string }[] = [
  { value: 'strongly-preferred', label: 'Strongly preferred' },
  { value: 'preferred', label: 'Preferred' },
  { value: 'yes', label: 'Plays it' },
  { value: 'last-resort', label: 'Last resort only' },
  { value: 'never', label: "Doesn't play" },
  { value: 'unknown', label: 'Unknown' },
];

const ROLE_OPTIONS: { value: RoleWillingness; label: string }[] = [
  { value: 'strongly-preferred', label: 'Strongly preferred' },
  { value: 'preferred', label: 'Preferred' },
  { value: 'willing', label: 'Willing' },
  { value: 'reluctant', label: 'If needed' },
  { value: 'never', label: 'Never' },
  { value: 'unknown', label: 'Unknown' },
];

/**
 * Player management: add, remove, rename and edit everyone. Session only —
 * a refresh restores the built-in roster.
 */
export function SettingsScreen({ players, onAdd, onUpdate, onRemove, onReset }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(players[0]?.id ?? null);
  const [newName, setNewName] = useState('');
  const selected = players.find((p) => p.id === selectedId) ?? players[0] ?? null;

  const add = () => {
    const name = newName.trim();
    if (!name) return;
    const p = newPlayer(name, players);
    onAdd(p);
    setSelectedId(p.id);
    setNewName('');
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-5xl font-bold uppercase italic md:text-6xl">Settings</h1>
      <p className="max-w-3xl border-l-4 border-active bg-panel px-4 py-2 text-sm text-text-dark">
        Edits here last until you refresh the page — nothing is saved. To change someone for good, update{' '}
        <code className="text-highlight">src/data/roster.ts</code> and redeploy.
      </p>

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        {/* Player list */}
        <section aria-labelledby="players-heading" className="flex flex-col gap-3">
          <h2 id="players-heading" className="font-display text-2xl font-bold uppercase italic">
            Players <span className="text-active">{players.length}</span>
          </h2>
          <ul className="flex flex-col gap-1.5">
            {players.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  aria-current={p.id === selected?.id ? 'true' : undefined}
                  onClick={() => setSelectedId(p.id)}
                  className={`flex w-full items-center gap-3 border-2 p-1.5 text-left text-text-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nav ${
                    p.id === selected?.id ? 'border-highlight bg-active' : 'border-panel-2 bg-panel hover:border-highlight/60'
                  }`}
                >
                  <PlayerAvatar player={p} size={36} />
                  <span className="font-display text-lg font-bold uppercase">{p.name}</span>
                  {p.locked && <span className="ml-auto text-xs font-bold text-warning uppercase">Locked</span>}
                </button>
              </li>
            ))}
          </ul>

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <label className="sr-only" htmlFor="new-player">
              New player name
            </label>
            <input
              id="new-player"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New player name"
              maxLength={24}
              className={INPUT}
            />
            <ActionButton type="submit" disabled={!newName.trim()} icon={<Plus size={16} />}>
              Add
            </ActionButton>
          </form>

          <ActionButton onClick={onReset} icon={<RotateCcw size={16} />} tone="muted">
            Reset to original roster
          </ActionButton>
        </section>

        {selected ? (
          <PlayerEditor
            key={selected.id}
            player={selected}
            onUpdate={(patch) => onUpdate(selected.id, patch)}
            onRemove={() => {
              const next = players.find((p) => p.id !== selected.id);
              onRemove(selected.id);
              setSelectedId(next?.id ?? null);
            }}
          />
        ) : (
          <p className="text-text-light/80">No players left. Add someone, or reset the roster.</p>
        )}
      </div>
    </div>
  );
}

const INPUT =
  'w-full min-w-0 border-2 border-panel-2 bg-nav px-2 py-1.5 text-text-dark placeholder:text-offline focus-visible:border-highlight focus-visible:outline-none';

function PlayerEditor({
  player,
  onUpdate,
  onRemove,
}: {
  player: Player;
  onUpdate: (patch: (p: Player) => Player) => void;
  onRemove: () => void;
}) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const set = (patch: Partial<Player>) => onUpdate((p) => ({ ...p, ...patch }));
  const setLook = (patch: Partial<Player['appearance']>) =>
    onUpdate((p) => ({ ...p, appearance: { ...p.appearance, ...patch } }));
  const setRole = (mode: ModeId, role: Role, value: RoleWillingness) =>
    onUpdate((p) => ({ ...p, roles: { ...p.roles, [mode]: { ...(p.roles[mode] ?? UNKNOWN_ROLES), [role]: value } } }));
  const image = (file: File | undefined, key: 'avatarUrl' | 'bannerUrl') => {
    if (file) setLook({ [key]: URL.createObjectURL(file) });
  };

  return (
    <section
      aria-label={`Edit ${player.name}`}
      className="flex flex-col gap-5 border-2 border-panel-2 bg-panel p-4 text-text-dark md:p-6"
    >
      {/* Live preview, the same card as the squad panel. */}
      <div className="max-w-md">
        <PlayerNamecard player={player} availability={{ online: false, selected: false }} onToggle={() => {}} />
      </div>

      <Fieldset legend="Identity">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name">
            <input
              className={INPUT}
              value={player.name}
              maxLength={24}
              onChange={(e) => set({ name: e.target.value })}
              onBlur={(e) => !e.target.value.trim() && set({ name: 'Unnamed' })}
            />
          </Field>
          <Field label="Status line">
            <input className={INPUT} value={player.status} maxLength={60} onChange={(e) => set({ status: e.target.value })} />
          </Field>
          <Field label="Notes">
            <textarea
              className={`${INPUT} min-h-16`}
              value={player.notes}
              maxLength={300}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </Field>
          <Field label="Happy line (shown when they're not compromising)">
            <input
              className={INPUT}
              value={player.quips?.any ?? ''}
              maxLength={60}
              placeholder="is just happy to be here."
              onChange={(e) => set({ quips: { ...player.quips, any: e.target.value || undefined } })}
            />
          </Field>
        </div>
      </Fieldset>

      <Fieldset legend="Look">
        <div className="flex flex-wrap items-end gap-4">
          <PlayerAvatar player={player} size={64} />
          <Field label="Initials">
            <span className="flex gap-1">
              <input
                className={`${INPUT} w-16 uppercase`}
                value={player.appearance.initials}
                maxLength={3}
                onChange={(e) => setLook({ initials: e.target.value.toUpperCase() })}
              />
              <button
                type="button"
                className="px-2 text-xs text-highlight underline"
                onClick={() => setLook({ initials: initialsFor(player.name) })}
              >
                From name
              </button>
            </span>
          </Field>
          <Field label="Avatar colour">
            <input
              type="color"
              className="h-9 w-14 cursor-pointer border-2 border-panel-2 bg-nav"
              value={player.appearance.avatarColor}
              onChange={(e) => setLook({ avatarColor: e.target.value })}
            />
          </Field>
          <Field label="Banner colour">
            <input
              type="color"
              className="h-9 w-14 cursor-pointer border-2 border-panel-2 bg-nav"
              value={player.appearance.bannerColor}
              onChange={(e) => setLook({ bannerColor: e.target.value })}
            />
          </Field>
          <ImageField
            label="Avatar image"
            hasImage={Boolean(player.appearance.avatarUrl)}
            onPick={(f) => image(f, 'avatarUrl')}
            onClear={() => setLook({ avatarUrl: undefined })}
          />
          <ImageField
            label="Banner image"
            hasImage={Boolean(player.appearance.bannerUrl)}
            onPick={(f) => image(f, 'bannerUrl')}
            onClear={() => setLook({ bannerUrl: undefined })}
          />
        </div>
      </Fieldset>

      <Fieldset legend="Game modes">
        <div className="grid gap-3 sm:grid-cols-3">
          {MODE_ORDER.map((mode) => (
            <Field key={mode} label={MODES[mode].label}>
              <select
                className={INPUT}
                value={player.modes[mode]}
                onChange={(e) => set({ modes: { ...player.modes, [mode]: e.target.value as ModeWillingness } })}
              >
                {MODE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </div>
      </Fieldset>

      <Fieldset legend="Roles">
        <p className="text-sm text-text-dark/70">
          5v5 is Role Queue: "Never" means they don't queue for that role. Unknown roles show as unconfirmed.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-separate border-spacing-y-1.5 text-sm">
            <thead>
              <tr className="text-left font-display tracking-wider text-text-dark/70 uppercase">
                <th className="pr-3 font-bold">Mode</th>
                {ROLES.map((r) => (
                  <th key={r} className="pr-3 font-bold">
                    {ROLE_LABEL[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODE_ORDER.filter((m) => !MODES[m].randomHeroes).map((mode) => (
                <tr key={mode}>
                  <th scope="row" className="pr-3 text-left font-display text-base font-bold uppercase">
                    {MODES[mode].label}
                  </th>
                  {ROLES.map((role) => (
                    <td key={role} className="pr-3">
                      <select
                        aria-label={`${MODES[mode].label} ${ROLE_LABEL[role]}`}
                        className={INPUT}
                        value={player.roles[mode]?.[role] ?? 'unknown'}
                        onChange={(e) => setRole(mode, role, e.target.value as RoleWillingness)}
                      >
                        {ROLE_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Check
          label="Never treat them as the designated tank (suggest taking turns instead)"
          checked={player.noAutoAssign.includes('tank')}
          onChange={(on) =>
            set({ noAutoAssign: on ? [...player.noAutoAssign, 'tank'] : player.noAutoAssign.filter((r) => r !== 'tank') })
          }
        />
      </Fieldset>

      <Fieldset legend="Availability">
        <Check
          label="Locked (can't be selected)"
          checked={Boolean(player.locked)}
          onChange={(on) => set({ locked: on ? player.locked || 'Unavailable.' : undefined })}
        />
        {player.locked !== undefined && (
          <Field label="Reason shown on their card">
            <input
              className={INPUT}
              value={player.locked}
              maxLength={60}
              onChange={(e) => set({ locked: e.target.value || 'Unavailable.' })}
            />
          </Field>
        )}
      </Fieldset>

      <div className="flex flex-wrap items-center gap-2 border-t border-panel-2 pt-4">
        {confirmRemove ? (
          <>
            <span className="text-sm">Remove {player.name} until you refresh?</span>
            <ActionButton tone="danger" icon={<Trash2 size={16} />} onClick={onRemove}>
              Yes, remove
            </ActionButton>
            <ActionButton tone="muted" onClick={() => setConfirmRemove(false)}>
              Cancel
            </ActionButton>
          </>
        ) : (
          <ActionButton tone="danger" icon={<Trash2 size={16} />} onClick={() => setConfirmRemove(true)}>
            Remove player
          </ActionButton>
        )}
      </div>
    </section>
  );
}

function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3 border-t border-panel-2 pt-4">
      <legend className="pr-2 font-display text-xl font-bold tracking-wide text-highlight uppercase italic">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs tracking-wider text-text-dark/70 uppercase">
      {label}
      <span className="text-sm tracking-normal normal-case">{children}</span>
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--color-highlight)]"
      />
      {label}
    </label>
  );
}

function ImageField({
  label,
  hasImage,
  onPick,
  onClear,
}: {
  label: string;
  hasImage: boolean;
  onPick: (file: File | undefined) => void;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col gap-1 text-xs tracking-wider text-text-dark/70 uppercase">
      {label}
      <span className="flex items-center gap-2 text-sm tracking-normal normal-case">
        <label className="cursor-pointer border-2 border-panel-2 bg-nav px-2 py-1.5 text-text-dark hover:border-highlight/60 focus-within:border-highlight">
          {hasImage ? 'Change…' : 'Upload…'}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPick(e.target.files?.[0])} />
        </label>
        {hasImage && (
          <button type="button" className="text-xs text-highlight underline" onClick={onClear}>
            Remove
          </button>
        )}
      </span>
    </div>
  );
}

function ActionButton({
  children,
  icon,
  tone = 'primary',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; tone?: 'primary' | 'muted' | 'danger' }) {
  const tones = {
    primary: 'border-highlight bg-active text-text-dark hover:bg-[#0077d1]',
    muted: 'border-panel-2 bg-panel text-text-dark hover:border-highlight/60',
    danger: 'border-warning/70 bg-panel text-warning hover:border-warning',
  };
  return (
    <button
      type="button"
      {...rest}
      className={`flex shrink-0 items-center justify-center gap-1.5 border-2 px-3 py-1.5 font-display font-bold tracking-wider uppercase transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nav disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none ${tones[tone]}`}
    >
      {icon}
      {children}
    </button>
  );
}
