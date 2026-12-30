// Heads: sculpted by melting soft lumps of clay together (signed distance fields), so noses, cheeks and muzzles blend without seams.
// Measured from the middle of the head. The face looks along +z.
const Heads = (() => {
  const T = THREE;
  // clay: every function answers "how far is this point from the surface?"
  const ball = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
  const egg = (x, y, z, cx, cy, cz, a, b, c) => { const X = (x - cx) / a, Y = (y - cy) / b, Z = (z - cz) / c, k = Math.hypot(X, Y, Z), g = Math.hypot(X / a, Y / b, Z / c); return g < 1e-6 ? -Math.min(a, b, c) : (k * (k - 1)) / g; };
  const rod = (x, y, z, ax, ay, az, bx, by, bz, r0, r1) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - lerp(r0, r1, t); };
  const add = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const cut = (a, b, k) => -add(-a, b, k);

  // Face shapes: jaw width, cheek fullness, chin length and point, overall width.
  const FACE = { soft: { jaw: 1, cheek: 1, chin: 0, point: 1, wide: 1 }, round: { jaw: 1.1, cheek: 1.24, chin: -0.012, point: 0.9, wide: 1.05 }, square: { jaw: 1.17, cheek: 0.86, chin: 0.004, point: 1.5, wide: 1.01 }, heart: { jaw: 0.84, cheek: 1.08, chin: 0.004, point: 0.8, wide: 1.03 }, long: { jaw: 0.94, cheek: 0.8, chin: 0.02, point: 1.05, wide: 0.95 } };
  const NOSE = { button: [0.02, 0.194, 0.0115, 0.008, 0], small: [0.0175, 0.188, 0.0095, 0.004, 0.002], straight: [0.0185, 0.202, 0.011, 0.011, -0.002], wide: [0.0225, 0.193, 0.0155, 0.007, -0.001], pointy: [0.0155, 0.21, 0.0095, 0.009, 0.003], big: [0.0265, 0.205, 0.0155, 0.012, -0.004] }; // tip size, how far out, wing size, bridge, tip lift
  const EYE = { x: 0.0735, y: 0.004 };
  // What sets male and female faces apart: jaw width, chin length and squareness, cheeks, how heavy the brow is, lips and nose.
  const SEX = { male: { jaw: 1.07, chin: 0.006, point: 1.3, cheek: 0.9, brow: 0.051, lips: 0.033, nose: 1.05 }, female: { jaw: 0.88, chin: -0.003, point: 0.78, cheek: 1.06, brow: 0.036, lips: 0.0375, nose: 0.88 } }, EVEN = { jaw: 1, chin: 0, point: 1, cheek: 1, brow: 0.045, lips: 0.034, nose: 1 };
  function human(F0, N, Q = EVEN) {
    const F = { jaw: F0.jaw * Q.jaw, cheek: F0.cheek * Q.cheek, chin: F0.chin + Q.chin, point: F0.point * Q.point }, tip = N[0] * Q.nose, out = N[1] - (1 - Q.nose) * 0.03, wing = N[2] * Q.nose, bridge = N[3] * Q.nose, up = N[4], w = F0.wide;
    return (x, y, z) => {
      const X = Math.abs(x) / w; let d = egg(X, y, z, 0, 0.047, -0.014, 0.172, 0.168, 0.183);
      d = add(d, egg(X, y, z, 0, -0.066 - F.chin * 0.5, 0.03, 0.122 * F.jaw, 0.128 + F.chin * 0.5, 0.128), 0.09);
      d = add(d, ball(X, y, z, 0.079, -0.066, 0.083, 0.056 * F.cheek), 0.055); // cheeks
      d = add(d, egg(X, y, z, 0, -0.172 - F.chin, 0.103, 0.032 * F.point, 0.027, 0.032), 0.05); // chin
      d = add(d, egg(X, y, z, 0, -0.112, 0.128, 0.046, 0.034, Q.lips), 0.035); // mouth
      d = add(d, egg(X, y, z, 0.05, 0.062, 0.12, 0.06, 0.03, Q.brow), 0.06); // brow
      d = cut(d, egg(X, y, z, EYE.x, EYE.y, 0.196, 0.047, 0.043, 0.04), 0.026); // eye sockets
      d = add(d, rod(X, y, z, 0, 0.022, 0.15, 0, -0.04 + up, out - tip * 0.75, bridge * 0.85, bridge + 0.004), 0.024);
      d = add(d, ball(X, y, z, 0, -0.047 + up, out - tip * 0.35, tip), 0.018);
      d = add(d, ball(X, y, z, 0.0165 + wing * 0.35, -0.053 + up * 0.5, out - tip - 0.006, wing), 0.013);
      return d;
    };
  }
  // Shoot rays out from the middle and stop where the clay starts. Rays bunch up round the face, where the detail is.
  function sculpt(sd, { ni = 104, nj = 76, focus = 0.55, cy = -0.03, fy = -0.05, tint } = {}) {
    const P = [], N = [], uv = [], col = [], len = [], e = 0.0012, idx = [];
    for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) {
      const u = i / ni, a0 = (u - 0.5) * TAU, a = a0 - focus * Math.sin(a0), v = j / nj, th = Math.PI * (v + 0.055 * Math.sin(TAU * v)), dx = Math.sin(th) * Math.sin(a), dy = Math.cos(th), dz = Math.sin(th) * Math.cos(a);
      let t = 0.62, d = 1; for (let k = 0; k < 90 && t > 0.002; k++) { d = sd(dx * t, cy + dy * t, dz * t); if (d < 0.0002) break; t = Math.max(0.002, t - Math.max(0.0002, Math.min(0.06, d * 0.8))); }
      const x = dx * t, y = cy + dy * t, z = dz * t; let nx = sd(x + e, y, z) - sd(x - e, y, z), ny = sd(x, y + e, z) - sd(x, y - e, z), nz = sd(x, y, z + e) - sd(x, y, z - e); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let ao = 0, k = 1; for (const h of [0.008, 0.02, 0.045]) { ao += (h - sd(x + nx * h, y + ny * h, z + nz * h)) * k / h; k *= 0.7; } ao = clamp(1 - ao * 0.42, 0.35, 1); // creases catch less light
      P.push(x, y, z); N.push(nx, ny, nz); uv.push(z > -0.01 ? clamp(x / 0.44 + 0.5) : x > 0 ? 0.999 : 0.001, clamp(y / 0.54 + 0.5)); const c = tint ? tint(x, y, z, nx, ny, nz) : [1, 1, 1]; col.push(c[0] * lerp(ao, 1, 0.35), c[1] * ao, c[2] * ao); len.push(c[3] ?? 1);
    }
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = j * (ni + 1) + i, b = a + ni + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); f('position', P, 3); f('normal', N, 3); f('uv', uv, 2); f('color', col, 3); f('aL', len, 1); f('aF', P.map((v) => v * 330), 3); g.setIndex(idx); g.sd = sd; return g;
  }
  // How far forward the face is at (x, y), for sitting eyes, brows and glasses on it.
  const front = (sd, x, y) => { let z = 0.5; for (let k = 0; k < 80; k++) { const d = sd(x, y, z); if (d < 0.0002) break; z -= Math.max(0.0002, d * 0.8); } return z; };
  const person = (face = 'soft', nose = 'button', sex = 'male') => Shape.keep(`head${face}${nose}${sex}`, () => sculpt(human(FACE[face] || FACE.soft, NOSE[nose] || NOSE.button, SEX[sex])));

  // The skull without a face, by angle from the top and angle round from the front. Hair and hats grow off this.
  const skullSd = human(FACE.soft, [0.001, 0.12, 0.001, 0.001, 0]);
  function skull(th, ph) { const dx = Math.sin(th) * Math.sin(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.cos(ph); let t = 0.5; for (let k = 0; k < 60; k++) { const d = skullSd(dx * t, dy * t, dz * t); if (d < 0.0002) break; t -= Math.max(0.0002, d * 0.85); } return [dx * t, dy * t, dz * t]; }

  // An ear, for people: a shell with a rolled edge and a hollow.
  const ear = () => Shape.keep('earH', () => { const sd = (x, y, z) => { let d = egg(x, y, z, 0, 0, 0, 0.017, 0.052, 0.034); d = add(d, egg(x, y, z, -0.004, -0.036, 0.008, 0.013, 0.02, 0.017), 0.02); d = cut(d, egg(x, y, z, 0.021, 0.006, 0.004, 0.017, 0.034, 0.02), 0.012); d = add(d, egg(x, y, z, 0.004, -0.004, 0.022, 0.009, 0.013, 0.008), 0.01); return d; }; return sculpt(sd, { ni: 40, nj: 34, focus: 0, cy: 0 }); });
  return { ball, egg, rod, add, cut, sculpt, front, person, skull, ear, EYE, FACE, NOSE };
})();
