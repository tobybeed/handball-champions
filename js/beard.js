// Beard: facial hair. Stubble is painted on the skin, close beards are the same short fur as a buzz cut, and bigger ones are sculpted locks.
// It is measured on the face it grows on, so it fits every face shape. p is degrees round from the front, e is degrees up or down.
const Beard = (() => {
  const T = THREE, RAD = Math.PI / 180, S = Math.sin, C = Math.cos, v = (x, y, z) => new T.Vector3(x, y, z), MID = [0, -0.06, 0.03], faces = {};
  // The edge of a full beard: how high it comes at each angle, and how far under the jaw it goes.
  const TOP = [[0, -0.135], [15, -0.135], [23, -0.112], [36, -0.095], [52, -0.084], [66, -0.055], [78, -0.012], [88, 0.03], [98, 0.045]], UNDER = [[0, -80], [30, -76], [50, -66], [70, -52], [85, -34], [98, -8]];
  const face = (name) => (faces[name] ||= (() => {
    const sd = Heads.person(name).sd, out = (q) => { const e = 0.002; return v(sd(q.x + e, q.y, q.z) - sd(q.x - e, q.y, q.z), sd(q.x, q.y + e, q.z) - sd(q.x, q.y - e, q.z), sd(q.x, q.y, q.z + e) - sd(q.x, q.y, q.z - e)).normalize(); };
    const at = (p, e) => { const dx = S(p * RAD) * C(e * RAD), dy = S(e * RAD), dz = C(p * RAD) * C(e * RAD); let t = 0.4; for (let i = 0; i < 60; i++) { const d = sd(MID[0] + dx * t, MID[1] + dy * t, MID[2] + dz * t); if (d < 0.0002) break; t -= Math.max(0.0002, d * 0.8); } return v(MID[0] + dx * t, MID[1] + dy * t, MID[2] + dz * t); };
    const find = (p, y) => { let a = -85, b = 60; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (at(p, m).y < y) a = m; else b = m; } return (a + b) / 2; };
    // w: 0 at the top edge of the beard, 1 at the bottom
    const spot = (p, w, top = TOP, under = UNDER) => { const a = Math.abs(p), e1 = find(p, Hair.curve(top, a)); return at(p, lerp(e1, Math.min(e1 - 2, Hair.curve(under, a)), w)); };
    return { name, sd, out, at, find, spot };
  })());

  // A skin-tight layer over part of the face. thick: how far it stands off.
  function patch(F, { from = -98, to = 98, top = TOP, under = UNDER, thick = 0.004, ni = 72, nj = 14, edge = 0.16 }) {
    const g = Shape.grid(ni, nj, (u, w) => { const p = lerp(from, to, u), q = F.spot(p, w, top, under), n = F.out(q), ends = Math.min(u, 1 - u) * (to - from) / 7, k = clamp(Math.min(w / edge, (1 - w) / edge, ends)), h = k < 0.02 ? -0.003 : thick * Math.sqrt(k); return [q.x + n.x * h, q.y + n.y * h, q.z + n.z * h, u * 9, 1 - w * 0.6]; }, false);
    const n = g.attributes.position.count, L = new Float32Array(n), w1 = ni + 1; for (let i = 0; i < n; i++) { const u = (i % w1) / ni, w = Math.floor(i / w1) / nj; L[i] = clamp(Math.min(w / edge, (1 - w) / edge, (Math.min(u, 1 - u) * (to - from)) / 7)) ** 0.7; } RL.furAttr(g); g.setAttribute('aL', new T.BufferAttribute(L, 1)); return Hair.tangents(g, ni, nj, 0.4);
  }
  // The chest is in the way of a long beard, so it lies on top of it.
  const chest = (y) => lerp(0.02, 0.138, smooth((-0.19 - y) / 0.075));
  // One lock: starts on the face, falls, and never sinks into the face or chest.
  function strand(F, q0, dir, len, { lift = [0.003, 0.012, 0.01], grav = 1, steps = 9, pull = 0, wave = 0, curl = 0, ph = 0 } = {}) {
    const q = q0.clone().addScaledVector(F.out(q0), lift[0]), d = dir.clone().normalize(), ds = len / steps, pts = [q.clone()];
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, h = k < 0.5 ? lerp(lift[0], lift[1], smooth(k * 2)) : lerp(lift[1], lift[2], smooth(k * 2 - 1)); d.y -= grav * ds * 9; d.normalize(); q.addScaledVector(d, ds);
      const s = F.sd(q.x, q.y, q.z); if (s < h) q.addScaledVector(F.out(q), h - s); if (pull && q.y < -0.16) q.x *= 1 - pull * ds; const z = chest(q.y) + h * 0.7 - Math.max(0, Math.abs(q.x) - 0.06) * 0.5; if (q.y < -0.19 && q.z < z) q.z += (z - q.z) * 0.6;
      const o = q.clone(); if (wave) o.x += S(k * 7 + ph) * wave * k; if (curl) { o.x += C(k * 15 + ph) * curl * k; o.z += S(k * 15 + ph) * curl * k; } pts.push(o);
    }
    return pts;
  }
  const up = (q) => v(q.x * 2.2, 0.15, 1).normalize();
  // Rows of locks over the beard. len(p, w): how long they are at each place.
  function locks(F, L, r, { from = -92, to = 92, step = 8, rows = [0.1, 0.32, 0.54, 0.76, 0.96], top = TOP, under = UNDER, len, w = 0.019, th = 0.0095, out = 0.35, ...o }) {
    rows.forEach((row, j) => { for (let p = from + (j % 2) * step * 0.5; p <= to; p += step) { const pp = p + (r() - 0.5) * step * 0.5, q = F.spot(pp, clamp(row + (r() - 0.5) * 0.1), top, under), l = len(Math.abs(pp), row) * (0.88 + r() * 0.24); if (l < 0.012) continue; const n = F.out(q), d = v(-S(pp * RAD) * 0.25, -1, 0.12).addScaledVector(n, out); L.push(Hair.lock(strand(F, q, d, l, { ...o, ph: r() * 6 }), w * (0.85 + r() * 0.3), th, r(), { tip: 1.8, root: 0.6, up: up(q) })); } });
  }
  // A moustache hair by hair: pts are [x, y, how far out] on one side, copied to the other.
  function tash(F, L, pts, w, th, r, o = {}) {
    for (const s of [-1, 1]) { const c = new T.CatmullRomCurve3(pts.map(([x, y, out]) => { const z = Heads.front(F.sd, x, y), n = F.out(v(x, y, z)); return v(s * (x + n.x * out), y + n.y * out * 0.4, z + n.z * out); })), P = Array.from({ length: 13 }, (_, i) => c.getPoint(i / 12)); L.push(Hair.lock(P, w, th, r(), { tip: 3, root: 0.7, up: v(0, 0.25, 1), ...o })); }
  }
  const TASH = {
    pencil: (F, L, r) => { tash(F, L, [[0.004, -0.0925, 0.002], [0.022, -0.0945, 0.0025], [0.043, -0.103, 0.0025]], 0.0042, 0.0036, r, { tip: 5 }); },
    classic: (F, L, r, k = 1) => { for (let i = 0; i < 9; i++) { const x = 0.002 + i * 0.0046, y = -0.0745 - (i / 8) ** 2 * 0.008; tash(F, L, [[x, y, 0.003], [x + 0.0006 + i * 0.001, y - 0.012 * k, 0.0095], [x + 0.0008 + i * 0.0021, y - 0.0255 * k, 0.008]], 0.0062, 0.006, r, { tip: 2.2 }); } },
    walrus: (F, L, r) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const x = 0.002 + i * 0.0056, y = -0.072 - (i / 8) ** 2 * 0.012 - j * 0.004; tash(F, L, [[x, y, 0.004 + j * 0.004], [x + 0.0006 + i * 0.0015, y - 0.018, 0.015 + j * 0.004], [x + 0.001 + i * 0.0029, y - 0.042 - i * 0.0016, 0.012 + j * 0.003]], 0.0085, 0.0075, r, { tip: 2.4 }); } },
    handlebar: (F, L, r) => { for (let i = 0; i < 6; i++) { const y = -0.0765 - i * 0.0032, e = i * 0.0014; tash(F, L, [[0.002, y, 0.005], [0.024, y - 0.008, 0.012], [0.05, -0.1 + e * 0.4, 0.013], [0.076, -0.098 + e, 0.013], [0.092, -0.08 + e, 0.015], [0.09, -0.064 + e * 0.6, 0.017], [0.08, -0.061, 0.018]], 0.0068, 0.0062, r, { tip: 1.5 }); } },
    dali: (F, L, r) => { for (let i = 0; i < 3; i++) tash(F, L, [[0.003, -0.084 - i * 0.004, 0.004], [0.026, -0.093 - i * 0.002, 0.008], [0.052, -0.094, 0.011], [0.074, -0.074, 0.016], [0.086, -0.036, 0.026]], 0.0052, 0.0052, r, { tip: 1.1 }); },
    bars: (F, L, r, low = -0.186) => { for (let i = 0; i < 5; i++) { const x = 0.041 + i * 0.0046; tash(F, L, [[x - 0.006, -0.088, 0.004], [x + 0.004, -0.108, 0.01], [x + 0.007, -0.14, 0.011], [x + 0.001, low, 0.009]], 0.0062, 0.0064, r, { tip: 3 }); } },
  };
  const CHIN = [[0, -0.139], [12, -0.142], [24, -0.158], [30, -0.17]], CHINU = [[0, -82], [30, -74]], round = (a, b) => (p) => lerp(a, b, smooth(p / 80)), grid = (ni, nj, f) => Hair.tangents(Shape.grid(ni, nj, f), ni, nj, 0.45);
  // Fills the middle of a long beard so there are no gaps. rows: [height, half width, half depth, how far forward]
  const core = (rows) => grid(28, 26, (u, w) => { const x = w * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(x)), k = x - i, [y, a, b, z] = rows[i].map((q, j) => lerp(q, rows[i + 1][j], k)), t = u * TAU; return [S(t) * a, y, z + C(t) * b, u * 7, 1 - w * 0.8]; });
  const base = (c, len = 0.07, w = 0.0118) => { c.L.push(patch(c.F, { from: -84, to: 84, thick: 0.01 })); locks(c.F, c.L, c.r, { from: -80, to: 80, step: 5, rows: [0.03, 0.17, 0.32, 0.47, 0.62, 0.77, 0.92], len: (p) => len * lerp(1, 0.5, smooth((p - 45) / 35)), w, th: 0.0072, lift: [0.003, 0.0165, 0.0125], out: 0.2, steps: 10 }); TASH.classic(c.F, c.L, c.r, 1.05); TASH.bars(c.F, c.L, c.r, -0.16); };
  // Long locks from the chin and jaw. len(p): length at each angle. They go in c.H, which hangs from the chin.
  const hang = (c, len, o = {}) => locks(c.F, c.H, c.r, { from: -62, to: 62, step: 7, rows: [0.25, 0.5, 0.72, 0.95], len: (p, w) => len(p) - (w - 0.25) * 0.03, w: 0.0245, th: 0.0125, lift: [0.006, 0.022, 0.016], grav: 1.2, steps: 13, out: 0.3, pull: 1.6, ...o });

  // c.F the face, c.L locks fixed to it, c.H locks that hang and swing. fur: a close layer. skin: painted on (see Outfit.paint).
  const STYLES = {
    '': ['Clean shaven'], shadow: ['Shadow', { skin: 1 }], stubble: ['Stubble', { skin: 2 }],
    pencil: ['Pencil moustache', { f: (c) => TASH.pencil(c.F, c.L, c.r) }], classic: ['Moustache', { f: (c) => TASH.classic(c.F, c.L, c.r) }], handlebar: ['Handlebar', { f: (c) => TASH.handlebar(c.F, c.L, c.r) }], dali: ['Curled up', { f: (c) => TASH.dali(c.F, c.L, c.r) }], walrus: ['Walrus', { f: (c) => TASH.walrus(c.F, c.L, c.r) }],
    horseshoe: ['Horseshoe', { f: (c) => { TASH.classic(c.F, c.L, c.r, 1.1); TASH.bars(c.F, c.L, c.r); } }],
    soul: ['Soul patch', { fur: { from: -13, to: 13, top: [[0, -0.133], [13, -0.139]], under: [[0, -62], [13, -54]] }, len: 0.0075 }],
    goatee: ['Goatee', { f: (c) => goat(c, 0.055) }], vandyke: ['Van Dyke', { f: (c) => { TASH.handlebar(c.F, c.L, c.r); goat(c, 0.09, 3.5); } }], circle: ['Circle beard', { f: (c) => { TASH.classic(c.F, c.L, c.r); TASH.bars(c.F, c.L, c.r, -0.178); goat(c, 0.045); } }],
    strap: ['Chin strap', { fur: { top: [[0, -0.166], [25, -0.162], [45, -0.142], [62, -0.1], [76, -0.04], [88, 0.02], [98, 0.04]], under: UNDER.map(([p, e]) => [p, e + (p < 60 ? 16 : 10)]) }, len: 0.008 }],
    chops: ['Mutton chops', { fur: [{ from: -98, to: -66 }, { from: 66, to: 98 }], len: 0.0095, f: (c) => { for (const [a, b] of [[-97, -36], [36, 97]]) { const q = Math.max(a, -82), z = Math.min(b, 82); c.L.push(patch(c.F, { from: q, to: z, thick: 0.01, ni: 30 })); locks(c.F, c.L, c.r, { from: q + 2, to: z - 2, step: 5, rows: [0.03, 0.17, 0.32, 0.47, 0.62, 0.77], len: (p) => lerp(0.075, 0.035, smooth((p - 45) / 35)), w: 0.0118, th: 0.0075, lift: [0.003, 0.019, 0.015], out: 0.25 }); } } }],
    short: ['Short beard', { fur: {}, tash: 1, len: 0.0095 }], full: ['Full beard', { fur: {}, len: 0.0095, f: (c) => base(c) }],
    bushy: ['Bushy beard', { fur: {}, len: 0.0095, f: (c) => { base(c, 0.08, 0.014); TASH.walrus(c.F, c.L, c.r); locks(c.F, c.L, c.r, { from: -80, to: 80, len: round(0.115, 0.07), rows: [0.4, 0.65, 0.9], step: 6, w: 0.0165, th: 0.0105, lift: [0.008, 0.034, 0.028], out: 0.5, wave: 0.007 }); } }],
    duck: ['Ducktail', { fur: {}, len: 0.0095, f: (c) => { base(c); c.H.push(core([[-0.15, 0.06, 0.045, 0.085], [-0.2, 0.052, 0.036, 0.118], [-0.25, 0.026, 0.02, 0.146], [-0.275, 0.008, 0.008, 0.15]])); hang(c, (p) => lerp(0.15, 0.035, smooth(p / 55)), { pull: 7, w: 0.019 }); } }],
    fork: ['Forked', { fur: {}, len: 0.0095, f: (c) => { base(c); for (const s of [-1, 1]) { c.H.push(Shape.merge([Hair.lock(Array.from({ length: 13 }, (_, i) => v(s * (0.026 + i * 0.0032 - (i / 12) ** 2 * 0.012), -0.155 - i * 0.0165, 0.108 + 0.05 * smooth(i / 5))), 0.044, 0.03, 0.4, { tip: 1.6, root: 0.8, up: v(0, 0, 1) })])); for (let j = 0; j < 9; j++) { const a = (j / 8 - 0.5) * 2.6; c.H.push(Hair.lock(Array.from({ length: 13 }, (_, i) => { const k = i / 12, t = 1 - k * 0.8; return v(s * (0.026 + i * 0.0032 - k * k * 0.012) + S(a) * 0.034 * t, -0.15 - i * 0.0172, 0.112 + 0.05 * smooth(i / 5) + C(a) * 0.024 * t); }), 0.0165, 0.01, c.r(), { tip: 1.7, root: 0.6, up: v(S(a), 0, 1) })); } } } }],
    braid: ['Braided', { fur: {}, len: 0.0095, f: (c) => { base(c); c.plaits = [[0, -0.195, 0.135, 0.24, 0]]; } }], braids: ['Two braids', { fur: {}, len: 0.0095, f: (c) => { base(c); c.plaits = [-1, 1].map((s) => [s * 0.036, -0.185, 0.132, 0.2, s * 0.09]); } }],
    long: ['Long beard', { fur: {}, len: 0.0095, f: (c) => { base(c); TASH.walrus(c.F, c.L, c.r); c.H.push(core([[-0.14, 0.09, 0.05, 0.075], [-0.21, 0.092, 0.04, 0.112], [-0.29, 0.07, 0.022, 0.148], [-0.35, 0.036, 0.012, 0.15]])); hang(c, (p) => lerp(0.24, 0.09, smooth(p / 66)), { wave: 0.005 }); } }],
    wavy: ['Long and curly', { fur: {}, len: 0.0095, f: (c) => { base(c); TASH.walrus(c.F, c.L, c.r); c.H.push(core([[-0.14, 0.095, 0.052, 0.075], [-0.22, 0.1, 0.042, 0.112], [-0.3, 0.084, 0.024, 0.148], [-0.38, 0.05, 0.012, 0.15]])); hang(c, (p) => lerp(0.28, 0.12, smooth(p / 66)), { curl: 0.0095, pull: 0.7, steps: 17, w: 0.021 }); } }],
    wizard: ['Extra long', { fur: {}, len: 0.0095, f: (c) => { base(c); TASH.walrus(c.F, c.L, c.r); c.H.push(core([[-0.14, 0.09, 0.05, 0.075], [-0.21, 0.096, 0.042, 0.112], [-0.31, 0.088, 0.026, 0.148], [-0.43, 0.056, 0.016, 0.152], [-0.54, 0.018, 0.008, 0.15]])); hang(c, (p) => lerp(0.44, 0.15, smooth(p / 68)), { wave: 0.008, steps: 17, w: 0.028, pull: 1.4 }); } }],
  };
  function goat(c, len, pull = 0) { c.L.push(patch(c.F, { from: -27, to: 27, top: CHIN, under: CHINU, thick: 0.009, ni: 26, nj: 12 })); locks(c.F, c.L, c.r, { from: -23, to: 23, step: 5, rows: [0.1, 0.32, 0.55, 0.8], top: CHIN, under: CHINU, len: (p) => len * (1 - p / 70), w: 0.0125, th: 0.0085, lift: [0.003, 0.0125, 0.009], pull }); }
  const built = {}, grown = (style, name) => (built[style + name] ||= (() => { const c = { F: face(name), L: [], H: [], r: Shape.seeded(21) }, s = STYLES[style][1]; s.f?.(c); return { geo: c.L.length ? Shape.merge(c.L) : null, hang: c.H.length ? Shape.merge(c.H) : null, plaits: c.plaits, fur: s.fur ? (Array.isArray(s.fur) ? Shape.merge(s.fur.map((q) => patch(c.F, q))) : patch(c.F, s.fur)) : null, tash: s.tash ? (() => { const L = []; TASH.classic(c.F, L, Shape.seeded(3), 0.85); return Shape.merge(L); })() : null }; })());
  const _p = v(0, -0.14, 0.09);
  function grow(k, o, h) {
    const s = STYLES[o.beard]?.[1]; if (!s || s.skin) return; const B = grown(o.beard, o.face in Heads.FACE ? o.face : 'soft'), g = (k.beardG = new T.Group()), c = o.beardC || o.hair; h.add(g);
    const m = (k.beardM = Paint.hairMat(c, { uTip: { value: new T.Color(c) }, uTipK: { value: 0 }, uLag: { value: v(0, 0, 0) } }));
    if (B.fur) RL.coat(k, B.fur, g, s.len, { tint: c, shells: 7 }); if (B.geo) k.add(B.geo, m, g); if (B.tash) k.add(B.tash, m, h);
    const low = B.hang || B.plaits ? new T.Group() : null; if (low) { low.position.copy(_p); g.add(low); if (B.hang) k.add(B.hang, m, low, -_p.x, -_p.y, -_p.z); (B.plaits || []).forEach(([x, y, z, len, tilt]) => { const q = new T.Group(); q.position.set(x - _p.x, y - _p.y, z - _p.z); q.rotation.z = tilt; low.add(q); k.add(Shape.keep(`plait${len}`, () => Hair.plait(len)), m, q).scale.set(1.15, 1, 1.15); k.add(Shape.ring(0.0135, 0.006, 20), Paint.metal('#d9b45a'), q, 0, -len * 0.94, 0); k.add(Shape.ring(0.024, 0.007, 20), Paint.metal('#d9b45a'), q, 0, -0.012, 0); }); }
    let sw = 0, fw = 0; k.springs.push((dt, q) => { g.position.y = -q.mood.open * 0.022; const v0 = q.vel, a = q.yaw + q.headYaw, x = v0.x * C(a) - v0.z * S(a); sw = damp(sw, clamp(-x * 0.05 - q.leanS.x * 0.5, -0.35, 0.35), 7, dt); fw = damp(fw, Math.max(0, q.torso.rotation.x) * 0.8 + Math.max(0, -q.vy * 0.03), 9, dt); if (low) low.rotation.set(-q.head.rotation.x - Math.min(0.7, fw), 0, sw - q.head.rotation.z); });
  }
  // Stubble: thousands of dots with a soft shade under them. x: the canvas, already scaled to the face.
  function stubble(x, o) {
    const k = STYLES[o.beard]?.[1]?.skin; if (!k) return; const r = Shape.seeded(8), edge = [[0, -0.128], [0.04, -0.126], [0.056, -0.098], [0.09, -0.085], [0.125, -0.06], [0.15, -0.015], [0.17, 0.03]], c = new T.Color(o.beardC || o.hair).lerp(new T.Color('#241a18'), 0.35), rgb = [c.r, c.g, c.b].map((q) => Math.round(q ** (1 / 2.2) * 255)).join();
    const deep = (X, y) => { const a = Math.abs(X), t = Hair.curve(edge, a), lip = 1 - clamp(1.6 - Math.hypot(a / 0.05, (y + 0.113) / 0.0155) * 1.2); return Math.max(clamp((t - y) / 0.018), clamp((0.054 - a) / 0.008) * clamp((-0.068 - y) / 0.008)) * clamp(lip); };
    for (let i = 0; i < 2600; i++) { const X = (r() - 0.5) * 0.36, y = lerp(-0.25, 0.03, r()), q = deep(X, y); if (q <= 0.05) continue; x.fillStyle = `rgba(${rgb},${0.028 * k * q})`; x.beginPath(); x.arc(X, y, 0.008, 0, TAU); x.fill(); }
    for (let i = 0; i < 9000 * k; i++) { const X = (r() - 0.5) * 0.36, y = lerp(-0.25, 0.03, r()); if (r() > deep(X, y)) continue; x.fillStyle = `rgba(${rgb},${(0.3 + r() * 0.3) * (k > 1 ? 1.25 : 1)})`; x.beginPath(); x.ellipse(X, y, 0.0006, 0.0006 + 0.0007 * r() * k, (r() - 0.5) * 0.8, 0, TAU); x.fill(); }
  }
  return { built, STYLES, grow, stubble };
})();