// Core: maths, springs, input, sound, camera, particles, ball physics.
// Everything hangs off the global RL object so the files load as plain scripts.
const RL = (window.RL = { games: {} });
// iPhones and other touch-only devices get their own lighter graphics: about 720p, small shadows, no floor reflections. They close pages that use too much memory.
RL.phone = matchMedia('(hover: none) and (pointer: coarse)').matches;

// ---------- maths ----------
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)); // same result at any frame rate
const wrapAngle = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const dampAngle = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); // ground distance

class Spring {
  constructor(x = 0, stiffness = 180, damping = 16) { this.x = x; this.v = 0; this.k = stiffness; this.c = damping; }
  update(target, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += ((target - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; }
    return this.x;
  }
}

RL.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- input: keyboard, gamepad and touch become one stick and two buttons ----------
const Input = (RL.input = {
  x: 0, y: 0, a: false, b: false, touch: false,
  keys: {}, stick: { x: 0, y: 0 }, tap: {}, pressedAt: { a: -9, b: -9, c: -9 }, now: 0,
  press(k) { this.pressedAt[k] = this.now; },
  // True once per press, and forgives a press that came slightly early (or a slow frame).
  consume(k, window = 0.14) {
    if (this.now - this.pressedAt[k] <= Math.max(window, (this.frameDt || 0) * 1.6)) { this.pressedAt[k] = -9; return true; }
    return false;
  },
  clear() { this.pressedAt.a = this.pressedAt.b = this.pressedAt.c = -9; },
  poll() {
    const k = this.keys;
    let x = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0);
    let y = (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0);
    let a = !!(k.Space || k.KeyJ), b = !!(k.ShiftLeft || k.ShiftRight || k.KeyK);
    if (this.stick.x || this.stick.y) { x = this.stick.x; y = this.stick.y; }
    const g = this.pad(); if (g) { if (g.x || g.y) { x = g.x; y = g.y; } a = a || g.a; b = b || g.b; }
    a = a || !!this.tap.a; b = b || !!this.tap.b;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    this.x = x; this.y = y; this.a = a; this.b = b;
  },
  // Xbox controller: left stick or D-pad moves. A is a; X, B or either trigger is b; Y is c. View steps off, Menu pauses.
  // Touching the controller switches the buttons on screen to Xbox ones; the keyboard, mouse or a finger switches them back.
  held: [], last: null, device: 'keys',
  pad() {
    let list = []; try { list = [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected); } catch { return null; } // blocked by the page we're embedded in
    const down = (p) => p.buttons.map((q) => q.pressed || q.value > 0.4); this.pads = list; if (this.joining || (this.seats && RL.playing)) return this.many(list, down);
    const p = list.find((q) => q.buttons.some((z) => z.pressed)) || list.find((q) => q.index === this.padId) || list[0]; if (!p) { this.held = []; return null; }
    const d = down(p), was = this.padId === p.index ? this.held : [], hit = (...n) => n.some((i) => d[i] && !was[i]); this.padId = p.index; this.held = d;
    const { x, y, m } = this.lean(p, d);
    // Only a fresh press or a real push of the stick counts as picking it up. A controller lying there, or with a stuck stick, is ignored.
    const [ox, oy] = this.last || [p.axes[0] || 0, p.axes[1] || 0], moved = m > 0.5 && Math.hypot((p.axes[0] || 0) - ox, (p.axes[1] || 0) - oy) > 0.25; if (moved || m < 0.5 || !this.last) this.last = [p.axes[0] || 0, p.axes[1] || 0];
    if (moved || d.some((v, i) => v && !was[i])) this.use('pad'); if (this.device !== 'pad') return null;
    if (RL.playing) { if (hit(0)) this.press('a'); if (hit(1, 2, 6, 7)) this.press('b'); if (hit(3)) this.press('c'); if (hit(8)) RL.current.askLeave?.(); if (hit(9)) RL.pause(); } else RL.ui?.padMenu?.(x, y, hit);
    return { x, y, a: !!d[0], b: !!(d[1] || d[2] || d[6] || d[7]) };
  },
  // Which way a controller is pushed.
  lean(p, d) {
    let x = p.axes[0] || 0, y = -(p.axes[1] || 0); const m = Math.hypot(x, y); if (m < 0.2) x = y = 0; else { const k = Math.min(1, (m - 0.2) / 0.72) / m; x *= k; y *= k; } // a dead zone, then smooth from nothing to full
    if (d[12] || d[13] || d[14] || d[15]) { x = (d[15] ? 1 : 0) - (d[14] ? 1 : 0); y = (d[12] ? 1 : 0) - (d[13] ? 1 : 0); } return { x, y, m };
  },
  // Two players at once. Each seat has its own device: 'left' or 'right' of the keyboard, or 'pad0', 'pad1' and so on.
  seats: null, joining: null, was: {}, pads: [],
  many(list, down) {
    for (const p of list) {
      const id = `pad${p.index}`, d = down(p), old = this.was[id] || d, hit = (...n) => n.some((i) => d[i] && !old[i]); this.was[id] = d;
      if (this.joining) { if (hit(0)) this.joining(id); else if (hit(1)) this.joining('back'); else if (hit(2)) this.joining.swap?.(); else if (hit(4)) RL.ui.stepLevel(-1); else if (hit(5)) RL.ui.stepLevel(1); continue; }
      const s = this.seats.find((q) => q.dev === id); if (!s) continue; const l = this.lean(p, d); s.x = l.x; s.y = l.y;
      if (hit(0)) s.press('a'); if (hit(1, 2, 6, 7)) s.press('b'); if (hit(3)) s.press('c'); if (hit(8)) RL.current.askLeave?.(); if (hit(9)) return RL.pause(), null;
    }
    return null;
  },
  use(d) { if (d === this.device) return; this.device = d; RL.ui?.prompts?.(); },
  // Stick direction turned into ground directions for the current camera.
  world() {
    const yaw = RL.cam.yaw, s = Math.sin(yaw), c = Math.cos(yaw);
    return { x: this.x * c - this.y * s, z: -this.x * s - this.y * c, m: Math.hypot(this.x, this.y) };
  },
});
const HALVES = { left: { x: ['KeyA', 'KeyD'], y: ['KeyS', 'KeyW'], a: 'Space', b: 'ShiftLeft', c: 'KeyG' }, right: { x: ['ArrowLeft', 'ArrowRight'], y: ['ArrowDown', 'ArrowUp'], a: 'Slash', b: 'Period', c: 'Comma' } };
// One player's controls when two are playing. It answers the same questions as Input itself.
class Seat {
  constructor(dev) { this.dev = dev; this.x = this.y = 0; this.pressedAt = {}; }
  press(k) { this.pressedAt[k] = Input.now; }
  consume(k, window = 0.14) { if (Input.now - (this.pressedAt[k] ?? -9) <= Math.max(window, (Input.frameDt || 0) * 1.6)) { this.pressedAt[k] = -9; return true; } return false; }
  clear() { this.pressedAt = {}; }
  world() { const h = HALVES[this.dev], K = Input.keys; if (h) { this.x = (K[h.x[1]] ? 1 : 0) - (K[h.x[0]] ? 1 : 0); this.y = (K[h.y[1]] ? 1 : 0) - (K[h.y[0]] ? 1 : 0); const m = Math.hypot(this.x, this.y); if (m > 1) { this.x /= m; this.y /= m; } } return Input.world.call(this); }
}
const GAME_KEYS = /^(Arrow|Space|Key[WASDJKG]|Shift|Enter|NumpadEnter|Slash|Period|Comma)/;
addEventListener('keydown', (e) => {
  // Typing a name or a code. On a phone that is the keyboard on the screen, which must not put the touch buttons away.
  if (e.target instanceof HTMLInputElement) { if (!RL.phone) Input.use('keys'); return; } Input.use('keys');
  if (GAME_KEYS.test(e.code) && RL.playing) e.preventDefault();
  if (e.repeat) return;
  RL.audio.wake();
  if (Input.joining && !/^(Enter|Tab|Escape)/.test(e.code)) { const side = Object.keys(HALVES).find((s) => Object.values(HALVES[s]).flat().includes(e.code)); if (side) { e.preventDefault(); return Input.joining(side); } }
  Input.keys[e.code] = true; if (Input.seats) Input.seats.forEach((s) => { const h = HALVES[s.dev]; if (h) ['a', 'b', 'c'].forEach((k) => h[k] === e.code && s.press(k)); });
  if (e.code === 'Space' || e.code === 'KeyJ') Input.press('a');
  if (e.code.startsWith('Shift') || e.code === 'KeyK') Input.press('b');
  if (/^(Enter|NumpadEnter|KeyL|KeyB)$/.test(e.code)) Input.press('c'); // well away from WASD; B is there for anyone steering with the arrows
  RL.ui?.key(e);
});
addEventListener('keyup', (e) => { Input.keys[e.code] = false; });
addEventListener('blur', () => { Input.keys = {}; });

