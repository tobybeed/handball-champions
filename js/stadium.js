// The stadium matches are played in: the hall floor's surround, stands, ribbon boards, roof and floodlights. Same navy, cyan and amber as the home screen.
// Everything is a ring round the court, squashed a little front to back. It is all far away and dim, so the players and the ball stand out.
// Low-detail fans are painted on one upright strip per row (one draw call for all of them). If js/crowd.js is there, its fans are used instead.
{
const T = THREE, SQ = 0.9, lin = (c) => new T.Color(c), TAU2 = Math.PI * 2;
const LOW = { r: 17, y: 1.4, n: 8, out: 0.8, up: 0.5 }, HIGH = { r: 24.5, y: 6.8, n: 14, out: 0.75, up: 0.62 };
// Rings from a list of [r0, y0, r1, y1, tag]: uv.x runs round in metres, uv.y from the first edge to the second, tag is passed on.
function rings(list, seg) {
  const p = [], uv = [], tag = [], ix = []; for (const [r0, y0, r1, y1, k = 0] of list) { const at = p.length / 3, R = (r0 + r1) / 2; for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU2, s = Math.sin(a), c = Math.cos(a) * SQ; p.push(s * r0, y0, c * r0, s * r1, y1, c * r1); uv.push((i / seg) * TAU2 * R, 0, (i / seg) * TAU2 * R, 1); tag.push(k, i / seg, k, i / seg); if (i < seg) { const q = at + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('tag', new T.Float32BufferAttribute(tag, 2)); g.setIndex(ix); return g;
}
const VS = 'attribute vec2 tag;varying vec2 v,g;varying vec3 w;void main(){v=uv;g=tag;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', END = '\n#include <colorspace_fragment>\n}';
const HASH = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float aisle(float a){return abs(fract(a*18.)-.5);}'; // 18 aisles, where this is near 0.5
const shader = (u, fs, o = {}) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs + END, side: T.DoubleSide, ...o });
// The ribbon board's words, repeated all the way round.
function ribbon(t) {
  const c = t.image, g = c.getContext('2d'); g.fillStyle = '#04102a'; g.fillRect(0, 0, 2048, 128); g.textBaseline = 'middle'; g.font = '800 74px Tektur, "Arial Black", sans-serif';
  [[40, 'HANDBALL', '#9fd4f5'], [500, 'CHAMPIONS', '#9fd4f5'], [1010, '26', '#ffc146']].forEach(([x, s, f]) => { g.fillStyle = f; g.fillText(s, x, 68); }); g.fillStyle = '#00badd'; for (let i = 0; i < 12; i++) { const x = 1190 + i * 66; g.globalAlpha = 0.35 + 0.65 * (i / 11); g.beginPath(); [[0, 30], [26, 30], [56, 64], [26, 98], [0, 98], [30, 64]].forEach(([a, b]) => g.lineTo(x + a, b)); g.fill(); } g.globalAlpha = 1; t.needsUpdate = true;
}
RL.stadium = {
  build(scene, C, t) {
    const G = (this.g = new T.Group()), ph = RL.phone, seg = ph ? 72 : 144; G.position.set(C.x, 0, C.z); scene.add(G); this.u = { uT: t, uE: { value: 0 }, uA: { value: lin('#00e5ff') }, uB: { value: lin('#1f6bff') } };
    const add = (geo, m, layer = 1) => { const q = new T.Mesh(geo, m); q.layers.set(layer); q.frustumCulled = false; q.matrixAutoUpdate = false; G.add(q); return q; }, rows = (S) => Array.from({ length: S.n }, (_, i) => [S.r + i * S.out, S.y + i * S.up]);
    const steps = (S) => rows(S).flatMap(([r, y]) => [[r, y, r + S.out, y, 1], [r + S.out, y, r + S.out, y + S.up, 2]]), top = (S) => [S.r + S.n * S.out, S.y + S.n * S.up], [lr, ly] = top(LOW), [hr, hy] = top(HIGH);
    // concrete: steps, walls behind and between the stands, the wall round the floor, and the roof
    add(rings([...steps(LOW), ...steps(HIGH), [lr, ly, HIGH.r - 0.25, ly, 3], [HIGH.r - 0.25, ly, HIGH.r - 0.25, HIGH.y, 3], [HIGH.r - 0.25, HIGH.y, HIGH.r, HIGH.y, 3], [hr, hy, hr, 19, 3], [hr + 0.5, 19, 15, 22.5, 4], [15, 22.5, 0.01, 22.6, 5], [16.8, 0, 16.8, LOW.y, 6], [16.8, LOW.y, LOW.r, LOW.y, 3]], seg), shader(this.u, `uniform float uT;varying vec2 v,g;varying vec3 w;${HASH}
      void main(){float k=g.x,a=smoothstep(.455,.462,aisle(g.y));vec3 c=vec3(.004,.010,.026);
      if(k<1.5){c=mix(vec3(.004,.009,.022),vec3(.016,.030,.058),a);}
      else if(k<2.5){c=mix(vec3(.007,.016,.040),vec3(.022,.040,.075),a)*(.6+.4*v.y);c+=vec3(.9,.48,.10)*a*smoothstep(.12,.05,abs(v.y-.5))*smoothstep(.012,.004,abs(aisle(g.y)-.48))*.7;}
      else if(k<3.5){c*=.8+.5*step(.94,fract(v.x*.25));}
      else if(k<4.5){float rib=smoothstep(.40,.46,abs(fract(g.y*48.)-.5));c=mix(vec3(.004,.010,.028),vec3(.012,.026,.062),rib);c+=vec3(.04,.50,.80)*(smoothstep(.012,.0,abs(v.y-.3))+smoothstep(.012,.0,abs(v.y-.72)))*1.25;}
      else if(k<5.5)c=vec3(.002,.005,.014);
      else{float pn=smoothstep(.47,.49,abs(fract(v.x/2.4)-.5));c=mix(vec3(.007,.019,.060),vec3(.002,.004,.012),pn)*(.5+.7*v.y);c+=vec3(.0,.05,.09)*(pow(1.-v.y,4.)+.6*pow(v.y,5.));}
      gl_FragColor=vec4(c,1.);`));
    // light lines: thin edges on the balconies and round the floor wall
    const line = (r, y, h, b) => [r, y, r, y + h, b]; add(rings([line(HIGH.r - 0.3, ly - 0.02, 0.05, 1.35), line(HIGH.r - 0.3, HIGH.y - 0.03, 0.06, 2.6), line(16.74, LOW.y - 0.05, 0.06, 1.55), line(16.74, 0.03, 0.045, 1.0), line(hr - 0.05, hy + 1.1, 0.07, 2.3), line(15.05, 22.35, 0.14, 1.4)], seg), shader(this.u, 'varying vec2 v,g;varying vec3 w;uniform vec3 uB;void main(){vec3 n=vec3(.03,.72,1.12);if(g.x>1.9){n=mix(n,uB*1.15,.85);}gl_FragColor=vec4(n*(g.x>1.9?g.x-1.:g.x),1.);'), 0); // 2 and up: in the other side's colour
    // two ribbon boards: one on the balcony, one on the wall round the floor
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 128; const tex = (this.tex = new T.CanvasTexture(cv)); tex.wrapS = T.RepeatWrapping; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = ph ? 4 : 8; ribbon(tex); document.fonts?.load('800 40px Tektur').then(() => ribbon(tex)).catch(() => {});
    add(rings([[HIGH.r - 0.28, ly + 0.12, HIGH.r - 0.28, HIGH.y - 0.14, 9], [16.77, 0.22, 16.77, LOW.y - 0.16, 7]], seg), shader({ ...this.u, uM: { value: tex }, uL: (this.run = { value: 0 }) }, 'uniform sampler2D uM;uniform float uL;varying vec2 v,g;varying vec3 w;void main(){vec2 q=vec2(-g.y*g.x+.5+uL*(g.x>8.?-1.:1.),v.y);vec3 c=texture2D(uM,q).rgb;gl_FragColor=vec4(c*(g.x>8.?.85:.62),1.);'), 0);
    // the fans: one upright strip per row
    if (RL.crowd) { this.crowd = RL.crowd.build({ x: C.x, z: C.z, phone: ph }); scene.add(this.crowd); }
    else { const strip = (S, o) => rows(S).map(([r, y], i) => [r + 0.45, y + 0.12, r + 0.45, y + 1.22, o + i]); const m = add(rings([...strip(LOW, 0), ...strip(HIGH, 20)], seg), shader(this.u, `uniform float uT,uE;uniform vec3 uA,uB;varying vec2 v,g;varying vec3 w;${HASH}
      vec3 cloth(float h){return h<.30?vec3(.020,.045,.11):h<.52?vec3(.012,.022,.05):h<.66?vec3(.035,.085,.17):h<.76?vec3(.10,.11,.13):h<.84?vec3(.13,.075,.02):h<.92?uA*.13:uB*.13;}
      void main(){float row=floor(g.x+.5);if(aisle(g.y)>.452)discard;float x=v.x/.58+h2(vec2(row,3.))*7.,i=floor(x),h=h2(vec2(i,row+1.)),k=h2(vec2(i+9.,row*3.+2.)),e=h2(vec2(i*1.7+4.,row+8.));if(h<.07)discard;
      vec2 p=vec2((fract(x)-.5+(h-.5)*.22)*.58,v.y*1.1);p.y+=.10*k-.02;p.y-=(.012+.085*uE*step(.35,e))*(.5+.5*sin(uT*(1.6+4.6*uE+k*1.4)+k*40.));
      float head=length((p-vec2(0.,.80))*vec2(1.08,.94))-.118,body=max(length(vec2(max(abs(p.x)-.10,0.),max(p.y-.52,0.)))-.125,-1.);float arm=uE*step(.82,e)>.4?max(abs(abs(p.x)-.185)-.035,p.y-.98):1.;body=min(body,arm);
      float d=min(head,body),aa=max(fwidth(p.x),fwidth(p.y));float al=clamp(.5-d/aa,0.,1.);if(al<.02)discard;
      vec3 skin=mix(vec3(.17,.095,.062),vec3(.050,.026,.018),k),c=head<body?mix(skin,vec3(.012,.010,.012),smoothstep(-.01,.05,p.y-.83)):cloth(e);c*=.55+.55*smoothstep(.15,.85,p.y);c=mix(vec3(dot(c,vec3(.3,.5,.2)))*vec3(.55,.85,1.45),c,.62);c*=row>19.5?.5:.62;
      float ph=step(.985,h2(vec2(i+31.,row)))*smoothstep(.035,.015,length(p-vec2(.0,.50)));c+=vec3(.55,.75,.95)*ph*(.55+.45*sin(uT*.7+k*30.));gl_FragColor=vec4(c,al);`, { alphaToCoverage: true })); m.renderOrder = 1; }
    // floodlights hung under the roof, facing the court, with soft light falling from them
    const lamps = [], beams = []; for (const a of [-1.05, -0.5, 0.5, 1.05]) { const x = Math.sin(a) * 24, z = -Math.cos(a) * 24 * SQ; lamps.push([x, 14.6, z, 4.6, 1.5]); beams.push([x, 14.2, z, x * 0.30, 0, z * 0.42]); }
    const quads = (list, f) => { const p = [], uv = [], ix = []; list.forEach((q, i) => { f(q).forEach((c, j) => { p.push(...c); uv.push(j % 2, j >> 1); }); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('tag', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g; };
    add(quads(lamps, ([x, y, z, w, h]) => { const l = Math.hypot(x, z), nx = -z / l, nz = x / l, fx = -x / l * h * 0.35, fz = -z / l * h * 0.35; return [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([s, t]) => [x + nx * s * w / 2 + fx * t, y + t * h, z + nz * s * w / 2 + fz * t]); }), shader(this.u, 'varying vec2 v,g;varying vec3 w;void main(){vec2 q=v*vec2(12.,3.),f=abs(fract(q)-.5);float l=smoothstep(.40,.32,f.x)*smoothstep(.38,.30,f.y);gl_FragColor=vec4(mix(vec3(.006,.012,.03),vec3(1.25,1.45,1.6),l),1.);'));
    add(quads(beams, ([x, y, z, a, b, c]) => { const l = Math.hypot(x, z), nx = -z / l, nz = x / l; return [[a - nx * 5, b, c - nz * 5], [a + nx * 5, b, c + nz * 5], [x - nx * 1.8, y, z - nz * 1.8], [x + nx * 1.8, y, z + nz * 1.8]]; }), shader(this.u, `uniform float uT;varying vec2 v,g;varying vec3 w;${HASH}${ph ? '' : 'float hz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}'}
      void main(){float e=smoothstep(0.,.42,v.x)*smoothstep(1.,.58,v.x);gl_FragColor=vec4(vec3(.10,.42,.95)*e*(.02+.11*v.y*v.y)*smoothstep(0.,.25,v.y)${ph ? '' : '*(.62+.9*hz(vec2(v.x*5.+w.x*.3-uT*.05,v.y*7.+uT*.09))*hz(vec2(v.x*11.-uT*.07,v.y*15.+uT*.05))*1.7)'},1.);`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })).renderOrder = 3;
    if (RL.barriers) { this.pads = RL.barriers.build({ x: C.x, z: C.z, phone: ph }); scene.add(this.pads); }
    return G;
  },
  // cols: your colour and theirs. The crowd gets livelier as a rally goes on and when somebody wins it.
  update(dt, time, cols, calm) {
    if (!RL.reduced && this.run) this.run.value = (this.run.value + dt * 0.006) % 1; // the boards drift slowly, like real ones
    const g = RL.current, q = RL.mode === 'game' && g?.phase ? (g.star ? 1 : g.phase === 'dead' ? 0.95 : clamp((g.rally - 4) / 22) * 0.6 + 0.08) : 0, u = this.u; u.uE.value = damp(u.uE.value, q, q > u.uE.value ? 5 : 1.4, dt); u.uA.value.set(cols[0]); u.uB.value.set(cols[1]);
    RL.crowd?.update(dt, time, { energy: u.uE.value, cols }); RL.barriers?.update(dt, time, calm);
  },
};
}
