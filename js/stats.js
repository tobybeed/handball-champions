// Your stats: counted as you play, saved with everything else (store.data.stats), shown on the result card and on the Your stats screen.
// Matches between two people on one computer never count towards your totals. A match you leave early doesn't count as played, but the points and shots in it do.
// It only watches the game. Nothing here changes how a match plays. Load after main.js.
{
const P = Object.getPrototypeOf(RL.games.duel.prototype), { hit, full, out, point } = P, finish = RL.finish, cup = RL.cup, after = cup.after;
const KEYS = ['won', 'lost', 'run', 'best', 'pf', 'pa', 'shots', 'timed', 'slogTry', 'slogs', 'rally', 'time'];
const whole = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0), pair = (a) => [whole(a?.[0]), whole(a?.[1])];
const S = (RL.stats = {
  // What is saved: matches won and lost, winning run now and best, points for and against, shots, how many were well timed, slogs tried and landed,
  // longest rally, seconds played, then [won, lost] for each difficulty, for tournaments' matches and for online.
  get all() { const d = store.data; if (!this.ok || this.ok !== d.stats) { const o = d.stats && typeof d.stats === 'object' ? d.stats : {}; this.ok = d.stats = { ...Object.fromEntries(KEYS.map((k) => [k, whole(o[k])])), lv: RL.levels.names.map((_, i) => pair(o.lv?.[i])), cup: pair(o.cup), net: pair(o.net), duo: pair(o.duo) }; this.ok.rally = Math.max(this.ok.rally, whole(d.bestRally)); } return this.ok; },
  match(g) { return (g.stats ||= { shots: 0, timed: 0, slogTry: 0, slogs: 0, rally: 0, record: false, at: 0 }); },
  counts: (g) => !g.two || !!g.net,
  add(g, k, n = 1) { this.match(g)[k] += n; if (this.counts(g)) this.all[k] += n; },
  result(g, won) { if (g.tallied || !this.counts(g)) return; g.tallied = true; const a = this.all, i = won ? 0 : 1; a[won ? 'won' : 'lost']++; a.run = won ? a.run + 1 : 0; a.best = Math.max(a.best, a.run); (g.duo ? a.duo : g.net ? a.net : g.cup ? a.cup : a.lv[RL.levels.at])[i]++; store.save(); },

  // The short version, for the card after a match.
  summary(g) {
    const s = g?.stats; if (!s || !s.rally) return ''; const rows = [[s.record ? 'Longest rally, a new record' : 'Longest rally', s.rally]];
    if (this.counts(g) && s.shots) rows.push(['Well timed', `${s.timed} of ${s.shots}`], ['Slogs landed', s.slogTry ? `${s.slogs} of ${s.slogTry}` : '0']);
    return `<dl class="stats">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  },
  put(g) { document.querySelector('#card .row')?.insertAdjacentHTML('beforebegin', this.summary(g)); },

  // The whole lot, from the button at the top of the home screen.
  open() {
    const a = this.all, c = cup.state(false), c2 = cup.state(true), n = a.won + a.lost, pc = (x, y) => (y ? `${Math.round((x / y) * 100)}%` : '-'), m = Math.round(a.time / 60), time = m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
    const box = (rows) => `<dl class="stats">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`, part = (t, rows) => `<h3>${t}</h3>${box(rows)}`;
    const lv = a.lv.map(([w, l], i) => [RL.levels.names[i], w, l]).filter(([, w, l]) => w + l), any = n || a.pf + a.pa || a.shots;
    RL.audio.wake(); RL.audio.blip(); RL.ui.show(`<h2>Your stats</h2>${any ? '' : '<p>Play a match and your numbers will show up here.</p>'}<div id="allstats" tabindex="0" role="region" aria-label="Your stats">
      ${part('Matches', [['Played', n], ['Won', a.won], ['Lost', a.lost], ['Win rate', pc(a.won, n)], ['Winning run', a.run], ['Best run', a.best]])}
      ${part('Play', [['Longest rally', a.rally], ['Well timed', pc(a.timed, a.shots)], ['Shots', a.shots], ['Slogs landed', a.slogTry ? `${a.slogs} of ${a.slogTry}` : 0], ['Points won', a.pf], ['Points lost', a.pa], ['Time played', time]])}
      ${part('Tournaments', [['Won', c.wins], ['Best streak', c.best], ['Matches won', a.cup[0]], ['Matches lost', a.cup[1]]])}
      ${a.net[0] + a.net[1] ? part('Online', [['Won', a.net[0]], ['Lost', a.net[1]]]) : ''}
      ${a.duo[0] + a.duo[1] + c2.wins ? part('2v2', [['Won', a.duo[0]], ['Lost', a.duo[1]], ['Tournaments won', c2.wins], ['Best streak', c2.best]]) : ''}
      ${lv.length ? `<h3>Single matches by difficulty</h3><table><thead><tr><th scope="col">Level</th><th scope="col">Won</th><th scope="col">Lost</th></tr></thead><tbody>${lv.map(([t, w, l]) => `<tr><th scope="row">${t}</th><td>${w}</td><td>${l}</td></tr>`).join('')}</tbody></table>` : ''}
    </div>`, [['Done', () => RL.ui.hide()]]); RL.ui.els.card.firstChild.classList.add('wide');
  },
});

// ---------- counting ----------
P.hit = function (k, r, x, z, kind) { hit.call(this, k, r, x, z, kind); const s = S.match(this); s.rally = Math.max(s.rally, this.rally); if (k === this.me && this.rally > 1) { S.add(this, 'shots'); S.add(this, 'timed'); if (kind === 'slog') { S.add(this, 'slogs'); S.add(this, 'slogTry'); } } };
// A mistimed shot is counted as a hit first, so take it back off the well timed ones.
P.full = function (c) { if (this.sq[this.hitter] === this.me && this.rally > 1) { S.add(this, 'timed', -1); if (this.seats[0].swung?.slog) S.add(this, 'slogTry'); } full.call(this, c); };
P.out = function (...a) { // the rally count is wiped for the next point, so look at it first
  const n = this.rally; out.apply(this, a); if (!S.counts(this) || n <= S.all.rally) return; S.all.rally = n; if (n < 6) return;
  S.match(this).record = true; this.after(0.7, () => { if (this.phase !== 'dead' || !this.star) RL.ui.tip(`Your longest rally yet: ${n} hits`); });
};
P.point = function (r, mine) {
  point.call(this, r, mine); const s = S.match(this); if (S.counts(this)) { const a = S.all; a[mine ? 'pa' : 'pf']++; a.time += Math.max(0, Math.round(this.t) - s.at); s.at = Math.round(this.t); }
  if (this.star) S.result(this, this.star === this.me); else if (S.counts(this)) store.save();
};
RL.finish = function (r) { const g = this.current; finish.call(this, r); S.put(g); };
cup.after = function (won, score) { const g = RL.current; if (g?.cup || g?.guest) S.result(g, won); after.call(this, won, score); S.put(g); }; // a forfeit is a loss

// ---------- the button ----------
const b = document.createElement('button'); b.id = 'mystats'; b.title = 'Your stats'; b.setAttribute('aria-label', 'Your stats'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 12h4v8H4zM10 4h4v16h-4zM16 8h4v12h-4z"/></svg>'; b.onclick = () => { b.blur(); S.open(); }; $('tools').prepend(b);
}
