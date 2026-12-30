// Procedural arena effects plus an optional original recorded match loop.
// Sounds come from the side of the arena they happen on, and share one soft echo, so it all seems to be in the same big room.
{
const A = RL.audio, wake = A.wake, r = rand, HOME = { pan: 0, far: 1, wet: 0.12 };
A.where = HOME; A.k = 1;
A.wake = function () { wake.call(this); if (this.ctx) this.rig(); };
A.rig = function () {
  const c = this.ctx; if (this.rigged === c) return; this.rigged = c; this.out.disconnect(); const squash = c.createDynamicsCompressor(); Object.assign(squash.threshold, { value: -15 }); squash.ratio.value = 4; squash.attack.value = 0.003; squash.release.value = 0.16; const lift = c.createGain(); lift.gain.value = 1.7; this.out.connect(lift).connect(squash).connect(c.destination);
  const n = (c.sampleRate * 1.5) | 0, buf = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.75 - 0.55 * t); d[i] = lp * Math.exp(-5.2 * t) * Math.min(1, i / 300); } }
  this.room = c.createConvolver(); this.room.buffer = buf; const w = c.createGain(); w.gain.value = 0.9; this.room.connect(w).connect(this.out);
};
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
A.skim = function () { this.noise(920,.115,.135,1.2,.003,"bandpass",.009,3100); this.noise(630,.069,.065,1.4,.017,"bandpass",.006,370); };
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
A.shh = function () { this.noise(4300, 0.75, 0.2, 0.7, 0.35, 'bandpass', 0.12, 5600); this.noise(7600, 0.7, 0.08, 0.8, 0.37, 'bandpass', 0.12); };
A.sad = function () { [[-12, 0], [-17, 0.2]].forEach(([n, t]) => this.bar(n, 0.2, t, 0.7)); this.tone(82, 58, 0.5, 0.3, 'sine', 0.2); };
A.begin = function () { [0, 7, 12].forEach((n, i) => this.bar(n, 0.15, i * 0.13, 0.7)); this.noise(400, 0.9, 0.05, 0.8, 0, 'bandpass', 0.6, 2600); };
A.tense = function () { [0, 0.18].forEach((t) => this.tone(98, 62, 0.22, 0.42, 'sine', t)); this.bar(3, 0.1, 0.36); };

