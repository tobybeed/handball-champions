// Body: puts a character together from the parts in heads.js, hair.js and outfit.js, and gives it a face that reacts.
// kid.js owns the skeleton (running, hitting, where hands and feet go). This file dresses that skeleton and never changes how it plays.
{
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), S = Shape, P = Paint, _l = V(0, 0, 0), _w = V(0, 0, 0), _pole = V(0, 0, 1);
const RIG = (RL.rig = {
  arm: (b, from = -0.2) => S.rings([...(from > 0.1 ? [[from, (from > 0.7 ? 0.034 : 0.043) * b]] : [[-0.2, 0.05, 0.05], [-0.1, 0.053 * b, 0.056 * b], [0, 0.052 * b, 0.055 * b], [0.14, 0.049 * b], [0.32, 0.042 * b]]), ...(from > 0.7 ? [] : [ [0.48, 0.0355 * b], [0.62, 0.038 * b], [0.8, 0.031]]), [0.97, 0.0245], [1.03, 0.022]], 3),
  leg: (b, from) => S.rings([[from, lerp(0.066, 0.051, clamp((from - 0.2) / 0.2)) * b], [0.44, 0.0495 * b], [0.5, 0.048 * b], [0.62, 0.052 * b, 0.055 * b], [0.76, 0.045, 0.047], [0.9, 0.034], [1.02, 0.034]], 3),
});

// A hand with four fingers and a thumb, in four poses that blend: relaxed, open for a hit, pointing, and a fist. Hangs down from the wrist, palm facing the body (-x).
function hand(paw) {
  return S.keep('hand' + (paw ? 1 : 0), () => {
    const build = (curl, spread, first = curl, shut = 0) => {
      const L = [S.loft(paw ? [[0.02, 0.022, 0.024], [0, 0.03, 0.034], [-0.03, 0.036, 0.045], [-0.055, 0.034, 0.046], [-0.07, 0.024, 0.036]] : [[0.022, 0.0225, 0.0235], [0.004, 0.022, 0.026, 2.2], [-0.022, 0.0215, 0.036, 2.4], [-0.05, 0.02, 0.04, 2.5], [-0.066, 0.016, 0.037, 2.4], [-0.072, 0.008, 0.028, 2.2]], 18)];
      const finger = (z, len, r, c, sp, x0 = 0, y0 = -0.06) => { let a = -c * 0.35, y = y0, x = x0, zz = z; const pts = [[x, y + 0.016, zz], [x, y, zz]]; for (let i = 0; i < 3; i++) { a -= c * (i ? 0.55 : 0.3); y -= Math.cos(a) * len * (i === 2 ? 0.26 : 0.37); x += Math.sin(a) * len * (i === 2 ? 0.26 : 0.37); zz += sp * len * 0.34; pts.push([x, y, zz]); } L.push(S.pipe(pts, (w) => r * (w > 0.86 ? Math.sqrt(Math.max(0, 1 - ((w - 0.86) / 0.14) ** 2)) : 1 - w * 0.1), { n: 12, sides: 9 })); };
      if (paw) [[-0.029, 0.03], [-0.01, 0.035], [0.01, 0.035], [0.029, 0.03]].forEach(([z, l]) => finger(z, z > 0.02 && first < curl ? l * 1.75 : l, z > 0.02 && first < curl ? 0.013 : 0.0145, (z > 0.02 ? first : curl) * (shut ? 0.95 : 0.7), (z / 0.03) * spread, 0, -0.052)); else [[-0.0275, 0.041, 0.0098], [-0.0095, 0.052, 0.0106], [0.0095, 0.054, 0.0108], [0.0275, 0.048, 0.0105]].forEach(([z, l, r]) => finger(z, l * 1.08, r, z > 0.02 ? first : curl, (z / 0.0275) * spread));
      const t = lerp(0.35, 1, spread / 0.3); L.push(S.pipe(shut ? [[-0.002, -0.004, 0.022], [-0.014, -0.022, 0.036], [-0.031, -0.043, 0.026], [-0.037, -0.056, 0.006]] : [[-0.002, -0.004, 0.022], [-0.006, -0.02, 0.036 + t * 0.006], [-0.011 * (1.4 - t), -0.04, 0.044 + t * 0.012], [-0.014 * (1.6 - t), -0.058 + t * 0.004, 0.046 + t * 0.018]], (w) => (paw ? 0.014 : 0.0122) * (w > 0.84 ? Math.sqrt(Math.max(0, 1 - ((w - 0.84) / 0.16) ** 2)) : 1 - w * 0.12), { n: 12, sides: 9 })); return S.merge(L);
    };
    const g = build(0.75, 0.05), M = [build(0.12, 0.3), build(1.9, 0, 0.04, 1), build(1.9, 0, 1.9, 1)]; g.morphAttributes.position = M.map((o) => o.attributes.position); g.morphAttributes.normal = M.map((o) => o.attributes.normal); const n = g.attributes.position.count; furAttr(g, n); return g;
  });
}
// Fur needs to know where each strand is rooted and how long it is.
function furAttr(g, n = g.attributes.position.count, k = 330, len = 0.5) { g.setAttribute('aF', new T.BufferAttribute(Float32Array.from(g.attributes.position.array, (v) => v * k), 3)); g.setAttribute('aL', new T.BufferAttribute(new Float32Array(n).fill(len), 1)); if (!g.attributes.color) g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; }
RL.furAttr = furAttr;