// ---------- sound: all synthesised, no files ----------
RL.audio = {
  ctx: null, muted: false,
  wake() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C(); this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : 0.5; this.out.connect(this.ctx.destination);
      const n = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = n;
    }
    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') /* iPhones also say 'interrupted', after a call */ this.ctx.resume().catch(() => {});
  },
  setMuted(m) { this.muted = m; if (this.out) this.out.gain.value = m ? 0 : 0.5; },
  silent(vol) { return !this.ctx || this.muted || !(vol > 0.002); }, // ramps to zero are an error, so skip inaudible sounds
  tone(f0, f1, dur, vol = 0.3, type = 'sine', delay = 0) {
    if (this.silent(vol)) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(freq, dur, vol = 0.3, q = 1, delay = 0, type = 'bandpass', attack = 0.005) {
    if (this.silent(vol)) return;
    const t = this.ctx.currentTime + delay, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  bounce(p = 1) { this.tone(230 + 60 * p, 95, 0.09, 0.22 * clamp(p, 0.15, 1)); this.noise(900, 0.03, 0.08 * p); },
  slap(p = 1) { this.noise(1700, 0.06, 0.4 * p, 0.8); this.tone(320, 120, 0.09, 0.3 * p); },
  crack() { this.noise(2400, 0.07, 0.5, 0.7); this.tone(620, 180, 0.08, 0.35, 'triangle'); },
  // Home screen music, written for this game: a slow plucked tune over soft chords. on = play, otherwise fade away.
  tune: {
    beat: 60 / 66, // four beats to a bar, notes are half beats, numbers are semitones above G3
    chords: [[0, 7, 11, 16], [-3, 4, 7, 12], [-7, 5, 9, 16], [-5, 2, 9, 14], [0, 7, 11, 14], [-8, 4, 7, 11], [-7, 5, 9, 12], [-5, 7, 9, 14]],
    notes: ['19 . 16 . 14 . . 11', '12 . . 16 . 14 . .', '9 . 12 . 16 . 19 .', '14 . . . 9 . 11 .', '19 . 23 . 21 . . 19', '16 . . 14 . 11 . .', '12 . 16 . 14 . 12 .', '14 . . . . . . .'].map((b) => b.split(' ').map((n) => (n === '.' ? null : +n))),
  },
  pluck(n, t, len, vol, type = 'triangle', soft = 0.012) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.value = 196 * 2 ** (n / 12); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(this.mus.in); o.start(t); o.stop(t + len + 0.05); },
  music(on) {
    if (!this.ctx || this.ctx.state !== 'running') return; const c = this.ctx, now = c.currentTime;
    if (!this.mus) { const m = (this.mus = { in: c.createBiquadFilter(), out: c.createGain(), echo: c.createDelay(2), back: c.createGain(), next: 0, i: 0, on: false }); m.in.type = 'lowpass'; m.in.frequency.value = 1700; m.out.gain.value = 0; m.echo.delayTime.value = this.tune.beat * 0.75; m.back.gain.value = 0.3; m.in.connect(m.out); m.in.connect(m.echo); m.echo.connect(m.back); m.back.connect(m.echo); m.back.connect(m.out); m.out.connect(this.out); }
    const m = this.mus, T = this.tune; if (on !== m.on) { m.on = on; m.out.gain.cancelScheduledValues(now); m.out.gain.setTargetAtTime(on ? 0.8 : 0, now, on ? 0.9 : 0.35); if (on) m.next = Math.max(m.next, now + 0.1); }
    if (!on) return; if (m.next < now) m.next = now + 0.1; // the tab was asleep
    while (m.next < now + 0.4) {
      const bar = (m.i >> 3) % 8, k = m.i % 8, round = (m.i >> 6) % 4, t = m.next; m.i++; m.next += T.beat / 2;
      if (k === 0) T.chords[bar].forEach((n, j) => this.pluck(j ? n : n - 12, t + j * 0.03, T.beat * 4.6, j ? 0.042 : 0.13, 'sine', j ? 0.9 : 0.05));
      if (k % 2 === 1 || k === 4) this.pluck(T.chords[bar][1 + ((k + bar) % 3)], t, 1.5, 0.028);
      const n = T.notes[bar][k]; if (n !== null && !(round === 2 && bar < 4) && Math.random() < 0.92) this.pluck(n + (round === 3 && bar > 3 ? 12 : 0), t + rand(0, 0.015), 2.4, round === 3 && bar > 3 ? 0.05 : 0.085);
    }
  },
  boot() { this.tone(170, 55, 0.16, 0.5); this.noise(700, 0.07, 0.3); },
  step(v) { this.noise(420, 0.045, 0.05 * v, 0.8); },
  whoosh(v = 1) { this.noise(900, 0.2, 0.13 * v, 1.2, 0, 'bandpass', 0.06); },
  thud() { this.tone(110, 42, 0.18, 0.45); this.noise(300, 0.14, 0.22); },
  bin() { [310, 473, 742].forEach((f) => this.tone(f, f * 0.97, 0.5, 0.14, 'square')); this.noise(2000, 0.12, 0.35); },
  tag() { this.tone(520, 780, 0.09, 0.2, 'triangle'); },
  point() { [660, 880].forEach((f, i) => this.tone(f, f, 0.14, 0.17, 'triangle', i * 0.07)); },
  big() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.24, 0.17, 'triangle', i * 0.075)); },
  sad() { [420, 330, 250].forEach((f, i) => this.tone(f, f * 0.93, 0.2, 0.13, 'triangle', i * 0.12)); },
  blip() { this.tone(500, 640, 0.05, 0.12, 'triangle'); },
  cheer(v = 1) { this.noise(1100, 1.1, 0.15 * v, 0.6, 0, 'bandpass', 0.16); this.noise(2100, 0.9, 0.07 * v, 0.8, 0.05, 'bandpass', 0.2); },
  // The school bell: an electric hammer rattling on a steel gong, heard through a horn speaker on the wall, with a slap of echo
  // off the classrooms. Worked out sample by sample once, then replayed.
  bell(secs = 2) {
    if (this.silent(1)) return; const c = this.ctx, sr = c.sampleRate, key = `ring${secs}`;
    if (!this[key]) {
      const n = ((secs + 1.3) * sr) | 0, buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0), R = [[742, 0.95, 0.5], [1188, 0.6, 0.55], [1876, 0.5, 1], [2790, 0.32, 0.8], [3905, 0.2, 0.55], [5230, 0.12, 0.3]].map(([f, t, a]) => { const r = Math.exp(-6.9 / (t * sr)), w = (TAU * f) / sr; return { a1: 2 * r * Math.cos(w), a2: -r * r, g: a * Math.sin(w), y1: 0, y2: 0 }; });
      let next = 0, peak = 0; for (let i = 0; i < n; i++) { let hit = 0; if (i >= next && i < secs * sr) { hit = 0.8 + Math.random() * 0.4; next = i + sr / (17.5 + Math.random() * 1.2); } let s = 0; for (const q of R) { const y = q.a1 * q.y1 + q.a2 * q.y2 + hit * q.g; q.y2 = q.y1; q.y1 = y; s += y; } d[i] = s; peak = Math.max(peak, Math.abs(s)); }
      for (let i = 0; i < n; i++) d[i] /= peak; this[key] = buf;
    }
    const s = c.createBufferSource(), hp = c.createBiquadFilter(), pk = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper(), g = c.createGain(), e = c.createDelay(1), eg = c.createGain(), el = c.createBiquadFilter(); s.buffer = this[key];
    hp.type = 'highpass'; hp.frequency.value = 520; pk.type = 'peaking'; pk.frequency.value = 1900; pk.gain.value = 7; pk.Q.value = 0.9; lp.type = 'lowpass'; lp.frequency.value = 4300; const cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.4); sh.curve = cv; g.gain.value = 0.2; e.delayTime.value = 0.21; eg.gain.value = 0.28; el.type = 'lowpass'; el.frequency.value = 1700;
    s.connect(hp).connect(pk).connect(sh).connect(lp).connect(g); g.connect(this.out); g.connect(e); e.connect(el).connect(eg); eg.connect(this.out); eg.connect(e); s.start();
  },
  squawk() { this.tone(900, 640, 0.13, 0.05, 'sawtooth'); this.tone(980, 600, 0.17, 0.05, 'sawtooth', 0.16); },
};

