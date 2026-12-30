// Barriers: the low padded boards round the court. One merged mesh for the boards, their feet and their top light, and one soft patch of light on the floor beside them.
{
const T = THREE, SIDE = 2.9, BACK = 3.5, NEAR = 6.1, BEND = 1; // gaps past the lines, where the sides stop (towards the camera), corner radius
const CELL = 2.3, LOW = 0.09, HIGH = 0.8, HALF = 0.085; // metres of print per board, bottom and top of the flat face, half the thickness
const NAVY = '#132c4e', WHITE = '#a9bbd2', CYAN = '#1fa6c6', AMBER = '#cf942f';
const U = { map: { value: null }, near: { value: new T.Color('#00e5ff') }, far: { value: new T.Color('#1f6bff') }, mid: { value: 0 } };
let group, boards, spill, made = {}, at, phone;

// ---------- the print: eight boards on one picture ----------
const PRINT = [['HANDBALL'], ['CHAMPIONS'], ['26', AMBER, 1], [], ['FAIR PLAY'], ['RESPECT'], [''], ['ONE COURT']];
const [HAND, CHAMP, YEAR, ARROWS, FAIR, RESP, PLAIN, ONE] = PRINT.map((_, i) => i);
function draw(c) {
  const g = c.getContext('2d'), tall = HIGH - LOW;
  PRINT.forEach(([word, ink = WHITE, tail], i) => {
    g.save(); g.setTransform(c.width / 2 / CELL, 0, 0, c.height / 4 / tall, (i % 2) * c.width / 2, (i >> 1) * c.height / 4); g.beginPath(); g.rect(0, 0, CELL, tall); g.clip();
    const bg = g.createLinearGradient(0, 0, 0, tall); bg.addColorStop(0, '#1b3a60'); bg.addColorStop(0.7, NAVY); bg.addColorStop(1, '#0d1f38'); g.fillStyle = bg; g.fillRect(0, 0, CELL, tall);
    g.fillStyle = i === YEAR ? AMBER : '#17688a'; g.fillRect(0, tall - 0.075, CELL, 0.022);
    const arrow = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); [[0, -1], [0.55, -1], [1.15, 0], [0.55, 1], [0, 1], [0.6, 0]].forEach(([a, b]) => g.lineTo(x + a * s, y + b * s)); g.fill(); };
    const mid = tall * 0.47;
    if (word === undefined) for (let k = 0; k < 5; k++) arrow(CELL / 2 - 0.72 + k * 0.29, mid, 0.17, k === 4 ? AMBER : CYAN);
    else if (word) {
      g.font = `900 100px ${RL.FONT || 'Tektur'}, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const m = g.measureText(word).width, k = Math.min(0.0046, (tail ? 0.6 : 1.4) / m);
      g.save(); g.translate(CELL / 2 - (tail ? 0.36 : 0), mid + 0.355 * 100 * k); g.transform(1, 0, -0.12, 1, 0, 0); g.scale(k, k); g.fillStyle = ink; g.fillText(word, 0, 0); g.restore();
      if (tail) for (let q = 0; q < 3; q++) arrow(CELL / 2 + 0.06 + q * 0.24, mid, 0.14, CYAN);
    }
    g.restore();
  });
}
function print() {
  const c = document.createElement('canvas'); c.width = phone ? 1024 : 2048; c.height = c.width / 2; draw(c);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = phone ? 4 : 8;
  if (document.fonts && document.fonts.load) document.fonts.load(`900 100px ${RL.FONT || 'Tektur'}`).then(() => { draw(c); t.needsUpdate = true; }, () => {});
  return t;
}

// ---------- the shapes ----------
function shape(w) {
  const X = w / 2 + SIDE, Z = -(RL.COURT.d + BACK), P = [], N = [], C = [], I = [], sp = [], sc = [], si = [];
  // Where you are after s metres along each stretch: [x, z, inward x, inward z]. The boards run left side, back, right side, so the words read from the court.
  const line = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / L, b = (z1 - z0) / L; return { L, f: (s) => [x0 + a * s, z0 + b * s, -b, a] }; };
  const bend = (x, z, from) => ({ L: BEND * Math.PI / 2, bent: 1, f: (s) => { const a = from + s / BEND, c = Math.cos(a), d = Math.sin(a); return [x + c * BEND, z + d * BEND, -c, -d]; } });
  const runs = [
    [line(-X, NEAR, -X, Z + BEND), [ARROWS, ONE, PLAIN, FAIR, PLAIN, ARROWS]], [bend(-X + BEND, Z + BEND, Math.PI), [PLAIN]],
    [line(-X + BEND, Z, X - BEND, Z), [ARROWS, HAND, CHAMP, YEAR, FAIR]], [bend(X - BEND, Z + BEND, -Math.PI / 2), [PLAIN]],
    [line(X, Z + BEND, X, NEAR), [ARROWS, PLAIN, RESP, PLAIN, ONE, ARROWS]],
  ];
  // Outline of a board, front face up, over the round top and down the back: [out, y, metres up the print]
  const up = phone ? 3 : 6, top = phone ? 6 : 10, ring = [];
  for (let i = 0; i <= up; i++) ring.push([1, LOW + (HIGH - LOW) * i / up, i / up]);
  for (let i = 1; i <= top; i++) { const a = Math.PI * i / top; ring.push([Math.cos(a), HIGH + Math.sin(a) * HALF, 1 + i / top]); }
  ring.push([-1, LOW, 3], [1, LOW, 4]);
  const quad = (a, b, c, d) => I.push(a, b, c, b, d, c);
  const lean = (y) => (y - LOW) * -0.1; // tipped back a touch, towards the camera
  for (const [run, words] of runs) {
    const len = run.L / words.length;
    words.forEach((word, k) => {
      const s0 = k * len + 0.022, l = len - 0.044, put = (s, d, y) => { const [x, z, a, b] = run.f(s0 + s); return [x + a * d, y, z + b * d]; };
      const steps = [0, 0.006, 0.022, 0.055], inner = run.bent ? (phone ? 5 : 10) : phone ? 2 : 6, e = [...steps, ...Array.from({ length: inner - 1 }, (_, i) => 0.055 + (l - 0.11) * (i + 1) / inner), ...steps.map((q) => l - q).reverse()];
      const base = P.length / 3;
      for (const s of e) {
        const edge = Math.min(s, l - s, 0.055) / 0.055, full = Math.sqrt(Math.max(0, 1 - (1 - edge) ** 2)), puff = Math.sin(Math.PI * s / l) ** 0.5;
        const [, , ix, iz] = run.f(s0 + s), end = (s < l / 2 ? -1 : 1) * (1 - edge), tx = -iz, tz = ix; // ends turn round the corner
        ring.forEach(([o, y, v], i) => {
          const pad = v < 1 ? 0.022 * Math.sin(Math.PI * v) * puff : 0, yy = v > 1 && v < 2 ? HIGH + (y - HIGH) * (0.55 + 0.45 * full) : y;
          P.push(...put(s, o * HALF * full + pad + lean(yy), yy));
          const a = v > 1 && v <= 2 ? Math.PI * (v - 1) : v > 2 ? Math.PI : 0, ny = v > 3 ? -1 : Math.sin(a) + (v < 1 ? 0.1 - Math.cos(Math.PI * v) * -0.09 * puff : 0), no = v > 3 ? 0 : Math.cos(a), m = 1 - Math.abs(end);
          const n = [ix * no * m - tx * end, ny * m, iz * no * m - tz * end], h = Math.hypot(...n) || 1; N.push(n[0] / h, n[1] / h, n[2] / h);
          C.push((word % 2) / 2 + (CELL / 2 + s - l / 2) / CELL / 2, 1 - (word >> 1) / 4 - (1 - Math.min(v, 1)) / 4, v, 0);
        });
      }
      const R = ring.length; for (let j = 0; j < e.length - 1; j++) for (let i = 0; i < R - 1; i++) quad(base + j * R + i, base + (j + 1) * R + i, base + j * R + i + 1, base + (j + 1) * R + i + 1);
      // the light, let into the top edge
      const b2 = P.length / 3, cuts = run.bent ? (phone ? 6 : 10) : 1, arc = [1.1, 1.38, 1.66];
      for (let j = 0; j <= cuts; j++) for (const a of arc) { const s = 0.075 + (l - 0.15) * j / cuts, y = HIGH + Math.sin(a) * (HALF + 0.007); P.push(...put(s, Math.cos(a) * (HALF + 0.007) + lean(y), y)); N.push(0, 1, 0); C.push(0, 0, 0, 1); }
      for (let j = 0; j < cuts; j++) for (let i = 0; i < 2; i++) quad(b2 + j * 3 + i, b2 + (j + 1) * 3 + i, b2 + j * 3 + i + 1, b2 + (j + 1) * 3 + i + 1);
      // two feet, wider at the floor
      for (const s of [l * 0.2, l * 0.8]) {
        const box = [[-0.055, 0.21, 0], [0.055, 0.21, 0], [0.055, -0.21, 0], [-0.055, -0.21, 0], [-0.045, 0.1, LOW + 0.012], [0.045, 0.1, LOW + 0.012], [0.045, -0.1, LOW + 0.012], [-0.045, -0.1, LOW + 0.012]].map(([a, d, y]) => put(s + a, d, y));
        const [, , ix, iz] = run.f(s0 + s);
        for (const [q, n] of [[[0, 1, 4, 5], [ix, 0.8, iz]], [[1, 2, 5, 6], [-iz, 0, ix]], [[2, 3, 6, 7], [-ix, 0.8, -iz]], [[3, 0, 7, 4], [iz, 0, -ix]], [[4, 5, 7, 6], [0, 1, 0]]]) { const o = P.length / 3, h = Math.hypot(...n); q.forEach((i) => { P.push(...box[i]); N.push(n[0] / h, n[1] / h, n[2] / h); C.push(0, 0, 0, 2); }); quad(o, o + 1, o + 2, o + 3); }
      }
    });
    const cuts = run.bent ? 8 : 1, o = sp.length / 3; // the glow on the floor
    for (let j = 0; j <= cuts; j++) for (const [d, v] of [[-0.12, 0], [0.95, 1]]) { const [x, z, a, b] = run.f(run.L * j / cuts); sp.push(x + a * d, 0.012, z + b * d); sc.push(v); }
    for (let j = 0; j < cuts; j++) si.push(o + j * 2, o + j * 2 + 2, o + j * 2 + 1, o + j * 2 + 1, o + j * 2 + 2, o + j * 2 + 3);
  }
  const g = new T.BufferGeometry(), f = new T.BufferGeometry(), F = (a, n) => new T.Float32BufferAttribute(a, n);
  g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('info', F(C, 4)); g.setIndex(I); f.setAttribute('position', F(sp, 3)); f.setAttribute('fade', F(sc, 1)); f.setIndex(si);
  return [g, f];
}

RL.barriers = {
  build({ x, z, phone: small }) {
    phone = !!small; at = null; made = {}; group = new T.Group(); group.name = 'barriers'; group.position.set(x, 0, z); U.mid.value = z; U.map.value = print();
    const mix = 'vec3 team=mix(far,near,smoothstep(-.12,.12,vW.z-mid));';
    boards = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U,
      vertexShader: 'attribute vec4 info;varying vec4 vI;varying vec3 vN,vW;void main(){vI=info;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform sampler2D map;uniform vec3 near,far;uniform float mid;varying vec4 vI;varying vec3 vN,vW;
      void main(){${mix}vec3 N=normalize(vN),V=normalize(cameraPosition-vW);vec3 c;vec3 ink=texture2D(map,vI.xy).rgb;
      if(vI.w>1.5)c=vec3(.02,.03,.055)*(.5+N.y);
      else if(vI.w>.5)c=team*1.55+.1;
      else{float face=1.-smoothstep(.985,1.,vI.z);
        vec3 base=mix(vec3(.011,.032,.082),ink,face);
        float key=.5+.4*max(dot(N,normalize(vec3(.25,.75,.6))),0.)+.18*N.y;c=base*key*.8;
        float gl=pow(max(dot(N,normalize(normalize(vec3(.1,.9,.25))+V)),0.),22.);c+=vec3(.05,.075,.11)*gl; // soft sheen of vinyl
        c+=team*.05*smoothstep(.6,.88,vW.y); // what the top light spills down the face
        c*=.7+.3*smoothstep(.06,.34,vW.y);}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }));
    spill = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U,
      vertexShader: 'attribute float fade;varying float vF;varying vec3 vW;void main(){vF=fade;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform vec3 near,far;uniform float mid;varying float vF;varying vec3 vW;void main(){${mix}float a=smoothstep(0.,.3,vF)*pow(1.-vF,2.);gl_FragColor=vec4(team*a*.13,1.);
      #include <colorspace_fragment>
      }` }));
    boards.frustumCulled = spill.frustumCulled = false; group.add(boards, spill); this.wide(RL.COURT.w); return group;
  },
  wide(w) { if (!group || at === w) return; at = w; [boards.geometry, spill.geometry] = made[w] ||= shape(w); },
  tint(near, far) { U.near.value.set(near); U.far.value.set(far); },
  update() {}, // nothing here moves, on purpose
};
}