// Eyelids are half shells that roll over the eye. The dark line along the edge is the lash line.
const LID = { up: () => S.keep('lidU', () => new T.SphereGeometry(1, 36, 12, 0, TAU, 0, Math.PI / 2)), low: () => S.keep('lidL', () => new T.SphereGeometry(1, 36, 12, 0, TAU, Math.PI / 2, Math.PI / 2)), edge: (r) => S.keep(`edge${r}`, () => { const pts = Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - 0.5) * 2.9; return [Math.sin(a), 0, Math.cos(a)]; }); return S.pipe(pts, (w) => r * Math.sin(Math.PI * clamp(w, 0.02, 0.98)) ** 0.5, { n: 28, sides: 7 }); }),
  lash: (s) => S.keep(`lash${s}`, () => S.merge([0.62, 0.82, 1.02, 1.2].map((a, i) => { const x = Math.sin(a) * s, z = Math.cos(a); return S.pipe([[x, 0, z], [x * 1.12, 0.02 + i * 0.01, z * 1.16], [x * 1.24, 0.11 + i * 0.025, z * 1.24]], (w) => 0.05 * (1 - w * 0.95), { n: 6, sides: 6 }); }))) };
const LOOKS = { round: { u: 0.92, l: 0.74, tilt: 0, w: 1, h: 1.1 }, almond: { u: 0.72, l: 0.56, tilt: 0.13, w: 1.06, h: 1.02 }, sleepy: { u: 0.45, l: 0.72, tilt: -0.05, w: 1.02, h: 1.05 }, wide: { u: 1.08, l: 0.86, tilt: 0, w: 1.04, h: 1.16 }, sharp: { u: 0.6, l: 0.6, tilt: 0.22, w: 1.06, h: 0.98 } };
const MOUTH = { smile: { smile: 0.75, open: 0, skew: 0 }, grin: { smile: 0.95, open: 0.34, skew: 0 }, smirk: { smile: 0.35, open: 0, skew: 0.8 }, cheeky: { smile: 0.75, open: 0.2, skew: 0.7 }, calm: { smile: 0, open: 0, skew: 0 }, firm: { smile: -0.25, open: 0, skew: 0 } };
const BROW = { slim: 0.62, natural: 1, bushy: 1.45 };
const brow = (k) => S.keep(`brow${k}`, () => { const L = [], n = 13, r = S.seeded(5); const g = S.grid(10, n, (u, w) => { const a = u * TAU, x = lerp(-0.5, 0.5, w), t = Math.min(1, w / 0.12) ** 0.5 * (1 - Math.max(0, (w - 0.5) / 0.5) ** 2.4) ** 0.6, y = 0.2 * (1 - (x * 2) ** 2) - 0.05 * x; return [x, y + Math.cos(a) * 0.115 * k * t, Math.sin(a) * 0.075 * k * t]; }); void L; void r; return Hair.tangents(g, 10, n, 0.5); });

