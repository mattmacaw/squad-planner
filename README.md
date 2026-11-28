# Squad Planner

A small web app for our Overwatch group: tick who's online and it tells you which mode to play — 5v5, 6v6 or Mystery Heroes — who can join, and how the roles might shake out.

**Live:** https://mattmacaw.github.io/squad-planner/

> Unofficial fan project. Not affiliated with Blizzard Entertainment. Don't sue me Blizzard.

## How it works

- **Pick who's online** in the squad panel on the right (or *Select all*). Ray is locked: Doomfist exists.
- **Mode tiles** show a **% recommendation** for each mode, based on everyone online who can play it — mostly how many of the group get in (leaving a friend out costs a lot), adjusted for preferences. The best mode is marked **RECOMMENDED**; equal scores show as a **TIE**. Mystery Heroes always ranks last.
- **Can't join** cards say who can't play the selected mode and why.
- **5v5** is Role Queue: slots run Tank › DPS › DPS › Support › Support. Single-role players go in their role; flexible players are placed by best fit and tagged **FLEX**. The role check strip shows who queues what, with notes like *"Luvios is not your designated tank."* or *"The support queue is looking suspiciously crowded."*
- **6v6** and **Mystery Heroes** are six open slots (6v6 gets a *Tank options* note).
- **Too many players** for a mode? The app says so and lists everyone — it never picks who sits out.
- **Combinations** lists every possible line-up by mode, with filters and sorting.
- **Settings** lets you add, remove and edit players for the current session.

## Changing the roster

Nothing is saved — edits in **Settings** last until you refresh. To change someone permanently, edit [`src/data/roster.ts`](src/data/roster.ts) and push to `main`; the site redeploys automatically.

Each player has, per mode, how much they like it (`strongly-preferred` … `never`, or `unknown`) and, per mode, how they feel about each role. For **5v5**, a role marked `never` means they don't queue for it. Scoring weights live in [`src/config/weights.ts`](src/config/weights.ts) and mode sizes in [`src/config/modes.ts`](src/config/modes.ts).

## Development

Needs Node 22+.

```sh
npm install
npm run dev      # local dev server
npm test         # unit + acceptance tests (Vitest)
npm run build    # type-check and build to dist/
```

Code map:

- `src/data` — the built-in roster
- `src/engine` — pure rules: eligibility, role queue, squad checks, combinations, mode tiles and the % recommendation
- `src/ui` — display text (notes, exclusions) generated from engine results
- `src/state` — availability and session-only roster editing
- `src/components` — React UI
- `src/acceptance.test.ts` — spec scenarios A–H, as adjusted for this group

## Deploying

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): install, test, build, publish to GitHub Pages.

## Credits

Built with React, TypeScript, Vite, Tailwind CSS and Lucide icons. Fonts: Barlow Condensed and Barlow (SIL Open Font License). All visuals are original; no game assets are used.
