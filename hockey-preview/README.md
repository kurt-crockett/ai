# Hockey

> **Test preview of [PR 5](https://github.com/kurt-crockett/ai/pull/5).** Separate from the live app at /hockey: its own database, settings, offline cache, and sync file (`hockey-planner-preview-sync.json`). On first open it copies your current settings so you have something to try; the live app is untouched. This folder is removed when PR 5 merges.

**Hockey Practice Planner:** a web app for drawing, saving, and animating hockey practice plans on an NHL rink. Works on Mac, iPad, and iPhone.

- **Open the app:** https://kurt-crockett.github.io/ai/hockey
- **User guide:** [HOW-TO-USE.md](HOW-TO-USE.md)

## Features

- NHL rink drawn to official measurements, with Full, Half, and Zone views for either end, and pinch to zoom
- Six rink styles (Classic, Arena ice, Arena + benches, Arena + detailed benches, Whiteboard, Light gray), chosen by picture, plus a separate print style. The bench styles use your team names and colors.
- Custom center ice: round crest, shield, star badge, or sticks & ribbon with your team name or initials and your own colors (color palette or full color picker), or your own uploaded logo
- Players (F, C, LW, RW, W, D, LD, RD, G) on two team colors with automatic numbering (F1, F2…), optional roster names and jersey numbers, plus coaches, pucks, puck piles, cones, nets, and an ice resurfacer (three looks) that can drive around the rink during animation, leaving a wet-ice trail
- Standard line symbols: skate, backward, with puck, pass, board pass, shot, with stop, pivot, or screen ends, in six colors; per-line start delay and speed for timed routes
- Gear: tires, sticks, and bumpers
- Text labels on the rink, numbered markers (0–9), a Color tool to repaint any line or object with a tap, and a Transform tool to move, rotate, scale, or change line width, and copy/paste for any item
- Nets facing up, down, left, or right, plus mini nets
- Step-by-step animation with play, pause, single step, speed control, and loop
- Camera views for playback: flat, long side (TV broadcast angle), or short side (from behind the net)
- Practice plans made of drills, each with its own minutes and notes, plus a start time that gives each drill its clock time
- **Run practice** mode for the bench: drill countdown with an alarm, next drill, notes, attendance and groups, station rotation timer, and the screen kept awake
- **Stations:** split the ice into 2–4 labeled stations with rotations
- **Step captions** shown during playback and on snapshots, prints, and video
- **Plan templates** (built-in outlines and your own) and **version history** for each plan
- Three print layouts: full plan, one-page practice sheet, and large-type bench card
- **Drill library** with tags, search, and run history, to reuse drills in any plan
- **Share a drill by link** (no file needed), and open links other coaches send
- **Video** of a drill's animation (MP4) to send to players
- **Sync between devices** through a secret GitHub Gist, encrypted on the device, with both versions kept when two devices edit the same plan
- Automatic saving, undo/redo (kept per drill), and export/import to move plans between devices, with a reminder to back up and a clear choice when an imported plan is already on the device
- **Works offline** after the first visit, and shows a Reload banner when a new version is posted
- Print or save a PDF of the whole plan
- Snapshot bar: download the drill as a PNG or PDF page with the Center Line Ice logo (at any animation step), or erase the drawing
- Center Line Ice intro screen
- Optional password lock that opens the app in view-only mode

## Install on iPhone / iPad

Open the app link in Safari, tap **Share → Add to Home Screen**. It appears as **Hockey Plans** with a rink-whiteboard icon. After the first visit it opens without internet, which helps at rinks with poor signal.

If you added it before the new icon, delete the old icon and add it again to see the new one. Your plans are kept.

## Files

| File | Purpose |
|---|---|
| `index.html` | Short link: sends `/ai/hockey` to the app |
| `hockey.html` | The whole app in one file, built from `src/` (don't edit it by hand) |
| `src/` | The app's source: `app.html` (page and styles) and one ES module per area (see below) |
| `build.mjs` | Builds `hockey.html` from `src/` (`node hockey/build.mjs`) |
| `sw.js` | Service worker: keeps a copy of the app for offline use and spots new versions |
| `manifest.webmanifest` | App name, icons, and colors for installing to the Home Screen |
| `tests/` | Playwright smoke tests (see below) |
| `HOW-TO-USE.md` | User guide: features, animation, rink styles, center ice, printing, and more |
| `apple-touch-icon.png` | Home Screen icon (180 × 180) |
| `icon.png` | App icon with rounded corners (512 × 512) |

## How it works (technical)

- **Source in modules, shipped as one file.** The code lives in `src/` as ES modules. `build.mjs` (Node, no dependencies) joins them in the order `main.js` imports them, drops the `import`/`export` lines and inlines them into `hockey.html`. The shipped app stays one file, so it works offline, on GitHub Pages, and when opened straight from a folder. The rink is SVG in a 200 × 85 ft coordinate space.
- **Soccer shares this engine.** `soccer/src/` is a copy of these modules with the field, equipment, and wording swapped (see `soccer/README.md`). A fix to a shared module here usually belongs in soccer too.
- **Editing.** Change files in `src/`, then run `node hockey/build.mjs` and commit both. To try the modules without building, serve the repo (for example `python3 -m http.server` in the repo folder) and open `/hockey/src/app.html` (browsers won't load modules from a `file://` page). CI fails if `hockey.html` doesn't match `src/`.
- **Modules.** `constants` (tables), `util`, `data` (plan/drill shapes), `storage` (IndexedDB), `state` (DOM handles, undo), `geometry`, `markup` (SVG), `render`, `edit`, `input` (pointer and pinch), `anim`, `files` (import/export, print), `video`, `run`, `people` (roster, attendance), `history` (versions, templates), `library`, `share`, `menu`, `sync` (Gist sync), `actions`, `main` (startup). Values that change while the app runs (current plan, drill, tool, selection…) live on one shared object, `G` in `g.js`, because ES module imports are read-only. `window.plan`, `window.drill` and friends point at it for the console and tests.
- **Storage.** Plans live in IndexedDB (`hockeyPlanner` database, `kv` store): one record per plan (`plan:<id>`), plus `meta` and `library`. Each save writes only the plans whose JSON changed. Settings and the roster stay in localStorage. Older versions kept everything in one localStorage key (`hockeyPlanner.v1`); the app moves it into IndexedDB on first start and leaves the old key untouched as a fallback copy. If IndexedDB is not available, the app falls back to localStorage.
- **Several windows.** Every plan record carries a revision number. A write checks the stored revision inside the same transaction; if another window saved the plan first, both versions are kept. Windows tell each other about saves with a `BroadcastChannel`, so an open window refreshes instead of overwriting.
- **Sync.** `sync.js` keeps plans, library and templates in one secret GitHub Gist (`hockey-planner-sync.json`) using a fine-grained token with only Gists: Read and write. The payload is deflate-raw compressed and encrypted with AES-GCM (Web Crypto) under a random 256-bit sync key that never leaves the user's devices except in the setup link (`#sync=`, removed from the address at once). The merge is three-way per item: each device remembers the hash and time of every item at its last sync, takes the remote copy only when that changed, keeps both copies when both changed, and records deletions as tombstones (pruned after 180 days). Reads use ETag/If-None-Match, so polling costs a 304; writes happen only when the merged content differs. Settings, roster and version history stay local. The token and sync state live in localStorage (`hockeyPlanner.sync.v1`).
- **Keeping data.** The app asks for persistent storage (`navigator.storage.persist()`) and reminds you to export a backup after 14 days. Settings → Data shows the status.
- **Offline and updates.** `sw.js` serves the cached app at once and checks the network in the background. When `hockey.html` changes, it stores the new copy and the page shows a Reload banner.
- **File format.** Exports are JSON with `version: 2` (plans, plus library and roster in "Export all"). Import reads version 1 files too, and warns about files from a newer version.
- **Drill links.** The drill is packed into short JSON, compressed with `CompressionStream('deflate-raw')`, and base64url-encoded after `#drill=` in the address, so it never reaches a server. Roster names are left out.
- **Video.** Each frame is drawn to a canvas (the rink and lines are drawn once per step) and recorded with `MediaRecorder`: MP4 (H.264) in Safari and recent Chrome, WebM in browsers that can't record MP4.
- **Run mode** uses the Screen Wake Lock API where the browser has it.
- **Version history** lives in IndexedDB records `hist:<planId>`: a snapshot is added in the same transaction as a plan write, at most every 10 minutes (or on demand), skipping identical content, capped at 30.
- **Templates** live in the `templates` record; built-in outlines are in the code.
- **CI:** `.github/workflows/hockey-tests.yml` runs the smoke tests in Chromium and WebKit on every PR that touches `hockey/`.

## Tests

Smoke tests drive the real app at iPhone, iPad, and Mac sizes: drawing, animation, saving, export and import, drill links, run mode, library, roster, captions, timing, stations, print layouts, attendance, templates, version history, pinch zoom, two windows at once, sync between two devices, offline, and video. GitHub Actions runs them in Chromium and WebKit (Safari's engine) on every pull request, against both the built `hockey.html` and the modules in `src/`. Set `BROWSER=webkit` to run WebKit locally, and `SOURCE=1` to test the modules instead of the built file.

```
cd hockey/tests
npm install
npx playwright install chromium
npm test
```

Screenshots and test files go to `hockey/tests/out/`.
