// Handball (downball / four square).
// The ball must bounce in your own square first, then in someone else's. Miss it, let it bounce twice or hit it full and you're Dunce.
RL.games.handball = class extends Game {
  static info = {
    name: 'Handball', aka: 'Also called downball or four square', spot: { x: -16, z: 5.6 },
    how: ['Run to the ball after it bounces in your square.', 'Watch the meter above you and press Hit in the green. Hold a direction to aim. It’s green or miss: outside it the ball goes full and you’re out. The green shrinks on harder levels.', 'Slog is a rocket, but only if you stop the meter in the small gold block.'],
    rule: 'Your hit has to bounce in your own square first. Climb from Dunce to King. No clock: play as long as you like, then step off.', a: 'Hit', b: '', c: 'Slog', length: 'Until you step off',
  };
  constructor() {
    super(); this.untimed = true; /* no clock in handball: you play until you step off */ this.C = RL.COURT; this.names = ['King', 'Queen', 'Jack', 'Dunce'];
    this.b = this.ball({ r: 0.12, color: '#d9ec3c', e: 0.8, g: 10.5 }); this.b.onBounce = (x, z) => this.bounce(x, z); this.b.blaze = (on) => { this.b.mesh.material.color.set(on ? '#ff9d00' : '#d9ec3c'); this.b.trail.forEach((t, i) => { t.m.material.color.set(on ? (i < 4 ? '#ffd34d' : '#ff7a1a') : '#fff'); t.m.material.opacity = (on ? 0.6 : 0.22) * (1 - i / 12); }); };
    this.lineUp(); this.seats ||= [this.seat(this.me, Input)]; this.reign = this.best = 0; this.phase = 'wait'; this.plates();
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 32), new THREE.MeshBasicMaterial({ color: '#ffc52e', transparent: true, depthWrite: false })); this.marker.rotation.x = -Math.PI / 2; this.props.add(this.marker);
    this.newRally(0.6);
  }
  // Everyone being played by a person, with the controls they are holding. Usually that is only you.
  seat(k, inp) { return { k, inp, armed: 0, armT: 0, swung: null }; }
  seatOf(k) { return this.seats.find((s) => s.k === k); }
  // The parts the 1v1 game does its own way: who plays, who serves, how fast it gets, how often kids slip and who they hit to.
  lineUp() {
    this.sq = [0, 1, 2].map((i) => { const c = this.centre(i); return this.kid({ x: c.x, z: c.z, speed: 4.5 }); });
    const c = this.centre(3); this.sq.push(this.kid({ player: true, x: c.x, z: c.z, speed: 5, accel: 46 }));
    // A couple of kids waiting on the line, watching
    this.crowd = [[-4.6, 1.6, 1], [4.7, -0.8, 0], [4.9, 1.2, 0]].map(([x, z]) => { const k = this.kid({ x: this.C.x + x, z: this.C.z + z }); k.look = this.b.view; k.face = { x: this.C.x, z: this.C.z }; return k; });
  }
  // Whether two squares are on the same side. On your own, only your square is yours. In 2v2 your teammate's is too.
  mates(a, b) { return a === b; }
  // Four square, where nobody has a side of their own.
  get open() { return this.sq.length > 2; }
  proud = 0.45; // how often winners of a point pump a fist
  wideBy = 2.1; // how far past the middle of a square a wild shot goes
  serving() { return 0; }
  serveAt() { const r = this.pickSquare(0), c = this.centre(r); return { x: c.x + rand(-0.6, 0.6), z: c.z + rand(-0.6, 0.6) }; }
  tempo() { return lerp(RL.mix('react', 0.9, 0.98, 1.03), RL.mix('att', 1.1, 1.45, 1.66), clamp((this.rally + Math.min(8, this.reign * 1.5)) / 22)); }
  // How much faster everything is at this level: the ball, and the feet chasing it.
  get quick() { return RL.levels.quick[RL.levels.at]; }
  slipRate(i) { return RL.mix('def', 0.2, 0, 0) + [0.006, 0.013, 0.024, 0.055][i] * Math.max(0, RL.mix('def', 3, 1, 0.3)); }
  cunning() { return RL.mix('att', 0.1, 0.65, 0.95); }
  corner() { return [0.95, 0.95]; }
  outText(k, mine) { return mine ? 'You\u2019re out' : `${k.name} is out`; }
  // The ball comes to you a little more often than to anyone else, and to the King a little more than the rest.
  pickSquare(i) { const w = this.sq.map((k, q) => (q === i ? 0 : k === this.me ? (q ? 1.75 : 2.3) : q ? 1 : 1.3)); let n = Math.random() * w.reduce((a, b) => a + b, 0); return Math.max(0, w.findIndex((v) => (n -= v) < 0)); }
  centre(r) { const h = this.C.s / 2; return { x: this.C.x + [-h, h, h, -h][r], z: this.C.z + [-h, -h, h, h][r] }; }
  rankAt(x, z, m = 0.05) { const s = this.C.s, dx = x - this.C.x, dz = z - this.C.z; if (Math.abs(dx) > s + m || Math.abs(dz) > s + m) return -1; return dz < 0 ? (dx < 0 ? 0 : 1) : dx < 0 ? 3 : 2; }
  plates() { this.names.forEach((n, i) => { const c = this.centre(i), h = this.C.s / 2, m = RL.world.sign(n, c.x, 0.02, c.z + (i < 2 ? -1 : 1) * (h - 0.42), 0, 1.7, 0.46, null, '#e9e6cf', this.props); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; }); }
  home(r) { const c = this.centre(r); return { x: c.x + (c.x < this.C.x ? -0.75 : 0.75), z: c.z + (c.z < this.C.z ? -0.65 : 0.65) }; }
  myRank() { return this.sq.indexOf(this.me); }
  label() { return this.names[this.myRank()]; }

  leaveTip = 'Last point, then you step off';
  canLeave() { return this.phase === 'wait' || this.phase === 'serve'; }
  rate() { return this.score >= 34 ? 3 : this.score >= 18 ? 2 : this.score >= 7 ? 1 : 0; }
  // Kings hand the ball on before they go, and a waiting kid takes the empty square.
  stepOff() {
    const me = this.me, r = this.myRank(), king = r === 0, b = this.b, C = this.C, rest = this.sq.filter((k) => k !== me), heir = rest[0], sub = this.crowd[1]; this.recv = -1;
    this.sendOff({ title: king ? 'The King steps off' : 'Stepping off', big: king, sub: king ? (this.best > 1 ? `${this.best} points in a row on top` : 'Nobody knocked you out') : `You leave as ${this.names[r]}`, mid: { x: C.x, z: C.z + 0.9 }, line: [...rest.slice(1), this.crowd[0], this.crowd[2]],
      delay: king ? 1.3 : 0.3, bonus: king ? 10 : 0, note: `You stepped off as ${this.names[r]}.`, then: () => (sub.post = this.home(3)) });
    heir.post = this.home(0); heir.quiet = sub.quiet = true; const holder = b.holder === me ? me : heir; if (b.holder !== holder) { b.live = b.rolling = false; b.hold(holder); } holder.act('carry');
    if (holder === me) this.after(0.7, () => { me.end('carry'); me.act('throw'); this.after(0.14, () => { b.holder = null; b.place(b.view.x, b.view.y, b.view.z); b.lobTo(heir.post.x, 0.75, heir.post.z, 0.6); RL.audio.whoosh(0.6); this.after(0.6, () => { b.hold(heir); heir.act('carry'); RL.audio.slap(0.4); }); }); });
  }
  newRally(wait = 1.5) {
    this.phase = 'wait'; this.rally = this.duel = 0; this.slog = this.b.fire = false; this.seats.forEach((q) => (q.armed = 0)); this.sq.forEach((k) => { k.plan = null; });
    this.after(wait, () => { this.phase = 'serve'; this.serveT = 0; const k = this.sq[this.serving()]; this.b.hold(k); k.ballHand = 0; k.act('carry'); if (this.seatOf(k)) RL.ui.tip(this.serveTip(k)); });
  }
  serveTip() { return 'Your serve! Press Hit, then return in the green'; }
  // Works out the push needed for own-square bounce then landing on (tx, tz).
  hit(kid, r, tx, tz, kind = 'normal') {
    const b = this.b, p = b.pos, base = kind === 'slog' ? -1.3 : -3.4;
    const solve = (x, z) => { // softest change of angle that still bounces in the hitter's own square
      const D = Math.hypot(x - p.x, z - p.z) || 0.1, ux = (x - p.x) / D, uz = (z - p.z) / D;
      const plan = (vy) => { const t1 = (vy + Math.sqrt(vy * vy + 2 * b.g * Math.max(0.01, p.y - b.r))) / b.g, up = Math.abs(vy - b.g * t1) * b.e, t2 = (2 * up) / b.g, vh = D / (t1 + t2); return { vy, t1, t2, vh, up, ux, uz, x, z, bx: p.x + ux * vh * t1, bz: p.z + uz * vh * t1 }; };
      const ok = (q) => this.mates(this.rankAt(q.bx, q.bz, -0.08), r) && q.up > 2.1, first = plan(base); if (ok(first)) return first;
      for (let k = 1; k < 40; k++) { const lo = plan(base - k * 0.25); if (ok(lo)) return lo; const hi = plan(base + k * 0.22); if (k < 24 && ok(hi)) return hi; } return null;
    };
    let best = solve(tx, tz);
    if (!best) { // no legal line to that spot: try elsewhere in the same square, then the other squares
      const want = this.rankAt(tx, tz, 0.6), order = [want, ...this.sq.keys()].filter((q, i, a) => q >= 0 && !this.mates(q, r) && a.indexOf(q) === i);
      search: for (const q of order) { const c = this.centre(q); for (const [a, d] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if ((best = solve(c.x + a, c.z + d))) break search; }
    }
    if (!best) { const h = this.centre(r); p.x = lerp(p.x, h.x, 0.5); p.z = lerp(p.z, h.z, 0.5); best = solve(tx, tz) || { vy: base, t1: 0.2, t2: 0.6, vh: 3, up: 3, ux: 0, uz: 0 }; }
    tx = best.x ?? tx; tz = best.z ?? tz; const { ux, uz } = best;
    b.holder = null; b.rolling = false; b.launch(ux * best.vh, best.vy, uz * best.vh);
    const P = RL.levels.power, met = this.rally > 0 && this.slog; this.slog = kind === 'slog'; b.pace = this.tempo() * this.quick;
    // Only a slog can answer a slog with more speed. A normal hit takes the sting out of it, so whoever slogged gets a slower ball back.
    if (this.slog) { this.duel = met ? Math.min(P.most, this.duel + 1) : 0; b.pace = Math.max(1.75 * this.quick, b.pace * 1.5) * (1 + P.build * this.duel); } else { this.duel = 0; if (met) b.pace *= P.block; }
    // Where the ball will be easiest to hit after it lands: used by the other kids and by the player's footwork.
    const up2 = Math.sqrt(best.up ** 2) * b.e, ta = up2 / b.g; this.land = { x: tx, z: tz, ux, uz, tHit: (best.t1 + best.t2 + ta) / b.pace, rise: ta / b.pace, at: this.t, sx: tx + ux * (best.vh * ta + 0.5), sz: tz + uz * (best.vh * ta + 0.5) };
    this.phase = 'own'; this.hitter = r; this.rally++; kid.act('hit', false); kid.reach(p.x, p.y, p.z); kid.hitT = 0.09; kid.hitAt = p.clone();
    b.fire = this.slog; if (this.slog) { RL.fx.spark(p.x, p.y, p.z, 14, '#ffc52e'); RL.audio.crack(); RL.audio.boot(); RL.cam.shake(0.18); } else RL.fx.spark(p.x, p.y, p.z, 4, '#fff');
    RL.audio.slap(0.75); kid.mouthGoal = 0.6; this.after(0.3, () => (kid.mouthGoal = 0.15));
    this.recv = this.rankAt(tx, tz, 0.05); this.sq.forEach((k, i) => { k.plan = i === this.recv && !this.seatOf(k) ? this.think(k, i) : null; }); this.seats.forEach((q) => (q.armed = 0));
  }
  // Decide in advance whether this kid will muck it up, so mistakes look natural.
  think(k, i) {
    if (this.rally === 1) return { slip: null, delay: 0, off: 0, sure: true }; // nobody ever wins a point straight off a serve
    // A clean slog beats almost everyone. Only a kid already standing where it ends up has a real chance.
    if (this.slog) { // From World Class up they start to read it, and slogging every ball teaches them to wait for it.
      this.hot = false; const L = RL.levels.at, near = dist2(k.pos, { x: this.land.sx, z: this.land.sz }) < 0.6, beat = [1, 0.97, 0.92, 0.82, 0.72, 0.54, 0.22][L] - Math.max(0, (this.slogs || 0) - 1) * [0, 0.01, 0.03, 0.05, 0.09, 0.13, 0.15][L];
      return { slip: Math.random() < clamp(near ? beat * 0.45 : beat, 0.12, 1) ? 'late' : null, delay: 0, off: 1.1 };
    }
    const far = Math.max(0, dist2(k.pos, { x: this.land.sx, z: this.land.sz }) - 1.6) * 0.07, p = clamp(this.slipRate(i) + (this.b.pace / this.quick - 0.98) * RL.mix('react', 0.3, 0.11, 0.04) + far * RL.mix('mark', 1.8, 0.8, 0.25) + (this.hot ? RL.mix('react', 0.32, 0.13, 0.05) : 0), 0, 0.72) * RL.levels.slip[RL.levels.at]; this.hot = false;
    const slip = Math.random() < p ? pick(['late', 'late', 'late', 'late', 'late', 'late', 'late', 'late', 'wide', 'wide', 'wide', 'full']) : null; return { slip, delay: rand(-0.03, 0.06), off: slip === 'late' ? rand(0.7, 1.1) : 0 };
  }
  aimAt(r, power, s = Input.world()) { // target square in the direction being held
    let best = -1, bs = -9;
    for (let i = 0; i < this.sq.length; i++) { if (i === r) continue; const c = this.centre(i), h = this.centre(r), d = Math.hypot(c.x - h.x, c.z - h.z), dot = s.m > 0.25 ? ((c.x - h.x) * s.x + (c.z - h.z) * s.z) / d : i === (r === 0 ? 2 : 0) ? 1 : 0; if (dot > bs) { bs = dot; best = i; } }
    const c = this.centre(best), push = s.m > 0.25 ? power : 0; const j = 0.12;
    return { r: best, x: c.x + s.x * push + rand(-j, j), z: c.z + s.z * push + rand(-j, j) };
  }
  // A slog goes to the corner furthest from whoever has to get it, or where you point it in 1v1.
  slogAt(r, s = Input.world()) { const a = this.aimAt(r, 1, s), c = this.centre(a.r), [cx, cz] = this.corner(), t = this.sq[a.r].pos; if (!this.open && s.m > 0.25) return { r: a.r, x: c.x + s.x * cx, z: c.z + s.z * cz }; const f = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => ({ r: a.r, x: c.x + p * cx, z: c.z + q * cz })); return f.sort((p, q) => dist2(q, t) - dist2(p, t))[0]; }
  // Off the hand and straight into someone else's square without bouncing in your own first.
  full(c) { const b = this.b, T = 0.62; b.pace = Math.min(b.pace, 1.1); b.vel.set((c.x - b.pos.x) / T, 2.2, (c.z - b.pos.z) / T); }
  // Green or miss, from the first press only (no mashing). The width depends on the level and the shot. A ball that dies quickly
  // has no time for a late swing, so there the green sits a little earlier instead of promising time you don't have.
  windows() { const L = RL.levels, late = Math.min(0.2, this.land.rise * 0.75), win = (w, cap = late) => { const b = Math.min(w, cap); return [w * 2 - b, b]; }; return (this.land.win ||= { hit: win(L.hit[L.at]), slog: win(L.slog[L.at], late * L.power.late) }); }
  green(e, slog) { const [a, b] = this.windows()[slog ? 'slog' : 'hit']; return e >= -a && e <= b; }
  bounce(x, z) {
    if (this.b.fire) { RL.fx.dust(x, z, 9, 1); RL.cam.shake(0.18); }
    if (this.phase === 'own') { const r = this.rankAt(x, z); if (this.mates(r, this.hitter)) this.phase = 'travel'; else this.out(this.hitter, r >= 0 ? 'Full!' : 'Out!', x, z); }
    else if (this.phase === 'travel') {
      const r = this.rankAt(x, z); if (r < 0) return this.out(this.hitter, 'Out!', x, z); if (this.mates(r, this.hitter)) return this.out(r, 'Bounced twice!', x, z);
      const to = this.recv >= 0 && this.mates(this.recv, r) ? this.recv : r; this.phase = 'play'; this.recv = to; this.landT = this.t; if (!this.seatOf(this.sq[to]) && !this.sq[to].plan) this.sq[to].plan = this.think(this.sq[to], to);
    } else if (this.phase === 'play') this.out(this.recv, 'Missed it!', x, z);
  }
  out(r, why, x, z) {
    this.phase = 'dead'; const k = this.sq[r], mine = this.mates(r, this.myRank()), was = this.myRank(); const sw = this.seatOf(k)?.swung; if (sw?.tone === 'crisp' && !sw.gone) why = 'Too far!'; // your timing was fine, you just couldn't get there
    const sad = mine && (!this.two || this.coop); this.announce(r, why, sad, this.outText(k, mine)); RL.slow(0.35, 0.5); RL.cam.shake(0.3); RL.fx.dust(x, z, 8, 1); k.act('sad'); this.after(1.2, () => (k.mouthGoal = 0.15));
    if (sad) RL.audio.sad(); else { RL.audio.cheer(0.6); this.crowd.forEach((c) => Math.random() < 0.3 && c.act('nod')); } if (Math.random() < this.proud) this.sq.filter((q, i) => !this.mates(i, r)).forEach((q) => q.act('fist'));
    this.after(0.95, () => {
      this.b.live = false; this.b.rolling = false; this.point(r, mine, was);
    });
  }
  announce(r, why, sad, sub) { RL.ui.call(why, sad ? 'bad' : 'good', sub); }
  // Whoever is out goes to Dunce and everyone below moves up.
  point(r, mine, was) {
      const k = this.sq[r]; if (r < 3) { this.sq.splice(r, 1); this.sq.push(k); }
      const now = this.myRank(); this.reign = now === 0 && !mine ? this.reign + 1 : 0; this.best = Math.max(this.best, this.reign); if (!mine) this.points([5, 3, 2, 1][now], null, this.names[now]);
      if (now < was) { RL.ui.tip(now === 0 ? 'You’re King! Now stay there' : `Moved up to ${this.names[now]}`); if (now === 0) { RL.audio.big(); this.me.act('fist'); RL.fx.confetti(this.me.pos.x, 1.4, this.me.pos.z); } }
      this.newRally(1.35);
  }
  update(dt) {
    const b = this.b; this.sq.forEach((k) => { k.look = b.view; k.hitT = Math.max(0, (k.hitT || 0) - dt); if (k.hitT > 0) k.reach(k.hitAt.x, k.hitAt.y, k.hitAt.z); });
    if (this.phase === 'wait' || this.phase === 'dead') {
      if (this.phase === 'dead') this.seats.forEach((q) => q.inp.clear()); // a press just before your serve still counts
      this.sq.forEach((k, i) => { if (this.phase === 'dead') return k.stop(); const h = this.home(i); k.go(h.x, h.z, 4.6); k.face = Math.hypot(h.x - k.pos.x, h.z - k.pos.z) < 0.5 ? this.C : null; }); return;
    }
    if (this.phase === 'serve') {
      this.serveT += dt; const si = this.serving(), k = this.sq[si], q0 = this.seatOf(k); k.stop(); k.face = this.C; this.sq.forEach((q, i) => { if (i !== si && !this.seatOf(q)) { const h = this.home(i); q.go(h.x, h.z); q.face = this.C; } });
      this.seats.forEach((q) => q !== q0 && this.run(q)); let shot = null;
      if (q0) { const a = q0.inp.consume('a'), c = q0.inp.consume('c'); if (a || c || this.serveT > 5) shot = this.aimAt(si, 0.6, q0.inp.world()); }
      else if (this.serveT > 0.75) shot = this.serveAt();
      if (shot) { k.end('carry'); b.place(b.view.x, Math.max(0.6, b.view.y), b.view.z); this.hit(k, si, shot.x, shot.z); } return;
    }
    // A ball that stops bouncing is a roller, and the last kid to touch it is out.
    if (b.rolling) return this.phase === 'play' ? this.out(this.recv, 'Missed it!', b.pos.x, b.pos.z) : this.out(this.hitter, 'Roller!', b.pos.x, b.pos.z);
    // other kids
    this.sq.forEach((k, i) => {
      if (this.seatOf(k)) return; k.face = b.pos;
      if (this.recv === i && this.phase !== 'dead' && i !== this.hitter) {
        const pl = k.plan, late = pl?.slip === 'late'; k.go(this.land.sx + (late ? -this.land.ux * pl.off : 0) + this.land.uz * 0.22, this.land.sz + (late ? -this.land.uz * pl.off : 0) - this.land.ux * 0.22, RL.mix('react', 4.7, 5.2, 5.9) * this.quick * (pl?.sure ? 1.5 : 1), 0.35);
        if (this.phase === 'play') {
          k.act('ready'); const due = this.t >= this.land.at + this.land.tHit + (pl?.delay || 0), d = Math.hypot(b.pos.x - k.pos.x, b.pos.z - k.pos.z);
          if (d < 1.4) k.reach(b.pos.x, b.pos.y, b.pos.z);
          if (due && d < (pl?.sure ? 2.2 : 1.25) && b.pos.y < 1.6) { if (late) { if (!pl.swung) { pl.swung = true; k.act('hit'); RL.audio.whoosh(0.7); } } else { k.end('ready'); this.npcHit(k, i, pl?.slip); } }
        }
      } else { k.end('ready'); const h = this.home(i); k.go(h.x, h.z, 3.6); }
    });
    this.seats.forEach((q) => this.play(q));
  }
  // One person's turn at the controls.
  play(q) {
    const b = this.b, me = q.k, my = this.sq.indexOf(me); this.run(q);
    const coming = this.recv === my && this.hitter !== my, A = q.inp.consume('a', 0.05), S = q.inp.consume('c', 0.05), ideal = this.land.at + this.land.tHit;
    // The first press is the one that counts. A swing a whole second early is just a practice swing.
    if (A || S) { if (coming && this.t - ideal > -METER.from) { if (!q.armed) { q.armed = S ? 2 : 1; q.armT = this.t; const e = this.t - ideal; q.swung = { e, slog: S, win: this.windows(), tone: this.green(e, S) ? 'crisp' : 'full' }; } } else { me.act('hit'); RL.audio.whoosh(0.6); } }
    if (coming) me.act('ready'); else me.end('ready');
    if (this.phase === 'play' && coming) {
      const d = Math.hypot(b.pos.x - me.pos.x, b.pos.z - me.pos.z), since = this.t - this.landT;
      if (d < 1.5) me.reach(b.pos.x, b.pos.y, b.pos.z);
      if (q.armed && d < 1.5 && since > 0.09 && b.pos.y < 1.75) {
        const s = q.inp.world(), e = q.armT - ideal, slog = q.armed === 2, good = this.green(e, slog), at = { x: b.pos.x, y: b.pos.y, z: b.pos.z }; me.end('ready'); if (q.swung) q.swung.gone = this.t + 0.45;
        if (!good) { const a = this.aimAt(my, 0.3, s); this.hit(me, my, a.x, a.z); this.full(this.centre(a.r)); RL.ui.float(e < 0 ? 'Too early' : 'Too late', at); return; }
        const kind = slog ? 'slog' : 'normal', a = slog ? this.slogAt(my, s) : this.aimAt(my, 0.65, s);
        if (kind === 'slog') { RL.ui.float('Slog!', at, 'gold'); RL.hitstop(0.045); RL.cam.kick(1.6); }
        else { RL.ui.float('Green!', at, 'green'); RL.hitstop(0.03); RL.cam.kick(1.2); RL.fx.spark(at.x, at.y, at.z, 10); this.hot = Math.random() < 0.6; }
        this.slogs = kind === 'slog' ? Math.min(5, (this.slogs || 0) + 1) : Math.max(0, (this.slogs || 0) - 0.7); this.hit(me, my, a.x, a.z, kind); if (!slog) { b.pace *= 1.05; if (this.two) { this.land.tHit /= 1.05; this.land.rise /= 1.05; } }
      }
    }
  }
  npcHit(k, i, slip) {
    const r = this.pickSquare(i), [cx, cz] = this.corner(), c = this.centre(r), h = this.centre(i); let x = c.x + rand(-0.8, 0.8), z = c.z + rand(-0.8, 0.8);
    // Most of the time they look for the corner you are not standing in.
    if (!slip && Math.random() < this.cunning()) { const t = this.sq[r].pos, far = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: c.x + a * cx, z: c.z + b * cz })).sort((a, b) => dist2(b, t) - dist2(a, t))[Math.random() < 0.7 ? 0 : 1]; x = far.x + rand(-0.2, 0.2); z = far.z + rand(-0.2, 0.2); }
    if (slip === 'wide') { const dx = c.x - h.x, dz = c.z - h.z, l = Math.hypot(dx, dz); x += (dx / l) * this.wideBy; z += (dz / l) * this.wideBy; }
    // From World Class up they can slog too.
    if (!slip && this.rally > 2 && Math.random() < [0, 0, 0, 0, 0.05, 0.1, 0.16][RL.levels.at]) { RL.ui.float('Slog!', this.b.pos, 'gold'); return this.hit(k, i, x, z, 'slog'); }
    this.hit(k, i, x, z);
    if (slip === 'full') this.full(c);
  }
  run(q) {
    const s = q.inp.world(), me = q.k, my = this.sq.indexOf(me); let x = s.x * 5, z = s.z * 5; me.face = this.b.pos; this.assist = false;
    // Your feet do most of the work of getting to the ball, leaving the stick free to aim.
    if (this.recv === my && this.hitter !== my && this.phase !== 'serve') { const dx = this.land.sx - me.pos.x, dz = this.land.sz - me.pos.z, d = Math.hypot(dx, dz), w = q.armed ? 1 : s.m < 0.2 ? 0.92 : 0.75, left = Math.max(0.05, this.land.at + this.land.tHit - this.t), v = Math.min(clamp((d - 0.6) / left / this.quick, 5.3, 7.4) * this.quick, d * 8) * w; // a longer way to go gets a faster run
      me.accel = 64; x = x * (1 - w) + (d > 0.05 ? (dx / d) * v : 0); z = z * (1 - w) + (d > 0.05 ? (dz / d) * v : 0); }
    else me.accel = 46;
    me.want.x = x; me.want.z = z;
  }
  draw() {
    this.seats.forEach((q, i) => this.drawMeter(q, i));
    const on = this.recv === this.myRank() && (this.phase === 'own' || this.phase === 'travel' || this.phase === 'play') && this.hitter !== this.recv; this.marker.visible = on;
    if (on) { const left = this.land.at + this.land.tHit - this.t, s = 1 + clamp(left, 0, 1) * 2.6; this.marker.position.set(this.land.x + this.land.ux * 0.6, 0.03, this.land.z + this.land.uz * 0.6); this.marker.scale.set(s, s, 1); this.marker.material.opacity = 0.95 - clamp(left) * 0.6; }
  }
  // Always the same distance to the right of your own head, wherever you run, so you know where to look. Stops dead where you swung.
  drawMeter(q, i) {
    if ((!RL.playing && !RL.paused) || this.phase === 'leave') return RL.ui.meter(null, i); const s = q.swung, my = this.sq.indexOf(q.k), col = q.k.glow, coming = this.recv === my && this.hitter !== my && ['own', 'travel', 'play'].includes(this.phase); if (s && !s.gone && !coming) s.gone = this.t + 0.3;
    if (s && !(this.t > s.gone)) return RL.ui.meter({ ...s, col }, i); q.swung = null; if (!coming) return RL.ui.meter(null, i);
    const e = this.t - this.land.at - this.land.tHit; RL.ui.meter({ e: clamp(e, -METER.from, 0.3), win: this.windows(), col, at: q.k.view, home: this.centre(my), idle: e <= -METER.from }, i);
  }
  camera() { const c = this.C, b = this.b.view; RL.cam.set(c.x + (b.x - c.x) * 0.1, 6.9, c.z + 9.6, c.x + (b.x - c.x) * 0.16, 0.3, c.z + 0.15 + (b.z - c.z) * 0.08, 42, 4); }
};