// How male and female bodies differ. wide: how wide the body is at each height, from the neck down. The rest are sizes compared with the plain body.
const EVEN = { arms: 1, shoulder: 1, hips: 1, neck: 1, hand: 1.06, brow: 1, eye: 1, lift: 0, lip: '#d98a80' }, FIG = {
  male: { arms: 1.07, shoulder: 1.05, hips: 1, neck: 1.1, hand: 1.1, brow: 1.18, eye: 0.96, lift: -0.002, lip: '#d98a80', wide: [[0.234, 1], [0.17, 1.06], [0.1, 1.06], [0.02, 1.02], [-0.08, 0.98], [-0.18, 0.98], [-0.262, 1]], bust: 0 },
  female: { arms: 0.88, shoulder: 0.92, hips: 1.05, neck: 0.87, hand: 0.98, brow: 0.7, eye: 1.07, lift: 0.004, lip: '#cc4a5c', wide: [[0.234, 0.96], [0.17, 0.93], [0.1, 0.92], [0.02, 0.88], [-0.08, 0.85], [-0.18, 0.97], [-0.262, 1.07]], bust: 0.013, nip: 0.22, full: 0.75, lid: 1.04 } };
const at = (R, y) => { if (y >= R[0][0]) return R[0][1]; for (let i = 1; i < R.length; i++) if (y >= R[i][0]) return lerp(R[i][1], R[i - 1][1], smooth((y - R[i][0]) / (R[i - 1][0] - R[i][0]))); return R[R.length - 1][1]; };
// Fits everything on the chest (shirt, collar, zip, necklace) to that shape, all together so nothing comes apart.
const _m = new T.Matrix4(), _i = new T.Matrix4(), _n = new T.Matrix3(), _q = new T.Matrix3(), _p = V(0, 0, 0), _o = V(0, 0, 0);
function shapeTo(k, F) {
  k.chest.updateMatrixWorld(true); const base = new T.Matrix4().copy(k.chest.matrixWorld).invert(), push = (x, y) => F.bust * Math.exp(-(((x) / 0.085) ** 4) - ((y - 0.07) / 0.062) ** 2), e = 0.002;
  k.chest.traverse((m) => {
    if (!m.isMesh) return; _m.multiplyMatrices(base, m.matrixWorld); _i.copy(_m).invert(); _n.getNormalMatrix(_m); _q.getNormalMatrix(_i); const g = (m.geometry = m.geometry.clone()), P0 = g.attributes.position, N0 = g.attributes.normal; k.limbs.push({ l: { geo: g, update() {} }, side: 'leg', i: 0 });
    for (let i = 0; i < P0.count; i++) {
      _p.fromBufferAttribute(P0, i).applyMatrix4(_m); const { x, y, z } = _p, f = at(F.wide, y), df = (at(F.wide, y + e) - at(F.wide, y - e)) / (2 * e), w = smooth(z / 0.06);
      if (N0) { _o.fromBufferAttribute(N0, i).applyMatrix3(_n).normalize(); const bx = (w * (push(x + e, y) - push(x - e, y))) / (2 * e), by = (w * (push(x, y + e) - push(x, y - e))) / (2 * e); _o.set((_o.x - _o.z * bx) / f, _o.y - (_o.x * x * df) / f - _o.z * by, _o.z).applyMatrix3(_q).normalize(); N0.setXYZ(i, _o.x, _o.y, _o.z); }
      _p.set(x * f, y, z + w * push(x, y)).applyMatrix4(_i); P0.setXYZ(i, _p.x, _p.y, _p.z);
    }
    g.boundingSphere = null;
  });
}

