# AGENTS.md — Handball Champions 26

3D neon browser game of one-on-one handball (downball) with human and animal athletes, plus 2v2 and knockout cups. Plain JavaScript files loaded by `index.html`; Three.js r160; no build step, no npm, no bundler. Everything shares one global object, `RL`.

This folder (`handball-lab\live`) is a git clone of **github.com/tobybeed/handball-champions**. Branch `main` is what is live at https://tobybeed.github.io/handball-champions/ (GitHub Pages). Branch `lab/quick-wins` = `main` + local-only experiments (see "Lab branch" below). **Never push; never touch the original `Codex\...\cla\work` snapshot.**

## Run it

```powershell
# from C:\Users\fifat\Documents\Default Project
node handball-lab\server.mjs 4188      # serves handball-lab\live\ at http://localhost:4188/
```

One server on port 4188 is enough; check `http://localhost:4188/` before starting another. Live site: https://tobybeed.github.io/handball-champions/.

## Owner rules (do not violate)

1. Players are cold-blooded competitors. No waving, clapping or childish joy by default; weird celebrations only if the player picks them.
2. No backpacks, capes, wings, medals, scarves or bow ties.
3. Neon belongs to the arena, not the characters. Natural shapes, nothing demonic, mouths closed by default.
4. **Do not change the hit meter, timing, difficulty or hitboxes** unless Toby explicitly asks.
5. Keep the save key `handball-1v1` (renaming loses everyone's progress). Online look messages must stay under 4096 bytes.
6. RECESS AND LUNCH is a different game (not in this repo) — never touch it.
7. Don't change the live site or push without Toby saying so; experiments stay in the lab copy.

## How it fits together

- `index.html` loads every script in a fixed order: core → levels → cast → shapes → paint → heads → hair → beard → outfit → kid → body → neon → stadium → barriers → crowd → beasts → sound → music → customise → editor → games/base → games/handball → games/duel → tournament → link → net → doubles → main → stats → extras → welcome → app.
- Files after `main.js` (`stats.js`, `extras.js`, `welcome.js`) are self-contained add-on blocks that hook the prototype / `RL` — each can be deleted with its script tag and the rest still works. Follow that style for new features.
- Top-level `const store` (save wrapper), `$` (getElementById), `kbd`, `glyph`, `rand`, `pick` from `main.js`/`core.js` are visible to later classic scripts. `store.data` is the saved JSON; `store.save()` writes it. `RL.boot()` runs after fonts load (async), so code placed after `main.js` can wrap `RL.boot`.
- Three.js: lab branch uses local `js/three.min.js`; `main` still loads it from jsDelivr with an unpkg fallback.
- PWA (`app.js`): only when `RL.phone` — injects `app.webmanifest`, registers `sw.js` (network-first, cache fallback), shows "Get app". Desktop gets no manifest on purpose.
- No localStorage access outside `store` without try/catch.

## File map

| File | Role |
|---|---|
| `index.html` | Markup, CSS, script tags. Top bar: stats, Music, Effects, fullscreen. Home: `#title`, `#me`, `#edit` editor, `#foot` (`#cupbox` 2v2 Tournament, `#picks` mode tiles). Dialog: `#card`. |
| `js/main.js` | `RL` object: UI (`RL.ui.show/hide/tip/confirm`), home screen, mode tiles (`drawPicks`), `enter(id)`, `start()`, `pause()`, `finish(r)` (result card), `shareText/shareResult`, `toTitle()`, `boot()` + frame loop, `store`. |
| `js/core.js` | Maths, input (`Input`), camera, particles, audio helpers, ball physics. |
| `js/levels.js` | `RL.levels`: 7 difficulties (`names`, `about`, tuning tables). `RL.levels.at` = current index (0 Beginner … 6 Ultimate). |
| `js/games/base.js` | Shared game scaffolding (cast, clock, timers, scoring). |
| `js/games/handball.js` | Rules engine: serve (`serveTip`), `hit()`, `aimAt()`, `slogAt()`, timing windows, bounce/out, points, `think()` AI. |
| `js/games/duel.js` | 1v1 modes: `RL.games.duel` (title "Training", vs computer) and `RL.games.versus` (2 players, one computer). `RL.ORDER = ['duel','versus']`. |
| `js/net.js` | Online 1v1 between two people with the page open (host relays). |
| `js/link.js` | No-login online codes/links for the website copy (one host + up to three friends; `share()` uses clipboard / `navigator.share`). |
| `js/doubles.js` | 2v2 (online or offline teams, computer teammate). `RL.games.duo`. |
| `js/tournament.js` | Solo Cup (`RL.games.cup`) and 2v2 Tournament (`#cupbox`); cups Open / Masters / Champions, streaks, unlocks. |
| `js/customise.js` → `js/editor.js` | What can be changed (`TABS`, `LIST`, `MAY`, `random()`) and the home-screen editor (thumbnails, sliders). `RL.EDIT.random()` = "Surprise me" look. |
| `js/cast.js` | `BASE` + `CAST`: ready-made characters and opponents (Toby, Mia, Zeke, Aiko, Sam, Priya, Biscuit, Marmalade, Rusty, Bamboo, …). |
| `js/kid.js`, `body.js`, `heads.js`, `hair.js`, `beard.js`, `outfit.js`, `beasts.js`, `shapes.js`, `paint.js` | Character rig, geometry and materials. Animals: dog, cat, fox, bear, koala, rabbit, kangaroo. |
| `js/neon.js`, `stadium.js`, `barriers.js`, `crowd.js` | Arena, sky/floor/court, stands, ribbon boards, barriers, crowd. |
| `js/sound.js`, `music.js`, `js/rally.js` (old snapshot only) | Procedural effects; live music is generated live in `music.js` (DnB). No voices. |
| `js/stats.js` | `RL.stats`: wins/losses/streak, rally, well-timed, slogs, points, time, per-mode; result-card summary + "Your stats" screen. |
| `js/extras.js` | Music heat follows rally; "My players" (up to 6 saved looks in `store.data.looks`). |
| `js/welcome.js` (lab branch) | First-run welcome card + "Play now" (Training, Beginner, random player). Dismissed via `store.data.welcomeSeen`. |
| `app.js`, `sw.js`, `app.webmanifest`, `icon-*.png` | Phone/tablet PWA + offline cache. |

## Modes (ids for `RL.enter(id)`)

`duel` Training (vs computer, 7 levels, title "Training"), `versus` 2 players on one computer, `online` (net.js + link codes), `duo` 2v2, `cup` Solo Cup, plus the 2v2 Tournament button (`RL.cup.open(true)`). First to 11, win by two, hard cap 15.

## Controls (what players are told)

- 1 player keyboard: WASD or arrows move, Space hit, Enter slog, Backspace step off.
- 2 players keyboard: left — WASD move, Space hit, G slog; right — arrows move, `/` hit, `,` slog. Controllers: left stick move, A hit, Y slog.
- Touch: drag left side to move, buttons right. Gamepad also supported (`Input.device` = `keys`/`pad`/`touch`).
- **Serve is instant on the Hit press** (no serve meter). The ball comes back and the HIT/SLOG timing meter appears beside the player; press Hit again in the green. `serveTip()` says "Your serve! Press Hit, then return in the green" (lab branch).

## Testing

- No test suite in this repo. Browser tooling: Playwright MCP (`browser_navigate`, `browser_resize`, `browser_evaluate`, `browser_take_screenshot(filename, scale:"css")`, `browser_console_messages(level:"error")`, `browser_close`).
- **Always `browser_close()` right after a check** — a headless Edge left on the 3D game pins the CPU at 100%. Do not kill `playwright_chromiumdev_profile` Edge processes blindly: another agent (Claude) runs its own `tests/monkey.mjs` browsers. Only clean up processes whose parent is the browser MCP.
- Save screenshots into `handball-lab\shots\` (e.g. `qa-*.png`). Keep checks short (desktop 1366×768, mobile 400×820, landscape 844×390).
- Result card without playing 11 points: `RL.current.pts = [4, 11]; RL.current.stats = {...RL.current.stats, rally: 19}; RL.finish({ score: 11, stars: 3, unit: 'points', notes: ['You won 11 to 4.'] })`.
- Fresh-profile behaviour of the welcome card: closing the browser and navigating again gives a fresh localStorage (isolated context). Clearing localStorage inside a live page then navigating can be overwritten by the old page — test fresh state in a new browser session.

## Gotchas

- `welcome.js` wraps `RL.boot` and shows its card 80 ms later; it only shows when `RL.mode === 'title'`, `#card` is hidden, `store.data.welcomeSeen` is falsy and `RL.stats.all.won/lost` are both 0.
- `#howto`/`#howbox` in the mode popup auto-expands for new players via `fresh = !RL.stats?.all.won && !RL.stats?.all.lost` (`main.js` ~L247).
- `stats.js` "Points lost"/"Points won" counting needs a clean 11-point game to verify (QA finding F1 in `handball-lab\QA-round1.md`).
- The first-run card at 1366×768 and the Training popup with How-to-play expanded can exceed 768 px height — `#card` scrolls, but check the footer does not cover the last line (QA F2).
- `window.errs` was a Codex-snapshot test helper and does NOT exist in this repo — rely on `browser_console_messages` instead.
- No favicon link in `index.html` (icons are PNG `icon-*.png`); the lab server logs one `favicon.ico` 404.

## Lab branch (`lab/quick-wins`)

Commits on top of `origin/main` (`fb86279`, rebased 31 Dec — pre-rebase backup on `lab/pre-rebase-backup`), local only:
- `9d5d336` — Three.js r160 bundled as `js/three.min.js`; CDN tags replaced by one local `<script>`.
- `3703ca5` — `js/welcome.js` first-run card + `Play now`; serve tip wording in `handball.js`, `doubles.js`, `net.js`.
- `f57e6f7` — `Share result` action + `RL.shareText()` / `RL.shareResult()` in `main.js`.
- `72bea66` — `AGENTS.md` + `DESIGN.md`.

Docs outside the repo: `handball-lab\QA-round1.md` (QA findings), `Handball Champions 26 - Improvement Research.md` (prioritised backlog + portal notes), `handball-lab\OVERNIGHT-QUEUE.md` (work log). See `DESIGN.md` for rules, tone and content.

## Common edits

- **Add a clothing item:** add its name in `outfit.js` (`TOPS`, `BOTTOMS`, `SHOES`, `HATS`, `GLASSES`, `PRINTS`), then draw it in `dress()` / `shoe()` / `crown()` / `glasses()`.
- **Add a new option:** default in `BASE` + values in `LIST`/`MAY` (`customise.js`), then a group in `TABS`.
- **Add a script:** put it in `js/`, add a `<script src="js/…">` tag in `index.html` keeping dependencies before use, and test with Playwright.
