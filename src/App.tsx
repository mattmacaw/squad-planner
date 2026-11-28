import { ROSTER } from './data/roster';

/** Temporary placeholder until the real screens are built (steps 4–9). */
export default function App() {
  return (
    <main className="p-8 font-sans">
      <h1 className="text-3xl font-bold italic uppercase">Squad Planner</h1>
      <p className="mt-2 text-offline">Step 1 scaffold — roster loaded.</p>
      <ul className="mt-6 grid gap-2 max-w-md">
        {ROSTER.map((p) => (
          <li key={p.id} className="bg-panel px-4 py-2 flex justify-between">
            <span className="uppercase font-semibold">{p.name}</span>
            <span className={p.locked ? 'text-offline' : 'text-highlight'}>{p.status}</span>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-xs text-offline">
        Unofficial fan project. Not affiliated with Blizzard Entertainment.
      </p>
    </main>
  );
}
