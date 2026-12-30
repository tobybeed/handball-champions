// Tournament mode, a section of its own in gold. Knockout: lose once and you're out. It picks the level for you: the opener is always Semi-Pro, the final is fixed, and the
// rounds between are drawn at random. Round two is Professional or World Class, and by round three it is World Class at least.
// The first tournament ends with a World Class final. Win it and the next one is bigger, with a Legendary final.
// Win two or more in a row and the final is against Ultimate. Losing any match takes you back to the first one.
// Players are never told how good an opponent is, only that it gets harder. Three in a row unlocks the gold laurel hat.
// 2v2 tournaments work the same way with 8 teams of two, and have their own run, streak and wins. Your teammate is chosen before each match: the computer, somebody
// on this computer, or a friend online. Online, whoever entered keeps the tournament and their friend plays along (see cups at the end, and RL.duo in doubles.js).
{
const CUPS = [
  { name: 'Open Cup', final: 4, rounds: 3 },
  { name: 'Masters Cup', final: 5, rounds: 4 },
  { name: 'Champions Cup', final: 6, rounds: 4 },
];
const ROUND = { 1: 'Final', 2: 'Semi-final', 4: 'Quarter-final', 8: 'Round of 16' }, ME = 'me', MATE = 'mate';
const deal = (final, rounds) => [2, Math.random() < 0.5 ? 3 : 4, ...(rounds > 3 ? [Math.random() < 0.7 ? 4 : 5] : []), final];
const cast = (n) => CAST.find((c) => c.name === n), rounds = (cup, duo) => (duo ? 3 : CUPS[cup].rounds), pair = (n) => n.split('&');
let count = 0;
const T = (RL.cup = {
  duo: false, // which of the two you are looking at
  kind: 'ai', // your teammate in 2v2: 'ai', 'here' or 'net'
  leader: null, // when you are playing in a friend's tournament: their { name, look }
  // What is saved: streak and wins, and the tournament being played (in: who is in each round, first round first. 2v2 teams are 'Kai&Mia', and mate is your computer teammate).
  state(duo) { const d = store.data, key = duo ? 'cup2' : 'cup', c = d[key]; if (!c || typeof c !== 'object') d[key] = { streak: 0, wins: 0, best: 0, on: null }; const s = d[key]; ['streak', 'wins', 'best'].forEach((k) => { if (!Number.isInteger(s[k]) || s[k] < 0) s[k] = 0; }); if (s.on && !this.fine(s.on, duo)) s.on = null; return s; },
  get s() { return this.state(this.duo); },
  fine(o, duo) {
    if (!o || !CUPS[o.cup] || !Number.isInteger(o.cup)) return false; const R = rounds(o.cup, duo), known = (n) => typeof n === 'string' && (duo ? pair(n).length === 2 && pair(n).every(cast) : !!cast(n)); if (duo ? !cast(o.mate) : o.mate !== undefined) return false;
    return Array.isArray(o.lv) && o.lv.length === R && o.lv.every((l) => Number.isInteger(l) && l >= 0 && l <= 6) && Array.isArray(o.in) && o.in.length > 0 && o.in.length <= R && o.in.every((r, i) => Array.isArray(r) && r.length === 2 ** (R - i) && r.filter((n) => n === ME).length === 1 && r.every((n) => n === ME || known(n)));
  },
  next() { return Math.min(2, this.s.streak); },
  start() {
    const cup = this.next(), R = rounds(cup, this.duo), n = 2 ** R, me = Kid.look(), pool = shuffle(CAST.filter((c) => !(c.kind === me.kind && c.topC === me.topC && c.cut === me.cut))).map((c) => c.name), mate = this.duo ? pool.pop() : undefined;
    const all = this.duo ? Array.from({ length: n - 1 }, (_, i) => `${pool[i * 2]}&${pool[i * 2 + 1]}`) : pool.slice(0, n - 1); all.splice((Math.random() * n) | 0, 0, ME); this.s.on = { cup, lv: deal(CUPS[cup].final, R), in: [all], ...(mate ? { mate } : {}) }; store.save();
  },
  // The next match in a tournament.
  view(o) { const row = o.in[o.in.length - 1], i = row.indexOf(ME); return { o, row, foe: row[i ^ 1], level: o.lv[o.in.length - 1], round: ROUND[row.length / 2], final: row.length === 2, cup: CUPS[o.cup], duo: !!o.mate }; },
  get now() { const o = this.s.on; return o && this.view(o); },
  // Your match is over. Everyone else's matches are decided at the same moment.
  settle(won) {
    const s = this.s, o = s.on, n = this.now, row = n.row, out = { ...n, won, cupIndex: o.cup }; if (!won) { out.bracket = o; s.streak = 0; s.on = null; store.save(); return out; }
    const next = []; for (let i = 0; i < row.length; i += 2) next.push(row[i] === ME || row[i + 1] === ME ? ME : row[i + (Math.random() < 0.5 ? 0 : 1)]);
    if (n.final) { out.champion = true; out.bracket = { ...o, in: [...o.in, next] }; s.streak++; s.wins++; s.best = Math.max(s.best, s.streak); s.on = null; } else { o.in.push(next); out.bracket = o; } store.save(); return out;
  },
  // The prize for three tournaments in a row, kept for good.
  get prize() { return this.state(false).best >= 3 || this.state(true).best >= 3; },
  // For the button on the home screen.
  note() { const a = this.state(false), b = this.state(true); return a.on ? `${this.view(a.on).round} next` : b.on ? `2v2 ${this.view(b.on).round.toLowerCase()} next` : a.streak || b.streak ? `${Math.max(a.streak, b.streak)} in a row!` : 'Solo or 2v2 knockout'; },

  // ---- names and faces ----
  mateIs() { const D = RL.duo, o = this.last; return this.kind === 'net' && D.friend() ? D.friend() : this.kind === 'here' ? { name: 'Player 2', look: (D.friends[1] ||= Kid.deal()) } : { name: o?.mate, look: cast(o?.mate) }; },
  who(n) { const me = { name: Kid.you.name || 'You', look: Kid.look() }; return n === ME ? this.leader || me : n === MATE ? (this.leader ? me : this.mateIs()) : { name: n, look: cast(n) }; },
  title(n, duo) { return (n === ME && duo ? [ME, MATE] : pair(n)).map((q) => this.who(q).name).join(' and '); },
  face(n, duo) { const two = n && (n === ME && duo ? [ME, MATE] : pair(n)); return two && two.length > 1 ? `<u>${two.map((q) => `<i data-n="${q}"></i>`).join('')}</u>` : `<i ${n ? `data-n="${n}"` : ''}></i>`; },
  // The draw: a column for each round. A win puts you in the next column.
  bracket(o, lost) {
    this.last = o;
    const duo = !!o.mate, R = rounds(o.cup, duo), cols = []; for (let r = 0; r <= R; r++) {
      const row = o.in[r] || Array(2 ** (R - r)).fill(null), label = r === R ? 'Winner' : ROUND[row.length / 2];
      cols.push(`<div class="col${r === o.in.length - 1 && r < R ? ' now' : ''}"><b>${label}</b><div>${row.map((n) => `<span class="${n === ME ? 'me' : ''}${n === ME && lost && r === o.in.length - 1 ? ' lost' : ''}">${this.face(n, duo)}</span>`).join('')}</div></div>`);
    }
    return `<div id="draw" class="${R < 4 ? 'few' : ''}" style="--n:${2 ** R}">${cols.join('')}</div>`;
  },
  faces() { document.querySelectorAll('#card i[data-n]').forEach((e) => { const p = this.who(e.dataset.n); e.title = p.name; e.setAttribute('role', 'img'); e.setAttribute('aria-label', p.name); RL.editor.picture(e, p.look, 'face'); }); document.querySelectorAll('#card [data-name]').forEach((e) => { e.textContent = this.title(e.dataset.name, e.dataset.duo); }); },
  versus(n) { const d = n.duo ? 1 : '', side = (q) => `<div>${this.face(q, d)}<b data-name="${q}" data-duo="${d}"></b></div>`; return `<div class="vs">${side(ME)}<em>v</em>${side(n.foe)}</div>`; },
  // The badge: the brand's shield in gold, with a handball in the trophy and a laurel round it.
  logo() {
    const g = `cup${++count}`, leaf = (s) => [0, 1, 2, 3, 4, 5].map((k) => { const a = (62 + k * 21) * (Math.PI / 180), x = 60 + s * Math.sin(a) * 61, y = 58 - Math.cos(a) * 58; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.6" ry="11" transform="rotate(${s * (62 + k * 21 - 118)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('');
    return `<svg class="cupLogo" viewBox="-12 0 144 124" aria-hidden="true"><defs><linearGradient id="${g}" x2="0" y2="1"><stop offset="0" stop-color="#fff5b3"/><stop offset=".47" stop-color="#ffd04b"/><stop offset=".57" stop-color="#ffb123"/><stop offset="1" stop-color="#e87a10"/></linearGradient></defs><g fill="url(#${g})">${leaf(1)}${leaf(-1)}</g><path d="M60 5L101 17V60Q101 93 60 114Q19 93 19 60V17Z" fill="#141022" stroke="url(#${g})" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="35" r="14.500" fill="#f5fbff"/><path d="M47 29Q60 38 73 29M60 20.500V34" fill="none" stroke="#141022" stroke-width="2.600"/><path d="M41 48H31Q31 66 47 67M79 48H89Q89 66 73 67" fill="none" stroke="url(#${g})" stroke-width="5"/><path d="M39 42H81V54Q80 74 65 77V85H73L77 95H43L47 85H55V77Q40 74 39 54Z" fill="url(#${g})"/><path d="M60 47.500l3 6.200 6.800.9-5 4.700 1.300 6.700-6.100-3.300-6.100 3.300 1.300-6.700-5-4.700 6.800-.9z" fill="#141022"/></svg>`;
  },
  // Every tournament card has the badge on top and its own gold look.
  show(html, actions) { Input.joining = null; RL.ui.show(`<header>${this.logo()}<b class="cupWord">Tournament</b></header>${html}`, actions); RL.ui.els.card.firstChild.classList.add('wide', 'cup'); this.faces(); },
  home() { return ['Back to the start', () => RL.toTitle()]; },
  // The three cups on the way to the bonus.
  road() { const at = this.next(), on = this.s.on?.cup ?? at; return `<div id="road">${CUPS.map((c, i) => `<div class="${i < on ? 'done' : i === on ? 'now' : ''}"><b>${c.name}</b><small>${i < on ? 'Won' : `${2 ** rounds(i, this.duo)} ${this.duo ? 'teams' : 'players'}`}</small></div>`).join('')}</div>`; },
  // The tournament section: where you enter, and the card before each match.
  open() {
    RL.audio.wake(); RL.audio.blip(); this.leader = null; RL.net.connect(); const n = this.now, s = this.s, duo = this.duo; if (!duo) RL.duo.leave(); this.sync();
    const back = RL.mode === 'title' ? ['Back', () => { RL.net.onchange = null; RL.duo.leave(); RL.ui.hide(); RL.ui.drawPicks(); }] : this.home(), modes = `<div id="sides" role="group" aria-label="Kind of tournament"><button data-m="" aria-pressed="${!duo}">Solo</button><button data-m="1" aria-pressed="${duo}">2v2</button></div>`;
    if (n) this.show(`${modes}<h2>${n.round}</h2><p class="lvl">${n.cup.name}</p>${this.versus(n)}${duo ? '<b id="mateq">Your teammate</b><div id="mates" role="group" aria-label="Your teammate"><button data-w="ai">Computer</button><button data-w="here">Friend here</button><button data-w="net">Friend online</button></div><div id="matepane"></div>' : ''}${this.bracket(s.on)}`, [['Play', () => this.play()], back]);
    else this.show(`${modes}<h2>${CUPS[this.next()].name}</h2><p class="lvl">${2 ** rounds(this.next(), duo)} ${duo ? 'teams of two' : 'players'}, ${rounds(this.next(), duo)} matches, first to 11</p>${this.road()}<p>${duo ? 'Play with a computer teammate, a friend on this computer or a friend online. ' : ''}Lose a match and you’re out.</p><p class="fine">It gets harder as you go. ${this.prize ? 'You’ve unlocked the gold laurel. It’s in Hats and glasses.' : 'Win 3 tournaments in a row for a bonus.'}</p>${s.wins ? `<p class="aka">Tournaments won: ${s.wins}. Best streak: ${s.best}.</p>` : ''}`, [['Enter', () => { this.start(); this.open(); }], back]);
    $('sides').querySelectorAll('button').forEach((b) => (b.onclick = () => { this.duo = !!b.dataset.m; this.open(); $('sides').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); })); RL.net.onchange = null; if (n && duo) this.mates();
  },
  play() { const D = RL.duo; if (!this.duo) return RL.free('cup'); if (this.kind === 'ai') return RL.free('cupDuo'); if (this.kind === 'here') return D.pair().every((s) => s.dev) && RL.free('cupHere'); if (D.friend()) { RL.net.onchange = null; D.play(); } },
  // Choosing who plays beside you.
  mates() {
    const D = RL.duo, N = RL.net, main = RL.ui.els.card.querySelector('.main'), pane = $('matepane'); let sig = '';
    const paint = () => {
      if (!pane.isConnected) { if (N.onchange === paint) N.onchange = null; return; } const k = this.kind; $('mates').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === k)); if (k !== 'here') Input.joining = null;
      if (k === 'net') { const L = RL.link; if (L.here && !L.on && !L.busy && !L.error) return L.host(); if (N.state === 'on' && D.me() && !D.tb && !D.at) { D.start(true); this.sync(); } } else D.leave();
      const pair = D.pair(), friend = D.friend(), others = k === 'net' && !friend ? D.tables(true) : [], ready = k === 'ai' || (k === 'here' ? pair.every((s) => s.dev) : !!friend); main.disabled = !ready;
      const now = JSON.stringify([k, k === 'here' && pair.map((s) => s.dev), friend?.name, N.trouble(), RL.link.code, others.map((q) => q.t.id)]); if (now === sig) return; sig = now;
      if (k === 'ai') pane.innerHTML = '';
      else if (k === 'here') { pane.innerHTML = `<div id="slots">${pair.map((s) => `<div class="${s.dev ? 'in' : ''}"><i></i>${RL.ui.held(s.dev)}</div>`).join('')}</div>${pair.some((s) => s.dev) ? '<button id="unpair">Change controls</button>' : ''}`; [ME, MATE].forEach((q, i) => ($('slots').children[i].firstChild.textContent = this.who(q).name)); if ($('unpair')) $('unpair').onclick = () => { pair.forEach((s) => (s.dev = '')); paint(); }; }
      else {
        pane.innerHTML = `${RL.link.bar()}<p id="netline" aria-live="polite"></p><div id="slots"></div>`; $('netline').textContent = N.trouble() || (friend ? `${friend.name} is in. Tap Play when you’re both ready.` : RL.link.on ? 'Waiting for your friend. Send them the link or the code, then they tap Join.' : 'Waiting for your friend. On their screen they tap 2v2, then Online, then Join.');
        $('slots').replaceChildren(...others.map((q) => { const d = document.createElement('div'), i = document.createElement('i'), s = document.createElement('p'), b = document.createElement('button'); d.className = 'peer in'; i.textContent = `${N.name(q.p)}’s tournament`; s.textContent = 'Needs a teammate'; b.textContent = 'Join'; b.onclick = () => { D.leave(); D.join(q); D.lobby(); }; d.append(i, s, b); return d; }));
      }
      if (k === 'here') { Input.was = {}; Input.joining = (id) => { if (RL.ui.wiping) return; if (id === 'back') return pick('ai'); const mine = pair.some((s) => s.dev === id), free = pair.find((s) => !s.dev); if (mine) { if (/^pad/.test(id) && !free) main.click(); return; } if (free) { free.dev = id; RL.ui.audioTap(); paint(); if (pair.every((s) => s.dev)) main.focus({ preventScroll: true }); } }; }
      this.faces();
    }, pick = (k) => { this.kind = k; if (!RL.link.on) RL.link.error = ''; RL.ui.audioTap(); paint(); };
    $('mates').querySelectorAll('button').forEach((b) => (b.onclick = () => pick(b.dataset.w))); N.onchange = paint; paint();
  },
  // Keep a friend online up to date with the draw.
  sync() { const D = RL.duo; if (D.tb?.k) { D.tb.cup = this.duo ? this.s.on : null; RL.net.say({ tb: D.tb }); } },
  // What a friend sees while the person whose tournament it is gets ready.
  watch(q, leave) {
    const o = q.t.cup, name = RL.net.name(q.p); this.leader = { name, look: RL.net.look(q.p.presence.lk) }; const n = o && this.view(o);
    this.show(`${n ? `<h2>${n.round}</h2><p class="lvl">${n.cup.name}</p>` : '<h2>2v2</h2>'}<p id="netline" aria-live="polite"></p>${n ? this.versus(n) + this.bracket(o) : ''}`, [['Leave', leave]]); $('netline').textContent = q.t.on ? 'A match is on. You’ll join the next one.' : n ? `Waiting for ${name} to start the match.` : `Waiting for ${name} to enter the next tournament.`;
  },
  // The card you see after each match.
  after(won, score) {
    const g = RL.current, net = !!g?.net; if (g?.guest) return this.afterFriend(won, score, g); const r = this.settle(won), s = this.s, team = this.duo; this.sync(); if (net) RL.duo.again();
    if (r.champion) { RL.audio.big(); return this.show(`<h2>${team ? 'Champions!' : 'Champion!'}</h2><p class="lvl">${team ? 'Your team' : 'You'} won the ${r.cup.name}</p><p class="big">${score}</p>${this.bracket(r.bracket)}<p>${s.streak === 1 ? `Next up is the Masters Cup${team ? '' : ', with 16 players'}.` : s.streak === 2 ? 'That’s 2 in a row. One more for the bonus.' : s.streak === 3 ? 'That’s 3 in a row. The gold laurel is yours. Find it in Hats and glasses.' : `That’s ${s.streak} in a row.`}</p>`, [['Next tournament', () => this.open()], this.home()]); }
    if (won) { RL.audio.big(); return this.show(`<h2>You’re through!</h2><p class="lvl">${r.round} won</p><p class="big">${score}</p>${this.bracket(r.bracket)}`, [['Next match', () => this.open()], this.home()]); }
    RL.audio.sad(); this.show(`<h2>Knocked out</h2><p class="lvl">${r.cup.name}, ${r.round.toLowerCase()}</p><p class="big">${score}</p>${this.bracket(r.bracket, true)}<p>${r.cupIndex ? 'You go back to the Open Cup.' : 'Have another go.'}</p>`, [['Try again', () => this.open()], this.home()]);
  },
  // The same for a friend playing in somebody else's tournament. A win in the final counts as a tournament won for them too.
  afterFriend(won, score, g) {
    const n = g.n, champion = won && n.final; if (champion) { this.state(true).wins++; store.save(); } won ? RL.audio.big() : RL.audio.sad(); RL.duo.again();
    this.show(`<h2>${champion ? 'Champions!' : won ? 'You’re through!' : 'Knocked out'}</h2><p class="lvl">${n.cup.name}, ${n.round.toLowerCase()}</p><p class="big">${score}</p><p>Stay here to play the next one with ${this.leader?.name || 'your friend'}.</p>`, [['Stay', () => RL.duo.lobby()], this.home()]);
  },
  // The connection went, so the match is not counted either way.
  lost(head, g) { RL.duo.again(); this.show('<h2 id="won"></h2><p>That match doesn’t count.</p>', g.guest ? [this.home()] : [['Play it again', () => this.open()], this.home()]); $('won').textContent = head; },
});

RL.games.cup = class extends RL.games.duel {
  static info = { name: 'Tournament', play: 'Tournament', cup: true, aka: '', a: 'Hit', b: 'Skim', c: 'Slog', off: 'Forfeit', length: 'First to 11', how: [] };
  cup = true;
  lineUp() { this.n = T.now; this.keep = RL.levels.at; RL.levels.at = this.n.level; super.lineUp(); this.foe.name = T.title(this.n.foe); }
  // The person drawn against you, in a court colour that can't be mixed up with yours. Whoever makes an Ultimate final wears the crown.
  rival() { const c = cast(T.now.foe), g = this.apart(Kid.look().glow, c.glow) >= 0.14 ? c.glow : super.rival().glow; Kid.deal(); Kid.deck = Kid.deck.filter((k) => k.name !== c.name); return { ...c, glow: g, glow2: this.kin(g, '#ffffff'), pop: true, ...(T.now.level === 6 ? { hat: 'crown', hatC: '#f0b93a', hatC2: '#e8443a', back: 'cape', backC: '#6d4bd8' } : {}) }; }
  side(i) { return i ? 'you' : this.foe?.name || 'them'; }
  label() { return this.n.round; }
  opening() { return [this.n.round, `You v ${this.foe.name}`]; }
  wonText(i) { return i ? (this.n.final ? 'Champion!' : 'You win!') : `${this.foe.name} wins`; }
  // Walking out counts as a loss, so ask first.
  askLeave() { RL.pause(); }
  forfeit() { this.over = true; RL.playing = RL.paused = false; RL.ui.button3(''); T.after(false, 'You forfeited'); }
  finish() { if (this.over) return; this.over = true; RL.playing = false; RL.ui.button3(''); const [b, a] = this.pts; T.after(a > b, `${a} : ${b}`); }
  dispose() { super.dispose(); RL.levels.at = this.keep; }
};

// ---------- 2v2 tournament matches: any kind of 2v2 (doubles.js), played for the tournament ----------
RL.cup.games = (duo, local, net) => {
  const make = (Base) => class extends Base {
    static info = { ...Base.info, name: 'Tournament', cup: true, a: Base.info.two && !Base.info.net ? '' : 'Hit', off: 'Forfeit' };
    lineUp() { const m = Base.info.net && RL.net.match; this.n = m ? T.view(m.cup) : T.now; this.guest = !!m && m.host !== m.me; this.cup = !this.guest; if (!m) { this.old = RL.levels.at; RL.levels.at = this.n.level; } super.lineUp(); }
    people2() { return RL.duo.pair(); }
    places() { return [3, 2, 1, 0]; }
    cast() { const t = super.cast(), top = this.n.level === 6 ? { hat: 'crown', hatC: '#f0b93a', hatC2: '#e8443a' } : {}; if (!Base.info.net) { pair(this.n.foe).forEach((q, i) => (t[i] = { ...cast(q) })); if (!Base.info.two) t[2] = cast(this.n.o.mate); } return t.map((k, i) => (i < 2 ? { ...k, ...top } : k)); }
    foes() { return pair(this.n.foe).join(' and '); }
    side(i) { return i ? 'your team' : this.foes(); }
    label() { return this.n.round; }
    opening() { return [this.n.round, `v ${this.foes()}`]; }
    wonText(i) { return i ? (this.n.final ? 'Champions!' : 'Your team wins!') : 'They win'; }
    askLeave() { RL.pause(); }
    forfeit() { this.over = true; RL.playing = RL.paused = false; RL.ui.button3(''); if (this.net) { this.bye = true; this.speak(); } T.after(false, 'You forfeited'); }
    // It is their tournament, so if they go the match is off.
    drop(peer) { if (this.guest && peer === this.m.host && !this.left.has(peer)) return this.gone(`${this.m.seats.find((s) => s?.peer === peer).name} left`); super.drop(peer); }
    finish() { if (this.over) return; this.over = true; RL.playing = false; RL.ui.button3(''); if (this.ended) return T.lost(this.head, this); const [b, a] = this.pts; T.after(a > b, `${a} : ${b}`); }
    dispose() { super.dispose(); if (this.old !== undefined) RL.levels.at = this.old; }
  };
  Object.assign(RL.games, { cupDuo: make(duo), cupHere: make(local), cupNet: make(net) });
};
RL.ORDER.splice(1, 0, 'cup');
}
