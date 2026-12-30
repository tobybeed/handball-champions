# DESIGN.md — Handball Champions 26

## Pitch

A competitive neon 3D browser game of one-on-one handball (downball), played by serious human and animal athletes in a glowing arena. Pick or customise a player, then win first to 11 against the computer, a friend on the same computer, a friend online, in 2v2 teams, or through knockout cups.

**Tone:** cold-blooded competitors. Natural shapes, mouths closed by default, no childish joy (no waving, clapping, hands-on-hips or automatic nods). Deliberate celebrations only if the player picks them. Neon belongs to the arena, never the characters. No backpacks, capes, wings, medals, scarves or bow ties.

## Rules of handball

- First to 11, win by two; hard cap 15.
- Your hit must bounce in **your own square first**, then in the opponent's square. Miss it, let it bounce twice, or hit it out/full → opponent gets the point.
- Win a point → you serve. **Serve is instant on the Hit press** (no serve meter).
- When the ball comes back, get behind it and press **Hit** as the timing meter beside you crosses the **green**. Green or miss: outside the green the ball goes full/out. The green shrinks on harder levels.
- Hold a direction while hitting to place the ball: left, right, deep or short.
- **Slog** (Enter / Y): a rocket, but only when the meter stops in the small **gold** block. A normal hit takes the speed off a slog; slogging a slog sends it back even faster.
- **Do not change the hit meter, timing, difficulty or hitboxes** (owner rule).

## Modes

| Mode | Id / entry | What it is |
|---|---|---|
| Training | `duel` ("Training" tile) | 1v1 vs the computer, pick one of 7 difficulties, first to 11. The default home for new players. |
| 2 players | `versus` | Same game, both sides human on one computer (left/right keyboard or controllers). |
| Online | `online` (link.js + net.js) | Friend with the page open: host gets a short code/link; up to three friends join for 1v1 or 2v2. No sign-in. |
| 2v2 | `duo` | Two on each side — online, local, or with a computer teammate. |
| Solo Cup | `cup` | Training knockout: Open Cup (8 players, 3 matches), Masters Cup (16), Champions Cup (16). Lose once and you're out; it picks harder levels as you go. Win 3 tournaments in a row for a bonus. |
| 2v2 Tournament | `#cupbox` (gold tile, `RL.cup.open(true)`) | Online 2v2 knockout: Open (8 teams), Masters (8), Champions (8); play with a friend, a local partner, or a CPU teammate. |

Ratings: stars per difficulty/mode (`${id}@${level}` in `store.data`); stats screen tracks wins/losses/streak/rally/well-timed %/slogs/time by mode.

## Difficulty levels (`js/levels.js`)

| # | Name | Feel (from the game) |
|---|---|---|
| 0 | Beginner | "Your first day. They miss plenty." |
| 1 | Amateur | "Still forgiving, but they're trying." |
| 2 | Semi-Pro | "A fair game while you learn." |
| 3 | Professional | "Even contest. They punish mistakes." (default) |
| 4 | World Class | "Quick, clever and hard to shake." |
| 5 | Legendary | "Hardly ever wrong. Bring your best." |
| 6 | Ultimate | "Close to impossible. Train on Legendary first." |

Each step shrinks the green/gold windows and speeds up the ball; the AI's slip rates, speed and marking are tuned per level. Treat the numbers as owner-locked; balance changes only with Toby's sign-off.

## Characters

- Species: Human (Male / Female), Dog, Cat, Fox, Bear, Koala, Rabbit, Kangaroo. All stand, dress and play alike.
- Editor tabs: Who (species, sex, saved "My players" up to 6), Face, Eyes, Hair, Facial hair, Body, Top, Bottoms, Shoes, Hats and glasses, Sports gear, Jewellery, Celebration, Style. "Surprise me" deals a full random look; zoom turns the camera; name field up to 12 characters.
- Ready-made cast: Toby, Mia, Zeke, Aiko, Sam, Priya, Biscuit, Marmalade, Rusty, Bamboo, … (also used as opponents).
- A look saved online is checked against `customise.js` lists, must stay under 4096 bytes, and the save key is `handball-1v1`.

## Controls

- **Keyboard (1P):** WASD / arrows move · Space hit · Enter slog · Backspace step off.
- **Keyboard (2P):** left — WASD move, Space hit, G slog; right — Arrows move, `/` hit, `,` slog.
- **Xbox controller:** left stick move · A hit · Y slog · View step off.
- **Touch:** drag left side to move · Hit / Slog buttons on the right (near-miss thumb slop of ~30 px around each button).
- **Touch/desktop extras:** fullscreen button (F key), Pause/Esc, Enter confirms the focused dialog button.

## Look & identity

- Palette: midnight navy/black arena with cyan and amber neon; cream paper UI (`#fffdf6`), maroon (`#7a1f2b`), deep maroon (`#561119`), gold (`#ffc52e`), ink (`#2a1216`).
- Logo: chrome/neon "HANDBALL 26 CHAMPIONS" with a crown-and-ball crest; app icons `icon-180/192/512.png`. Title treatments use athletic display faces (Tektur / Chakra Petch via Google Fonts; Lilita One for headings).
- Arena: crowd in stands, ribbon boards repeating "HANDBALL CHAMPIONS 26", "FAIR PLAY", "RESPECT", "ONE COURT", floodlights, glowing court with hex pattern (cyan near square, red/amber far square in duels), 3D podium on home.
- Motion respects `prefers-reduced-motion` (`RL.reduced`); quality auto-drops if frame time slips (supersampling up to 1.35× within a 3-million-pixel budget on desktop; phones scale down).

## Audio

- `music.js`: original fast drum-and-bass generated live in the browser (title + match variants); `extras.js` raises music "heat" with rally length, dips for contacts.
- `sound.js`: procedural arena effects (rubber tap + hollow body bounce, dry palm snap for clean contact, brushed edge for skim, quieter steps; no voices in the live build).
- Separate **Music On/Off** and **Effects On/Off** switches (top bar and pause), saved as `store.data.rallyMusic` / `store.data.effects`.

## Progression & systems in the live build

- **Stats** (`stats.js`): matches, win rate, streaks, longest rally, well-timed %, slogs, points, time, tournaments, online, 2v2, per-difficulty table; summary inserted on result card.
- **My players**: up to 6 saved looks (Who tab).
- **Cups**: Solo Cup and 2v2 Tournament brackets with streaks and unlocks (tournament.js).
- **PWA**: installable on phones/tablets ("Get app"), offline cache via `sw.js`.
- **Not yet in the game** (candidates, see research doc): daily challenge, unlockable cosmetics/trophy cabinet beyond cup progress, achievements/badges, leaderboards, ghost/replay, Gauntlet mode, haptics.

## Quality bar for changes

- Never regress the owner rules or the locked gameplay numbers.
- Keep changes small and self-contained (new files that hook in, like `stats.js` / `extras.js` / `welcome.js`), testable with a short Playwright check, committed on a `lab/…` branch with a "Lab: …" message.
- Every new screen/flow must work at 1366×768, 400×820 (portrait) and 844×390 (landscape), with no console errors and the browser closed afterwards.
