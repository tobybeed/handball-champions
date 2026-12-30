// 2v2 for HANDBALL CHAMPIONS 26: two on each side, first to 11. Load after net.js and before main.js.
//
// Everybody looks after their own quarter of a wider court, so it is always clear whose ball it is. Hitting, timing and scoring are exactly the 1v1 game.
// Any place without a person in it is played by the computer. Three ways to play: with a computer teammate, up to four people on one computer, or online.
// Squares: 0 and 1 are the far side (left, right), 2 and 3 are the near side. Turning the court round swaps 0 with 3 and 1 with 2.
{
const WIDE = 7.4, near = (r) => r > 1;

class Doubles extends Duel {
  lineUp() {
    this.duo = true; this.C = { ...RL.COURT, w: WIDE }; RL.world.wide(WIDE, true); this.pts = [0, 0]; this.srv = 1;
    const you = Kid.look(), mine = this.mySquare(), glows = [this.rival(), you].map(({ glow, glow2 }) => ({ glow, glow2: this.kin(glow, glow2) })), team = this.cast(); // both players on a side share its colour
    this.sq = team.map((who, r) => { const h = this.home(r), me = r === mine; return this.kid({ ...(me ? { player: true, accel: 46 } : { who }), ...(who?.name && !me ? { name: who.name } : {}), ...glows[near(r) ? 1 : 0], pop: true, x: h.x, z: h.z, speed: 5, yaw: near(r) ? Math.PI : 0 }); });
    this.foe = this.sq[1]; this.mate = this.sq[mine ^ 1]; RL.world.tint(this.me); RL.world.court(this.me.glow, this.foe.glow); this.dressBall();
    this.crowd = []; // nobody watches: Toby had the bystanders removed
    this.after(0.15, () => { const [a, b] = this.opening(); RL.ui.call(a, 'big', b); RL.audio.begin(); });
  }
  mySquare() { return 3; } // on the right, so the meter beside you never sits over your teammate
  cast() { return [0, 1, 2, 3].map(() => Kid.deal()); }
  opening() { return ['First to 11', '2 against 2, win by two']; }
  mates(a, b) { return a >= 0 && b >= 0 && near(a) === near(b); }
  get open() { return false; }
  wideBy = 3.1;
  across(r) { return 3 - r; }
  centre(r) { return { x: this.C.x + (r % 2 ? 0.25 : -0.25) * this.C.w, z: this.C.z + (near(r) ? 0.5 : -0.5) * this.C.d }; }
  rankAt(x, z, m = 0.05) { const dx = x - this.C.x, dz = z - this.C.z; return Math.abs(dx) > this.C.w / 2 + m || Math.abs(dz) > this.C.d + m ? -1 : (dz < 0 ? 0 : 2) + (dx < 0 ? 0 : 1); }
  home(r) { const c = this.centre(r); return { x: c.x, z: c.z + (near(r) ? 0.75 : -0.75) }; }
  plates() { this.sq.forEach((k, r) => { const m = RL.world.sign(k.name, this.centre(r).x, 0.02, this.centre(r).z + (near(r) ? 1 : -1) * (this.C.d / 2 - 0.42), 0, 2.4, 0.46, null, k.glow, this.props); m.rotation.x = -Math.PI / 2; }); }
  // The side that wins the point serves next, and its two players take turns.
  serving() { return this.srv * 2 + ((this.pts[this.srv] + 1) % 2); }
  serveAt() { const c = this.centre(this.pickSquare(this.serving())); return { x: c.x + rand(-0.8, 0.8), z: c.z + rand(-0.6, 0.6) }; }
  corner() { return [1.2, 1.05]; }
  pickSquare(i) { return (near(i) ? 0 : 2) + (Math.random() < 0.5 ? 0 : 1); }
  // The stick covers the whole far side, so you choose which of them has to play it. With no direction held it goes to the one straight in front.
  aimAt(r, power, s = Input.world()) {
    const j = 0.15, own = this.sq[r].pos.x < this.C.x ? -1 : 1; let x = Math.abs(s.x) < 0.2 ? own * 1.85 : s.x * 3; if (Math.abs(x) < 0.55) x = 0.55 * (x < 0 ? -1 : 1);
    x += this.C.x + rand(-j, j); const z = this.C.z + (near(r) ? -0.5 : 0.5) * this.C.d + s.z * 1.05 + rand(-j, j) * 0.7; return { r: this.rankAt(x, z, 1), x, z };
  }
  side(i) { return i ? 'your team' : 'them'; }
  label() { return `You and ${this.mate.name}`; }
  outcome(a, b) { return `Your team ${a}, them ${b}`; }
  wonText(i) { return i ? 'Your team wins!' : 'They win'; }
  wonNote(i, a, b) { return `${i ? 'Your team' : 'They'} won ${a} to ${b}.`; }
  point(r, mine) {
    super.point(near(r) ? 1 : 0, mine); const s = this.star; if (!s) return;
    const m = (this.star2 = this.sq[this.sq.indexOf(s) ^ 1]); m.end(); m.look = null; this.starX = s.pos.x + (s.pos.x < m.pos.x ? 1.05 : -1.05); this.after(0.9, () => m.celebrate());
  }
  update(dt) { super.update(dt); const s = this.star, m = this.star2; if (s && m) { m.go(this.starX, s.pos.z, 5.5); m.face = null; m.yawLock = Math.abs(this.starX - m.pos.x) + Math.abs(s.pos.z - m.pos.z) < 0.6 ? -0.05 : undefined; m.look = RL.camera.position; } }
  // Far enough back to see all four. Tall screens need to be further back still.
  camera() {
    const c = this.C, b = this.b.view, s = this.star; if (s) { const p = s.view, x = (p.x + this.starX) / 2; return RL.cam.set(x + 0.3, 1.65, p.z + 4.5, x, 1.05, p.z, 38, 4.5); }
    const t = clamp((1.2 - RL.w / RL.h) / 0.6); RL.cam.set(c.x + (b.x - c.x) * 0.1, 6.2 + t * 2.6, c.z + 11.6 + t * 3, c.x + (b.x - c.x) * 0.13, 1.25, c.z - 0.1 + (b.z - c.z) * 0.06, 47, 4);
  }
  dispose() { super.dispose(); RL.world.wide(RL.COURT.w); }
}

// ---------- you and a computer teammate ----------
RL.games.duo = class extends Doubles {
  static info = {
    name: '2v2', play: '2v2', duo: true, aka: 'You and a teammate, first to 11', a: 'Hit', b: '', c: 'Slog', off: 'Step off', length: 'First to 11',
    how: ['You look after the right half of your side and your teammate has the left. If it lands in your half, it’s yours to hit.', 'Hold left or right to choose which of them has to play it. Deep and short work too.', 'Hit, Slog and the green are the same as one on one.'],
    rule: 'The ball has to bounce on your own side first, then on theirs. Whoever wins the point serves, taking turns. First to 11, win by two.',
  };
};

// ---------- two to four people on one computer ----------
RL.games.duoLocal = class extends Doubles {
  static info = { name: '2v2', play: '2v2', two: true, join: () => RL.duo.local(), aka: '', a: '', b: '', c: '', off: 'Step off', length: 'First to 11', how: [] };
  lineUp() {
    const D = RL.duo; this.two = true; this.people = this.people2(); this.spots = this.places(); super.lineUp(); const n = Math.max(1, this.people.length); this.coop = this.spots.slice(0, n).every(near);
    this.spots.slice(0, n).forEach((r, i) => { this.sq[r].name = (i ? '' : Kid.you.name) || `Player ${i + 1}`; }); this.people.forEach((s) => s.clear()); Input.seats = this.people; this.seats = this.people.map((s, i) => this.seat(this.sq[this.spots[i]], s)); if (!this.seats.length) this.seats = [this.seat(this.me, new Seat(''))];
  }
  people2() { return RL.duo.held(); }
  places() { return RL.duo.spots(); }
  // Everyone after player 1 keeps the same look from match to match until you ask for new ones.
  cast() { const D = RL.duo, team = super.cast(); for (let i = 1; i < 4; i++) team[this.spots[i]] = i < this.people.length ? (D.friends[i] ||= Kid.deal()) : team[this.spots[i]]; return team; }
  lead(i) { return this.sq[this.spots.find((r) => near(r) === !!i)].name; }
  side(i) { return this.coop ? (i ? 'your team' : 'the computer') : `${this.lead(i)}’s team`; }
  label() { return this.coop ? `${this.me.name} and ${this.mate.name}` : `${this.lead(1)} v ${this.lead(0)}`; }
  outText(k, mine) { return this.coop ? super.outText(k, mine) : `Point to ${this.side(mine ? 0 : 1)}`; }
  serveTip(k) { return `${k.name} to serve`; }
  outcome(a, b) { return this.coop ? super.outcome(a, b) : `${a} to ${b}`; }
  wonText(i) { return (this.head = this.coop ? (i ? 'Your team wins!' : 'The computer wins') : `${this.side(i)} wins!`); }
  wonNote(i, a, b) { return `${a} to ${b}.`; }
  rate() { this.head ||= 'Good game'; return 0; }
  dispose() { super.dispose(); Input.seats = null; }
};

// ---------- online ----------
// The same idea as online 1v1 (see net.js), for up to four people. Whoever the ball is going to runs that ball on their own screen and decides what happened to it,
// so nobody's timing ever waits for the internet. The person who started the match also runs any computer players.
// Every hit and every point has the next number in one shared list. Everyone passes on the last few they know, so a message lost between two people still gets there.
// If somebody leaves, freezes or loses their connection, a computer player takes their place. If it was the person who started it, the next person takes over that job.
const WHY = ['Full!', 'Out!', 'Bounced twice!', 'Missed it!', 'Roller!', 'Too far!'], idle = { x: 0, z: 0, m: 0 };
const nums = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v) && Math.abs(v) < 200), slot = (v) => Number.isInteger(v) && v >= 0 && v < 4;
RL.games.duoNet = class extends Doubles {
  static info = { name: '2v2 online', play: '2v2', net: true, two: true, aka: '', a: 'Hit', b: '', c: 'Slog', off: 'Step off', length: 'First to 11', how: [] };
  // m: { id, seats: [{ peer, name, look } or null] by square as the starter sees it, ai: who the computer plays in each square, lvl, host, me, mine }
  lineUp() {
    const N = RL.net, m = (this.m = N.match); this.net = this.two = this.coop = true; this.flip = !near(m.mine); this.left = new Set(); this.keep = RL.levels.at; RL.levels.at = m.lvl; super.lineUp(); this.srv = this.flip ? 0 : 1;
    this.sq.forEach((k, r) => { const s = m.seats[this.turn(r)]; if (s) { k.name = s.name; k.accel = 70; } }); this.me.name = N.clean(Kid.you.name) || 'You'; this.reseat();
    this.log = []; this.seq = this.sentSeq = 0; this.sentAt = 0; this.inbox = new Map(); this.seen = {}; this.away = {}; this.saidAt = -1e9; this.lostT = 0; N.rtt = Math.min(N.rtt, 0.3); N.say();
  }
  turn(r) { return this.flip ? 3 - r : r; } // between squares as the starter sees them and squares as I see them, either way
  mySquare() { return this.turn(this.m.mine); }
  cast() { return [0, 1, 2, 3].map((r) => { const g = this.turn(r), s = this.m.seats[g]; return s ? s.look : { ...CAST[this.m.ai[g]] }; }); }
  serving() { const t = this.flip ? 1 - this.srv : this.srv; return this.turn(t * 2 + ((this.pts[this.srv] + 1) % 2)); }
  serveTip(k) { return k === this.me ? 'Your serve! Press Hit, then return in the green' : `${k.name} to serve`; }
  wonText(i) { return (this.head = super.wonText(i)); }
  rate() { this.head ||= 'Good game'; return 0; }

  // ---- who runs what ----
  host() { return [this.m.host, ...this.m.seats.map((s) => s?.peer)].find((p) => p && !this.left.has(p)) || this.m.me; }
  owner(r) { const s = this.m.seats[this.turn(r)]; return s && !this.left.has(s.peer) ? s.peer : this.host(); }
  own(r) { return this.owner(r) === this.m.me; }
  others() { return this.m.seats.filter((s) => s && s.peer !== this.m.me && !this.left.has(s.peer)); }
  // People I'm watching get a stand-in that follows what their screen says. Computer players I run get no seat, so the game plays them.
  reseat() { const mine = this.seats?.[0] || this.seat(this.me, Input); this.seats = [mine, ...this.sq.map((k, r) => (k === this.me || this.own(r) ? null : { ...this.seat(k, { world: () => idle, consume: () => false, clear() {} }), far: true })).filter(Boolean)]; }
  drop(peer) {
    const s = this.m.seats.find((q) => q?.peer === peer); if (!s || this.left.has(peer) || this.over || this.ended) return; if (peer === this.m.me) return this.gone('The computer took your place');
    this.left.add(peer); this.reseat(); RL.ui.tip(`${s.name} left. The computer takes over`); this.speak(); const k = this.sq[this.recv]; if (k && !this.seatOf(k) && !k.plan) k.plan = { slip: null, delay: 0, off: 0 };
  }

  // ---- sending ----
  speak() {
    const r = (v) => Math.round(v * 100) / 100, s = this.flip ? -1 : 1; this.saidAt = RL.net.now(); if (RL.net.state !== 'on') return;
    const p = this.sq.map((k, i) => (this.own(i) ? [this.turn(i), r((k.pos.x - this.C.x) * s), r((k.pos.z - this.C.z) * s), r(k.vel.x * s), r(k.vel.z * s)] : null)).filter(Boolean);
    RL.net.room.presence({ g: { i: this.m.id, p, pz: RL.paused ? 1 : 0, bye: this.bye ? 1 : 0, dr: this.m.seats.flatMap((q, i) => (q && this.left.has(q.peer) ? [i] : [])), ev: this.log } }).catch(() => {});
  }
  note(e) { this.seq = e.s; this.log.push(e); this.log = this.log.slice(-6); }
  tell(k, d) { const now = RL.net.now(); this.note({ s: this.seq + 1, k, el: this.heardAt ? Math.round(now - this.heardAt) : 0, d }); this.sentSeq = this.seq; this.sentAt = now; this.speak(); }
  onPause() { this.speak(); }

  // ---- hearing ----
  heard() {
    const s = this.flip ? -1 : 1, now = RL.net.now(); for (const who of this.others()) {
      const g = RL.net.peer(who.peer)?.presence.g; if (!g || typeof g !== 'object' || g.i !== this.m.id) continue; this.seen[who.peer] = now;
      for (const e of Array.isArray(g.ev) ? g.ev.slice(-6) : []) if (e && Number.isInteger(e.s) && e.s > this.seq && e.s < this.seq + 50 && !this.inbox.has(e.s) && this.fine(e)) { this.inbox.set(e.s, e); this.heardAt = now; if (this.sentSeq && e.s === this.sentSeq + 1 && e.el > 0) { const t = (now - this.sentAt - e.el) / 1000; if (t > 0 && t < 3) { RL.net.rtt = this.pinged ? lerp(RL.net.rtt, t, 0.4) : t; this.pinged = true; } } }
      for (const p of Array.isArray(g.p) ? g.p.slice(0, 4) : []) if (nums(p, 5) && slot(p[0])) { const r = this.turn(p[0]); if (this.owner(r) === who.peer) this.sq[r].spot = { x: this.C.x + clamp(p[1], -11, 11) * s, z: this.C.z + clamp(p[2], -9, 9) * s, vx: p[3] * s, vz: p[4] * s }; }
      if (!!g.pz !== !!this.away[who.peer]) { this.away[who.peer] = g.pz ? now : 0; if (g.pz && !this.over) RL.ui.tip(`${who.name} has paused`); }
      if (g.bye) this.drop(who.peer); this.heed(who.peer, g.dr);
    }
  }
  // Only whoever runs things can say who has dropped. The next in line can too, once the one who was running things has gone (or that was me, and I've just come back).
  heed(from, dr) {
    const out = (Array.isArray(dr) ? dr.slice(0, 4) : []).filter((i) => slot(i) && this.m.seats[i]).map((i) => this.m.seats[i].peer), h = this.host(); if (!out.length || from !== [this.m.host, ...this.m.seats.map((s) => s?.peer)].find((p) => p && !this.left.has(p) && !out.includes(p))) return;
    if (from === h || h === this.m.me || !RL.net.peer(h) || !this.seen[h] || (this.away[h] && RL.net.now() - this.away[h] > 15000)) out.forEach((p) => this.drop(p));
  }
  fine(e) { const d = e.d; return e.k === 'hit' ? nums(d, 19) && slot(d[17]) && (d[18] === -1 || slot(d[18])) : e.k === 'out' && nums(d, 4) && slot(d[0]); }
  take() {
    while (this.inbox.size && !this.over && !this.ended && this.phase !== 'leave') {
      const n = Math.min(...this.inbox.keys()); if (n <= this.seq) { this.inbox.delete(n); continue; } if (this.phase === 'dead' || this.phase === 'wait') return; // finish this point first
      const e = this.inbox.get(n), d = e.d, C = this.C, g = this.flip ? -1 : 1; this.inbox.delete(n); this.note(e);
      if (e.k === 'out') { const a = clamp(d[2] | 0, 0, 15), b = clamp(d[3] | 0, 0, 15); this.pts = this.flip ? [b, a] : [a, b]; this.ruled = true; this.out(this.turn(d[0]), WHY[d[1]] || 'Out!', this.b.pos.x, this.b.pos.z); this.ruled = false; continue; }
      const b = this.b, [x, y, z, vx, vy, vz, pace, kind, tone, lx, lz, ux, uz, tHit, rise, run, rally] = d, h = this.turn(d[17]), to = d[18] < 0 ? -1 : this.turn(d[18]), f = this.sq[h], name = kind === 2 ? 'slog' : 'normal', at = { x: C.x + x * g, y: clamp(y, 0.12, 3), z: C.z + z * g };
      this.sq.forEach((k) => k.end('carry')); f.end('ready'); const from = b.view.clone(); b.holder = null; b.place(at.x, at.y, at.z); b.off = from.sub(b.pos); this.answering = true; this.hit(f, h, C.x + lx * g, C.z + lz * g, name); this.answering = false;
      this.rally = clamp(rally | 0, 1, 9999); this.recv = to; b.vel.set(vx * g, vy, vz * g); b.pace = clamp(pace, 0.4, 4); const L = { x: C.x + lx * g, z: C.z + lz * g, ux: ux * g, uz: uz * g }; this.land = { ...L, tHit: clamp(tHit, 0.1, 5), rise: clamp(rise, 0.02, 2), at: this.t, sx: L.x + L.ux * run, sz: L.z + L.uz * run };
      this.slogs = name === 'slog' ? Math.min(5, (this.slogs || 0) + 1) : Math.max(0, (this.slogs || 0) - 0.7); this.sq.forEach((k, i) => { k.plan = i === to && !this.seatOf(k) ? this.think(k, i) : null; }); if (to >= 0 && !this.own(to)) this.ease(RL.net.rtt / 2);
      if (tone === 2) RL.ui.float('Mistimed', at); else if (name === 'slog') RL.ui.float('Slog!', at, 'gold');
    }
  }
  // Let the ball take a touch longer here, to cover the time the next message needs to arrive.
  ease(t) { const l = this.land, f = Math.max(0.5, l.tHit / (l.tHit + Math.min(0.5, t))); this.b.pace *= f; l.tHit /= f; l.rise /= f; }
  hit(k, r, x, z, kind = 'normal') { super.hit(k, r, x, z, kind); if (!this.answering) this.fresh = kind; }
  full(c) { super.full(c); if (!this.answering) this.bad = true; }
  post() {
    const b = this.b, l = this.land, C = this.C, g = this.flip ? -1 : 1, r = (v) => Math.round(v * 1000) / 1000; this.tell('hit', [(b.pos.x - C.x) * g, b.pos.y, (b.pos.z - C.z) * g, b.vel.x * g, b.vel.y, b.vel.z * g, b.pace, this.fresh === 'slog' ? 2 : 0, this.bad ? 2 : 1, (l.x - C.x) * g, (l.z - C.z) * g, l.ux * g, l.uz * g, l.tHit, l.rise, Math.hypot(l.sx - l.x, l.sz - l.z), this.rally, this.turn(this.hitter), this.recv < 0 ? -1 : this.turn(this.recv)].map(r));
    this.fresh = null; this.bad = false; if (this.recv >= 0 && !this.own(this.recv)) this.ease(RL.net.rtt);
  }
  // One screen calls each ball: the one it is going to, or the hitter's if it is going to nobody.
  out(r, why, x, z) {
    if (!this.ruled) { if (this.ended || !this.own(this.recv >= 0 ? this.recv : this.hitter)) return; const sw = this.seatOf(this.sq[r])?.swung; if (sw?.tone === 'crisp' && !sw.gone) why = 'Too far!'; const [b, a] = this.pts; this.tell('out', [this.turn(r), Math.max(0, WHY.indexOf(why)), ...(this.flip ? [a, b] : [b, a])]); }
    super.out(r, why, x, z);
  }
  drawMeter(q, i) { if (!q.far) super.drawMeter(q, i); }
  play(q) { if (!q.far) return super.play(q); const f = q.k, b = this.b; this.run(q); if (this.phase === 'play' && this.sq[this.recv] === f) { f.act('ready'); if (Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z) < 1.5) f.reach(b.pos.x, b.pos.y, b.pos.z); } else f.end('ready'); }
  run(q) { if (!q.far) return super.run(q); const f = q.k, s = f.spot; f.face = this.b.pos; if (!s) return f.stop(); f.accel = 70; let x = s.vx + (s.x + s.vx * 0.05 - f.pos.x) * 9, z = s.vz + (s.z + s.vz * 0.05 - f.pos.z) * 9; const v = Math.hypot(x, z); if (v > 11) { x *= 11 / v; z *= 11 / v; } f.want.x = v < 0.15 ? 0 : x; f.want.z = v < 0.15 ? 0 : z; }
  update(dt) { this.take(); if (this.over) return; if (this.phase === 'serve' && !this.own(this.serving())) this.serveT = 0; super.update(dt); if (this.fresh) this.post(); }
  draw() {
    super.draw(); const N = RL.net, now = N.now(), dt = Math.min(0.1, (now - (this.drawnAt || now)) / 1000); this.drawnAt = now; this.began ??= now; if (now - this.saidAt > 50 && !this.over) this.speak(); if (this.over || this.phase === 'leave' || this.ended) return;
    const linked = N.state === 'on' && N.room.connected(); this.lostT = linked ? 0 : this.lostT + dt; if (this.lostT > 2 && !this.warned) { this.warned = true; RL.ui.tip('Reconnecting'); } if (!this.lostT) this.warned = false; if (N.state !== 'on' || this.lostT > 15) return this.gone('Connection lost');
    // If somebody has gone quiet, whoever is running things hands their place to the computer.
    if (!linked) { this.missing = {}; return; } this.missing ||= {}; for (const s of this.others()) { const here = !!N.peer(s.peer); this.missing[s.peer] = here ? 0 : (this.missing[s.peer] || 0) + dt; const stuck = this.missing[s.peer] > 6 || (!this.seen[s.peer] && now - this.began > 15000) || (this.away[s.peer] && now - this.away[s.peer] > 20000); if (stuck && [this.host(), this.next(s.peer)].includes(this.m.me)) this.drop(s.peer); }
  }
  // Who runs things if this person is gone.
  next(peer) { return [this.m.host, ...this.m.seats.map((s) => s?.peer)].find((p) => p && p !== peer && !this.left.has(p)); }
  gone(head) { if (this.ended || this.over) return; this.bye = this.ended = true; this.speak(); this.head = head; this.phase = 'dead'; this.timers = []; this.notes = [`It was ${this.pts[1]} to ${this.pts[0]}.`]; this.kids.forEach((k) => k.stop()); if (RL.paused) { RL.ui.hide(); RL.paused = false; RL.playing = true; } RL.ui.call(head, 'good'); this.after(1.4, () => this.finish(0)); }
  stepOff() { this.bye = this.ended = true; this.speak(); super.stepOff(); }
  dispose() { if (!this.over && !this.ended) { this.bye = true; this.speak(); } if (RL.net.match === this.m) RL.net.match = null; RL.levels.at = this.keep; super.dispose(); }
};