// ---------- camera: follows a goal with smoothed motion, so it never jerks ----------
RL.cam = {
  pos: null, look: null, goalPos: null, goalLook: null, yaw: 0, fov: 42, goalFov: 42, trauma: 0, k: 4,
  init(camera) {
    this.camera = camera;
    this.pos = new THREE.Vector3(6, 14, 26); this.look = new THREE.Vector3(6, 0, 0);
    this.goalPos = this.pos.clone(); this.goalLook = this.look.clone();
  },
  set(px, py, pz, lx, ly, lz, fov = 42, k = 4) {
    this.goalPos.set(px, py, pz); this.goalLook.set(lx, ly, lz); this.goalFov = fov; this.k = k;
  },
  snap() { this.pos.copy(this.goalPos); this.look.copy(this.goalLook); this.fov = this.goalFov; },
  shake(v) { if (!RL.reduced) this.trauma = Math.min(1, this.trauma + v); },
  kick(v) { if (!RL.reduced) this.fov -= v; },
  update(dt, time) {
    const t = 1 - Math.exp(-this.k * dt);
    this.pos.lerp(this.goalPos, t); this.look.lerp(this.goalLook, t); this.fov = lerp(this.fov, this.goalFov, t);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma * this.trauma * 0.32, cam = this.camera;
    cam.position.set(this.pos.x + Math.sin(time * 61) * s, this.pos.y + Math.sin(time * 73 + 1) * s, this.pos.z + Math.sin(time * 67 + 2) * s * 0.5);
    cam.lookAt(this.look);
    this.yaw = Math.atan2(this.pos.x - this.look.x, this.pos.z - this.look.z);
    // On narrow screens widen the lens so the sides of the play area stay visible.
    let fov = this.fov;
    if (cam.aspect < 1.35) { const h = Math.tan((fov * Math.PI) / 360) * 1.35; fov = Math.min(74, (Math.atan(h / cam.aspect) * 360) / Math.PI); }
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  },
};

