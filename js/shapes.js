// Shapes: the modelling tools the characters are sculpted with. No characters in here, only ways of making smooth forms.
const Shape = (() => {
  const T = THREE, geos = {}, keep = (k, make) => (geos[k] ||= make());
  const shade = (hex, f) => { const c = new T.Color(hex), t = new T.Color(f < 1 ? '#000' : '#fff'); return '#' + c.lerp(t, f < 1 ? 1 - f : f - 1).getHexString(); };
  const blend = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const bump = (x, y, cx, cy, wx, wy) => Math.exp(-(((x - cx) / wx) ** 2) - ((y - cy) / wy) ** 2);
  // Repeatable random numbers, so the same hairstyle always comes out the same.
  const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // A grid of points turned into a smooth mesh. at(i, j) gives [x, y, z, u, v]; i goes around, j goes along.
  function grid(ni, nj, at, wrap = true) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) { const p = at(i / ni, j / nj); pos.push(p[0], p[1], p[2]); uv.push(p[3] ?? i / ni, p[4] ?? 1 - j / nj); }
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = j * (ni + 1) + i, b = a + ni + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (wrap) { const n = g.attributes.normal; for (let j = 0; j <= nj; j++) { const a = j * (ni + 1), b = a + ni, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
    return g;
  }
  // Smooth a few cross-sections [y, half width, half depth, squareness, z offset] into many.
  const fine = (rows, n = 4) => { const R = rows.map((r) => [r[0], r[1], r[2], r[3] || 2, r[4] || 0]), out = []; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) out.push(R[i].map((_, q) => cr((R[i - 1] || R[i])[q], R[i][q], R[i + 1][q], (R[i + 2] || R[i + 1])[q], j / n))); out.push(R[R.length - 1]); return out; };
  // Skin those sections from top to bottom, closed at both ends. Front is u = 0.5. warp can nudge each point.
  function loft(rows, sides = 24, { n = 4, hem = 0, warp } = {}) {
    let R = n > 1 ? fine(rows, n) : rows; const a0 = R[0], z0 = R[R.length - 1]; if (hem) R = [...R, [z0[0], z0[1] - hem, z0[2] - hem, z0[3], z0[4]], [z0[0] + 0.03, z0[1] - hem, z0[2] - hem, z0[3], z0[4]]]; // hem: turn the edge under, so cloth has thickness
    const e = R[R.length - 1]; R = [[a0[0], 0, 0, 2, a0[4] || 0], a0, ...R, ...(hem ? [] : [e, [e[0], 0, 0, 2, e[4] || 0]])]; const top = a0[0], bot = z0[0];
    return grid(sides, R.length - 1, (u, w) => { const r = R[Math.round(w * (R.length - 1))], a = (u - 0.5) * TAU, s = Math.sin(a), c = Math.cos(a), q = r[3] || 2, k = (Math.abs(s) ** q + Math.abs(c) ** q) ** (-1 / q); let p = [s * k * r[1], r[0], c * k * r[2] + (r[4] || 0), u, (r[0] - bot) / (top - bot || 1)]; if (warp) p = warp(p, a) || p; return p; });
  }
  // A tube through some points. rad(0..1) gives its thickness, flat squashes it front to back.
  function pipe(pts, rad, { n = 18, sides = 10, flat = 1, closed = false } = {}) {
    const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), fr = c.computeFrenetFrames(n, closed), P = Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n)), r = typeof rad === 'function' ? rad : () => rad;
    return grid(sides, n, (u, w) => { const i = Math.round(w * n), a = u * TAU, q = r(w), p = P[i], N = fr.normals[i], B = fr.binormals[i], s = -Math.sin(a) * q, k = Math.cos(a) * q * flat; return [p.x + N.x * k + B.x * s, p.y + N.y * k + B.y * s, p.z + N.z * k + B.z * s, u, 1 - w]; });
  }
  // A flat strap laid over the body: always faces away from the middle.
  function band(pts, wide, thick = 0.006, n = 28) {
    const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), P = Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n)), t = P.map((_, i) => c.getTangentAt(i / n)), N = P.map((p, i) => { const q = new T.Vector3(p.x, 0.02, p.z).normalize(); return q.addScaledVector(t[i], -q.dot(t[i])).normalize(); }), B = P.map((_, i) => new T.Vector3().crossVectors(t[i], N[i])), w = typeof wide === 'function' ? wide : () => wide;
    return grid(16, n, (u, v) => { const i = Math.round(v * n), a = u * TAU, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * w(v), y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * thick, p = P[i]; return [p.x + B[i].x * x + N[i].x * y, p.y + B[i].y * x + N[i].y * y, p.z + B[i].z * x + N[i].z * y, u, 1 - v]; });
  }
  // Several meshes become one, so they draw together. Each entry is a geometry, or [geometry, matrix].
  function merge(list) {
    const parts = list.map((e) => { const [g, m] = Array.isArray(e) ? e : [e]; const q = g.clone(); if (m) q.applyMatrix4(m); return q; }), names = Object.keys(parts[0].attributes).filter((k) => parts.every((p) => p.attributes[k])), out = new T.BufferGeometry(), idx = []; let off = 0;
    parts.forEach((p) => { const n = p.attributes.position.count, I = p.index ? p.index.array : Array.from({ length: n }, (_, i) => i); for (let i = 0; i < I.length; i++) idx.push(I[i] + off); off += n; });
    names.forEach((k) => { const s = parts[0].attributes[k].itemSize, a = new Float32Array(off * s); let o = 0; parts.forEach((p) => { a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; }); out.setAttribute(k, new T.BufferAttribute(a, s)); }); out.setIndex(idx); return out;
  }
  const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  const sph = (r, a = 20, b = 14) => keep(`s${r},${a}`, () => new T.SphereGeometry(r, a, b)), cyl = (a, b, h, n = 24, open = false) => keep(`y${a},${b},${h},${n}${open}`, () => new T.CylinderGeometry(a, b, h, n, 1, open)), ring = (r, w, n = 32) => keep(`r${r},${w}`, () => { const g = new T.TorusGeometry(r, w, 10, n); g.rotateX(Math.PI / 2); return g; });
  const lathe = (pts, n = 40) => new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), n);

  // ---- limbs that bend ----
  // One smooth tube from A to B that curves through the joint M, re-shaped every frame. rings: [how far along 0..1, half width, half depth].
  // Sleeves, trousers, arms and legs are all this, so cloth and skin bend together without gaps.
  const _a = new T.Vector3(), _b = new T.Vector3(), _t = new T.Vector3(), _c = new T.Vector3(), _r = new T.Vector3(), _s = new T.Vector3(), _z = new T.Vector3();
  class Limb {
    constructor(rings, sides = 14, soft = 0.07) {
      this.R = rings; this.ns = sides; this.soft = soft; const n = (sides + 1) * rings.length, idx = [], uv = new Float32Array(n * 2); this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3);
      for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) { const a = j * (sides + 1) + i, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      rings.forEach((r, j) => { for (let i = 0; i <= sides; i++) { const k = (j * (sides + 1) + i) * 2; uv[k] = i / sides; uv[k + 1] = 1 - (r[0] - rings[0][0]) / (rings[rings.length - 1][0] - rings[0][0]); } });
      const g = (this.geo = new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(this.n, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.boundingSphere = new T.Sphere(new T.Vector3(), 2);
      this.cs = Array.from({ length: sides + 1 }, (_, i) => { const a = (i / sides - 0.5) * TAU; return [Math.sin(a), Math.cos(a), a]; });
    }
    update(A, M, B, pole, root) {
      _a.subVectors(M, A); _b.subVectors(B, M); const l1 = _a.length() || 1e-4, l2 = _b.length() || 1e-4, L = l1 + l2, soft = Math.min(this.soft, l1 * 0.9, l2 * 0.9); _a.divideScalar(l1); _b.divideScalar(l2); const { R, cs, p, n } = this; let k = 0, l0 = 0; if (root) { _z.subVectors(A, root); l0 = _z.length() || 1e-4; _z.divideScalar(l0); } const soft0 = root ? Math.min(0.075, l0 * 0.8, l1 * 0.45) : 0; // root: a shoulder blade the tube grows out of
      for (let j = 0; j < R.length; j++) {
        const r = R[j], d = r[0] * L;
        if (root && d < soft0) { if (d < -soft0) { _c.copy(A).addScaledVector(_z, d); _t.copy(_z); } else { const q = (d + soft0) / (2 * soft0), h = 1 - q; _c.copy(A).addScaledVector(_z, -soft0 * h * h).addScaledVector(_a, soft0 * q * q); _t.copy(_z).multiplyScalar(h).addScaledVector(_a, q).normalize(); } }
        else if (d < l1 - soft) { _c.copy(A).addScaledVector(_a, d); _t.copy(_a); } else if (d > l1 + soft) { _c.copy(M).addScaledVector(_b, d - l1); _t.copy(_b); }
        else { const q = (d - l1 + soft) / (2 * soft), h = 1 - q; _c.copy(M).addScaledVector(_a, -soft * h * h).addScaledVector(_b, soft * q * q); _t.copy(_a).multiplyScalar(h).addScaledVector(_b, q).normalize(); }
        _r.copy(pole).addScaledVector(_t, -pole.dot(_t)); if (_r.lengthSq() < 1e-6) _r.set(0, 0, 1); _r.normalize(); _s.crossVectors(_r, _t);
        const r0 = R[Math.max(0, j - 1)], r1 = R[Math.min(R.length - 1, j + 1)], dl = (r1[0] - r0[0]) * L, sl = r.flat ? 0 : dl > 1e-5 ? clamp((r0[1] - r1[1]) / dl, -3, 3) : 0, fold = r[3] || 0;
        for (let i = 0; i < cs.length; i++, k += 3) { const c = cs[i], f = 1 + fold * Math.sin(c[2] * 2 + r[0] * 26), x = c[0] * r[1] * f, z = c[1] * r[2] * f; p[k] = _c.x + _s.x * x + _r.x * z; p[k + 1] = _c.y + _s.y * x + _r.y * z; p[k + 2] = _c.z + _s.z * x + _r.z * z; let nx = c[0] / (r[1] || 1e-3), nz = c[1] / (r[2] || 1e-3); const m = Math.hypot(nx, nz) || 1; nx /= m; nz /= m; let X = _s.x * nx + _r.x * nz + _t.x * sl, Y = _s.y * nx + _r.y * nz + _t.y * sl, Z = _s.z * nx + _r.z * nz + _t.z * sl; const l = Math.hypot(X, Y, Z) || 1; n[k] = X / l; n[k + 1] = Y / l; n[k + 2] = Z / l; }
      }
      this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
    }
  }
  // Shorts and trousers (and furry hips). Each side is one tube that starts as half of the hips and becomes a leg, so the two halves meet in a real seam down the middle.
  const HIP = [[0.12, 0.118, 0.084], [0.05, 0.13, 0.092], [-0.02, 0.143, 0.101], [-0.09, 0.158, 0.111], [-0.2, 0.166, 0.105], [-0.4, 0.166, 0.1]];
  class Pants extends Limb {
    constructor(rings, sides, grow = 1) { super(rings, sides, 0.07); this.grow = grow; this.nip = 0; }
    update(A, M, B, pole, root, s, turn, lean) {
      super.update(A, M, B, pole); const { R, cs, p, n } = this, L = A.distanceTo(M) + M.distanceTo(B), ct = Math.cos(turn), st = Math.sin(turn); let last = 0;
      for (let j = 0; j < R.length; j++) { const w = smooth((R[j][0] - 0.07) / 0.3); if (w >= 1) break; last = j; const y = A.y - R[j][0] * L; let q = 0; while (q < HIP.length - 2 && HIP[q + 1][0] > y) q++; const f = clamp((HIP[q][0] - y) / (HIP[q][0] - HIP[q + 1][0])), W = lerp(HIP[q][1], HIP[q + 1][1], f) * this.grow * (1 - this.nip * smooth((y - 0.0) / 0.1)), D = lerp(HIP[q][2], HIP[q + 1][2], f) * (0.4 + 0.6 * this.grow);
        const tuck = smooth((y + 0.12) / 0.16); // the waistband leans with the shirt
        for (let i = 0; i < cs.length; i++) { const c = cs[i], k = (j * cs.length + i) * 3, x = s * Math.max(0, s * c[0]) * W, z = c[1] * D; _z.set(x * ct + z * st, y, z * ct - x * st); if (tuck > 0) _z.lerp(_s.copy(_z).applyQuaternion(lean), tuck); p[k] = lerp(_z.x, p[k], w); p[k + 1] = lerp(_z.y, p[k + 1], w); p[k + 2] = lerp(_z.z, p[k + 2], w); } }
      // light the joined part from its real shape
      const m = cs.length; for (let j = 0; j <= last + 1 && j < R.length; j++) { const w = smooth((R[j][0] - 0.07) / 0.3), j0 = Math.max(0, j - 1), j1 = Math.min(R.length - 1, j + 1); for (let i = 0; i < m; i++) { const k = (j * m + i) * 3, a = (j0 * m + i) * 3, b = (j1 * m + i) * 3; let c = (j * m + (i ? i - 1 : m - 2)) * 3, d = (j * m + (i < m - 1 ? i + 1 : 1)) * 3; if (w < 0.6 && Math.abs(cs[i][0]) < 0.02) { if (s * cs[i][1] > 0) c = k; else d = k; }
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[c], vy = p[d + 1] - p[c + 1], vz = p[d + 2] - p[c + 2]; let X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; const l = Math.hypot(X, Y, Z); if (l < 1e-9) continue; if (w < 1 && Math.abs(cs[i][0]) < 0.02) X *= w; const q = Math.hypot(X, Y, Z) || 1; n[k] = X / q; n[k + 1] = Y / q; n[k + 2] = Z / q; } }
    }
  }
  // Rings for a Limb from a few [along, half width, half depth] stops, smoothed.
  const rings = (stops, n = 3, fold = 0) => { const R = stops.map((r) => [r[0], r[1], r[2] ?? r[1]]), out = []; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) out.push([...R[i].map((_, q) => cr((R[i - 1] || R[i])[q], R[i][q], R[i + 1][q], (R[i + 2] || R[i + 1])[q], j / n)), 0]); out.forEach((r) => (r[3] = fold * smooth((r[0] - 0.02) / 0.25))); out.push([...R[R.length - 1], 0]); return out; };
  return { keep, geos, shade, blend, bump, seeded, grid, fine, loft, pipe, band, merge, at, sph, cyl, ring, lathe, Limb, Pants, rings };
})();
