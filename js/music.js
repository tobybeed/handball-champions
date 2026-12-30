// The music, written for this game and played live by the browser: fast drum and bass, with rolling breaks, a growling bass, dark chords and a plucked hook that builds and drops.
// No voices and no recordings. The home screen gets the whole tune. A match gets the drums and bass, and the rest joins in as a rally gets longer.
{
const A = RL.audio, STEP = 60 / 172 / 4, hz = (m) => 440 * 2 ** ((m - 69) / 12), HOME = 0.5, MATCH = 0.27, TAU = Math.PI * 2;
// Patterns are lists of [step 0 to 31, ...], two bars long. grid() turns one into a table, so looking up a step costs nothing.
const grid = (list) => { const g = Array(32).fill(null); for (const e of list) g[e[0]] = e; return g; };
// Four chords, two bars each: [bass note, the chord]. Notes are MIDI numbers, all in F minor. The second set is for the half-speed middle.
const CHORD = [[41, [56, 60, 63, 65]], [37, [53, 56, 60, 63]], [34, [56, 61, 65, 70]], [36, [55, 58, 63, 67]]], CHORD2 = [[37, [53, 56, 60, 63]], [39, [55, 58, 63, 65]], [41, [56, 60, 63, 65]], [36, [55, 58, 63, 67]]];
// The hook: two knocks, a step, a leap, then it falls back. The second time round it climbs instead. The middle turns it upside down, falling and slow.
const HOOK = [[[0, 72], [3, 72], [6, 75], [10, 80], [14, 79], [19, 75], [22, 72]], [[0, 72], [3, 72], [6, 75], [10, 77], [14, 75], [19, 72], [22, 68]], [[0, 73], [3, 73], [6, 77], [10, 80], [14, 77], [19, 75], [22, 73]], [[0, 75], [3, 75], [6, 79], [10, 82], [14, 79], [19, 77], [22, 75], [26, 70]]].map(grid);
const HOOK2 = [HOOK[0], ...[[[0, 72], [3, 72], [6, 75], [10, 77], [14, 80], [19, 84], [22, 80]], [[0, 73], [3, 73], [6, 77], [10, 80], [16, 77], [28, 73]], [[0, 75], [3, 75], [6, 79], [10, 82], [14, 84], [19, 82], [22, 79], [28, 70]]].map(grid)];
const SLOW = [[[0, 77], [6, 75], [12, 72], [24, 75]], [[0, 79], [6, 77], [12, 70], [24, 77]], [[0, 80], [6, 79], [12, 75], [24, 72]], [[0, 79], [6, 75], [12, 70], [20, 75], [26, 77]]].map(grid);
const BASS = [[[0, 5, 0], [7, 2, 0], [10, 4, 12], [16, 5, 0], [22, 2, 12], [24, 3, 7], [28, 3, 0]], [[0, 3, 0], [6, 3, 0], [11, 4, 12], [16, 2, 0], [19, 2, 0], [22, 4, 7], [27, 3, 12]], [[0, 12, 0], [14, 2, 12], [16, 9, 0], [26, 5, 7]]].map(grid); // [step, how long, how far above the bass note]
const KICK = [[[0, 1], [10, 0.9], [16, 1], [19, 0.55], [26, 0.9]], [[0, 1], [6, 0.6], [10, 0.9], [16, 1], [26, 0.9], [30, 0.5]], [[0, 1], [6, 0.7], [16, 1], [21, 0.6], [26, 0.8]]].map(grid);
const BREAK = grid([[4, 1], [12, 1], [20, 1], [28, 1], [7, 0.2], [15, 0.22], [17, 0.14], [25, 0.2], [31, 0.24]]), HALF = grid([[8, 1], [24, 1], [15, 0.2], [31, 0.24]]), FILL = grid([[24, 0.6], [26, 0.45], [27, 0.7], [29, 0.6], [30, 0.8], [31, 1]]);
// The home tune, about two and a quarter minutes. After the short opening it goes round from the first drop.
const PARTS = [{ bars: 4, hook: 0.8, build: 1, from: 2 }, { bars: 16, drop: 1, hook: 1 }, { bars: 16, drop: 1, hook: 1, more: 1 }, { bars: 16, drop: 1, half: 1, hook: 0.85 }, { bars: 8, hook: 0.7, build: 1 }, { bars: 16, drop: 1, hook: 1, more: 1 }, { bars: 16, drop: 1, more: 1 }, { bars: 8, hook: 0.7, build: 1 }];
const RALLY = { bars: 64, drop: 1 };

// Each drum hit and hook note is worked out once, then played back from memory: far cheaper on a phone than building it live every time.
let kit = null;
const bake = (c) => {
  if (kit?.rate === c.sampleRate) return kit; const rate = c.sampleRate, draw = (secs, f) => { const n = (secs * rate) | 0, b = c.createBuffer(1, n, rate), d = b.getChannelData(0), tail = rate * 0.03; for (let i = 0; i < n; i++) d[i] = f(i / rate) * Math.min(1, i / 24, (n - 1 - i) / tail); return b; }, ex = Math.exp, sin = Math.sin;
  const air = (freq) => { let lp = 0; const k = 1 - ex(-TAU * freq / rate); return () => { const n = Math.random() * 2 - 1; lp += (n - lp) * k; return n - lp; }; }, soft = (freq) => { let lp = 0; const k = 1 - ex(-TAU * freq / rate); return (x) => (lp += (x - lp) * k); }; // noise with the lows removed, and a filter for the highs
  const s1 = air(1100), s2 = soft(6500), h1 = air(6500), h2 = soft(11000), o1 = air(6000), o2 = soft(10000), k1 = soft(4000), C5 = hz(72) * TAU;
  return (kit = { rate,
    kick: draw(0.32, (t) => Math.tanh(1.9 * sin(TAU * (52 * t + 3.2 * (1 - ex(-t / 0.022)))) * ex(-t / 0.1)) * 0.85 + k1(Math.random() * 2 - 1) * ex(-t / 0.004) * 0.5),
    snare: draw(0.3, (t) => sin(TAU * (195 * t + 1.1 * (1 - ex(-t / 0.012)))) * ex(-t / 0.05) * 0.55 + sin(TAU * 332 * t) * ex(-t / 0.03) * 0.22 + s2(s1()) * (ex(-t / 0.018) * 0.7 + ex(-t / 0.075) * 0.55)),
    hat: draw(0.09, (t) => h2(h1()) * ex(-t / 0.016)), open: draw(0.3, (t) => o2(o1()) * ex(-t / 0.07)), crash: draw(1.8, (t) => o2(o1()) * (ex(-t / 0.08) * 0.5 + ex(-t / 0.42) * 0.5)),
    // The hook's sound: one tone bending another, brightest as it is struck, over a softer note an octave down.
    pluck: draw(1.2, (t) => { const i = 1.5 * ex(-t / 0.09) + 0.35, w = C5 * t; return (0.5 * (sin(w * 1.0017 + i * sin(w * 2)) + sin(w * 0.9983 + i * sin(w * 2.004))) + 0.4 * sin(w / 2 + 0.6 * sin(w)) * ex(-t / 0.2)) * (0.75 * ex(-t / 0.13) + 0.25 * ex(-t / 0.36)); }) });
};
// The mixing desk. Everything of one session runs through its own `out`, so fading that takes notes already lined up with it.
const make = (a) => {
  const c = a.ctx, gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, side = (pan, to) => { const p = c.createStereoPanner(); p.pan.value = pan; p.connect(to); return p; };
  const m = { c, kit: bake(c), out: gain(0), hall: gain(0), warm: c.createBiquadFilter(), echo: c.createDelay(1), next: 0, i: 0, part: 0, mode: '', open: 0 };
  m.warm.type = 'lowpass'; m.warm.frequency.value = 13000; m.warm.Q.value = 0.3; m.warm.connect(m.out); m.out.connect(a.tunes || a.out); if (a.room) m.hall.connect(a.room);
  m.duck = gain(1, m.warm); m.back = gain(0.33, m.echo); m.echo.delayTime.value = STEP * 6; m.echo.connect(m.back); m.back.connect(m.duck);
  m.keys = gain(1, m.duck); m.keys.connect(m.hall); m.keys.connect(gain(0.3, m.echo)); m.left = side(-0.6, m.keys); m.right = side(0.6, m.keys); m.snare = gain(1, m.warm); m.snare.connect(gain(0.6, m.hall)); return m;
};
const hit = (m, name, t, vol, to, rate = 1) => { const s = m.c.createBufferSource(), g = m.c.createGain(); s.buffer = m.kit[name]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(to); s.start(t); };
const note = (m, n, t, vol, to = m.keys) => hit(m, 'pluck', t, vol, to, 2 ** ((n - 72) / 12));
const env = (c, t, vol, attack, len, fall, keep) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(vol * keep, t + attack, Math.max(0.03, len * 0.5)); g.gain.setTargetAtTime(0, t + len, fall / 4); return g; };
const saw = (c, n, detune, to, t, end, type = 'sawtooth') => { const o = c.createOscillator(); o.type = type; o.frequency.value = hz(n); o.detune.value = detune; o.connect(to); o.start(t); o.stop(end); };
// Soft chords that swell open. Phones play two of the four notes.
const pad = (m, notes, t, len, vol, from, to) => { const c = m.c, f = c.createBiquadFilter(), g = env(c, t, vol, 0.06, len, 0.4, 0.85); f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.setValueAtTime(from, t); f.frequency.linearRampToValueAtTime(to, t + len); f.connect(g); g.connect(m.duck); g.connect(m.hall); notes.forEach((n, i) => { if (!RL.phone || i % 2) saw(c, n, i % 2 ? 7 : -7, f, t, t + len + 0.6); }); };
// Two layers: a clean deep note you feel, and a growl above it that small speakers can play.
const bass = (m, n, t, len, vol) => {
  const c = m.c, end = t + len + 0.15, g = env(c, t, vol * 0.75, 0.006, len, 0.08, 0.8), f = c.createBiquadFilter(), q = env(c, t, vol * (RL.phone ? 0.95 : 0.6), 0.006, len, 0.08, 0.75); g.connect(m.duck); q.connect(m.duck); f.connect(q);
  f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + len * 0.4); f.frequency.linearRampToValueAtTime(550, t + len); saw(c, n, 0, g, t, end, 'sine'); saw(c, n + 12, -9, f, t, end); if (!RL.phone) saw(c, n, 9, f, t, end);
};
const riser = (m, a, t, vol, len) => { const c = m.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = a.noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(4500, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 0.2, t + len * 0.5); g.gain.linearRampToValueAtTime(vol, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.04); s.connect(f).connect(g).connect(m.warm); s.start(t); s.stop(t + len + 0.06); };
const step = (m, a) => {
  const match = m.mode === 'match'; if (m.i >= (match ? RALLY : PARTS[m.part]).bars * 16) { m.i = 0; if (!match) m.part = m.part + 1 < PARTS.length ? m.part + 1 : 1; }
  const P = match ? RALLY : PARTS[m.part], heat = match ? a.heat || 0 : 1, i = m.i++, k = i % 32, bar = i >> 4, eight = bar >> 3, go = i / (P.bars * 16), t = m.next + (k % 2 ? STEP * 0.08 : 0); m.next += STEP;
  if (P.build && i >= P.bars * 16 - 4) return; // a breath of nothing before the drop
  // A match goes round eight sections, so a long game keeps moving: other chords in the middle, half speed near the end.
  const half = match ? eight === 6 : P.half, chords = half || (match && (eight === 3 || eight === 4)) ? CHORD2 : CHORD, chord = chords[((bar >> 1) + (P.from || 0)) % 4], turn = chords.indexOf(chord), root = chord[0], notes = chord[1], odd = eight % 2, last = bar % 8 === 7;
  const hook = match ? (heat > 0.5 && odd && chords === CHORD ? 0.6 : 0) : P.hook || 0, more = match ? heat > 0.75 : P.more;
  if (!k && (!match || heat > 0.25)) pad(m, notes, t, STEP * 31, match ? 0.026 : 0.042, P.build ? 500 + 1500 * go : 1600, P.build ? 900 + 3000 * go : 2600);
  if (hook) { const h = (chords === CHORD2 ? SLOW : odd ? HOOK2 : HOOK)[turn][k]; if (h) note(m, h[1], t, 0.3 * hook * (k % 8 ? 0.88 : 1)); }
  if (more && k % 2 === 0 && !(RL.phone && k % 4)) note(m, notes[(k / 2 * 3 + bar) % 4] + 12, t, k % 8 ? 0.06 : 0.08, k % 4 ? m.right : m.left);
  if (P.drop) {
    if (!i && !match) hit(m, 'crash', t, 0.34, m.snare);
    const b = BASS[half ? 2 : odd][k], d = KICK[half ? 2 : (bar >> 1) % 2][k], fill = last && k > 23, s = (fill ? FILL : half ? HALF : BREAK)[k];
    if (b) bass(m, root + b[2], t, b[1] * STEP, 0.25);
    if (d) { hit(m, 'kick', t, 0.5 * d[1], m.warm); const g = m.duck.gain; g.setTargetAtTime(0.55, t, 0.005); g.setTargetAtTime(1, t + 0.05, 0.05); }
    if (s && (s[1] === 1 || fill || Math.random() < 0.7)) hit(m, 'snare', t, (match && fill ? 0.36 : 0.52) * s[1], m.snare, s[1] < 0.5 ? 1.12 : 1); // the quiet hits come and go, so no two rounds are quite the same
    if (k % 8 === 6 && !half) hit(m, 'open', t, 0.2, m.warm); else if (!half || k % 2 === 0) hit(m, 'hat', t, k % 4 === 2 ? 0.34 : k % 2 ? 0.13 : 0.22, m.warm, k % 4 === 2 ? 1 : 1.08);
  } else {
    if (!k) bass(m, root, t, STEP * 28, 0.13); if (k % 2 === 0) hit(m, 'hat', t, k % 4 === 2 ? 0.3 : 0.16, m.warm); if (k % 8 === 0) hit(m, 'kick', t, 0.42, m.warm);
    if (k % (go < 0.4 ? 8 : go < 0.75 ? 4 : 2) === (go < 0.4 ? 4 : 0)) hit(m, 'snare', t, 0.14 + 0.26 * go, m.snare, 1 + go * 0.12);
    if (i === P.bars * 8) riser(m, a, t, 0.16, STEP * (P.bars * 8 - 4));
  }
};
A.heat = 0; A.score = { make, step, STEP };
// Fades a session out, with any notes already lined up in it, then lets go of it.
const stop = (m, now) => { m.mode = ''; for (const g of [m.out.gain, m.hall.gain]) { g.cancelScheduledValues(now); g.setTargetAtTime(0, now, 0.09); } setTimeout(() => [m.out, m.hall, m.back, m.echo].forEach((n) => n.disconnect()), 1500); };
// Called every frame with whether the home tune, or the match beat, should be playing. The two never play together. The sound effects have their own switch, which does not touch this.
let was = '';
const run = function (mode, on) {
  const c = this.ctx; if (!c || c.state !== 'running') return; if (this.band && this.band.c !== c) this.band = null; let m = this.band; const now = c.currentTime; on = on && store.data.rallyMusic !== false && !document.hidden;
  if (!on) { if (m && m.mode === mode) stop(m, now); return; }
  if (m?.mode !== mode) { // a fresh session: after a pause it carries on from the same place, otherwise from the top
    const old = m; if (old?.mode) stop(old, now); m = this.band = make(this); m.mode = mode; if (old && was === mode) { m.part = old.part; m.i = old.i - old.i % 32; } was = mode; m.next = now + 0.1; m.out.gain.setTargetAtTime(mode === 'home' ? HOME : MATCH, now, 0.04); m.hall.gain.setTargetAtTime(mode === 'home' ? 0.12 : 0.04, now, 0.04);
  }
  const open = mode === 'home' ? 13000 : 4500 + 6500 * (this.heat || 0); if (Math.abs(open - m.open) > 300) { m.open = open; m.warm.frequency.setTargetAtTime(open, now, 0.35); }
  // The tab was busy: skip what was missed and stay on the beat. It was asleep: start that phrase again.
  if (m.next < now - 1) { m.i -= m.i % 32; m.next = now + 0.08; } else while (m.next < now) { m.i++; m.next += STEP; }
  while (m.next < now + 0.45) step(m, this);
};
A.music = function (on) { run.call(this, 'home', on); };
A.rally = function (on) { run.call(this, 'match', on); };
// The music dips for a moment under each hit, so the ball is always clear.
A.clearHit = function () { const m = this.band; if (m?.mode !== 'match') return; const g = m.out.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(MATCH * 0.5, t, 0.01); g.setTargetAtTime(MATCH, t + 0.1, 0.08); };
}
