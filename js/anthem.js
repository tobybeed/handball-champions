// Home screen music, written for this game: an upbeat dance track with a short build, a big drop and a hook that comes back. All synthesised, no recordings.
// It replaces the older plucked tune in core.js and neon.js. Take this file's script tag out of duel.html to get that one back.
{
const A = RL.audio, STEP = 60 / 126 / 4, hz = (m) => 440 * 2 ** ((m - 69) / 12), VOL = 0.36;
// Notes are MIDI numbers, sixteen steps to a bar. Four chords go round, lifting each time.
const CHORD = [[61, 65, 68, 72], [58, 63, 67, 70], [60, 65, 68, 72], [60, 63, 68, 72]], ROOT = [37, 39, 41, 32], STAB = { 0: 2.4, 3: 2.4, 6: 3.2, 10: 1.6, 12: 2.8 };
// The hook: [step, note, how many steps it lasts]. The second half answers the first and climbs.
const UP = [[0, 75, 2.6], [3, 77, 2.6], [6, 80, 3.4], [10, 77, 1.7], [12, 75, 1.7], [14, 72, 1.7]], REST = [[0, 75, 4.5], [6, 70, 1.7], [8, 72, 1.7], [10, 75, 3.4], [14, 77, 1.7]], HIGH = [[0, 75, 2.6], [3, 77, 2.6], [6, 80, 3.4], [10, 84, 1.7], [12, 82, 1.7], [14, 80, 1.7]];
const HOOK = [UP, REST, HIGH, [[0, 82, 2.6], [3, 80, 6], [12, 75, 1.7], [14, 77, 1.7]], UP, REST, HIGH, [[0, 82, 2.6], [3, 80, 2.6], [6, 82, 1.7], [8, 84, 1.7], [10, 87, 5]]];
// The parts in order. The first build is heard once, then it goes round from the drop.
const PARTS = [{ bars: 4, build: 1, hook: 0.5 }, { bars: 8, drop: 1, hook: 1 }, { bars: 8, drop: 1, hook: 1, more: 1 }, { bars: 4, calm: 1, hook: 0.7 }, { bars: 4, build: 1, hook: 0.6 }];
const env = (c, t, vol, attack, hold, fall) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, hold)); g.gain.setTargetAtTime(0, t + Math.max(attack, hold), fall / 4); return g; };
A.theme = {
  build(a) {
    const c = a.ctx, node = (v) => { const g = c.createGain(); g.gain.value = v; return g; }, m = { c, out: node(0), pump: node(1), send: node(0.3), echo: c.createDelay(1), back: node(0.36), soft: c.createBiquadFilter(), next: 0, i: 0, part: 0, on: false };
    m.soft.type = 'lowpass'; m.soft.frequency.value = 3400; m.echo.delayTime.value = STEP * 3; m.pump.connect(m.out); m.out.connect(a.out); if (a.room) { m.send.connect(a.room); }
    m.wet = node(1); m.wet.connect(m.echo); m.echo.connect(m.soft).connect(m.back); m.back.connect(m.echo); m.back.connect(m.pump); m.hall = node(1); m.hall.connect(m.send); return m;
  },
  // One synth note: slightly detuned saws through a filter that closes as it fades.
  note(m, n, t, len, vol, { type = 'sawtooth', spread = 0, top = 1200, low = 400, attack = 0.01, fall = 0.3, pan = 0, echo = 0, hall = 0, to = m.pump, q = 0.7 } = {}) {
    const c = m.c, f = c.createBiquadFilter(), g = env(c, t, vol, attack, len, fall), end = t + Math.max(len, attack) + fall * 1.6; f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(top, t); f.frequency.exponentialRampToValueAtTime(low, t + len + fall);
    for (const d of spread ? [-spread, spread] : [0]) { const o = c.createOscillator(); o.type = type; o.frequency.value = hz(n); o.detune.value = d; o.connect(f); o.start(t); o.stop(end); }
    const p = c.createStereoPanner(); p.pan.value = pan; f.connect(g).connect(p).connect(to); if (echo) { const e = c.createGain(); e.gain.value = echo; p.connect(e).connect(m.wet); } if (hall) { const h = c.createGain(); h.gain.value = hall; p.connect(h).connect(m.hall); }
  },
  drum(m, a, kind, t, vol, len) {
    const c = m.c;
    if (kind === 'rise' || kind === 'crash') { const up = kind === 'rise', s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), end = t + (up ? len : 1.8); s.buffer = a.noiseBuf; s.loop = true; f.type = up ? 'bandpass' : 'highpass'; f.Q.value = up ? 1.1 : 0.4; f.frequency.setValueAtTime(up ? 400 : 4200, t); if (up) f.frequency.exponentialRampToValueAtTime(6500, end); g.gain.setValueAtTime(up ? 0.0005 : vol, t); g.gain.exponentialRampToValueAtTime(up ? vol : 0.0005, end); g.gain.linearRampToValueAtTime(0, end + 0.02); s.connect(f).connect(g).connect(m.out); s.start(t); s.stop(end + 0.05); return; }
    if (kind === 'kick') { const o = c.createOscillator(), g = env(c, t, vol, 0.003, 0.03, 0.3); o.frequency.setValueAtTime(135, t); o.frequency.exponentialRampToValueAtTime(47, t + 0.09); o.connect(g).connect(m.out); o.start(t); o.stop(t + 0.5); const p = m.pump.gain; p.setTargetAtTime(0.35, t, 0.006); p.setTargetAtTime(1, t + 0.08, 0.07); return; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = kind === 'snare' ? env(c, t, vol, 0.002, 0.02, 0.24) : env(c, t, vol, 0.002, 0.008, 0.07); s.buffer = a.noiseBuf; s.loop = true; f.type = kind === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'snare' ? 1500 : 7000; f.Q.value = 0.6; s.connect(f).connect(g).connect(m.out); s.start(t, Math.random()); s.stop(t + 0.4);
    if (kind === 'snare') { g.connect(m.hall); this.note(m, 53, t, 0.02, vol * 0.8, { type: 'triangle', top: 900, low: 300, attack: 0.002, fall: 0.12, to: m.out }); }
  },
  step(m, a) {
    if (m.i >= PARTS[m.part].bars * 16) { m.i = 0; m.part = m.part + 1 < PARTS.length ? m.part + 1 : 1; }
    const i = m.i++, t = m.next, k = i % 16, bar = i >> 4, P = PARTS[m.part], chord = CHORD[bar % 4], root = ROOT[bar % 4], go = i / (P.bars * 16), hush = P.build && bar === P.bars - 1 && k > 11; m.next += STEP; // hush: one beat of nothing before the drop
    if (P.drop && !i) { this.drum(m, a, 'crash', t, 0.2); this.note(m, 25, t, 0.1, 0.4, { type: 'sine', top: 900, low: 900, fall: 1.1, to: m.out }); }
    if (hush) return;
    const bright = P.drop ? (P.more ? 4600 : 3800) : P.build ? 500 * 8 ** go : 1500;
    if (P.calm ? !k : STAB[k]) chord.forEach((n, j) => this.note(m, n, t, P.calm ? STEP * 15 : STAB[k] * STEP, P.drop ? 0.05 : 0.036, { spread: 13, top: bright, low: bright * (P.calm ? 1.3 : 0.4), attack: P.calm ? 0.12 : 0.005, fall: P.calm ? 0.6 : 0.16, pan: [-0.6, 0.45, -0.3, 0.6][j], hall: 0.4 }));
    for (const [at, n, len] of HOOK[bar % 8]) if (at === k) { this.note(m, n, t, len * STEP, 0.085 * P.hook, { type: P.calm ? 'triangle' : 'sawtooth', spread: 6, top: P.drop ? 5200 : 2400, low: P.drop ? 2000 : 900, attack: 0.004, fall: 0.2, echo: 0.3, hall: 0.35 }); if (!P.build) this.note(m, n - 12, t, len * STEP, 0.075 * P.hook, { type: 'square', top: 2200, low: 800, attack: 0.004, fall: 0.18, echo: 0.15 }); }
    if (P.drop) {
      if (k % 4 === 0) this.drum(m, a, 'kick', t, 0.62); else { const n = root + (k % 4 === 2 ? 12 : 0); this.note(m, n, t, STEP * 0.75, 0.17, { top: 1300, low: 260, attack: 0.004, fall: 0.07, q: 1.6 }); this.note(m, n, t, STEP * 0.75, 0.2, { type: 'sine', top: 900, low: 900, attack: 0.004, fall: 0.07 }); }
      if (k % 8 === 4) this.drum(m, a, 'snare', t, 0.3); if (k % 4 === 2) this.drum(m, a, 'hat', t, 0.11); else if (k % 2) this.drum(m, a, 'hat', t, 0.03);
      if (P.more) { const n = chord[[0, 1, 2, 3, 2, 1, 3, 2][(k + bar * 3) % 8]] + 12; this.note(m, n, t, 0.03, 0.034, { type: 'square', top: 5000, low: 900, attack: 0.003, fall: 0.12, pan: k % 2 ? 0.6 : -0.6, echo: 0.35 }); }
      if (bar === P.bars - 1 && k > 11) this.drum(m, a, 'snare', t, 0.1 + (k - 12) * 0.05);
    } else if (!k) this.note(m, root + (root < 36 ? 12 : 0), t, STEP * 13, 0.15, { type: 'triangle', top: 700, low: 300, attack: 0.02, fall: 0.4 });
    if (P.calm && k % 8 === 4) this.drum(m, a, 'snare', t, 0.09);
    if (P.build) { // claps that double up while a rush of air rises
      const every = go < 0.5 ? 4 : go < 0.75 ? 2 : 1; if (k % every === 0) this.drum(m, a, 'snare', t, 0.06 + 0.17 * go); if (go < 0.75 && k % 4 === 0) this.drum(m, a, 'kick', t, 0.34); if (!i) this.drum(m, a, 'rise', t, 0.13, STEP * (P.bars * 16 - 4));
    }
  },
};
A.music = function (on) {
  const c = this.ctx; if (!c || c.state !== 'running') return; const now = c.currentTime; if (this.themeOn?.c !== c) this.themeOn = A.theme.build(this); const m = this.themeOn;
  if (on !== m.on) { m.on = on; for (const [p, v] of [[m.out.gain, on ? VOL : 0], [m.send.gain, on ? 0.3 : 0]]) { p.cancelScheduledValues(now); p.setTargetAtTime(v, now, on ? 0.15 : 0.2); } if (on) { m.i = m.part = 0; m.next = Math.max(m.next, now + 0.1); } }
  if (!on) return; if (m.next < now) m.next = now + 0.08; // the tab was asleep or busy
  while (m.next < now + 0.6) A.theme.step(m, this);
};
}
