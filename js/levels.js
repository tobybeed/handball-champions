// Seven difficulty levels, shared by both games.
// The steps between them follow the FC 26 table on fifplay.com and fifauteam.com, which rates the computer from 0 to 1 at
// attacking, defending, reactions and marking. Ultimate goes past the end of that table on purpose: it should feel close to impossible.
RL.levels = {
  at: 3,
  names: ['Beginner', 'Amateur', 'Semi-Pro', 'Professional', 'World Class', 'Legendary', 'Ultimate'],
  about: ['Your first day. They miss plenty.', 'Still forgiving, but they’re trying.', 'A fair game while you learn.', 'Even contest. They punish mistakes.', 'Quick, clever and hard to shake.', 'Hardly ever wrong. Bring your best.', 'Close to impossible. Train on Legendary first.'],
  fc: { att: [0.1, 0.2, 0.4, 0.5, 0.75, 0.9, 1], def: [0.1, 0.2, 0.4, 0.5, 0.75, 0.9, 0.9], react: [0.2, 0.4, 0.5, 0.7, 0.8, 0.9, 1], mark: [0.15, 0.3, 0.5, 0.6, 0.8, 0.9, 1] },
  beyond: 1.6,
  // Handball only. Half the width of the meter's green, in seconds: it shrinks from hard to miss to a sliver. Then how much faster the ball is.
  hit: [0.21, 0.163, 0.133, 0.116, 0.0855, 0.0732, 0.069], slog: [0.126, 0.103, 0.088, 0.081, 0.065, 0.057, 0.055],
  // Slogs. block: speed kept when a normal hit answers one. build: extra speed each time a slog is answered with a slog, up to `most` times.
  power: { block: 0.78, build: 0.07, most: 4, late: 0.85 },
  // How often they slip up, compared with what the table gives. Tuned with tests/balance.mjs so each level is one even step harder than the last.
  slip: [0.5, 0.35, 0.35, 0.45, 0.61, 0.79, 2.3],
  quick: [1.05, 1.08, 1.11, 1.15, 1.19, 1.24, 1.29],
  get name() { return this.names[this.at]; },
};
// A setting for the level being played. weak is the value at 0, pro is Professional and best is 1.0 in the table.
RL.mix = (what, weak, pro, best) => { const L = RL.levels, v = L.fc[what][L.at], p = L.fc[what][3]; return v <= p ? lerp(weak, pro, v / p) : lerp(pro, best, L.at === 6 ? L.beyond : (v - p) / (1 - p)); };