Kid.prototype.build = function () {
  const o = this.o, b = (this.bulk = o.bulk || 1), A = o.kind && o.kind !== 'human' ? Beasts[o.kind] : null; this.beast = A; const F = (this.fig = A ? EVEN : FIG[o.sex] || FIG.male); this.limb = b * F.arms; this.limbs = []; this.springs = []; this.glow = o.glow;
  this.root = new T.Group(); this.body = new T.Group(); this.torso = new T.Group(); this.head = new T.Group(); this.hat = new T.Group();
  this.root.add(this.body); this.body.add(this.torso); this.torso.add(this.head); this.root.scale.setScalar(o.size); this.scene.add(this.root);
  const add = (this.add = (g, m, p, x = 0, y = 0, z = 0, cast = true) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = cast; q.receiveShadow = true; p.add(q); return q; });
  // The skeleton kid.js moves about. pelvis, chest and hands are real; the rest are only markers that the limbs are stretched between.
  this.pelvis = new T.Group(); this.body.add(this.pelvis); this.chest = new T.Group(); this.chest.position.y = 0.23; this.torso.add(this.chest); const mark = () => new T.Object3D();
  const slim = 0.6 + 0.4 * b; this.legs = [-1, 1].map((s) => ({ s, up: mark(), lo: mark(), foot: new T.Group(), hip: V(s * 0.082 * slim, -0.03, 0), knee: V(0, 0, 0), end: V(0, 0, 0), t: V(0, 0, 0), pitch: 0 })); this.legs.forEach((l) => this.body.add(l.foot));
  this.arms = [-1, 1].map((s) => ({ s, up: mark(), lo: mark(), hand: new T.Group(), sh: V(s * 0.156 * slim * F.shoulder, 0.352, 0), root: V(s * 0.05, 0.385, 0), elbow: V(0, 0, 0), end: V(0, 0, 0), t: V(s * 0.25, 0.05, 0.05) })); this.arms.forEach((a) => this.torso.add(a.hand));
  // A limb is a bending tube. side: 'arm' or 'leg'. i: 0 is the character's right.
  this.tube = (side, i, rings, mat, cast = true) => { const l = new S.Limb(rings, side === 'arm' ? 20 : 22), m = add(l.geo, mat, side === 'arm' ? this.torso : this.body, 0, 0, 0, cast); m.frustumCulled = false; this.limbs.push({ l, side, i }); return m; };
  this.pants = (i, rings, mat, grow = 1) => { const l = new S.Pants(rings, 32, grow), m0 = (l.nip = this.fig.nip || 0), m = add(l.geo, mat, this.body); m.frustumCulled = false; this.limbs.push({ l, side: 'leg', i }); return m; };
  this.wear = Outfit.dress(this, o, A); if (!A) shapeTo(this, F);
  // bare arms, legs and hands (or fur)
  const flesh = A ? null : P.skin(o.skin);
  for (const i of [0, 1]) {
    const s = i ? 1 : -1; if (A) continue;
    this.tube('arm', i, RIG.arm(this.limb, this.wear.arm), flesh); if (!this.wear.longLegs) this.tube('leg', i, RIG.leg(b, this.wear.hem || 0.2), flesh);
    const h = add(hand(false), o.gloves ? P.cloth(o.gloves) : flesh, this.arms[i].hand); h.scale.x = s; h.scale.multiplyScalar(F.hand); h.updateMorphTargets(); this.arms[i].palm = h;
  }
  if (A) A.body(this, o, this.wear); else add(S.keep('neck', () => S.loft([[0.08, 0.05, 0.05, 2, 0.004], [0.04, 0.0495, 0.05], [0, 0.053, 0.053], [-0.04, 0.066, 0.059], [-0.07, 0.09, 0.06]], 22)), flesh, this.torso, 0, 0.485, -0.006).scale.set(F.neck, 1, F.neck);
  // head
  const h = (this.h = new T.Group()); this.hs = (A ? A.head || 1 : 1.05) * (o.head || 1); h.position.y = 0.232 - 0.2 * (1.05 - this.hs); h.scale.setScalar(this.hs); this.head.add(h); this.head.position.y = A ? 0.412 : 0.47; h.add(this.hat); this.hat.position.y = 0;
  this.mood = { smile: 0.6, open: 0, skew: 0, lift: 0, tilt: 0, u: 0.9, l: 0.7 }; this.gaze = { x: 0, y: 0, jx: 0, jy: 0, t: 0 }; this.rest = MOUTH[o.mouth] || MOUTH.smile; this.gab = this.rest.open && !Beasts[o.kind] ? 1.3 : 0; this.gabT = rand(3, 8);
  if (A) A.face(this, o, h); else this.person(o, h);
  Outfit.crown(this, o, h, A);
};

