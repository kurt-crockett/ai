# Soccer

> **Test preview of [PR 5](https://github.com/kurt-crockett/ai/pull/5).** Separate from the live app at /soccer: its own database, settings, offline cache, and sync file (`soccer-planner-preview-sync.json`). On first open it copies your current settings so you have something to try; the live app is untouched. This folder is removed when PR 5 merges.

**Soccer Practice Planner:** a web app for drawing, saving, and animating soccer practice plans on a full-size field. Works on Mac, iPad, and iPhone.

- **Open the app:** https://kurt-crockett.github.io/ai/soccer
- **User guide:** [HOW-TO-USE.md](HOW-TO-USE.md)

## Features

- Full-size 105 × 68 m field with standard markings, Full, Half, and Third views for either end, and pinch to zoom
- Five field styles (striped grass, checkerboard, horizontal stripes, flat coaching board, whiteboard), chosen by picture, plus a separate print style (for example, print on Whiteboard to save ink)
- Custom center logo: a round crest with your team name, a shield with your initials (your own colors), or your own uploaded logo
- Players (F, W, M, D, G) on two team colors with automatic numbering (F1, F2…), optional roster names and jersey numbers, plus coaches, balls, bags of balls, cones, markers, poles, goals, and mini goals
- Standard coaching-diagram lines: run (dashed), backpedal, dribble, pass (solid), shot, with stop, pivot, or screen ends, in six colors; per-line start delay and speed for timed runs
- Gear: hurdles, agility ladders, and mannequins
- Text labels on the field, numbered markers (0–9), a Color tool to repaint any line or object with a tap, a Transform tool to move, rotate, scale, or change line width, and copy/paste for any item
- Goals facing up, down, left, or right, plus mini goals
- Step-by-step animation with play, pause, single step, speed control, and loop
- Camera views for playback: flat, long side (TV broadcast angle), or short side (from behind the goal)
- Practice plans made of drills, each with its own minutes and notes, plus a start time that gives each drill its clock time
- **Run practice** mode for the sideline: drill countdown with an alarm, next drill, notes, attendance and groups, station rotation timer, and the screen kept awake
- **Stations:** split the field into 2–4 labeled stations with rotations
- **Step captions** shown during playback and on snapshots, prints, and video
- **Plan templates** (built-in outlines and your own) and **version history** for each plan
- Three print layouts: full plan, one-page practice sheet, and large-type bench card
- **Drill library** with tags, search, and run history, to reuse drills in any plan
- **Share a drill by link** (no file needed), and open links other coaches send
- **Video** of a drill's animation (MP4) to send to players
- **Sync between devices** through a secret GitHub Gist, encrypted on the device, with both versions kept when two devices edit the same plan
- Automatic saving, undo/redo (kept per drill), and export/import to move plans between devices, with a reminder to back up and a clear choice when an imported plan is already on the device
- **Works offline** after the first visit, and shows a Reload banner when a new version is posted
- Snapshot bar: download the drill as a PNG or PDF page (at any animation step), or erase the drawing
- Optional password lock that opens the app in view-only mode

Plans, settings, and passwords from the earlier version of the app carry over: on first start, plans move from browser storage into the new database.

## Install on iPhone / iPad

Open the app link in Safari, tap **Share → Add to Home Screen**. It appears as **Soccer Plans**. After the first visit it opens without internet.

## Files

| File | Purpose |
|---|---|
| `index.html` | Short link: sends `/ai/soccer` to the app |
| `soccer.html` | The whole app in one file, built from `src/` (don't edit it by hand) |
| `src/` | The app's source: `app.html` (page and styles) and one ES module per area (see below) |
| `build.mjs` | Builds `soccer.html` from `src/` (`node soccer/build.mjs`) |
| `sw.js` | Service worker: keeps a copy of the app for offline use and spots new versions |
| `manifest.webmanifest` | App name, icons, and colors for installing to the Home Screen |
| `tests/` | Playwright smoke tests (see below) |
| `HOW-TO-USE.md` | User guide |
| `apple-touch-icon.png`, `icon-rounded-512.png` | App icons |

## How it works (technical)

- **Same engine as the hockey app.** `src/` started as a copy of `hockey/src/` with the sport-specific parts swapped: field geometry and views (`constants`), field styles, goals, balls, markers, poles, gear and the center logo (`markup`), the sample plan (`data`), templates (`history`), tags (`library`), and wording. Everything else (storage, run mode, library, links, video, printing) is the same code. A fix in one app's shared modules usually applies to the other as well.
- **Source in modules, shipped as one file.** `build.mjs` (Node, no dependencies) joins the modules in the order `main.js` imports them, drops the `import`/`export` lines, and inlines them into `soccer.html`. The shipped app stays one file, so it works offline, on GitHub Pages, and when opened straight from a folder. Edit `src/`, then run `node soccer/build.mjs` and commit both. To try the modules without building, serve the repo (for example `python3 -m http.server`) and open `/soccer/src/app.html`. CI fails if `soccer.html` doesn't match `src/`.
- **Field.** SVG, 200 units long for 105 m (`MU` = 200/105 units per metre), so the field is 200 × 129.5 units.
- **Shared state.** Values that change while the app runs live on one object, `G` in `g.js`, because ES module imports are read-only. `window.plan`, `window.drill` and friends point at it for the console and tests.
- **Storage.** Plans live in IndexedDB (`soccerPlanner` database, `kv` store): one record per plan (`plan:<id>`), plus `meta`, `library`, `templates`, and version history (`hist:<id>`). Settings stay in localStorage (`soccerPlanner.settings.v1`). The earlier version kept plans in localStorage (`soccerPlanner.v1`); the app moves them into IndexedDB on first start and leaves the old key as a fallback copy.
- **Several windows** stay in step with a per-plan revision number and a `BroadcastChannel`; if two windows edit the same plan, both versions are kept.
- **Sync.** `sync.js` keeps plans, library and templates in one secret GitHub Gist (`soccer-planner-sync.json`) using a fine-grained token with only Gists: Read and write. The payload is deflate-raw compressed and encrypted with AES-GCM (Web Crypto) under a random 256-bit sync key that never leaves the user's devices except in the setup link (`#sync=`, removed from the address at once). The merge is three-way per item: each device remembers the hash and time of every item at its last sync, takes the remote copy only when that changed, keeps both copies when both changed, and records deletions as tombstones (pruned after 180 days). Reads use ETag/If-None-Match, so polling costs a 304; writes happen only when the merged content differs. Settings, roster and version history stay local. The token and sync state live in localStorage (`soccerPlanner.sync.v1`).
- **File format.** Exports are JSON with `app: "SoccerPracticePlanner"` and `version: 2`. Import reads version 1 files from the earlier app too.
- **Drill links** pack the drill into compressed base64url after `#drill=`, so it never reaches a server. Roster names are left out.
- **CI:** `.github/workflows/soccer-tests.yml` runs the smoke tests in Chromium and WebKit, on the built file and the modules, on every PR that touches `soccer/`.

## Tests

Smoke tests drive the real app at iPhone, iPad, and Mac sizes: drawing, animation, saving, export and import, drill links, run mode, library, roster, captions, timing, stations, print layouts, attendance, templates, version history, goals, mini goals, markers, gear, field styles, opening plans from the earlier app, pinch zoom, two windows at once, sync between two devices, offline, and video. Set `BROWSER=webkit` to run WebKit locally, and `SOURCE=1` to test the modules instead of the built file.

```
cd soccer/tests
npm install
npx playwright install chromium
npm test
```

Screenshots and test files go to `soccer/tests/out/`.