// ---------- voices ----------
// A buzzing note shaped by a mouth: three filters stand in for the throat, tongue and lips, and move from vowel to vowel.
const VOWEL = { a: [820, 1300, 2900], e: [560, 2050, 2900], i: [330, 2650, 3300], o: [520, 920, 2700], u: [370, 860, 2600], m: [260, 950, 2300] };
// line: [seconds, pitch, vowel, loudness] points. mul: how small the mouth is. breath: how much air is in it.
A.sing = function (line, { vol = 0.3, mul = 1.18, breath = 0.12, wave = 'sawtooth', delay = 0, wob = 0.012 } = {}) {
  vol *= this.k; if (this.silent(vol)) return; const c = this.ctx, t0 = c.currentTime + delay, end = line[line.length - 1][0], o = c.createOscillator(), n = c.createBufferSource(), ng = c.createGain(), mix = c.createGain(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  o.type = wave; n.buffer = this.noiseBuf; n.loop = true; ng.gain.value = breath; lfo.frequency.value = r(5, 6.5); lg.gain.value = line[0][1] * wob; lfo.connect(lg).connect(o.frequency); o.connect(mix); n.connect(ng).connect(mix);
  const F = [1, 0.62, 0.3].map((a, i) => { const f = c.createBiquadFilter(), q = c.createGain(); f.type = 'bandpass'; f.Q.value = [5, 9, 9][i]; q.gain.value = a * 2.4; mix.connect(f).connect(q).connect(g); return f; });
  line.forEach(([t, p, v, k], i) => { const at = t0 + t, w = VOWEL[v]; if (!i) { o.frequency.setValueAtTime(p, at); F.forEach((f, j) => f.frequency.setValueAtTime(w[j] * mul, at)); g.gain.setValueAtTime(0.0001, at); } else { o.frequency.exponentialRampToValueAtTime(p, at); F.forEach((f, j) => f.frequency.exponentialRampToValueAtTime(w[j] * mul, at)); g.gain.linearRampToValueAtTime(Math.max(0.0001, k * vol), at); } });
  if(this.previewBus) g.connect(this.previewBus); else this.plug(g); [o, n, lfo].forEach((q) => { q.start(t0); q.stop(t0 + end + 0.03); });
};
// Players don't chat. Each has one short, hard sound: a grunt on a big hit, a clipped shout on a win, a low breath when a point goes. p is how high their voice is.
// [pitch, how small the mouth is, breath, throatiness, loudness]
const THROAT = { human: [172, 1.04, 0.32, 0.012, 0.62], dog: [205, 0.9, 0.42, 0.02, 0.95], cat: [330, 1.15, 0.34, 0.03, 0.7], fox: [360, 1.1, 0.36, 0.03, 0.75], bear: [96, 0.78, 0.4, 0.035, 1.3], koala: [128, 0.9, 0.5, 0.03, 1.1], rabbit: [380, 1.3, 0.42, 0.015, 1.1], roo: [165, 0.95, 0.55, 0.015, 1.1] };
const SAY = Object.fromEntries(Object.entries(THROAT).map(([kind, [f, mul, breath, wob, loud]]) => [kind, (a, w, p, v) => {
  const P = f * p, o = { vol: v * loud, mul, breath, wob }, L = (pts, vol = 1, more) => a.sing(pts.map(([t, q, s, k]) => [t, P * q, s, k]), { ...o, ...more, vol: o.vol * vol });
  if (a.previewBus) return L([[0,1,'e',0],[.035,1.05,'e',.94],[.145,1,'a',.77],[.26,.91,'i',.49],[.36,.85,'m',0]],1,{breath:.14,mul:mul*Math.sqrt(p)});
  if (w === 'hit') return L([[0, 1.15, 'a', 0], [0.018, 1.25, 'a', 1], [0.11, 0.85, 'o', 0]], 0.85, { breath: breath + 0.12 });
  if (w === 'win') return L([[0, 1, 'e', 0], [0.03, 1.4, 'e', 1], [0.15, 1.3, 'a', 0.85], [0.3, 0.9, 'a', 0]], 1.1);
  if (w === 'sad') return L([[0, 0.95, 'm', 0], [0.06, 0.95, 'o', 0.5], [0.3, 0.72, 'm', 0]], 0.7, { breath: breath + 0.3 });
  L([[0, 1, 'e', 0], [0.03, 1.12, 'e', 0.9], [0.14, 0.98, 'i', 0.6], [0.22, 0.85, 'm', 0]]);
}]));A.voice = function (what, k, vol = 0.3) { if (this.silent(1)) return; const p = { high: 1.24, low: 0.78 }[k.o.voice] || 1; this.spot(k.view.x, k.view.z, 0.2); (SAY[k.o.kind] || SAY.human)(this, what, p * (this.previewBus ? 1 : r(0.97, 1.04)), vol); this.here(); k.talk = { hit: 0.14, win: 0.3, sad: 0 }[what] ?? 0.22; };
// The people round the court: a low swell from the dark, no clapping and no squealing.
A.cheer = function (v = 1) {
  this.noise(340, 1.1, 0.11 * v, 0.6, 0, 'bandpass', 0.22); this.noise(760, 0.8, 0.045 * v, 0.7, 0.05, 'bandpass', 0.18); if (v < 1) return; const w = this.where;
  for (let i = 0; i < 4; i++) { this.where = { pan: r(-0.8, 0.8), far: r(0.6, 0.95), wet: 0.45 }; const P = r(105, 165); this.sing([[0, P, 'o', 0], [0.08, P * 1.12, 'o', 1], [0.35, P * 1.05, 'a', 0.6], [0.6, P * 0.85, 'o', 0]], { vol: 0.09, delay: r(0, 0.14), breath: 0.35, mul: 0.95 }); } this.where = w;
};
// ---------- the room ----------
// A low hum and a far-off murmur while you play, so the arena never feels empty.
A.ambience = function (on) {
  if (!this.ctx || this.ctx.state !== 'running') return; const c = this.ctx; if (!this.air) { const g = c.createGain(), s = c.createBufferSource(), lo = c.createBiquadFilter(), lg = c.createGain(), s2 = c.createBufferSource(), mid = c.createBiquadFilter(), mg = c.createGain(), lfo = c.createOscillator(), dep = c.createGain(); g.gain.value = 0; s.buffer = s2.buffer = this.noiseBuf; s.loop = s2.loop = true; s2.playbackRate.value = 0.7; lo.type = 'lowpass'; lo.frequency.value = 170; lg.gain.value = 0.16; mid.type = 'bandpass'; mid.frequency.value = 520; mid.Q.value = 0.9; mg.gain.value = 0.02; lfo.frequency.value = 0.23; dep.gain.value = 0.009; lfo.connect(dep).connect(mg.gain); s.connect(lo).connect(lg).connect(g); s2.connect(mid).connect(mg).connect(g); g.connect(this.out); s.start(); s2.start(); lfo.start(); this.air = { g, on: false }; }
  if (this.air.on !== on) { this.air.on = on; this.air.g.gain.setTargetAtTime(on ? 1 : 0, c.currentTime, on ? 0.8 : 0.3); }
};

// Separate match loop. Decode once on first use, release the source between matches.
A.rally = function(on) {
  const c=this.ctx;
  if(!c || !RL.rallyData) return;
  on=!!(on && store.data.rallyMusic !== false && !this.muted && !document.hidden);
  this.rallyWanted=on;
  if(!on) {
    if(this.track) {
      const {source,gain}=this.track;
      gain.gain.cancelScheduledValues(c.currentTime);
      gain.gain.setTargetAtTime(0,c.currentTime,.035);
      source.stop(c.currentTime+.2); this.track=null;
    }
    return;
  }
  if(this.track || this.loadingTrack || this.trackFailed || c.state!=='running')return;
  if(!this.rallyBuffer) {
    this.loadingTrack=true;
    const raw=atob(RL.rallyData),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    c.decodeAudioData(bytes.buffer).then(buf=>{this.rallyBuffer=buf;this.loadingTrack=false;this.rally(this.rallyWanted)})
      .catch(()=>{this.loadingTrack=false;this.trackFailed=true;RL.ui.tip('Match music unavailable')});
    return;
  }
  const source=c.createBufferSource(),gain=c.createGain();
  source.buffer=this.rallyBuffer;source.loop=true;gain.gain.value=0;
  source.connect(gain).connect(this.out);gain.gain.setTargetAtTime(.39,c.currentTime,.24);
  source.start();this.track={source,gain};
};
A.clearHit = function(){
  if(!this.track)return;
  const g=this.track.gain.gain,t=this.ctx.currentTime;
  g.cancelScheduledValues(t);g.setTargetAtTime(.21,t,.009);g.setTargetAtTime(.39,t+.105,.075);
};
A.previewVoice = function(k) {
  if(this.muted){RL.ui.tip('Sound is muted. Turn sound on to preview.');return}
  if(!this.ctx)return;
  const t=this.ctx.currentTime;
  if(this.lastPreview){
    const g=this.lastPreview.gain;
    g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.004);
  }
  const bus=this.ctx.createGain();bus.connect(this.out);this.lastPreview=bus;
  this.previewBus=bus;
  try{this.voice('hey',k,.49)}finally{this.previewBus=null}
};

// The final balance: how loud each sound is beside the others. The ball comes first.
const level = (o, k) => Object.entries(k).forEach(([n, v]) => { const f = o[n]; o[n] = function (...a) { const was = A.k; A.k = was * v; try { return f.apply(this, a); } finally { A.k = was; } }; });
level(A, { bounce: 2.1, slap: 2.6, skim: 2.2, whoosh: 2.4, step: 1.18, miss: 1.3, blip: 1.3, big: 0.72, point: 0.9 });
}