Kid.prototype.person = function (o, h) {
  const g = Heads.person(o.face, o.nose, o.sex), F = this.fig, sd = g.sd, add = this.add, U = (this.fu = { uOpen: { value: 0 }, uSmile: { value: 0.6 }, uSkew: { value: 0 }, uBlush: { value: o.blush ?? 0.6 }, uTeeth: { value: 0.4 }, uMo: { value: new T.Vector4(0, -0.112, 0.041, F.full || 0) }, uLip: { value: new T.Color(o.lip || F.lip) } });
  this.skull = add(g, P.face(o.skin, U, Outfit.paint(o)), h);
  [-1, 1].forEach((s) => { const e = add(Heads.ear(), P.skin(o.skin), h, s * 0.17 * (Heads.FACE[o.face] || Heads.FACE.soft).wide, -0.008, -0.018); e.scale.set(s, 1, 1).multiplyScalar(o.ears || 1); e.rotation.y = -s * 0.42; e.rotation.z = -s * 0.08; });
  this.eyes(o, h, sd, { x: Heads.EYE.x, y: Heads.EYE.y, r: 0.0445 * F.eye * (o.eyeSize || 1), lid: o.lid || S.blend(o.skin, '#a03a28', 0.1), rim: S.shade(o.skin, 0.3), turn: 0.24, sink: 0.62 });
  // eyebrows sit proud of the face so they can move
  const bm = P.hair(o.browC || S.shade(o.hair, 0.72)); this.brows = [-1, 1].map((s) => { const p = new T.Group(); p.position.set(s * 0.076, 0.0735 + F.lift, Heads.front(sd, 0.076, 0.0735 + F.lift) - 0.001); p.rotation.set(-0.18, s * 0.4, 0); h.add(p); const m = add(brow((BROW[o.brow] || 1) * F.brow), bm, p, 0, 0, 0, false); m.scale.set(s * 0.085, 0.085, 0.1); p.home = p.position.y; return { p, s }; });
  const H = Hair.make(o.cut || 'short', Outfit.hatted(o)), hm = (this.hairM = Paint.hairMat(o.hair, { uTip: { value: new T.Color(o.hair2 || o.hair) }, uTipK: { value: o.hair2 ? 1 : 0 }, uLag: { value: V(0, 0, 0) } }));
  const close = o.cut === 'buzz' ? H.geo : H.fur; if (close) { if (!close.attributes.aF) furAttr(close); RL.coat(this, close, h, 0.011, { tint: o.hair, shells: 7 }); } if (H.geo && H.geo !== close) add(H.geo, hm, h); const tieC = P.plain(o.tieC || o.topC || '#e8443a', 0.7), tie = (p, r = 0.026) => add(S.ring(r, 0.0115, 24), tieC, p);
  if (o.sex !== 'female') Beard.grow(this, o, h);
  if (H.tail) { this.tail = new T.Group(); this.tail.position.set(...H.tail.at); h.add(this.tail); add(H.tail.geo, hm, this.tail); tie(this.tail); }
  if (H.plaits) this.plaits = H.plaits.map((q) => { const p = new T.Group(); p.position.set(...q.at); h.add(p); add(q.geo, hm, p); tie(p, 0.022); return p; });
  (H.tie || []).forEach(([x, y, z, r, rx, rz = 0]) => { const t = tie(h, r); t.position.set(x, y, z); t.rotation.set(rx, 0, rz); });
};

