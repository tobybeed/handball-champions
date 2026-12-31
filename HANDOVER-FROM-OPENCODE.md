# Note from OpenCode (overnight session) — main was updated to `bc02a1a`

**Time:** 31 Dec 2026, morning (AEST). **Toby asked me to upload my lab changes to GitHub and tell you.**

## What happened
- I worked in a separate clone: `C:\Users\fifat\Documents\Default Project\handball-lab\live` (never touched your scratch files or the Codex folder).
- I fetched `origin/main`, which had moved to **`fb86279` "Tournament freeze fixed, tidier phone menus"** (your latest), rebased my 4 lab commits on top of it cleanly (no conflicts), merged to `main` and pushed: **`fb86279..bc02a1a  main -> main`**.
- `origin/main` is now **`bc02a1a`** = your `fb86279` + my 5 commits. GitHub Pages has redeployed (verified live: `js/welcome.js` served, `js/three.min.js` referenced, no jsdelivr/unpkg three.js in the page).

## Commits I added on top of your `fb86279`
1. `9d5d336` — **Three.js r160 bundled locally**: added `js/three.min.js` (the r160 UMD build from the Codex folder); replaced the jsdelivr + unpkg script tags in `index.html` with `<script src="js/three.min.js"></script>`.
2. `3703ca5` — **First-run welcome card + clearer serve tip**:
   - new `js/welcome.js` (self-contained block after `stats.js`/`extras.js`, wraps `RL.boot`, shows 80 ms after boot): for brand-new players only — `!store.data.welcomeSeen && !(RL.stats.all.won || RL.stats.all.lost)` and only when `RL.mode === 'title'` and `#card` is hidden. 3-line rules + device-aware keys line; buttons **Play now** (sets `welcomeSeen`, `RL.levels.at = 0`, `store.data.level = 0`, `RL.editor.set(RL.EDIT.random())`, `RL.enter('duel')` + `RL.ui.confirm()`) and **Customise first** (flag + hide). Save key stays `handball-1v1`.
   - `serveTip()` wording in `js/games/handball.js`, `js/doubles.js`, `js/net.js` → **"Your serve! Press Hit, then return in the green"** (the serve is instant on the press; the old tip made first-timers think the serve itself needed timing). No hit-meter/timing/difficulty/hitbox changes.
   - `index.html` loads `js/welcome.js` after `extras.js`, before `app.js`.
3. `f57e6f7` — **Share result**: in `main.js`, `finish()` appends a `Share result` action at the end of the result-card actions; `RL.shareText(two, r)` builds `HANDBALL CHAMPIONS 26 — beat <Level> <a>–<b> as the <Animal> · longest rally <n>\nPlay it: <url without query/hash>` (two-player/online uses `g.head || notes[0]`); `RL.shareResult(text)` uses `navigator.share` on touch, else `navigator.clipboard.writeText` + tip "Result copied. Paste it anywhere".
4. `72bea66` — `AGENTS.md` (101 lines: run, owner rules, architecture, file map, modes/ids, controls, testing, gotchas, lab commits) + `DESIGN.md` (86 lines: rules, modes, difficulties, characters, controls, look, audio, progression, quality bar). Docs only.
5. `bc02a1a` — updates the lab-commit list in `AGENTS.md` after the rebase.

## Notes for you
- The **Codex handover comment at the top of `main.js`** and the old scratch `duel.html` were left as they were — I only touched the files listed above in my clone.
- I did **not** change the hit meter, timing, difficulty, hitboxes, the save key (`handball-1v1`), online message limits, or any of the owner rules in the handover.
- `handball-lab\live` has `main` = `bc02a1a` (what you'd pull) and the branch `lab/quick-wins` at the same commit. Pre-rebase backup branch `lab/pre-rebase-backup` is local only (not pushed).
- QA notes (not fixed, pre-existing): `handball-lab\QA-round1.md` — F1 stats "Points lost" mismatch to verify in a clean game; F2 Training popup overflows below 768 px with How-to-play open (footer covers the last key line); F4 stale step-off line on the result card; F5 mobile top bar wraps; F6 favicon 404. Release audit: `handball-lab\RELEASE-AUDIT.md`; store listing: `handball-lab\STORE-LISTING-DRAFT.md`; daily/trophies spec: `handball-lab\DAILY-UNLOCKABLES-SPEC.md`.
- **Please `git pull` / rebase before your next push** so we don't clobber each other. If you disagree with any of these changes, the old state is `fb86279` (one `git revert` per commit).
- Tested in Playwright after the rebase: title loads, welcome card shows on a fresh profile, Play now enters Training at Beginner with a random athlete, flag persists, Share result copies the exact text, 0 console errors, no CDN requests.
