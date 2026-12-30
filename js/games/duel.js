// 1v1 handball: two squares, you against one opponent, first to 11. Loaded only by the 1v1 page.
// Everything about hitting, bouncing and moving comes from handball.js; this file changes the court, the scoring and the opponent.
RL.COURT = { x: -16, z: 0, s: 3.4, w: 4.8, d: 3.4 }; // w is the width of both squares, d the depth of each
RL.HUB = { x: -16, z: 2.4 };
RL.ORDER = ['duel', 'versus'];

class Duel extends RL.games.handball {
  constructor() { super(); this.marker.material.opacity = 0; } // no ring on the floor here: the meter does that job
  lineUp() { // square 0 is theirs (far), square 1 is yours (near)
    this.pts = [0, 0]; this.srv = 1; const [a, b] = [this.centre(0), this.centre(1)];
    const you = Kid.look(); this.kid({ player: true, pop: true, glow2: this.kin(you.glow, you.glow2), x: b.x, z: b.z, speed: 5, accel: 46, yaw: Math.PI }); this.foe = this.kid({ who: this.rival(), x: a.x, z: a.z, speed: 5, yaw: 0 }); this.sq = [this.foe, this.me];
    RL.world.tint(this.me); RL.world.court(this.me.glow, this.foe.glow); this.dressBall();
    this.crowd = []; // nobody watches: Toby had the bystanders removed
    this.after(0.15, () => { const [a, b] = this.opening(); RL.ui.call(a, 'big', b); RL.audio.begin(); });
  }
  opening() { return ['First to 11', 'Win by two']; }
  // Two colours a long way apart on the colour wheel. Your opponent is dealt a body, then lit in one that can't be mixed up with yours.
  apart(a, b) { const h = (c) => new THREE.Color(c).getHSL({}, THREE.SRGBColorSpace), p = h(a), q = h(b); if (p.l > 0.85 || p.s < 0.2) return 0.4; const d = Math.abs(p.h - q.h); return Math.min(d, 1 - d); }
  // In a match each player keeps to one family of colour, so a second colour that strays too far is swapped for a paler first.
  kin(a, b) { return this.apart(a, b) < 0.12 ? b : `#${new THREE.Color(a).lerp(new THREE.Color('#fff'), 0.25).getHexString()}`; }
  rival() { const me = Kid.look().glow, c = pick(['#ff2b2b', '#ff7a00', '#ffe000', '#2dff3a', '#00e5ff', '#2f6bff', '#a04dff', '#ff2fa0'].map((g) => [g, this.apart(me, g)]).sort((a, b) => b[1] - a[1]).slice(0, 3))[0]; return { ...Kid.deal(), name: 'Opponent', glow: c, glow2: this.kin(c, '#ffffff'), pop: true }; }
  // A ball of light that takes the colour of whoever hit it last.
  dressBall() {
    const b = this.b; b.mesh.material = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff').multiplyScalar(2.4), toneMapped: false }); b.mesh.children[0].material = b.seam = new THREE.MeshBasicMaterial({ toneMapped: false });
    b.blaze = null; b.shadow.material.blending = THREE.AdditiveBlending; b.trail.forEach((t, i) => { t.m.material.blending = THREE.AdditiveBlending; t.m.material.opacity = 0.75 * (1 - i / 12); }); this.shine(this.me, 1);
  }
  shine(k, power, tone = k.glow) { const c = new THREE.Color(tone), b = this.b; RL.neon.ballC.value.copy(c).multiplyScalar(1.5 + power); b.seam.color.copy(c).multiplyScalar(1.6); b.shadow.material.color.copy(c); b.trail.forEach((t) => t.m.material.color.copy(c).multiplyScalar(power)); RL.fx.tone = tone; }
  hit(k, r, x, z, kind) { const slog = kind === 'slog', tone = slog ? '#ffb300' : k.glow; this.shine(k, slog ? 2 : 1.1, tone); RL.audio.spot(k.pos.x, k.pos.z); super.hit(k, r, x, z, kind); RL.audio.here(); if (this.seatOf(k) && this.rally > 1) RL.audio.good(this.rally); const p = this.b.pos; RL.world.ripple(p.x, p.z, tone, slog ? 1.5 : 0.7); if (slog) RL.post.flash(tone, 0.3); }
  bounce(x, z) { RL.world.ripple(x, z, RL.fx.tone || '#fff', this.slog ? 2 : 1.1); RL.audio.spot(x, z); super.bounce(x, z); RL.audio.here(); }
  full(c) { RL.audio.miss(); super.full(c); }
  out(r, ...a) { const w = this.sq[this.across(r)]; super.out(r, ...a); RL.world.ripple(w.pos.x, w.pos.z, w.glow, 2.6); }
  // Who won the point, in their colour, coming from their side of the court. Why they won it goes underneath.
  proud = 1;
  won(r) { return this.mates(r, this.sq.length - 1) ? 0 : 1; }
  announce(r, why, sad, text) { const i = this.won(r), p = [...this.pts]; p[i]++; if (why === 'Missed it!') why = this.sq[r] === this.me ? 'You missed it' : `${this.sq[r].name} missed it`; RL.ui.pointTo({ text, why, sad, near: i === 1, col: this.sq[this.across(r)].glow, score: [p[1], p[0]] }); }
  draw() { super.draw(); RL.neon.ball.value.copy(this.b.view); this.marker.visible = false; const p = this.pts; RL.world.board(this.side(1), this.side(0), [p[1], p[0]], this.phase !== 'wait' && this.rally > 1 ? `Rally ${this.rally}` : this.n?.round || 'First to 11', this.me.glow, this.foe.glow); RL.world.floorU.uWho.value.forEach((v, i) => { const p = this.sq[i]?.view; if (p) v.set(p.x, p.z); else v.set(0, 99); }); }
  dispose() { super.dispose(); RL.neon.ballC.value.set('#000'); RL.neon.ball.value.y = -50; RL.fx.tone = null; RL.world.floorU.uWho.value.forEach((v) => v.set(0, 99)); }
  across(r) { return 1 - r; }
  centre(r) { return { x: this.C.x, z: this.C.z + (r ? 0.5 : -0.5) * this.C.d }; }
  rankAt(x, z, m = 0.05) { const dz = z - this.C.z; return Math.abs(x - this.C.x) > this.C.w / 2 + m || Math.abs(dz) > this.C.d + m ? -1 : dz < 0 ? 0 : 1; }
  home(r) { const c = this.centre(r); return { x: c.x, z: c.z + (r ? 0.75 : -0.75) }; }
  plates() { [this.me].forEach((k) => { const i = 1, m = RL.world.sign(k.name, this.C.x, 0.02, this.centre(i).z + (i ? 1 : -1) * (this.C.d / 2 - 0.42), 0, 2.4, 0.46, null, k.glow, this.props); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; }); }
  tally() { return `${this.pts[1]} : ${this.pts[0]}`; }
  label() { return 'You v them, first to 11'; }