// Two eyes with lids. k: { x, y } spacing, r radius, lid and rim colours, turn (how far they wrap round the head), sink (how deep they sit).
Kid.prototype.eyes = function (o, h, sd, k) {
  const L = (this.lk = LOOKS[o.eyeShape] || LOOKS.round), add = this.add, lm = P.skin(k.lid), rm = P.plain(k.rim, 0.45); this.mood.u = L.u; this.mood.l = L.l;
  this.eye = [-1, 1].map((s) => {
    const e = new T.Group(), z = Heads.front(sd, k.x, k.y), u = { uG: { value: V(0, 0, 1) }, uIris: { value: new T.Color(o.eyes) }, uWhite: { value: new T.Color(k.white || '#f4f1ee') }, uLid: { value: 0.7 }, uI: { value: k.iris || 0.6 }, uPup: { value: k.pupil || 0.46 }, uSlit: { value: k.slit || 0 } };
    e.position.set(s * k.x, k.y, z + 0.0165 - k.r * k.sink); e.rotation.set(k.pitch || 0, s * k.turn, s * L.tilt); e.scale.set(k.r * L.w, k.r * L.h, k.r * 0.86); h.add(e);
    add(S.sph(1, 32, 24), P.eye(u), e, 0, 0, 0, false); const up = add(LID.up(), lm, e, 0, 0, 0, false), low = add(LID.low(), lm, e, 0, 0, 0, false); up.scale.setScalar(1.085); low.scale.setScalar(this.fig.lid || 1.075);
    const line = add(LID.edge(k.line || (o.lashes ? 0.062 : 0.045)), rm, up, 0, 0, 0, false); void line; if (o.lashes) add(LID.lash(s), rm, up, 0, 0, 0, false); add(LID.edge(0.026), P.skin(S.shade(k.lid, 0.86)), low, 0, 0, 0, false); return { s, e, u, up, low, turn: s * k.turn };
  });
};