// ---------- menus, and finding each other ----------
// Online, whoever starts a match keeps a table: { id, lvl, s: who sits in each square, ai, go: counts matches, on: being played now }. Everyone else shows which table they are at
// and where they would like to sit. The starter's table is the only one that counts, so everybody sees the same teams.
RL.duo = {
  friends: [], heeded: {}, together: true, seats: [0, 1, 2, 3].map(() => new Seat('')), tb: null, at: null, went: 0, n: 0,
  held() { return this.seats.filter((s) => s.dev); },
  pair() { return this.seats.slice(0, 2); }, // the two playing a tournament together on this computer
  // Tournament: the friend online who has joined me.
  friend() { const p = this.tb?.k && this.tb.s[2] ? RL.net.peer(this.tb.s[2]) : null; return p && { name: RL.net.name(p), look: RL.net.look(p.presence.lk) }; },
  spots() { return this.together ? [3, 2, 1, 0] : [3, 1, 2, 0]; },
  note() { const t = this.tables()[0]; return t ? `${RL.net.name(t.p)} needs players` : 'Online or offline teams'; },
  open() {
    RL.audio.wake(); RL.audio.blip(); RL.net.connect(); RL.ui.show(`<h2>2v2</h2><p class="aka">Two on each side, first to 11</p><p>Play with a friend on your team, or against each other. The computer fills any empty places.</p><div id="ways"><button data-w="duo"><b>On your own</b><small>With a computer teammate</small></button>${RL.phone ? '' : '<button data-w="duoLocal"><b>Same computer</b><small>2 to 4 players</small></button>'}<button data-w="net"><b>Online</b><small id="waynote"></small></button></div>`, [['Back', () => { RL.net.onchange = null; RL.ui.hide(); }]]);
    const w = $('ways'); w.querySelectorAll('button').forEach((b) => (b.onclick = () => { RL.net.onchange = null; b.dataset.w === 'net' ? this.lobby() : RL.free(b.dataset.w); })); w.firstChild.focus({ preventScroll: true });
    const draw = () => { const e = $('waynote'); if (!e) { RL.net.onchange = null; return; } const t = this.tables()[0]; e.textContent = t ? `${RL.net.name(t.p)} needs players` : 'With friends'; }; RL.net.onchange = draw; draw();
  },

  // ---- same computer ----
  local() {
    if (this.ready) { this.ready = false; return RL.start(); } const S = this.seats; S.forEach((s) => { if (/^pad/.test(s.dev) && !Input.pads.some((p) => `pad${p.index}` === s.dev)) s.dev = ''; }); S.sort((a, b) => !a.dev - !b.dev);
    RL.ui.show(`<h2>Same computer</h2><p class="aka">2v2 for 2 to 4 players, first to 11</p>${RL.ui.levels()}<div id="sides" role="group" aria-label="Teams"><button data-t="1">Same team</button><button data-t="0">Against each other</button></div><div id="slots"></div>`, [['Play', () => { if (this.held().length > 1) { this.ready = true; RL.ui.hide(); RL.enter('duoLocal'); } }], ['Change controls', () => { S.forEach((s) => (s.dev = '')); fill(); }], ['New looks', () => { this.friends = []; RL.ui.tip('New looks when you play'); }], ['Back', () => RL.toTitle()]]);
    RL.ui.drawLevels(); const g = RL.current, play = RL.ui.els.card.querySelector('.main'), fill = () => {
      const on = this.held(), spots = this.spots(), rows = Math.min(4, Math.max(2, on.length + 1)); $('sides').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.t === '1') === this.together));
      $('slots').innerHTML = Array.from({ length: rows }, (_, i) => `<div style="--acc:${(near(spots[i]) ? g.me : g.foe).glow}" class="${S[i].dev ? 'in' : ''}"><i></i>${RL.ui.held(S[i].dev)}</div>`).join(''); [...$('slots').children].forEach((d, i) => { d.firstChild.textContent = `${(i ? '' : Kid.you.name) || `Player ${i + 1}`}, team ${near(spots[i]) ? 1 : 2}`; });
      play.disabled = on.length < 2; if (!play.disabled && !$('sides').contains(document.activeElement)) play.focus({ preventScroll: true });
    }, sides = (v) => { this.together = v; RL.audio.wake(); RL.audio.blip(); fill(); };
    $('sides').querySelectorAll('button').forEach((b) => (b.onclick = () => sides(b.dataset.t === '1'))); fill(); Input.was = {};
    Input.joining = (id) => { if (RL.ui.wiping) return; if (id === 'back') return RL.toTitle(); const mine = S.find((s) => s.dev === id), free = S.find((s) => !s.dev); if (mine) { if (/^pad/.test(id) && !play.disabled) play.click(); return; } if (free) { free.dev = id; RL.audio.wake(); RL.audio.blip(); fill(); } }; Input.joining.swap = () => sides(!this.together);
  },

  // ---- online ----
  me() { return RL.net.me()?.peer; },
  // A table somebody else is keeping, if everything about it makes sense.
  table(p) { const t = p?.presence.tb; if (!t || typeof t !== 'object' || typeof t.id !== 'string' || t.id.length > 90 || !t.id.startsWith(`${p.peer}-`)) return null; const s = t.s, sat = Array.isArray(s) ? s.filter(Boolean) : []; if (!Array.isArray(s) || s.length !== 4 || !s.every((v) => typeof v === 'string' && v.length < 90) || new Set(sat).size !== sat.length || !sat.includes(p.peer)) return null; if (!Array.isArray(t.ai) || t.ai.length !== 4 || !t.ai.every((v) => Number.isInteger(v) && CAST[v]) || !Number.isInteger(t.go) || !(Number.isInteger(t.lvl) && t.lvl >= 0 && t.lvl <= 6)) return null; if (t.k && (s[0] || s[1] || s[3] !== p.peer || (t.cup && !RL.cup.fine(t.cup, true)) || (t.on && !t.cup))) return null; return { p, t }; },
  tables(cup) { return RL.net.others().map((p) => this.table(p)).filter((q) => q && !q.t.on && (q.t.k ? !q.t.s[2] : !cup && q.t.s.includes(''))); },
  mine() { return this.at ? this.table(RL.net.peer(this.at.host)) : null; },
  deal() { return shuffle(CAST.map((_, i) => i)).slice(0, 4); },
  start(cup) { const id = `${this.me()}-2v2-${++this.n}-${Math.random().toString(36).slice(2, 7)}`; this.at = null; this.tb = { id, lvl: RL.levels.at, s: ['', '', '', this.me()], ai: this.deal(), go: 0, on: 0, ...(cup ? { k: 'cup', cup: null } : {}) }; RL.net.say({ tb: this.tb, jt: null }); },
  join(q) { this.tb = null; this.at = { host: q.p.peer, id: q.t.id }; this.went = q.t.go; RL.net.say({ tb: null, jt: { id: q.t.id, w: -1 } }); },
  leave() { if (!this.tb && !this.at) return; this.tb = this.at = null; RL.net.say({ tb: null, jt: null }); },
  // Ask for an empty place. The starter just takes it, or swaps with whoever is there, so four friends can still choose teams.
  sit(w) { if (this.tb?.k) return; if (this.tb) { const s = this.tb.s; s[s.indexOf(this.me())] = s[w]; s[w] = this.me(); RL.net.say({ tb: this.tb }); } else if (this.at) RL.net.say({ jt: { id: this.at.id, w, n: (this.asked = (this.asked || 0) + 1) } }); RL.net.changed(); },
  // Starter: seat whoever has come, on your own team first, and clear the places of whoever has gone.
  tend() {
    const t = this.tb, was = JSON.stringify(t.s), here = RL.net.others().filter((p) => p.presence.jt && typeof p.presence.jt === 'object' && p.presence.jt.id === t.id), me = this.me(); t.s = t.s.map((id) => (id === me || here.some((p) => p.peer === id) ? id : ''));
    for (const p of here) { const { w, n } = p.presence.jt, now = t.s.indexOf(p.peer), fresh = this.heeded[p.peer] !== n; this.heeded[p.peer] = n; if (t.k) { if (now < 0 && !t.s[2]) t.s[2] = p.peer; } else if (fresh && slot(w) && w !== now && !t.s[w]) { if (now >= 0) t.s[now] = ''; t.s[w] = p.peer; } else if (now < 0) { const team = near(t.s.indexOf(me)) ? [3, 2, 1, 0] : [1, 0, 3, 2], free = team.find((i) => !t.s[i]); if (free !== undefined) t.s[free] = p.peer; } }
    if (JSON.stringify(t.s) !== was) RL.net.say({ tb: t });
  },
  heard() {
    if (this.tb && !this.tb.on) this.tend(); const q = this.mine(); if (this.at && !q && RL.net.peer(this.at.host)) { this.at = null; RL.net.say({ jt: null }); RL.ui.tip('That match has closed'); }
    if (q && q.t.on && q.t.go !== this.went && q.t.s.includes(this.me()) && !RL.playing && !RL.paused) { this.went = q.t.go; this.begin(q.t, q.p.peer); }
    for (const { p, t } of this.tables()) if (this.told !== t.id && !this.tb && !this.at) { this.told = t.id; RL.ui.tip(t.k ? `${RL.net.name(p)} wants a tournament teammate` : `${RL.net.name(p)} started a 2v2`); RL.audio.point(); } const e = $('duonote'); if (e) e.textContent = this.note();
  },
  play() { const t = this.tb; if (!t || t.s.filter(Boolean).length < 2) return; t.go++; t.on = 1; t.ai = this.deal(); t.lvl = RL.levels.at; if (t.k) { const n = RL.cup.now; t.cup = n.o; t.lvl = n.level; [...n.foe.split('&'), n.o.mate].forEach((q, i) => (t.ai[i] = CAST.findIndex((c) => c.name === q))); } RL.net.say({ tb: t }); this.begin(t, this.me()); },
  begin(t, host) {
    const N = RL.net, me = this.me(), used = {}; const seats = t.s.map((id) => { if (!id) return null; const p = N.peer(id); let name = id === me ? N.clean(Kid.you.name) || 'You' : p ? N.name(p) : 'Player'; used[name] = (used[name] || 0) + 1; if (used[name] > 1) name += ` ${used[name]}`; return { peer: id, name, look: id === me ? Kid.look() : N.look(p?.presence.lk) }; });
    N.match = { duo: true, id: `${t.id}/${t.go}`, seats, ai: t.ai, lvl: t.lvl, host, me, mine: t.s.indexOf(me), ...(t.k ? { cup: JSON.parse(JSON.stringify(t.cup)) } : {}) }; N.onchange = null; RL.audio.wake(); RL.audio.big(); RL.ui.wipe(() => { RL.ui.hide(); RL.enter(t.k ? 'cupNet' : 'duoNet'); });
  },
  // After a match, back to the same table with the same people.
  again() { RL.net.match = null; if (this.tb) { this.tb.on = 0; RL.net.say({ tb: this.tb }); } else RL.net.say(); this.heard(); return () => this.lobby(); },
  lobby() {
    const N = RL.net; RL.audio.wake(); RL.audio.blip(); N.connect(); if (RL.link.gate(() => this.lobby())) return; let shown = '', sig = '';
    const back = () => { N.onchange = null; this.leave(); if (RL.mode === 'title') { RL.ui.hide(); N.changed(); } else RL.toTitle(); }, off = () => { this.leave(); draw(); };
    const page = (kind) => {
      shown = kind; sig = ''; const acts = kind === 'host' ? [['Play', () => this.play()], ['Close match', off]] : kind === 'guest' ? [['Leave', off]] : [['Start a match', () => { if (N.state === 'on' && this.me()) { this.start(); draw(); } }], ['Back', back]];
      RL.ui.show(`<h2>2v2 online</h2>${RL.link.bar()}<p id="netline" aria-live="polite"></p><div id="${kind === 'list' ? 'slots' : 'teams'}"></div>${kind === 'host' ? RL.ui.levels() : ''}`, acts); RL.ui.drawLevels('', () => { this.tb.lvl = RL.levels.at; N.say({ tb: this.tb }); });
    };
    const draw = () => {
      if (shown && !$('netline')) { N.onchange = null; return; } const mine = this.mine(), kind = this.tb ? 'host' : mine?.t.k ? 'cup' : this.at ? 'guest' : 'list';
      if (kind === 'cup') { const now = JSON.stringify([mine.t.cup, mine.t.on, N.name(mine.p)]); if (now === sig && shown === kind) return; shown = kind; sig = now; return RL.cup.watch(mine, off); }
      if (kind !== shown) page(kind); const line = $('netline'), main = RL.ui.els.card.querySelector('.main');
      if (kind === 'list') {
        const on = N.state === 'on' && N.room.connected(), T1 = on ? this.tables() : [], text = N.trouble() || (T1.length ? 'Join a match, or start your own.' : 'Start a match, then your friends join it here on their own screens.'); main.disabled = !on;
        const now = JSON.stringify([text, T1.map(({ p, t }) => [p.peer, N.name(p), t.s.filter(Boolean).length, t.lvl])]); if (now === sig) return; sig = now; line.textContent = text;
        return $('slots').replaceChildren(...T1.map((q) => { const d = document.createElement('div'), i = document.createElement('i'), s = document.createElement('p'), b = document.createElement('button'); d.className = 'peer in'; d.style.setProperty('--acc', N.look(q.p.presence.lk).glow); i.textContent = `${N.name(q.p)}’s ${q.t.k ? 'tournament' : 'match'}`; s.textContent = q.t.k ? 'Needs a teammate' : `${q.t.s.filter(Boolean).length} of 4 players, ${RL.levels.names[q.t.lvl]}`; b.textContent = 'Join'; b.onclick = () => { RL.audio.wake(); RL.audio.blip(); this.join(q); draw(); }; d.append(i, s, b); return d; }));
      }
      const t = this.tb || mine?.t, me = this.me(), n = t?.s.filter(Boolean).length || 0, host = this.tb ? 'you' : mine ? N.name(mine.p) : 'your friend', text = N.trouble() || (!t ? 'Connecting…' : this.tb ? (n < 2 ? (RL.link.on ? 'Waiting for friends. Send them the link or the code, then they tap Join.' : 'Waiting for friends. They tap 2v2, then Online, then Join.') : 'Tap Play when everyone’s in. The computer fills empty places.') : t.on ? 'A match is on. You’ll join the next one.' : `Waiting for ${host} to start.`); if (this.tb) main.disabled = n < 2;
      const names = (t?.s || ['', '', '', '']).map((id) => (!id ? '' : id === me ? `${N.clean(Kid.you.name) || 'You'} (you)` : N.name(N.peer(id)))), now = JSON.stringify([text, names, me, t?.lvl]); if (now === sig) return; sig = now; line.textContent = `${text}${t && !this.tb ? ` Difficulty: ${RL.levels.names[t.lvl]}.` : ''}`;
      $('teams').replaceChildren(...[[3, 2], [1, 0]].map((team, k) => { const d = document.createElement('div'), h = document.createElement('b'); h.textContent = `Team ${k + 1}`; d.append(h, ...team.map((w) => { const b = document.createElement('button'), id = t?.s[w]; b.textContent = names[w] || 'Computer'; const s = document.createElement('small'); s.textContent = id === me && id ? 'Your place' : id ? (this.tb ? 'Tap to swap places' : 'Ready') : 'Tap to sit here'; b.append(s); b.disabled = !!id && id !== me && !this.tb; b.className = id === me && id ? 'me' : id ? 'in' : ''; b.onclick = () => { RL.audio.wake(); RL.audio.blip(); if (id !== me) this.sit(w); }; return b; })); return d; }));
    };
    N.onchange = draw; draw();
  },
};
RL.cup.games(RL.games.duo, RL.games.duoLocal, RL.games.duoNet);
RL.ORDER.splice(2, 0, 'duo');
}
