// Shared scaffolding for every game: cast, clock, timers, steering and scoring.
class Game {
  constructor() {
    this.scene = RL.scene; this.kids = []; this.balls = []; this.props = new THREE.Group(); this.scene.add(this.props);
    this.t = 0; this.timers = []; this.score = 0; this.clock = 90; this.over = false; this.notes = [];
  }
  kid(o) { const k = new Kid(this.scene, o); this.kids.push(k); if (o.player) this.me = k; return k; }
  ball(o) { const b = new Ball(this.scene, o); this.balls.push(b); return b; }
  after(s, fn) { this.timers.push({ at: this.t + s, fn }); }
  points(n, at, text) { this.score += n; RL.ui.float(`${text ? text + ' ' : ''}+${n}`, at || this.me.view); RL.audio.point(); }
  step(dt) {
    this.t += dt; if (!this.untimed) this.clock = Math.max(0, this.clock - dt);
    const due = this.timers.filter((x) => x.at <= this.t); if (due.length) { this.timers = this.timers.filter((x) => x.at > this.t); due.forEach((x) => x.fn()); }
    if (this.leaving && this.canLeave()) this.stepOff();
    if (this.phase === 'leave') this.leave(dt); else this.update(dt);
    this.kids.forEach((k) => k.step(dt)); this.balls.forEach((b) => b.step(dt)); Kid.separate(this.kids);
    if (this.bounds) this.kids.forEach((k) => { if (!k.free) { k.pos.x = clamp(k.pos.x, this.bounds.x0, this.bounds.x1); k.pos.z = clamp(k.pos.z, this.bounds.z0, this.bounds.z1); } });
  }
  render(alpha, dt) { this.frame = dt; this.kids.forEach((k) => k.render(alpha, dt)); this.balls.forEach((b) => b.render(alpha, dt)); if (this.phase === 'leave') this.leaveCam(); else this.camera(dt); if (this.draw) this.draw(dt); }
  finish(stars) { if (this.over) return; this.over = true; RL.finish({ score: Math.round(this.score), stars, unit: this.unit || 'points', notes: this.notes }); }
  dispose() { this.kids.forEach((k) => k.dispose()); this.balls.forEach((b) => b.dispose()); this.scene.remove(this.props); this.props.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (m.map?.isCanvasTexture) m.map.dispose(); }); }

  // ---- stepping off: finish what you are doing, give a nod and walk out past the others ----
  // Each game says when it is fair to leave (canLeave), what to say (stepOff) and how to score it (rate).
  askLeave() { if (this.phase === 'leave' || this.leaving || this.over) return; this.leaving = true; RL.ui.button3(''); if (!this.canLeave()) RL.ui.tip(this.leaveTip); }
  sendOff({ title, sub, big, mid, line, delay = 0.4, tip = 'nod', bonus = 0, note, then }) {
    const me = this.me; this.phase = 'leave'; this.leaving = false; this.steppedOff = true; this.timers = []; this.untimed = true; this.leaveT = 0; this.off = { mid, delay, tip, big, then, stage: 0 };
    RL.ui.recharge(false); RL.ui.button('a', 'Skip'); RL.ui.button('b', ''); RL.ui.button('c', ''); RL.ui.button3(''); RL.ui.els.stam.hidden = true; Input.clear();
    this.kids.forEach((k) => { k.end(); k.stop(); k.mouthGoal = 0.15; k.free = k.ghost = true; k.post = null; k.onLand = null; k.reachBoth = false; });
    me.yawLock = undefined; if (me.down) me.getUp(); me.stun = me.lungeT = 0;
    this.line = line || this.kids.filter((k) => k !== me).sort((a, c) => dist2(a.pos, mid) - dist2(c.pos, mid)).slice(0, 6);
    this.line.forEach((k, i) => { k.post = { x: mid.x + (i % 2 ? 1.25 : -1.25), z: mid.z + 3.4 + ((i / 2) | 0) * 1.15 }; }); this.exit = { x: mid.x, z: mid.z + 5 + Math.ceil(this.line.length / 2) * 1.15 };
    this.score += bonus; this.notes = [note + (bonus ? ` +${bonus} for going out on top.` : '')]; RL.ui.call(title, big ? 'big' : 'good', sub);
  }
  leave(dt) {
    const me = this.me, o = this.off; this.leaveT += dt; let ready = true;
    this.kids.forEach((k) => {
      if (k === me) return; k.look = me.view; if (k.busy) return; const inLine = this.line.includes(k), d = k.post ? k.go(k.post.x, k.post.z, dist2(k.pos, k.post) > 4 ? 6 : 3.8) : (k.stop(), 0);
      k.face = d < 0.35 ? me.pos : null; if (d < 0.35) { if (!k.quiet && !k.stood) { k.stood = true; k.act(pick(['arms', 'hips', 'nod'])); } } else if (inLine) ready = false;
    });
    if (o.stage === 0 && this.leaveT > o.delay && (ready || this.leaveT > o.delay + 2.4)) o.stage = 1;
    if (o.stage === 1) { me.face = null; const d = me.go(o.mid.x, o.mid.z, dist2(me.pos, o.mid) > 2 ? 4.4 : 2.5, 0.2); if (d < 0.35) { o.stage = 2; me.act(o.tip); RL.audio.cheer(o.big ? 1 : 0.6); this.after(1.25, () => { o.stage = 3; o.then?.(); if (o.big) RL.fx.confetti(o.mid.x, 2, o.mid.z + 3.7, 45); }); } }
    else if (o.stage === 3) { me.face = null; const d = me.go(this.exit.x, this.exit.z, 2.5, 0.2); if (d < 0.35) return this.finish(this.rate()); }
    else { me.stop(); me.face = { x: o.mid.x, z: o.mid.z + 8 }; }
    if (Input.consume('a') && this.leaveT > 1) this.finish(this.rate());
  }
  leaveCam() { const m = this.me.view, c = this.off.mid; RL.cam.set(lerp(c.x, m.x, 0.5) + 1.2, 3.1, Math.max(c.z + 8.6, m.z + 6), lerp(c.x, m.x, 0.7), 0.9, m.z, 42, 2.2); }
  // A clear patch of oval near the player, with room to walk out towards the camera.
  patch() { return { x: clamp(this.me.pos.x, 5.5, 36), z: clamp(this.me.pos.z, -6, 3.5) }; }

  // Sideline camera that leads the player's run, used by the field games.
  follow(k, b, high = 13, back = 13) {
    const lead = 1.6; this.cx = damp(this.cx ?? k.view.x, k.view.x + k.vel.x * 0.35 * lead, 3, this.frame); this.cz = damp(this.cz ?? k.view.z, k.view.z + k.vel.z * 0.2, 3, this.frame);
    const x = clamp(this.cx, b.x0 + 7, b.x1 - 7), z = clamp(this.cz, b.z0 + 6, b.z1 - 5); RL.cam.set(x, high, z + back, x, 0.4, z - 1, 42, 5);
  }
  // Steering: head for a goal while being pushed off course by threats.
  steer(k, gx, gz, threats, speed, range = 4.5, b = this.bounds) {
    let dx = gx - k.pos.x, dz = gz - k.pos.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; let near = null, nd = 99;
    for (const t of threats) {
      if (t.down || t.stun > 0) continue; const tx = t.pos.x + t.vel.x * 0.25 - k.pos.x, tz = t.pos.z + t.vel.z * 0.25 - k.pos.z, td = Math.hypot(tx, tz) || 0.1; if (td < nd) { nd = td; near = t; }
      if (td > range) continue; const ahead = (tx * dx + tz * dz) / td; if (ahead < -0.4) continue;
      const w = ((range - td) / range) ** 1.3 * 2.3, side = dx * tz - dz * tx > 0 ? 1 : -1; // go round, not just away
      dx += (-tx / td) * w * 0.55 + dz * side * w * 0.75; dz += (-tz / td) * w * 0.55 - dx * side * w * 0.75;
    }
    if (b) { const m = 1.6; dz += clamp((b.z0 + m - k.pos.z) / m) * 1.6 - clamp((k.pos.z - b.z1 + m) / m) * 1.6; }
    const l = Math.hypot(dx, dz) || 1; k.move(dx / l, dz / l, speed); return { near, nd };
  }
  // Where to run to meet a moving target.
  lead(k, t, speed) { const d = dist2(k.pos, t.pos), s = clamp(d / Math.max(speed, 1), 0, 0.9) * 0.75; return { x: t.pos.x + t.vel.x * s, z: t.pos.z + t.vel.z * s, d }; }
  // Player running with a sprint bar and a dodge. Returns true on the frame a dodge starts.
  drive(k, dt, { speed = 5.5, sprint = 7.1, dodge = true, rest = 0.75 } = {}) {
    k.stam ??= 1; k.dodgeCd = Math.max(0, (k.dodgeCd || 0) - dt); k.safeT = Math.max(0, (k.safeT || 0) - dt); if (k.busy) return false;
    const s = Input.world(), sprinting = Input.b && s.m > 0.3 && k.stam > 0 && !k.puffed; k.stam = clamp(k.stam + (sprinting ? -dt / 1.9 : dt / 3)); if (k.stam <= 0) k.puffed = true; if (k.stam > 0.3) k.puffed = false;
    k.move(s.x, s.z, sprinting ? sprint : speed); RL.ui.stamina(k.stam, k.puffed);
    if (dodge && k.dodgeCd <= 0 && Input.consume('a')) {
      let dx = s.x, dz = s.z; if (s.m < 0.3) { dx = Math.sin(k.yaw + Math.PI / 2); dz = Math.cos(k.yaw + Math.PI / 2); }
      k.lunge(dx, dz, 10.5, 0.2); k.safeT = 0.3; k.dodgeCd = rest; return true;
    }
    return false;
  }
}
