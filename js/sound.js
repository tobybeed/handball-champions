// Procedural arena effects. The music is in music.js. Nobody has a voice.
// Sounds come from the side of the arena they happen on, and share one soft echo, so it all seems to be in the same big room.
{
const A = RL.audio, wake = A.wake, r = rand, HOME = { pan: 0, far: 1, wet: 0.12 };
A.where = HOME; A.k = 1;
A.wake = function () { wake.call(this); if (this.ctx) this.rig(); };
A.rig = function () {
  const c = this.ctx; if (this.rigged === c) return; this.rigged = c; this.out.disconnect(); const squash = c.createDynamicsCompressor(); Object.assign(squash.threshold, { value: -15 }); squash.ratio.value = 4; squash.attack.value = 0.003; squash.release.value = 0.16; const lift = c.createGain(); lift.gain.value = 1.7; this.out.connect(lift).connect(squash).connect(c.destination);
  const n = (c.sampleRate * 1.5) | 0, buf = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.75 - 0.55 * t); d[i] = lp * Math.exp(-5.2 * t) * Math.min(1, i / 300); } }
  this.room = c.createConvolver(); this.room.buffer = buf; const w = c.createGain(); w.gain.value = 0.9; this.room.connect(w); const half = c.createGain(); half.gain.value = 0.5; w.connect(half).connect(lift); this.tunes = c.createGain(); this.tunes.gain.value = 0.5; this.tunes.connect(lift); // music and effects are separate, so either can be off
};
A.setMuted = function (m) { this.muted = m; if (this.out) this.out.gain.value = m ? 0 : 0.5; }; // sound effects only: the music has its own switch
// Where the next sounds come from. here() puts it back to the middle.
A.spot = function (x, z, wet = 0.22) { const C = RL.COURT, dx = x - C.x, dz = z - C.z; this.where = { pan: clamp(dx / 7, -0.75, 0.75), far: clamp(1.15 - Math.hypot(dx, dz - 4) * 0.045, 0.35, 1), wet }; return this; };
A.here = function () { this.where = HOME; };
A.plug = function (node, w = this.where) { const c = this.ctx, p = c.createStereoPanner(), g = c.createGain(), s = c.createGain(); p.pan.value = w.pan; g.gain.value = w.far; s.gain.value = w.wet; node.connect(g).connect(p); p.connect(this.out); p.connect(s).connect(this.room); };
A.shape = function (t, dur, vol, attack) { vol *= this.k; const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(vol * 0.05, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur); return g; };
A.tone = function (f0, f1, dur, vol = 0.3, type = 'sine', delay = 0, attack = 0.004) { if (this.silent(vol)) return; const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.shape(t, dur, vol, Math.min(attack, dur / 2)); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(g); this.plug(g); o.start(t); o.stop(t + dur + 0.02); };
// Filtered noise. f1 slides the filter, which turns a hiss into a swish.
A.noise = function (freq, dur, vol = 0.3, q = 1, delay = 0, type = 'bandpass', attack = 0.003, f1 = 0) { if (this.silent(vol)) return; const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.shape(t, dur, vol, Math.min(attack, dur / 2)); s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); s.connect(f).connect(g); this.plug(g); s.start(t, Math.random()); s.stop(t + dur + 0.02); };
// A struck wooden bar, for the tunes and the menu.
A.bar = function (semi, vol = 0.2, delay = 0, len = 0.5) { const f = 261.63 * 2 ** (semi / 12); this.tone(f, f, len, vol, 'sine', delay, 0.003); this.tone(f * 3.98, f * 3.98, len * 0.25, vol * 0.3, 'sine', delay, 0.002); this.noise(f * 6, 0.02, vol * 0.25, 1, delay); };