  serving() { return this.srv; }
  serveAt() { const c = this.centre(1); return { x: c.x + rand(-1.1, 1.1), z: c.z + rand(-0.6, 0.6) }; }
  // Every hit makes the rally a little quicker, slogs or not. It climbs steadily, then more gently, and stops before it gets silly.
  tempo() { const r = this.rally; return lerp(RL.mix('react', 0.86, 0.99, 1.06), RL.mix('att', 1.08, 1.42, 1.6), clamp(r / 20)) * (1 + 0.008 * clamp(r - 20, 0, 25)); }
  slipRate() { return Math.max(0, RL.mix('def', 0.24, 0.045, 0.006)); }
  cunning() { return RL.mix('att', 0.1, 0.6, 0.92); }
  corner() { return [1.7, 1.05]; }
  pickSquare(i) { return 1 - i; }
  outText(k, mine) { return mine ? 'Their point' : 'Your point'; }
  // The stick places the ball: left, right, deep or short.
  aimAt(r, power, s = Input.world()) { const c = this.centre(1 - r), j = 0.15; return { r: 1 - r, x: c.x + s.x * 1.65 + rand(-j, j), z: c.z + s.z * 1.05 + rand(-j, j) * 0.7 }; }

  // How the two sides are spoken about: 0 is the far side, 1 is yours.
  side(i) { return i ? 'you' : 'them'; }
  wonText(i) { return i ? 'You win!' : 'They win'; }
  wonNote(i, a, b) { return `${i ? 'You' : 'They'} won ${a} to ${b}.`; }
  // Whoever wins the point serves the next one.
  point(r, mine) {
    const w = 1 - r, p = this.pts, me = this.me; p[w]++; this.srv = w; if (!mine) this.points(1, null, 'Point'); else if (!this.two || this.duo) RL.ui.float('Point +1', this.sq[this.duo ? 1 : 0].view); RL.ui.scored(this.foe && (w ? this.me : this.foe).glow); this.score = p[1]; const top = Math.max(...p), gap = Math.abs(p[0] - p[1]);
    if ((top >= 11 && gap >= 2) || top >= 15) {
      this.phase = 'dead'; const win = p[1] > p[0]; this.notes = [this.wonNote(win ? 1 : 0, Math.max(...p), Math.min(...p))]; this.crowd.forEach((k) => k.act(pick(['nod', 'arms', 'hips'])));
      const party = win || (this.two && !this.coop), star = win ? me : this.foe; RL.ui.call(this.wonText(win ? 1 : 0), party ? 'big' : 'bad', `${p[1]} : ${p[0]}`); RL.audio.cheer(party ? 1 : 0.5); if (party) { RL.audio.big(); RL.fx.confetti(star.pos.x, 1.4, star.pos.z, 60); } const lost = win ? this.foe : me; this.star = star; star.end(); lost.end('fist'); star.stop(); star.look = null; this.after(0.45, () => star.celebrate()); return this.after(3.7, () => this.finish(this.rate()));
    }
    const ahead = p[0] === p[1] ? -1 : p[0] > p[1] ? 0 : 1; if (top >= 10 && ahead >= 0) { RL.audio.tense(); RL.ui.tip(`Match point to ${this.side(ahead)}`); } else if (top >= 10) RL.ui.tip('All square. Win by two'); this.newRally(1.2);
  }
  rate() { const [b, a] = this.pts; return this.steppedOff ? (a > b && a >= 5 ? 1 : 0) : a > b ? (a - b >= 4 ? 3 : 2) : a >= 6 ? 1 : 0; }
  stepOff() {
    const [b, a] = this.pts, f = this.foe, B = this.b; this.recv = -1; this.sendOff({ title: 'Good game', big: a > b, sub: this.outcome(a, b), mid: { x: this.C.x, z: this.C.z + 0.9 }, line: [f, ...this.sq.filter((k) => k !== this.me && k !== f), ...this.crowd], note: `${this.two && !this.net ? 'You both' : 'You'} stepped off at ${a} to ${b}.` });
    B.live = B.rolling = false; B.hold(f); f.quiet = true; f.act('carry');
  }
  outcome(a, b) { return this.two ? `${this.me.name} ${a}, ${this.foe.name} ${b}` : `You ${a}, them ${b}`; }
  // At the end the camera goes in on whoever won.
  update(dt) { super.update(dt); const s = this.star; if (s) { s.stop(); s.face = null; s.yawLock = 0.12; s.look = RL.camera.position; } }
  camera() { const c = this.C, b = this.b.view, s = this.star; if (s) { const p = s.view; return RL.cam.set(p.x + 0.55, 1.55, p.z + 3.5, p.x, 1.12, p.z, 38, 4.5); } RL.cam.set(c.x + (b.x - c.x) * 0.14, 5.2, c.z + 10.4, c.x + (b.x - c.x) * 0.18, 0.75, c.z - 0.1 + (b.z - c.z) * 0.06, 43, 4); }
}
RL.games.duel = class extends Duel {
  static info = {
    name: 'HANDBALL CHAMPIONS 26', title: 'Training', play: 'Training', aka: 'You against the computer, first to 11', spot: { x: -16, z: 3 }, a: 'Hit', b: '', c: 'Slog', off: 'Step off', length: 'First to 11',
    how: ['Run to the ball after it bounces in your square, then press Hit when the meter above you is in the green. It’s green or miss, and the green shrinks on harder levels.', 'Hold a direction to place it: left, right, deep or short. Make them run.', 'Slog is a rocket, but only if you stop the meter in the small gold block. A normal hit back takes the speed off it. Slog a slog and it comes back even faster.'],
    rule: 'Your hit has to bounce in your own square first, then in theirs. Miss it, let it bounce twice or hit it out and they get the point. Win a point and you serve. First to 11, win by two.',
  };
};
// Two people on one computer. Exactly the same game, except that the far side has a person's controls too.
RL.seats = [new Seat(''), new Seat('')]; // who is holding what, kept from match to match
RL.games.versus = class extends Duel {
  static info = { name: '2 players', play: '2 players', two: true, aka: 'Same computer, first to 11', a: '', b: '', c: '', off: 'Step off', length: 'First to 11', how: [] };
  two = true;
  lineUp() {
    super.lineUp(); this.two = true; this.me.name = Kid.you.name || 'Player 1'; this.foe.name = 'Player 2'; Input.seats = RL.seats; Input.seats.forEach((s) => s.clear());
    this.seats = [this.seat(this.me, RL.seats[0]), this.seat(this.foe, RL.seats[1])];
  }
  // Player 2 keeps the same look from match to match until you ask for a new one.
  rival() { const f = RL.friend; return f && this.apart(Kid.look().glow, f.glow) > 0.27 ? f : (RL.friend = super.rival()); }
  plates() { [[this.me, 1], [this.foe, 0]].forEach(([k, i]) => { const m = RL.world.sign(k.name, this.C.x, 0.02, this.centre(i).z + (i ? 1 : -1) * (this.C.d / 2 - 0.42), 0, 2.4, 0.46, null, k.glow, this.props); m.rotation.x = -Math.PI / 2; }); }
  side(i) { return (i ? this.me : this.foe).name; }
  label() { return `${this.side(1)} v ${this.side(0)}`; }
  outText(k) { return `Point to ${(k === this.me ? this.foe : this.me).name}`; }
  serveTip(k) { return `${k.name} to serve`; }
  wonText(i) { return (this.head = `${this.side(i)} wins!`); }
  wonNote(i, a, b) { return `${a} to ${b}.`; }
  point(r, mine) { super.point(r, mine); if (mine) { RL.ui.float('Point +1', this.foe.view); RL.audio.point(); } }
  rate() { this.head ||= 'Good game'; return 0; }
  dispose() { super.dispose(); Input.seats = null; }
};
