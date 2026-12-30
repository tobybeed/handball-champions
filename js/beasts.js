// Beasts: animals who stand up, talk and play handball like anyone else. Same skeleton, clothes and hats as the people.
// Each one is a short recipe: the shape of the head, the ears, the tail, and at least three coats to pick from.
{
  const T = THREE, S = Shape, P = Paint, H = Heads, { ball, egg, rod, add, cut } = H, V = (x, y, z) => new T.Vector3(x, y, z), lin = (c) => { const q = new T.Color(c); return [q.r, q.g, q.b]; }, mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const sm = (a, b, x) => smooth((x - a) / (b - a)), blob = (x, y, z, cx, cy, cz, r, soft = 0.012) => 1 - sm(r - soft, r + soft, Math.hypot(x - cx, y - cy, z - cz));

  // ---- markings. Given a spot on the head, how much of the second colour (light parts) and third colour (dark parts) shows. ----
  const light = (x, y, z, m) => Math.max(sm(m.z0 - 0.01, m.z0 + 0.05, z) * sm(0.03, -0.01, y), sm(-0.05, -0.11, y) * sm(-0.03, 0.04, z)); // muzzle, chin and throat
  const SPOT = [[0.03, 0.15, 0.1, 0.017], [-0.05, 0.17, 0.05, 0.021], [0.09, 0.1, 0.1, 0.014], [-0.11, 0.08, 0.08, 0.018], [0.01, 0.2, 0, 0.022], [0.08, 0.17, -0.02, 0.016], [-0.1, 0.13, -0.05, 0.02], [0.13, 0.03, 0.02, 0.018], [-0.14, -0.01, 0.03, 0.015], [0.12, -0.05, 0.08, 0.013], [-0.1, -0.07, 0.1, 0.014], [0.05, 0.1, -0.15, 0.026], [-0.06, 0.04, -0.17, 0.022], [0.1, -0.02, -0.12, 0.02], [-0.12, 0.02, -0.1, 0.017], [0, -0.05, -0.14, 0.02], [0.036, -0.045, 0.2, 0.0085], [-0.03, 0.02, 0.17, 0.009]];
  const MARK = {
    plain: (x, y, z, m) => [light(x, y, z, m), 0],
    blaze: (x, y, z, m) => [Math.max(light(x, y, z, m), sm(0.03 + Math.max(0, 0.1 - y) * 0.12, 0.016, Math.abs(x)) * sm(-0.02, 0.05, z)), 0],
    husky: (x, y, z, m) => { const a = Math.abs(x), f = sm(0.02, 0.07, z); return [Math.max(light(x, y, z, m), f * sm(0.03, 0.008, y - 0.0 - a * 0.25), f * blob(a, y, z, 0.056, 0.092, 0.12, 0.03), f * sm(-0.02, -0.05, y)) * (1 - f * sm(0.014, 0.006, a) * sm(0.02, 0.06, y)), 0]; },
    tan: (x, y, z, m) => { const a = Math.abs(x); return [Math.max(light(x, y, z, m) * sm(0.018, 0.034, a + Math.max(0, -y - 0.06) * 0.6), blob(a, y, z, 0.05, 0.1, 0.135, 0.019)), 0]; },
    spots: (x, y, z) => { let k = 0; for (const [a, b, c, r] of SPOT) k = Math.max(k, blob(x, y, z, a, b, c, r, 0.005)); return [0, k]; },
    tabby: (x, y, z, m) => { const a = Math.abs(x), top = sm(0.05, 0.1, y), b = top * sm(0.25, 0.62, Math.cos(x * 108) * (a < 0.075 ? 1 : 0)), side = sm(0.09, 0.115, a) * sm(0.07, 0.02, y) * sm(-0.1, -0.04, y) * sm(0.3, 0.75, Math.sin(y * 105 + z * 14 + 1.2)); return [light(x, y, z, m), Math.max(b * sm(-0.16, 0.02, z + y * 0.4), side) * 0.85]; },
    tuxedo: (x, y, z, m) => [Math.max(light(x, y, z, m), sm(0.026, 0.01, Math.abs(x) + Math.max(0, y) * 0.35) * sm(0.05, 0.1, z)), 0],
    points: (x, y, z, m) => { void m; return [0, sm(0.17, 0.08, Math.hypot(x * 1.05, (y + 0.02) * 0.95, z - 0.21)) * 0.95]; },
    calico: (x, y, z) => { const w = Math.sin(y * 41 + z * 23) * 0.012 + Math.sin(z * 57 - x * 31) * 0.007, v = Math.sin(x * 47 + z * 19) * 0.016 + Math.sin(z * 38 + x * 60) * 0.01, o = Math.max(sm(-0.012, 0.012, x + 0.004 + w) * sm(0.015, 0.045, y + v - z * 0.12), blob(x, y, z, 0.1, -0.03, -0.12, 0.055 + w)), b = Math.max(sm(0.012, -0.012, x + 0.034 + w) * sm(0.025, 0.055, y + v - z * 0.1), blob(x, y, z, -0.07, -0.02, -0.15, 0.06 + v)); return [o, b]; },
    fox: (x, y, z, m) => { const a = Math.abs(x); return [Math.max(light(x, y, z, m), sm(0.0, -0.035, y - a * 0.42 + 0.035) * sm(-0.08, 0.0, z)) * sm(0.012, 0.03, a + Math.max(0, -0.035 - y) * 2), sm(0.022, 0.008, Math.abs(a - 0.05 - (0.02 - y) * 0.1)) * sm(-0.01, 0.015, -y + 0.01) * sm(0.13, 0.16, z) * 0.55]; },
    panda: (x, y, z) => { const a = Math.abs(x); return [0, blob(a, (y - 0.018) * 0.86 + a * 0.32 - 0.02, z, 0.068, 0, 0.14, 0.05, 0.007)]; },
    none: () => [0, 0],
  };

  // ---- the animals ----
  // sk: skull [half width, half height, half depth, centre y, centre z]. ck: cheeks [x, y, z, a, b, c]. mz: muzzle. eye. nose. ears. tail: ring stops [along, radius] and length.
  const FLOP = { type: 'flop', x: 0.128, y: 0.132, z: 0.004, len: 0.205, w: 0.06, rz: 0.36, rx: 0 }, POINT = { type: 'point', x: 0.092, y: 0.158, z: -0.02, h: 0.125, w: 0.058, rz: 0.24 };
  const LIST = {
    dog: { name: 'Dog', fur: 0.021, sk: [0.15, 0.146, 0.158, 0.05, -0.014], ck: [0.076, -0.05, 0.05, 0.066, 0.062, 0.066], mz: { y: -0.052, z0: 0.1, z1: 0.196, r0: 0.066, r1: 0.052, w: 1.06, pad: [0.024, -0.062, 0.212, 0.038], line: -0.079, up: 0.03 }, eye: { x: 0.063, y: 0.034, r: 0.04, turn: 0.2 }, nose: { y: -0.022, s: 1, c: '#1d1719' }, ears: FLOP, tail: { len: 0.4, r: [[0, 0.03], [0.2, 0.042], [0.55, 0.05], [0.85, 0.036], [1, 0.008]], up: 0.75, curl: 0.5, wag: 1 },
      coats: { golden: { name: 'Golden', a: '#e0a55a', b: '#f6dfb8', c: '#b97a35', mark: 'plain', ear: '#c98a41' }, choc: { name: 'Chocolate', a: '#6b412a', b: '#8f6040', c: '#4a2a1a', mark: 'plain', ear: '#54311f', nose: '#3a211a' }, tan: { name: 'Black and tan', a: '#2b2726', b: '#c98548', c: '#1b1918', mark: 'tan', ear: '#201d1c' }, spotty: { name: 'Dalmatian', a: '#f4f0e9', b: '#ffffff', c: '#26221f', mark: 'spots', ear: '#26221f', fur: 0.012 }, husky: { name: 'Husky', a: '#6e7683', b: '#f7f5f1', c: '#3d434e', mark: 'husky', ears: { ...POINT, h: 0.11, x: 0.088 }, tail: { curl: 1.5, up: 1 }, fur: 0.026 }, collie: { name: 'Border collie', a: '#24211f', b: '#f7f3ec', c: '#24211f', mark: 'blaze', ear: '#24211f', fur: 0.027 } } },
    cat: { name: 'Cat', fur: 0.017, sk: [0.158, 0.142, 0.152, 0.042, -0.014], ck: [0.09, -0.044, 0.052, 0.066, 0.058, 0.062], mz: { y: -0.052, z0: 0.1, z1: 0.132, r0: 0.05, r1: 0.044, w: 1.1, pad: [0.026, -0.058, 0.15, 0.034], line: -0.079, up: 0.028 }, eye: { x: 0.068, y: 0.026, r: 0.044, turn: 0.24, slit: 0.75, pupil: 0.5 }, nose: { y: -0.036, s: 0.52, c: '#e08b86' }, ears: { ...POINT, x: 0.098, y: 0.142, h: 0.118, w: 0.064, rz: 0.3 }, tail: { len: 0.56, r: [[0, 0.022], [0.2, 0.026], [0.7, 0.029], [0.92, 0.024], [1, 0.006]], up: 0.6, curl: 0.95, wag: 0.4 }, whisk: 1,
      coats: { ginger: { name: 'Ginger', a: '#e58f3c', b: '#fbe7c9', c: '#b85f1d', mark: 'tabby' }, grey: { name: 'Grey tabby', a: '#8b8d93', b: '#e9e7e3', c: '#46474d', mark: 'tabby' }, tux: { name: 'Tuxedo', a: '#232226', b: '#f8f5f0', c: '#232226', mark: 'tuxedo', nose: '#2c2426' }, siam: { name: 'Siamese', a: '#efe2cd', b: '#efe2cd', c: '#4b352b', mark: 'points', ear: '#4b352b', end: 'c', nose: '#3a2824' }, calico: { name: 'Calico', a: '#fbf6ee', b: '#e2893a', c: '#2b2625', mark: 'calico', lid: '#8d7466' }, blue: { name: 'Blue', a: '#6d7887', b: '#7c8797', c: '#566070', mark: 'plain', nose: '#4d5560' } } },
    fox: { name: 'Fox', fur: 0.023, sk: [0.15, 0.136, 0.15, 0.044, -0.014], ck: [0.098, -0.04, 0.03, 0.074, 0.056, 0.06], mz: { y: -0.05, z0: 0.1, z1: 0.206, r0: 0.056, r1: 0.031, w: 1, pad: [0.012, -0.056, 0.216, 0.026], line: -0.071, up: 0.036 }, eye: { x: 0.064, y: 0.026, r: 0.039, turn: 0.26 }, nose: { y: -0.036, s: 0.7, c: '#1d1719' }, ears: { ...POINT, x: 0.096, y: 0.14, h: 0.155, w: 0.066, rz: 0.24 }, tail: { len: 0.56, r: [[0, 0.024], [0.15, 0.045], [0.5, 0.086], [0.8, 0.066], [1, 0.008]], up: 0.45, curl: 0.35, wag: 0.5, tip: 0.72 }, whisk: 0.8, sock: 1,
      coats: { red: { name: 'Red', a: '#dd6a26', b: '#fdf3e3', c: '#2e211d', mark: 'fox' }, arctic: { name: 'Arctic', a: '#eef2f6', b: '#ffffff', c: '#c3ccd7', mark: 'fox' }, silver: { name: 'Silver', a: '#3a3d46', b: '#a9afba', c: '#17181c', mark: 'fox' } } },
    bear: { name: 'Bear', fur: 0.023, sk: [0.166, 0.15, 0.16, 0.042, -0.014], ck: [0.094, -0.05, 0.04, 0.074, 0.066, 0.07], mz: { y: -0.05, z0: 0.1, z1: 0.158, r0: 0.062, r1: 0.05, w: 1.12, pad: [0.018, -0.058, 0.172, 0.036], line: -0.079, up: 0.026 }, eye: { x: 0.062, y: 0.03, r: 0.036, turn: 0.18 }, nose: { y: -0.024, s: 0.95, c: '#1d1719' }, ears: { type: 'round', x: 0.128, y: 0.15, z: -0.02, r: 0.052, rz: 0.5 }, tail: { len: 0.1, r: [[0, 0.03], [0.25, 0.042], [0.6, 0.044], [0.88, 0.026], [1, 0.004]], up: 0.6, curl: 0, wag: 0.2 }, bulk: 1.08,
      coats: { brown: { name: 'Brown', a: '#7a4b2c', b: '#c79a6a', c: '#4f2f1c', mark: 'plain' }, panda: { name: 'Panda', a: '#f7f4ee', b: '#f7f4ee', c: '#1e1c20', mark: 'panda', ear: '#1e1c20', limb: '#1e1c20' }, polar: { name: 'Polar', a: '#f3f1ea', b: '#fbfaf6', c: '#d9d6cc', mark: 'plain' }, black: { name: 'Black', a: '#2a2626', b: '#a97e58', c: '#171515', mark: 'plain' } } },
    koala: { name: 'Koala', fur: 0.022, sk: [0.166, 0.146, 0.156, 0.036, -0.014], ck: [0.092, -0.05, 0.05, 0.07, 0.06, 0.062], mz: { y: -0.064, z0: 0.1, z1: 0.128, r0: 0.056, r1: 0.05, w: 1.1, pad: [0.022, -0.074, 0.142, 0.03], line: -0.094, up: 0.026 }, eye: { x: 0.074, y: 0.022, r: 0.036, turn: 0.26 }, nose: { y: -0.018, s: 1.05, c: '#262128', tall: 1 }, ears: { type: 'round', x: 0.178, y: 0.108, z: -0.02, r: 0.08, rz: 0.85, fluff: 1 }, tail: null,
      coats: { grey: { name: 'Grey', a: '#8e939c', b: '#e8e8e8', c: '#6b707a', mark: 'plain' }, brown: { name: 'Brown', a: '#8b7059', b: '#efe3d2', c: '#66503d', mark: 'plain' }, pale: { name: 'Pale', a: '#c9ced6', b: '#fbfbfb', c: '#a2a9b4', mark: 'plain' } } },
    rabbit: { name: 'Rabbit', fur: 0.021, sk: [0.15, 0.144, 0.154, 0.042, -0.014], ck: [0.086, -0.05, 0.062, 0.066, 0.058, 0.06], mz: { y: -0.054, z0: 0.1, z1: 0.136, r0: 0.048, r1: 0.04, w: 1.06, pad: [0.022, -0.06, 0.152, 0.032], line: -0.079, up: 0.026 }, eye: { x: 0.072, y: 0.028, r: 0.043, turn: 0.32 }, nose: { y: -0.036, s: 0.5, c: '#e79a98' }, ears: { type: 'long', x: 0.058, y: 0.155, z: -0.03, h: 0.28, w: 0.043, rz: 0.17 }, tail: { len: 0.12, r: [[0, 0.03], [0.25, 0.05], [0.6, 0.053], [0.88, 0.032], [1, 0.004]], up: 0.7, curl: 0, wag: 0.3, light: 1 }, whisk: 0.8, teeth: 1,
      coats: { white: { name: 'White', a: '#faf7f2', b: '#ffffff', c: '#e2dbd1', mark: 'plain' }, brown: { name: 'Brown', a: '#a9784b', b: '#f3e4cf', c: '#7a5230', mark: 'plain' }, grey: { name: 'Grey', a: '#83868f', b: '#ececee', c: '#5a5d66', mark: 'blaze' }, patch: { name: 'Patches', a: '#fbf7f0', b: '#8a5a38', c: '#332b29', mark: 'calico', lid: '#8d7466' } } },
    roo: { name: 'Kangaroo', fur: 0.014, sk: [0.142, 0.138, 0.152, 0.05, -0.014], ck: [0.07, -0.044, 0.056, 0.06, 0.054, 0.062], mz: { y: -0.044, z0: 0.1, z1: 0.205, r0: 0.062, r1: 0.044, w: 1.02, pad: [0.018, -0.052, 0.218, 0.034], line: -0.072, up: 0.03 }, eye: { x: 0.068, y: 0.036, r: 0.038, turn: 0.3 }, nose: { y: -0.024, s: 0.82, c: '#241c1c' }, ears: { type: 'long', x: 0.084, y: 0.148, z: -0.03, h: 0.2, w: 0.047, rz: 0.36 }, tail: { len: 0.74, r: [[0, 0.07], [0.15, 0.066], [0.5, 0.045], [0.85, 0.029], [1, 0.008]], up: -0.35, curl: 0.75, wag: 0.2 },
      coats: { red: { name: 'Red', a: '#b8683c', b: '#f3dcc0', c: '#6e3a22', mark: 'plain' }, grey: { name: 'Grey', a: '#8b8178', b: '#e6ddd1', c: '#4f4843', mark: 'plain' }, sand: { name: 'Sandy', a: '#d3a873', b: '#fbeedb', c: '#8f6b43', mark: 'plain' } } },
  };

  // ---- sculpting ----
  const smile = (m, z, X) => { const k = clamp((m.z1 + 0.03 - z) / (m.z1 + 0.03 - m.z0 + 0.03), 0, 1.3), c = Math.exp(-((X / 0.013) ** 2)) * 0.006; return m.line - 0.001 + m.up * 0.12 * k ** 2 - 0.002 * Math.min(1.3, X / 0.05) ** 2.4 + c; }; // a flat, set mouth, with a little notch under the nose
  function headSd(A, whole) {
    const { sk, ck, mz: m, eye: e } = A, zb = m.z0 - 0.012;
    return (x, y, z) => {
      const X = Math.abs(x); let d = egg(X, y, z, 0, sk[3], sk[4], sk[0], sk[1], sk[2]); d = add(d, egg(X, y, z, ...ck), 0.07); d = add(d, egg(X, y, z, 0.05, e.y + 0.066, 0.094, 0.05, 0.028, 0.046), 0.06); d = add(d, egg(X, y, z, 0, -0.1, 0.02, 0.08, 0.06, 0.075), 0.07);
      d = add(d, rod(X / m.w, y, z, 0, m.y + 0.008, m.z0 - 0.03, 0, m.y, m.z1, m.r0, m.r1), 0.045); d = add(d, ball(X, y, z, ...m.pad), 0.018); d = add(d, rod(X, y, z, 0, e.y - 0.01, 0.1, 0, m.y + m.r1 * 0.55, m.z1, 0.03, 0.022), 0.04); // muzzle, lips and bridge
      d = add(d, rod(X, y, z, 0, m.line - 0.012, m.z0 - 0.02, 0, m.line - 0.006, m.z1 - 0.006, 0.042, 0.03), 0.02); // the lower jaw
      d = cut(d, egg(X, y, z, e.x, e.y, 0.186, e.r * 1.02, e.r * 1.0, 0.052), 0.02);
      if (whole) return d; const s = Math.max(y - smile(m, z, X), X - 0.062, zb + Math.min(X, 0.07) ** 2 * 6 - z); return cut(d, s, 0.006);
    };
  }
  function jawSd(A) { const m = A.mz, f = headSd(A, true), zb = m.z0 - 0.012; return (x, y, z) => { const X = Math.abs(x); return -add(-(f(x, y, z) + 0.0012), -Math.max(y - smile(m, z, X) + 0.0016, X - 0.0608, zb + 0.0015 + Math.min(X, 0.07) ** 2 * 6 - z), 0.006); }; }
  // Colour and fur length for every point of the head.
  function painter(A, c, hat) {
    const m = A.mz, e = A.eye, a = lin(c.a), b = lin(c.b), d = lin(c.c), mark = MARK[c.mark];
    return (part) => (x, y, z, nx, ny, nz) => {
      const X = Math.abs(x), gap = y - smile(m, z, X), front = z > m.z0 - 0.02 && X < 0.066; const wall = !part && z < m.z0 + 0.004 && z > m.z0 - 0.016 && X < 0.06 && gap < 0 && nz > 0.6; // behind the jaw: bare inside the mouth, furry again below it
      const [k, q] = mark(x, y, z, m), eye = Math.hypot(X - e.x, y - e.y, (z - 0.15) * 0.6), mz = sm(m.z0 + 0.0, m.z0 + 0.045, z) * sm(0.03, 0.0, y); let len = lerp(1, 0.26, mz) * lerp(0.12, 1, sm(e.r * 0.9, e.r * 1.75, eye)) * (1 + 0.35 * sm(0.09, 0.13, X) * sm(0.05, -0.02, y)); if (front && Math.abs(gap) < 0.012) len *= Math.abs(gap) < 0.005 ? 0 : 0.2; if (hat && y > 0.075 - z * 0.1) len *= 0.3;
      if (wall) len *= sm(-0.03, -0.055, gap) * 0.6; let C = mix(mix(a, b, k), d, q); const dark = 0.75 + 0.25 * sm(e.r * 0.92, e.r * 1.2, eye); return [C[0] * dark, C[1] * dark, C[2] * dark, len];
    };
  }

  // ---- fur ----
  // A solid coat with thin shells over it. The same helper dresses heads, tails, arms and paws.
  function coat(k, geo, parent, len, { cast = true, tint = '#ffffff', shells, lips } = {}) {
    const n = shells || (k.o.far ? 5 : Input.touch || RL.lite ? 7 : P.SHELLS), base = k.add(geo, P.under(tint, lips), parent, 0, 0, 0, cast), f = new T.InstancedMesh(geo, P.fur(tint, len, n), n), I = new T.Matrix4(); for (let i = 0; i < n; i++) f.setMatrixAt(i, I); f.layers.set(2); f.frustumCulled = false; f.receiveShadow = true; base.frustumCulled = false; parent.add(f); return [base, f];
  }
  // Limbs move, so their strands are rooted to where they would be on a straight limb.
  function limbAttr(l, length, color) { const { R, cs, geo } = l, n = R.length * cs.length, F = new Float32Array(n * 3), L = new Float32Array(n), C = new Float32Array(n * 3); R.forEach((r, j) => cs.forEach((c, i) => { const q = j * cs.length + i; F.set([c[0] * r[1] * 330, r[0] * length * 330, c[1] * r[2] * 330], q * 3); const [cr, cg, cb, len = 1] = color(r[0], c[2]); L[q] = len; C.set([cr, cg, cb], q * 3); })); geo.setAttribute('aF', new T.BufferAttribute(F, 3)); geo.setAttribute('aL', new T.BufferAttribute(L, 1)); geo.setAttribute('color', new T.BufferAttribute(C, 3)); }
  const paintAll = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, C = new Float32Array(p.count * 3), L = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const c = f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); C.set(c.slice(0, 3), i * 3); L[i] = c[3] ?? 1; } RL.furAttr(g); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('aL', new T.BufferAttribute(L, 1)); return g; };

  // With no clothes on, the bottom of the body tucks in so it runs smoothly into the hips.
  const tuck = (g, on) => { if (!on) return g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - 0.17 * sm(-0.12, -0.27, y); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; };

  // ---- ears ----
  function earGeo(E, c, id) {
    return S.keep(id, () => {
      const out = lin(c.ear || c.a), edge = lin(c.earEdge || c.ear || c.a), pink = lin(S.blend(c.ear || c.a, '#e9a79a', 0.62));
      if (E.type === 'flop') return paintAll(S.loft([[0.026, 0.02, 0.012, 2.2, 0], [0.01, 0.036, 0.018, 2.2, 0.002], [-0.04, E.w * 0.86, 0.017, 2.3, 0.004], [-E.len * 0.55, E.w, 0.013, 2.3, 0.002], [-E.len * 0.85, E.w * 0.8, 0.012, 2.2, 0], [-E.len, E.w * 0.36, 0.008, 2, 0]], 26, { n: 5 }), (x, y) => [...out, 0.8 + 0.5 * sm(-0.08, -E.len, y)]);
      const tall = E.type !== 'round', h = tall ? E.h : E.r * 2, w = tall ? E.w : E.r;
      const sd = tall ? (E.type === 'long' ? (x, y, z) => cut(egg(x, y, z, 0, h * 0.5, 0, w, h * 0.54, 0.021), egg(x, y, z, 0, h * 0.5, 0.026, w * 0.74, h * 0.46, 0.022), 0.008) : (x, y, z) => { const t = clamp(y / h, -0.2, 1), r = w * Math.max(0.08, 1 - Math.max(0, t) ** 1.35), q = Math.hypot(x, (z + 0.012 * t) * 2.1) - r; let d = Math.max(q * 0.55, y - h, -0.03 - y); d = add(d, ball(x, y, z, 0, h - 0.014, -0.012, 0.0085), 0.02); return cut(d, egg(x, y, z, 0, h * 0.3, 0.034, w * 0.72, h * 0.5, 0.03), 0.01); }) : (x, y, z) => cut(egg(x, y, z, 0, w * 0.8, 0, w, w, 0.026), egg(x, y, z, 0, w * 0.76, 0.03, w * 0.7, w * 0.7, 0.024), 0.012);
      const g = H.sculpt(sd, { ni: 44, nj: 40, focus: 0, cy: h * 0.42, tint: (x, y, z, nx, ny, nz) => { const i = sm(0.15, 0.6, nz) * sm(w * 0.88, w * 0.6, Math.abs(x) + (tall ? Math.max(0, y / h) * w * 0.55 : Math.abs(y - w * 0.8) * 0.45)); return [...mix(mix(out, edge, tall ? sm(h * 0.55, h * 0.9, y) : 0), pink, i), lerp(E.fluff ? 1.7 : 0.7, E.fluff ? 1.1 : 0.12, i)]; } }); return g;
    });
  }
  const noseGeo = (tall) => S.keep(`snoot${tall ? 1 : 0}`, () => H.sculpt(tall ? (x, y, z) => { const X = Math.abs(x); let d = egg(X, y, z, 0, 0.006, 0, 0.03, 0.05, 0.03); d = add(d, egg(X, y, z, 0.012, -0.028, 0.004, 0.022, 0.018, 0.022), 0.016); return cut(d, egg(X, y, z, 0.013, -0.034, 0.024, 0.0065, 0.0055, 0.013), 0.005); } : (x, y, z) => { const X = Math.abs(x); let d = egg(X, y, z, 0, 0.006, 0, 0.036, 0.02, 0.022); d = add(d, egg(X, y, z, 0, -0.012, 0, 0.018, 0.018, 0.02), 0.014); d = add(d, ball(X, y, z, 0.021, -0.001, 0.002, 0.0155), 0.01); d = cut(d, egg(X, y, z, 0.0185, -0.0045, 0.0195, 0.0072, 0.0052, 0.01), 0.004); return cut(d, egg(X, y, z, 0, -0.022, 0.021, 0.0022, 0.016, 0.006), 0.003); }, { ni: 48, nj: 36, focus: 0.4, cy: 0 }));
  const footGeo = () => S.keep('pawF', () => H.sculpt((x, y, z) => { let d = egg(x, y, z, 0, -0.02, -0.03, 0.05, 0.05, 0.06); d = add(d, egg(x, y, z, 0, -0.036, 0.04, 0.056, 0.03, 0.07), 0.05); for (const [q, w] of [[-0.036, 0.086], [-0.012, 0.1], [0.012, 0.1], [0.036, 0.086]]) d = add(d, egg(x, y, z, q, -0.04, w, 0.0155, 0.021, 0.026), 0.009); return Math.max(d, -0.063 - y); }, { ni: 64, nj: 44, focus: 0.4, cy: -0.03 }));

  // ---- putting one together ----
  for (const [kind, A0] of Object.entries(LIST)) {
    const look = (o) => { const id = A0.coats[o.coat] ? o.coat : Object.keys(A0.coats)[0], c = A0.coats[id]; return { id, c, A: { ...A0, fur: c.fur || A0.fur, ears: c.ears || A0.ears, tail: A0.tail && { ...A0.tail, ...c.tail } } }; };
    Beasts[kind] = {
      ...A0, head: 1.03, look, hat: { s: 1.0, y: 0.0, z: 0.0 }, specs: { x: A0.eye.x * 1.02, y: A0.eye.y, z: 0.192, ear: 0.168 },
      // Fur on whatever the clothes leave bare: arms, legs, hands, and the chest if there is no top.
      body(k, o, W) {
        const { c, A } = look(o), a = lin(c.a), b = lin(c.b), d = lin(c.c), limb = c.limb ? lin(c.limb) : a, sock = o.shoe === 'none' || o.sock === 'none' ? 9 : { ankle: 0.84, crew: 0.74, high: 0.53 }[o.sock], end = A0.sock || c.end === 'c' ? d : limb, L = A.fur * 0.62, q = k.bulk; k.coatC = c;
        for (const i of [0, 1]) {
          if (W.arm < 0.9) { const m = k.tube('arm', i, RL.rig.arm(q, W.arm), P.under('#ffffff')), l = k.limbs[k.limbs.length - 1].l; limbAttr(l, 0.44, (t) => [...mix(limb, end, sm(0.55, 0.75, t)), 0.35 + 0.65 * sm(W.arm, W.arm + 0.12, t)]); shellsOn(k, m, l.geo, L); }
          if (o.legs === 'none') { const R = S.rings([[-0.3, 0.07], [-0.16, 0.075], [-0.05, 0.077, 0.083], [0.05, 0.078, 0.084], [0.2, 0.075, 0.08], [0.4, 0.06], [0.55, 0.055], [0.75, 0.046], [0.95, 0.042], [1.04, 0.036]], 3), m = k.pants(i, R, P.under('#ffffff'), 1), l = k.limbs[k.limbs.length - 1].l; limbAttr(l, 0.61, (t) => [...mix(limb, end, sm(0.55, 0.75, t)), 1]); shellsOn(k, m, l.geo, L); }
          else if (!W.longLegs) { const m = k.tube('leg', i, RL.rig.leg(q, W.hem), P.under('#ffffff')), l = k.limbs[k.limbs.length - 1].l; limbAttr(l, 0.61, (t) => [...mix(limb, end, sm(0.55, 0.75, t)), t > sock ? 0 : 0.35 + 0.65 * sm(W.hem, W.hem + 0.12, t)]); shellsOn(k, m, l.geo, L); }
          // hands: four chubby fingers, a thumb and soft pads on the palm
          const s = i ? 1 : -1, g = RL.kidParts.hand(true), col = '#' + new T.Color(...end).getHexString(), H2 = k.arms[i].hand; if (o.gloves) { const m = k.add(g, P.cloth(o.gloves), H2); m.scale.set(s * 1.1, 1.1, 1.1); m.updateMorphTargets(); k.arms[i].palm = m; continue; }
          const [m, f] = coat(k, g, H2, L * 0.42, { tint: col }); [m, f].forEach((z) => z.scale.set(s * 1.1, 1.1, 1.1)); f.morphTexture = null; f.morphTargetInfluences = [0, 0, 0]; k.arms[i].palm = m; k.arms[i].fur = f; const pad = P.plain(c.nose && c.nose !== '#e08b86' ? S.blend(c.nose, '#a5686a', 0.4) : '#d98f8a', 0.7), pm = k.add(S.sph(1, 14, 10), pad, H2, -s * 0.036, -0.04, 0, false); pm.scale.set(0.012, 0.022, 0.026);
        }
        if (o.top === 'none') { const nude = o.legs === 'none', g = S.keep(`furT${kind}${look(o).id}${nude}`, () => paintAll(tuck(Outfit.torso(0.004, 0.03).clone(), nude), (x, y, z, nx, ny, nz) => { const t = c.mark === 'panda' || c.mark === 'calico' ? 0 : sm(0.2, 0.6, nz) * sm(1.1, 0.85, Math.hypot(x / 0.108, (y + 0.03) / (nude ? 0.215 : 0.3))), y1 = c.limb && y > 0.1 ? 1 : 0; return [...mix(mix(a, b, t), d, y1), nude ? lerp(0.12, 0.9, sm(-0.27, -0.15, y)) : 0.9]; })); const [m, f] = coat(k, g, k.chest, L); [m, f].forEach((z) => z.scale.set(0.62 + 0.38 * q, 1, 0.55 + 0.45 * q)); }
        // neck, with a thicker ruff
        coat(k, S.keep(`furN${kind}${look(o).id}`, () => paintAll(S.loft([[0.09, 0.092, 0.088, 2, 0.002], [0.04, 0.084, 0.082], [0, 0.077, 0.076], [-0.03, 0.08, 0.072], [-0.07, 0.092, 0.062]], 26), (x, y, z) => [...mix(a, c.mark === 'panda' ? a : b, sm(0.01, 0.04, z)), 1.1])), k.torso, L).forEach((m) => m.position.set(0, 0.485, -0.006));
        if (A.tail) tail(k, A.tail, c, A.fur, o);
      },
      feet(k, o) { const { c, A } = look(o), col = A0.sock || c.end === 'c' ? c.c : c.limb || c.a; k.legs.forEach((l) => { l.foot.scale.setScalar(1.06); coat(k, S.keep('pawFC', () => paintAll(footGeo().clone(), (x, y, z, nx, ny) => [1, 1, 1, ny < -0.5 ? 0 : 0.5])), l.foot, A.fur * 0.5, { tint: col }); }); },
      face(k, o, h) {
        const { id, c, A } = look(o), hat = Outfit.hatted(o) ? 1 : 0, m = A.mz, e = A.eye, key = `${kind}${id}${hat}`, paint = painter(A, c, hat), sd = headSd(A), add2 = k.add;
        const g = S.keep(`bh${key}`, () => H.sculpt(sd, { ni: 92, nj: 72, focus: 0.45, tint: paint(0) })); coat(k, g, h, A.fur, { lips: [m.line, m.up, m.z0, m.z1, 1] }); k.skull = null;
        // the jaw hinges at the back of the mouth, with a tongue inside
        const cy = m.line - 0.026, cz = (m.z0 + m.z1) / 2, js = jawSd(A), jp = new T.Group(), jaw = new T.Group(); jp.position.set(0, m.line + m.up * 0.05, m.z0 - 0.02); jaw.position.set(0, -jp.position.y, -jp.position.z); h.add(jp); jp.add(jaw);
        const jt = paint(1), jg = S.keep(`bj${key}`, () => { const q = H.sculpt((x, y, z) => js(x, y + cy, z + cz), { ni: 96, nj: 84, focus: 0, cy: 0, tint: (x, y, z, nx, ny, nz) => jt(x, y + cy, z + cz, nx, ny, nz) }); q.translate(0, cy, cz); return RL.furAttr2(q); }); coat(k, jg, jaw, A.fur, { lips: [m.line, m.up, m.z0, m.z1, -1] });
        // Inside the mouth: a smooth floor and roof, a broad soft tongue, and a neat lip all the way round where the fur stops.
        const whole = headSd(A, true), G = S.keep(`mth${kind}`, () => {
          const N = 40, zc = m.z0 - 0.004, C = Array.from({ length: N + 1 }, (_, i) => { const a = (i / N - 0.5) * 2 * 1.5, sx = Math.sin(a), sz = Math.cos(a); let r = 0.02; for (let j = 0; j < 60; j++) { const x = sx * r, z = zc + sz * r, q = whole(x, smile(m, z, Math.abs(x)), z); if (q > -0.0004 || Math.abs(x) > 0.0605) break; r += Math.max(0.0008, -q * 0.6); } return [sx * r, zc + sz * r]; });
          const at = (u, w) => { const f = u * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, x = lerp(C[i][0], C[i + 1][0], k) * w, z = lerp(zc, lerp(C[i][1], C[i + 1][1], k), w); return [x, z, smile(m, z, Math.abs(x))]; };
          const sheet = (up) => S.grid(N, 10, (u, v) => { const w = up > 0 ? 1 - v : v, [x, z, y] = at(u, w), k = 1 - w * w; return [x * 0.985, y + (up > 0 ? 0.0005 : -0.0005 + k * 0.001), z, u, v]; });
          const lip = (dy, r) => S.pipe(C.filter((_, i) => i % 2 === 0).map(([x, z]) => { const l = Math.hypot(x, z - zc) || 1, q = 1 - 0.0016 / l; return [x * q, smile(m, z, Math.abs(x)) + dy, zc + (z - zc) * q]; }), (w) => r * (0.55 + 0.45 * Math.sin(Math.PI * clamp(w, 0.02, 0.98)) ** 0.5), { n: 60, sides: 10 });
          const front = Math.max(...C.map((c) => c[1])), wide = Math.min(0.05, Math.max(...C.map((c) => Math.abs(c[0])))), z0 = m.z0 - 0.012, z1 = front - 0.011, yy = (t) => { const z = lerp(z0, z1, t); return smile(m, z, 0.02) - 0.001 + 0.004 * Math.sin(Math.PI * t); };
          const tongue = S.grid(28, 28, (u, v) => { const w = 1 - v, a = u * TAU, q = wide * 0.68 * Math.sqrt(Math.max(0, 1 - Math.max(0, (w - 0.6) / 0.4) ** 2.4)) * (1 - 0.1 * (1 - w)); return [-Math.sin(a) * q, yy(w) + Math.cos(a) * Math.min(q, 0.03) * 0.3, lerp(z0, z1, w), u, v]; }), p = tongue.attributes.position;
          for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = (p.getZ(i) - z0) / (z1 - z0); if (p.getY(i) > yy(clamp(t, 0, 1))) p.setY(i, p.getY(i) - 0.0034 * Math.exp(-((x / 0.0055) ** 2)) * sm(1, 0.8, t)); } tongue.computeVertexNormals();
          return { floor: sheet(1), roof: sheet(-1), low: lip(-0.0016, 0.0031), high: lip(0.0006, 0.0025), tongue };
        });
        const lipC = S.blend(c.nose || A.nose.c, '#4a2426', 0.55), inM = P.plain('#6d2530', 0.6, { side: T.DoubleSide }), roofM = P.plain('#4a1822', 0.7, { side: T.DoubleSide });
        add2(G.floor, inM, jaw, 0, 0, 0, false); add2(G.roof, roofM, h, 0, 0, 0, false); add2(G.low, P.plain(lipC, 0.45), jaw, 0, 0, 0, false); add2(G.high, P.plain(lipC, 0.45), h, 0, 0, 0, false); add2(G.tongue, P.plain('#e27a80', 0.38), jaw, 0, 0, 0, false);
        if (A0.teeth) [-1, 1].forEach((s) => add2(S.sph(1, 14, 10), P.plain('#fffaf0', 0.3), h, s * 0.0085, m.line - 0.008, m.z1 + 0.019, false).scale.set(0.0078, 0.0125, 0.004));
        const z = H.front(sd, 0, A.nose.y), n = add2(noseGeo(A.nose.tall), P.plain(c.nose || A.nose.c, 0.24), h, 0, A.nose.y, z + 0.004 * A.nose.s); n.scale.setScalar(A.nose.s * 1.02); if (!A.nose.tall) n.rotation.x = -0.12;
        const lid = c.lid || S.shade(c.mark === 'panda' ? c.c : MARK[c.mark](e.x, e.y + 0.03, 0.14, m)[0] > 0.5 ? c.b : c.a, 0.6);
        k.eyes(o, h, sd, { x: e.x, y: e.y, r: e.r * (o.eyeSize || 1), turn: e.turn, sink: 0.6, lid, rim: '#1a1314', line: 0.075, slit: e.slit, pupil: e.pupil, iris: 0.66 });
        const bc = S.shade(c.mark === 'spots' || kind === 'rabbit' ? c.c : lid, 0.62); k.brows = [-1, 1].map((s) => { const p = new T.Group(), by = e.y + e.r * 1.62; p.position.set(s * e.x * 1.02, by, H.front(sd, e.x, by) + A.fur * 0.55); p.rotation.set(-0.35, s * 0.32, 0); h.add(p); add2(RL.kidParts.brow(0.95), P.hair(bc), p, 0, 0, 0, false).scale.set(s * 0.06, 0.078, 0.09); p.home = by; return { p, s }; });
        // ears that lag, droop and prick up
        const E = A.ears, eg = earGeo(E, c, `ear${kind}${id}`); k.ears = [-1, 1].map((s) => { const p = new T.Group(); p.position.set(s * E.x, E.y, E.z || 0); h.add(p); const q = new T.Group(); q.scale.set(s * 1, 1, 1); q.rotation.y = E.type === 'flop' ? 1.15 : E.type === 'round' ? 0.3 : 0.28; p.add(q); coat(k, eg, q, A.fur * (E.fluff ? 1.15 : 0.6), { shells: 7 }); return { p, s, v: 0, a: 0 }; });
        k.springs.push((dt, q) => { const flop = E.type === 'flop', M = q.mood, sp = Math.min(6, Math.hypot(q.vel.x, q.vel.z)); q.ears.forEach((r) => { const goal = flop ? clamp(q.vy * -0.07, -0.25, 0.9) + sp * 0.035 : 0; r.v += ((goal - r.a) * 160 - r.v * 13 - q.hatS.v * (flop ? 1.2 : 0.5)) * dt; r.a = clamp(r.a + r.v * dt, -0.6, 1.3); const tw = Math.sin(q.idle * 0.7 + r.s) > 0.985 ? Math.sin(q.idle * 40) * 0.12 : 0; if (flop) { r.p.rotation.set(sp * 0.07 - M.lift * 0.12, 0, r.s * (E.rz + Math.max(-0.12, r.a))); } else r.p.rotation.set(-0.08 - sp * 0.055 - Math.max(0, -M.smile) * 0.7 + r.a * 0.12 + tw, 0, -r.s * (E.rz + Math.max(0, -M.smile) * 0.5 - M.lift * 0.08 - tw)); }); });
        if (A0.whisk) add2(S.keep(`wh${kind}`, () => { const L = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = m.pad[1] + 0.012 - i * 0.011, x = s * (m.pad[0] + 0.022), zz = m.pad[2] + 0.012 - i * 0.004; L.push(S.pipe([[x, y, zz], [x + s * 0.05, y + 0.006 - i * 0.008, zz - 0.004], [x + s * 0.115 * A0.whisk, y + 0.004 - i * 0.022, zz - 0.035]], (w) => 0.0011 * (1 - w * 0.8), { n: 10, sides: 5 })); } return S.merge(L); }), P.plain('#f5f1ea', 0.5), h, 0, 0, 0, false);
        k.jaw = (M) => { jp.rotation.x = clamp(M.open, 0, 1) * 0.42; jp.position.z = m.z0 - 0.02 - M.open * 0.004; };
      },
    };
  }
  RL.coat = coat;
  function shellsOn(k, m, geo, len) { const n = k.o.far ? 4 : Input.touch || RL.lite ? 6 : 9, f = new T.InstancedMesh(geo, P.fur('#ffffff', len, n), n), I = new T.Matrix4(); for (let i = 0; i < n; i++) f.setMatrixAt(i, I); f.layers.set(2); f.frustumCulled = false; f.receiveShadow = true; m.parent.add(f); return f; }
  RL.furAttr2 = (g) => { const l = g.attributes.aL, c = g.attributes.color; RL.furAttr(g); g.setAttribute('aL', l); g.setAttribute('color', c); return g; };

  // Tails are one long bending limb, wagging from the root with the tip following behind.
  const _a = V(0, 0, 0), _m = V(0, 0, 0), _b = V(0, 0, 0), _p = V(0, 1, 0);
  function tail(k, Q, c, len, o) {
    const a = lin(c.a), d = lin(c.c), b = lin(c.b), l = new S.Limb(S.rings(Q.r, 5), 18, Q.len * 0.3), m = k.add(l.geo, P.under('#ffffff'), k.body); l.soft = Q.len * 0.42; limbAttr(l, Q.len, (t) => { const C = Q.light ? mix(a, b, 0.7) : Q.tip ? mix(a, b, sm(Q.tip - 0.06, Q.tip + 0.06, t)) : c.mark === 'tabby' ? mix(a, d, sm(0.1, 0.6, Math.sin(t * 34)) * 0.85) : c.mark === 'points' ? d : c.mark === 'husky' || c.mark === 'blaze' ? mix(a, b, sm(0.75, 0.9, t)) : c.mark === 'spots' ? mix(a, d, sm(0.3, 0.6, Math.sin(t * 25))) : c.mark === 'calico' ? mix(b, d, sm(0.55, 0.6, t)) : a; return [...C, 0.5 + 0.9 * Math.sin(Math.PI * clamp(t, 0.05, 0.95))]; });
    k.limbs.push({ l: { geo: l.geo, update() {} }, side: 'leg', i: 0 }); m.frustumCulled = false; shellsOn(k, m, l.geo, len * 1.05); let sw = 0, up = Q.up, ph = 0; const out = o.legs === 'none' ? 0.09 : 0.1;
    k.springs.push((dt, q) => { const M = q.mood, sp = Math.min(6, Math.hypot(q.vel.x, q.vel.z)), happy = clamp(M.smile * 0.6 + M.lift * 0.6, 0, 1.2); ph += dt * (3 + happy * 13 * Q.wag); sw = damp(sw, Math.sin(ph) * (0.12 + 0.5 * happy * Q.wag) - q.leanS.x * 1.3, 18, dt); up = damp(up, Q.up - Math.max(0, -M.smile) * 1.3 - sp * 0.05 * Math.sign(Q.up) + clamp(-q.vy * 0.08, -0.3, 0.5), 7, dt);
      const L = Q.len, u2 = up + Q.curl + Math.sin(ph * 0.5) * 0.08; _a.set(0, 0.0, -out); _m.set(Math.sin(sw) * L * 0.42, Math.sin(up) * L * 0.42, -out - Math.cos(up) * Math.cos(sw) * L * 0.42); const s2 = Math.sin(ph - 0.9) * (0.12 + 0.5 * happy * Q.wag) * 1.5 - q.leanS.x * 1.8; _b.set(Math.sin(s2) * L * 0.58, Math.sin(u2) * L * 0.58, -Math.cos(u2) * Math.cos(s2) * L * 0.58).add(_m); l.update(_a, _m, _b, _p); });
  }
}