// ---------- particles: one instanced mesh for dust, sparks and confetti ----------
RL.fx = {
  n: 220, list: [], i: 0,
  init(scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial(), this.n);
    this.mesh.frustumCulled = false; this.m = new THREE.Matrix4(); this.col = new THREE.Color();
    for (let i = 0; i < this.n; i++) { this.list.push({ life: 0, max: 1, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, size: 0, g: 0, drag: 0 }); this.mesh.setColorAt(i, this.col.set('#fff')); }
    scene.add(this.mesh);
  },
  add(x, y, z, vx, vy, vz, size, life, color, g = 0, drag = 3) {
    const p = this.list[this.i]; Object.assign(p, { x, y, z, vx, vy, vz, size, life, max: life, g, drag });
    this.mesh.setColorAt(this.i, this.col.set(color)); this.mesh.instanceColor.needsUpdate = true;
    this.i = (this.i + 1) % this.n;
  },
  dust(x, z, n = 5, power = 1, color) {
    color = color || (x < -4 ? '#b9bcc2' : '#d8c98f');
    for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(0.4, 1.5) * power; this.add(x, 0.07, z, Math.cos(a) * s, rand(0.4, 1.2) * power, Math.sin(a) * s, rand(0.05, 0.12) * (0.6 + power * 0.4), rand(0.3, 0.6), color, 1); }
  },
  spark(x, y, z, n = 8, color = '#fff3b0') {
    for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(2, 5); this.add(x, y, z, Math.cos(a) * s, rand(-1, 4), Math.sin(a) * s, rand(0.03, 0.06), rand(0.2, 0.35), color, 6, 4); }
  },
  confetti(x, y, z, n = 40) {
    for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(1, 4.5); this.add(x, y, z, Math.cos(a) * s, rand(3, 8), Math.sin(a) * s, rand(0.05, 0.09), rand(0.9, 1.7), pick(['#ffc52e', '#fff', '#e8443a', '#2f7fd8', '#7fd06a']), 9, 1.5); }
  },
  update(dt) {
    if (RL.phone) { const on = this.list.some((p) => p.life > 0); if (!on && !this.mesh.visible) return; this.mesh.visible = on; } // nothing in the air, nothing to draw
    this.list.forEach((p, i) => {
      let s = 0;
      if (p.life > 0) {
        p.life -= dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt;
        p.x += p.vx * dt; p.y = Math.max(0.04, p.y + p.vy * dt); p.z += p.vz * dt;
        s = p.size * Math.sin(Math.PI * clamp(p.life / p.max) ** 0.6);
      }
      this.m.makeScale(s, s, s); this.m.setPosition(p.x, p.y, p.z); this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  },
};

// ---------- ball ----------
class Ball {
  constructor(scene, { r = 0.11, color = '#d7ea3b', g = 11, e = 0.78, oval = false, roll = 0.6 } = {}) {
    Object.assign(this, { r, g, e, oval, roll, pace: 1, live: false, bounces: 0, onBounce: null, spin: 6, spinAxis: new THREE.Vector3(1, 0, 0) });
    this.pos = new THREE.Vector3(0, r, 0); this.prev = this.pos.clone(); this.view = this.pos.clone(); this.vel = new THREE.Vector3();
    this.group = new THREE.Group();
    const geo = new THREE.SphereGeometry(r, 18, 14); if (oval) geo.scale(0.78, 0.78, 1.32);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); this.mesh.castShadow = true;
    const seam = new THREE.Mesh(new THREE.TorusGeometry(r * (oval ? 0.79 : 1), r * 0.07, 6, 28), new THREE.MeshBasicMaterial({ color: '#fff' }));
    this.mesh.add(seam); this.group.add(this.mesh); scene.add(this.group);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#1b2430', transparent: true, opacity: 0.4, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; scene.add(this.shadow);
    this.trail = [];
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.22 * (1 - i / 12), depthWrite: false })); scene.add(m); this.trail.push({ m, p: this.pos.clone() }); }
    this.squash = new Spring(0, 520, 17); this.scene = scene; this.trailT = 0;
  }
  place(x, y, z) { this.pos.set(x, y, z); this.prev.copy(this.pos); }
  launch(vx, vy, vz) { this.vel.set(vx, vy, vz); this.live = true; this.bounces = 0; this.holder = null; const h = Math.hypot(vx, vz) || 1; this.spinAxis.set(vz / h, 0, -vx / h); this.spin = clamp(h * 2.2, 5, 28); }
  // Throw so that the ball reaches (x, y, z) after t seconds.
  lobTo(x, y, z, t) { this.launch((x - this.pos.x) / t, (y - this.pos.y) / t + (this.g * t) / 2, (z - this.pos.z) / t); }
  hold(kid) { this.holder = kid; this.live = false; this.vel.set(0, 0, 0); }
  // Moves along the exact parabola and splits the step at the ground, so a predicted landing is the real one.
  step(dt) {
    this.prev.copy(this.pos);
    if (!this.live) return;
    let left = dt * this.pace, guard = 0;
    while (left > 1e-6 && guard++ < 4) {
      const { pos, vel, g, r } = this;
      if (this.rolling) {
        const f = Math.exp(-this.roll * left); vel.x *= f; vel.z *= f; pos.x += vel.x * left; pos.z += vel.z * left; pos.y = r;
        if (Math.hypot(vel.x, vel.z) < 0.15) vel.set(0, 0, 0); return;
      }
      const h = pos.y - r, disc = vel.y * vel.y + 2 * g * Math.max(0, h), hit = (vel.y + Math.sqrt(disc)) / g;
      if (hit > left || hit < 0) { pos.x += vel.x * left; pos.z += vel.z * left; pos.y += vel.y * left - 0.5 * g * left * left; vel.y -= g * left; return; }
      pos.x += vel.x * hit; pos.z += vel.z * hit; pos.y = r;
      const down = Math.abs(vel.y - g * hit); left -= hit; vel.y = down * this.e; this.bounces++;
      if (this.grass) { vel.x *= 0.78; vel.z *= 0.78; }
      this.squash.v = clamp(down * 1.7, 2, 16);
      if (down > 1.2) { RL.audio.bounce(clamp(down / 9)); if (down > 3) RL.fx.dust(pos.x, pos.z, 3, clamp(down / 12, 0.3, 0.8)); }
      if (vel.y < 0.7) { this.rolling = true; vel.y = 0; }
      if (this.onBounce) this.onBounce(pos.x, pos.z, down);
      if (!this.live) return;
    }
  }
  render(alpha, dt) {
    if (this.holder) { this.holder.handWorld(this.holder.ballHand ?? 0, this.view); this.pos.copy(this.view); this.prev.copy(this.view); }
    else this.view.lerpVectors(this.prev, this.pos, alpha);
    const v = this.view, s = this.squash.update(0, dt); if (this.off) { if (!this.holder) v.add(this.off); this.off.multiplyScalar(Math.exp(-dt * 15)); if (this.off.lengthSq() < 1e-4) this.off = null; } this.group.position.copy(v); // off: a leftover jump from online play, smoothed away
    this.group.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
    const speed = this.vel.length();
    if (this.live && speed > 0.2) this.mesh.rotateOnWorldAxis(this.spinAxis, (this.rolling ? speed / this.r : this.spin) * dt * this.pace);
    const sh = this.r * (1.1 + v.y * 0.16); this.shadow.position.set(v.x, 0.035, v.z); this.shadow.scale.set(sh, sh, sh); this.shadow.material.opacity = clamp(0.5 - v.y * 0.035, 0.16, 0.5);
    this.trailT += dt;
    if (this.trailT > 0.014) { this.trailT = 0; for (let i = this.trail.length - 1; i > 0; i--) this.trail[i].p.copy(this.trail[i - 1].p); this.trail[0].p.copy(v); }
    const show = this.live && speed * this.pace > 4;
    this.trail.forEach((t, i) => { t.m.visible = show; t.m.position.copy(t.p); t.m.scale.setScalar((1 - i / 13) * (this.fire ? 2.1 : 1)); }); if (this.fire !== this.lit) { this.lit = this.fire; this.blaze?.(this.fire); }
  }
  dispose() { [this.group, this.shadow, ...this.trail.map((t) => t.m)].forEach((o) => { this.scene.remove(o); o.traverse((q) => q.geometry?.dispose()); }); }
}