const render0 = Kid.prototype.render;
Kid.prototype.render = function (alpha, dt) {
  render0.call(this, alpha, dt); const m = this.mood, dn = (k, v, r = 12) => (m[k] = damp(m[k], v, r, dt));
  for (const { l, side, i } of this.limbs) { if (side === 'arm') { const a = this.arms[i]; l.update(a.sh, a.elbow, a.end, a.pole, a.root); } else { const g = this.legs[i]; l.update(g.hip, g.knee, g.end, _pole.set(g.s * 0.12, 0, 1), null, g.s, this.pelvis.rotation.y, this.torso.quaternion); } }
  // How they feel right now, from what they are doing.
  const pro = this.actions.some((a) => RL.MOVES[a.name] && !a.ending), sad = this.has('sad'), hit = this.has('hit') || this.has('throw'), ready = this.has('ready'), R = this.rest, L = this.lk, game = RL.mode === 'game';
  // Game faces: brows down and in, eyes narrowed, mouth set. Only somebody who picked a smile smiles, and not during a match.
  const cold = game || R.smile < 0.4, t = sad ? { smile: -0.4, open: 0, skew: 0, lift: -0.9, tilt: 0.3, u: L.u * 0.6, l: L.l * 0.8 } : hit ? { smile: -0.1, open: 0, skew: 0.1, lift: -1.3, tilt: 0.46, u: L.u * 0.58, l: L.l * 0.55 } : ready ? { smile: -0.12, open: 0, skew: 0, lift: -1.2, tilt: 0.42, u: L.u * 0.66, l: L.l * 0.65 } : pro ? { smile: -0.1, open: 0, skew: R.skew * 0.5, lift: -1.1, tilt: 0.4, u: L.u * 0.62, l: L.l * 0.7 } : cold ? { smile: Math.min(R.smile, -0.08), open: 0, skew: R.skew * 0.7, lift: -1, tilt: 0.36, u: L.u * 0.7, l: L.l * 0.75 } : { ...R, open: 0, lift: 0, tilt: 0, u: L.u, l: L.l * (1 - 0.25 * Math.max(0, R.smile - 0.6)) };
  // Mouths stay shut. Away from the ball they open for a moment now and then, as if saying something to somebody.
  if (this.gab > 0) { this.gab -= dt; if (!hit && !ready && !sad) t.open = Math.max(game ? 0 : R.open, 0.22 + 0.1 * Math.sin(this.idle * 13)); } else if ((this.gabT -= dt) < 0) { this.gab = rand(0.5, 1.1); this.gabT = rand(5, 11); }
  if (this.talk > 0) { this.talk -= dt; if (!hit) t.open = Math.max(t.open, 0.42); } if (this.mouthGoal > 0.9) t.open = Math.max(t.open, 0.6); for (const k in t) dn(k, t[k], k === 'open' ? 20 : 13);
  if (this.fu) { this.fu.uOpen.value = m.open; this.fu.uSmile.value = m.smile; this.fu.uSkew.value = m.skew; }
  if (this.jaw) this.jaw(m, dt);
  if (this.brows) this.brows.forEach(({ p, s }) => { p.position.y = p.home + m.lift * 0.011 + (s > 0 ? m.skew * 0.006 : 0); p.rotation.z = -s * -m.tilt * 1; });
  // Eyes lead, the head follows. With nothing to watch they wander.
  const G = this.gaze; G.t -= dt; if (G.t < 0) { G.t = rand(0.5, 2.2); G.jx = rand(-0.09, 0.09); G.jy = rand(-0.05, 0.05); if (!this.look) { G.jx *= 3.2; G.jy *= 2; } }
  let gx = 0, gy = 0; if (this.look) { this.h.updateWorldMatrix(true, false); _l.set(this.look.x, this.look.y || 1, this.look.z); this.h.worldToLocal(_l); _l.y -= 0.004; gx = Math.atan2(_l.x, Math.max(0.05, _l.z)); gy = Math.atan2(_l.y, Math.hypot(_l.x, _l.z)); }
  G.x = damp(G.x, clamp(gx, -0.62, 0.62) + G.jx, 24, dt); G.y = damp(G.y, clamp(gy, -0.42, 0.4) + G.jy, 24, dt); const shut = this.blink < 0.13 ? Math.sin((this.blink / 0.13) * Math.PI) ** 0.6 : 0;
  if (this.eye) this.eye.forEach(({ e, u, up, low, turn, s }) => { void e; const x = G.x * 0.95 - turn * 0.72 - s * 0.03, y = G.y; u.uG.value.set(Math.sin(x) * Math.cos(y), Math.sin(y), Math.cos(x) * Math.cos(y)); const a = lerp(m.u + G.y * 0.45, -0.16, shut), c = lerp(m.l - G.y * 0.25, 0.12, shut); up.rotation.x = -a; low.rotation.x = c; u.uLid.value = Math.sin(a); });
  // Hands open to hit and catch.
  const open = hit || ready || this.reachW > 0.3, G2 = open ? null : this.grip; this.arms.forEach((a, i) => { const g = open ? 'open' : G2?.[i]; a.shape ||= [0, 0, 0]; ['open', 'point', 'fist'].forEach((n, j) => { a.shape[j] = damp(a.shape[j], g === n ? 1 : 0, 16, dt); [a.palm, a.fur].forEach((m) => { if (m?.morphTargetInfluences) m.morphTargetInfluences[j] = a.shape[j]; }); }); });
  // Hair, capes and tails lag behind the body.
  const lag = this.hairM?.userData.u.uLag.value; if (lag) { const v = this.vel, c = Math.cos(this.yaw + this.headYaw), s = Math.sin(this.yaw + this.headYaw), fx = v.x * c - v.z * s, fz = v.x * s + v.z * c; lag.x = damp(lag.x, -fx * 0.018 - this.leanS.v * 0.004, 7, dt); lag.z = damp(lag.z, Math.min(0.02, -fz * 0.02), 7, dt); lag.y = damp(lag.y, this.hatS.x * 0.12, 14, dt); }
  this.springs.forEach((f) => f(dt, this));
};
RL.kidParts = { hand, brow, LID, LOOKS, MOUTH, BROW };
}