// ---------- the ball ----------
A.bounce = function (p = 1) { const k = clamp(p, 0.15, 1.2), v = r(0.94, 1.07); this.clearHit(); this.tone(217 * v, 85, 0.132, 0.36 * k); this.tone(760 * v, 480, .029, .061*k, "sine", .006); this.tone(470 * v, 300, 0.045, 0.16 * k, 'triangle'); this.noise(1500, 0.022, 0.2 * k, 0.7); };
A.slap = function (p = 1) { const v = r(0.93, 1.08); this.clearHit(); this.noise(1180 * v, 0.049, 0.49 * p, 0.86); this.tone(185*v,82,.087,.17*p,"sine",.003); this.noise(3300, 0.019, 0.17 * p, 0.6, 0, 'highpass'); this.tone(330 * v, 120, 0.1, 0.44 * p); this.tone(690 * v, 380, 0.05, 0.16 * p, 'triangle', 0.004); };
A.crack = function () { this.noise(2600, 0.1, 0.7, 0.5, 0, 'highpass'); this.noise(700, 0.24, 0.5, 0.8, 0, 'bandpass', 0.003, 180); this.tone(1500, 90, 0.3, 0.16, 'sawtooth'); this.noise(900, 0.55, 0.22, 1.1, 0.03, 'bandpass', 0.05, 4200); };
A.boot = function () { this.tone(165, 34, 0.6, 0.75); this.tone(82, 30, 0.8, 0.3, 'triangle', 0.02); };
A.whoosh = function (v = 1) { this.noise(500, 0.22, 0.2 * v, 1.3, 0, 'bandpass', 0.07, 1900); };
A.thud = function () { this.tone(120, 40, 0.2, 0.55); this.noise(260, 0.16, 0.3, 0.8); };
// Well timed: a bright note that climbs as the rally goes on. Mistimed: a dull clunk.
A.good = function (n = 0) { const s = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; this.bar(12 + s[Math.min(s.length - 1, n >> 1)], 0.1, 0.02, 0.45); };
A.miss = function () { this.tone(190, 130, 0.16, 0.2, 'triangle'); this.tone(143, 95, 0.2, 0.16, 'triangle', 0.03); };
// Rubber soles: a soft pat, with a squeak now and then when somebody digs in.
A.step = function (v = 1, k) { if (k) this.spot(k.view.x, k.view.z, 0.1); this.noise(r(300, 420), 0.05, 0.085 * v, 0.9, 0, 'lowpass'); this.tone(130, 70, 0.05, 0.06 * v); if (k?.isPlayer && Math.random() < 0.09) { const f = r(1500, 2100); this.tone(f, f * r(1.12, 1.35), r(0.05, 0.09), 0.016 * v, 'triangle', 0.01, 0.02); } if (k) this.here(); };

// ---------- the score and the menu ----------
A.blip = function () { this.tone(710,420,.041,.102,"sine",0,.002); this.noise(1900,.023,.061,1.3);this.tone(330,205,.028,.055,"sine",.009); };
A.point = function () { [7, 12, 16].forEach((n, i) => this.bar(n, 0.15, i * 0.075, 0.5)); };
A.big = function () { [[0, 0], [4, 0.1], [7, 0.2], [12, 0.3], [16, 0.44], [19, 0.44], [24, 0.44]].forEach(([n, t]) => { this.bar(n, 0.15, t, 0.9); }); this.tone(130.8, 130.8, 0.9, 0.2, 'triangle', 0.44); };
// A lost point or match: two low notes, nothing comic.
A.sad = function () { [[-12, 0], [-17, 0.2]].forEach(([n, t]) => this.bar(n, 0.2, t, 0.7)); this.tone(82, 58, 0.5, 0.3, 'sine', 0.2); };
A.begin = function () { [0, 7, 12].forEach((n, i) => this.bar(n, 0.15, i * 0.13, 0.7)); this.noise(400, 0.9, 0.05, 0.8, 0, 'bandpass', 0.6, 2600); };
A.tense = function () { [0, 0.18].forEach((t) => this.tone(98, 62, 0.22, 0.42, 'sine', t)); this.bar(3, 0.1, 0.36); };

// The people round the court: a low swell from the dark, only air, no voices.
A.cheer = function (v = 1) {
  this.noise(340, 1.1, 0.11 * v, 0.6, 0, 'bandpass', 0.22); this.noise(760, 0.8, 0.045 * v, 0.7, 0.05, 'bandpass', 0.18);
};
// ---------- the room ----------
// A low hum and a far-off murmur while you play, so the arena never feels empty.
A.ambience = function (on) {
  if (!this.ctx || this.ctx.state !== 'running') return; const c = this.ctx; if (!this.air) { const g = c.createGain(), s = c.createBufferSource(), lo = c.createBiquadFilter(), lg = c.createGain(), s2 = c.createBufferSource(), mid = c.createBiquadFilter(), mg = c.createGain(), lfo = c.createOscillator(), dep = c.createGain(); g.gain.value = 0; s.buffer = s2.buffer = this.noiseBuf; s.loop = s2.loop = true; s2.playbackRate.value = 0.7; lo.type = 'lowpass'; lo.frequency.value = 170; lg.gain.value = 0.16; mid.type = 'bandpass'; mid.frequency.value = 520; mid.Q.value = 0.9; mg.gain.value = 0.02; lfo.frequency.value = 0.23; dep.gain.value = 0.009; lfo.connect(dep).connect(mg.gain); s.connect(lo).connect(lg).connect(g); s2.connect(mid).connect(mg).connect(g); g.connect(this.out); s.start(); s2.start(); lfo.start(); this.air = { g, on: false }; }
  if (this.air.on !== on) { this.air.on = on; this.air.g.gain.setTargetAtTime(on ? 1 : 0, c.currentTime, on ? 0.8 : 0.3); }
};

// The final balance: how loud each sound is beside the others. The ball comes first.
const level = (o, k) => Object.entries(k).forEach(([n, v]) => { const f = o[n]; o[n] = function (...a) { const was = A.k; A.k = was * v; try { return f.apply(this, a); } finally { A.k = was; } }; });
level(A, { bounce: 2.1, slap: 2.6, whoosh: 2.4, step: 1.18, miss: 1.3, blip: 1.3, big: 0.72, point: 0.9 });
}