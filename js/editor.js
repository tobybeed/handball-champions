// The character editor on the home screen. It edits Kid.you.main, who you play as, using the list of choices in customise.js.
{
const T = THREE, E = RL.EDIT, TABS = E.tabs;
// The strips scroll sideways on small screens; let a mouse wheel move them too.
addEventListener('wheel', (e) => { const o = e.target.closest?.('#opts,#levels,#tabs'); if (o && o.scrollWidth > o.clientWidth + 2) o.scrollLeft += e.deltaY || e.deltaX; }, { passive: true });
// What choosing v in group g changes. A group without a key is a list of whole looks.
const patch = (g, v) => (g.k ? { [g.k]: v, ...g.also?.(v, Kid.look()) } : v), worn = (m, g, v) => (g.k ? (m[g.k] ?? '') === v || (g.k === 'coat' && !m.coat && v === Object.keys(Beasts[m.kind].coats)[0]) : false), list = (g, m) => (g.cols ? [...(g.none ? [['', g.none]] : []), ...g.cols] : g.opts(m));
// Height and weight in real units. Each has two ways to show it: [name, how many steps across the slider, how to write it]
const cm = (v) => 152.4 + ((v - 1.02) / 0.22) * 61, kg = (v) => 55 + ((v - 0.86) / 0.38) * 75;
const UNITS = { size: { ft: ['feet', 24, (v) => { const i = Math.round(cm(v) / 2.54); return `${Math.floor(i / 12)}'${i % 12}"`; }], cm: ['centimetres', 61, (v) => `${Math.round(cm(v))} cm`] }, bulk: { kg: ['kilograms', 75, (v) => `${Math.round(kg(v))} kg`], lb: ['pounds', 165, (v) => `${Math.round(kg(v) * 2.20462)} lb`] } };
const unit = (k) => (UNITS[k][store.data.units?.[k]] ? store.data.units[k] : Object.keys(UNITS[k])[0]), other = (k) => Object.keys(UNITS[k]).find((u) => u !== unit(k));
const swap = (g) => `<button class="unit" data-u="${g.k}" aria-label="Show ${g.label.toLowerCase()} in ${UNITS[g.k][other(g.k)][0]}">${Object.keys(UNITS[g.k]).map((q) => `<b${q === unit(g.k) ? ' class="on"' : ''}>${q}</b>`).join('')}</button>`;
RL.editor = {
  tab: E.tab, view: 'full', jobs: [], got: new Map(),
  draw() {
    const f = $('name'); f.value = Kid.you.name; f.oninput = () => RL.ui.keep(); f.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === 'Escape') f.blur(); };
    $('zoomOut').onclick = () => RL.current.zoom?.(-1);
    $('zoomIn').onclick = () => RL.current.zoom?.(1);
    $('prev').onclick = () => RL.current.spin?.(1); $('next').onclick = () => RL.current.spin?.(-1); $('dice').onclick = () => { this.set(E.random()); RL.current.party?.(); }; this.fill();
  },
  tabsNow(m) { return Object.entries(TABS).filter(([, t]) => !t.if || t.if(m)); },
  open(id) { this.tab = id; this.fill(); RL.current.look?.(this.view, true); },
  fill(keep) {
    const m = Kid.look(), box = $('opts'), bar = $('tabs'), at = keep ? [box.scrollLeft, box.scrollTop] : [0, 0], T1 = this.tabsNow(m); if (!T1.some(([id]) => id === this.tab)) this.tab = 'who'; this.view = TABS[this.tab].view;
    const sig = T1.map(([id]) => id).join(); if (bar.dataset.sig !== sig) { bar.dataset.sig = sig; bar.innerHTML = T1.map(([id, t]) => `<button role="tab" data-t="${id}" aria-controls="opts">${t.icon}<span>${t.name}</span></button>`).join(''); bar.querySelectorAll('button').forEach((b) => (b.onclick = () => { RL.audio.wake(); RL.audio.blip(); this.open(b.dataset.t); })); }
    bar.querySelectorAll('button').forEach((b) => { const on = b.dataset.t === this.tab; b.setAttribute('aria-selected', on); if (on && !keep) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    const G = (this.groups = TABS[this.tab].groups.filter((g) => !g.if || g.if(m))); this.jobs = []; box.innerHTML = G.map((g, i) => `<div class="grp${g.pic ? ' pics' : g.cols ? ' cols' : g.unit ? ' units' : ''}" role="group" aria-label="${g.label}"><span>${g.label}</span>${this.group(g, i, m)}</div>`).join(''); [box.scrollLeft, box.scrollTop] = at;
    box.querySelectorAll('.unit').forEach((b) => (b.onclick = () => { const k = b.dataset.u; store.data.units = { ...store.data.units, [k]: other(k) }; store.save(); RL.audio.wake(); RL.audio.blip(); this.fill(true); box.querySelector(`.unit[data-u=${k}]`)?.focus(); }));
    if(this.tab==='style'){
      const row=document.createElement('div');row.className='grp';
      row.innerHTML='<span>Match music</span><button type="button">On</button><button type="button">Off</button>';
      const buttons=[...row.querySelectorAll('button')];
      const paint=()=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',(store.data.rallyMusic!==false)===(i===0)));
      buttons.forEach((b,i)=>b.onclick=()=>{store.data.rallyMusic=i===0;store.save();paint();RL.audio.wake();RL.audio.blip()});
      paint();const voice=box.querySelector('[aria-label="Voice"]'); if(voice){const audio=document.createElement("div");audio.className="audioChoices";audio.append(voice,row);box.prepend(audio)}else box.prepend(row);
    }
    box.querySelectorAll('button[data-g]').forEach((b) => { const g = G[b.dataset.g], v = list(g, m)[b.dataset.o][0]; b.onclick = () => this.set(patch(g, v), g); if (g.pic) this.picture(b.firstElementChild, { ...m, ...(g.bare ? { hat: '' } : {}), ...(g.k ? {} : BASE), ...patch(g, v) }, g.pic); });
    box.querySelectorAll('input').forEach((q) => { const g = G[q.dataset.g]; if (q.type === 'color') { q.oninput = () => this.slow(patch(g, q.value), q); q.onchange = () => { clearTimeout(this.wait); this.set(patch(g, q.value), g); }; } else { q.oninput = () => { q.nextElementSibling.textContent = this.says(g, +q.value); this.slow(patch(g, +(+q.value).toFixed(4)), q); }; q.onchange = () => { clearTimeout(this.wait); this.set(patch(g, +(+q.value).toFixed(4)), g); }; } });
  },
  group(g, i, m) {
    if (g.range) { const [a, b, s = +((g.range[1] - g.range[0]) / UNITS[g.k][unit(g.k)][1]).toFixed(6)] = g.range, v = clamp(m[g.k], a, b); return (g.unit ? swap(g) : '') + `<label class="slide"><input type="range" data-g="${i}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${g.label}"><output>${this.says(g, v)}</output></label>`; }
    const L = list(g, m), own = g.cols && m[g.k] && !L.some(([v]) => v === m[g.k]);
    return L.map(([v, n], j) => `<button class="${g.pic ? 'pic' : g.cols && v ? 'sw' : ''}" data-g="${i}" data-o="${j}" title="${n}" aria-label="${n}" aria-pressed="${worn(m, g, v)}"${g.cols && v ? ` style="--c:${v}"` : ''}>${g.pic ? `<i></i>${g.names ? `<small>${n}</small>` : ''}` : g.cols && v ? '' : n}</button>`).join('') + (g.cols ? `<label class="own${own ? ' on' : ''}" title="Pick any colour" style="--c:${m[g.k] || '#ffffff'}"><input type="color" data-g="${i}" value="${m[g.k] || '#ffffff'}" aria-label="${g.label}: pick any colour"></label>` : '');
  },
  says(g, v) { if (g.unit) return UNITS[g.k][unit(g.k)][2](v); const [a, b] = g.range; return g.k === 'num' ? v : `${Math.round(((v - a) / (b - a)) * 100)}%`; },
  // While a slider or colour wheel is moving, change the player a few times a second and leave the panel alone.
  slow(change) { if (this.wait) return; this.wait = setTimeout(() => { this.wait = 0; Object.assign(Kid.look(), change); RL.current.restyle?.(true); }, 90); },
  set(change, g) {
    this.wait = 0; const m = Kid.look(); if (change.kind && change.kind !== m.kind) change = { ...change, coat: '' }; Object.assign(m, E.clean({ ...m, ...change })); if (change.glow) m.glow2 = '#' + new T.Color(m.glow).lerp(new T.Color('#2f4bff'), 0.45).getHexString();
    RL.ui.keep(); RL.audio.wake(); if (!g?.say) RL.audio.blip(); this.fill(true); RL.current.restyle?.(); if (g?.move) RL.current.party?.(); if (g?.say && RL.current.me) RL.audio.previewVoice(RL.current.me); if (g?.pic === 'rear') RL.current.look?.('back'); else RL.current.look?.(this.view);
  },
  // ---- little pictures ----
  // Drawn by the game's own renderer into a small picture, one or two each frame, so they have the same light and fur as the real thing.
  picture(el, look, shot) { const id = JSON.stringify([shot, E.pack(look)]), url = this.got.get(id); if (url) { el.style.backgroundImage = `url(${url})`; return; } this.jobs.push({ el, look, shot, id }); },
  work() {
    const t0 = performance.now(); while (this.jobs.length && performance.now() - t0 < 7) { const j = this.jobs.shift(); if (!j.el.isConnected) continue; let url = this.got.get(j.id); if (!url) { url = this.snap(j.look, E.shots[j.shot], j.shot === 'move' && j.look.party); if (this.got.size > 420) this.got.delete(this.got.keys().next().value); this.got.set(j.id, url); } j.el.style.backgroundImage = `url(${url})`; }
  },
  snap(look, [from, to], move) {
    const N = 144, r = RL.renderer, post = RL.post; if (!this.sc) {
      const s = (this.sc = new T.Scene()); s.environment = RL.scene.environment; const sun = new T.DirectionalLight('#ffe6c8', 2.3), back = new T.DirectionalLight('#a9c4ff', 1.6); sun.position.set(4.2, 7.4, 6.4); back.position.set(-4, 5, -7); s.add(sun, back); this.cam = new T.PerspectiveCamera(24, 1, 0.1, 20); this.cam.layers.enable(2);
      this.rt = new T.WebGLRenderTarget(N, N, { type: post.ok ? T.HalfFloatType : T.UnsignedByteType, samples: 4 }); this.out = new T.WebGLRenderTarget(N, N); this.px = new Uint8Array(N * N * 4); this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = N; this.cx = this.cv.getContext('2d'); this.im = this.cx.createImageData(N, N);
      this.dev = new T.ShaderMaterial({ uniforms: { t: { value: this.rt.texture } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);vec3 m=c.a>0.?c.rgb/c.a:c.rgb;m=clamp((m*(2.51*m+.03))/(m*(2.43*m+.59)+.14),0.,1.);gl_FragColor=vec4(pow(m,vec3(1./2.2)),c.a);}' });
      this.qs = new T.Scene(); const q = new T.Mesh(new T.PlaneGeometry(2, 2), this.dev); q.frustumCulled = false; this.qs.add(q); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
    const k = new Kid(this.sc, { who: { ...look, size: 1 } }); k.blink = 9; k.idle = 1; k.yaw = k.yawLock = 0; k.look = { x: from[0] * 0.8, y: 1.4, z: Math.max(1.2, from[2]) }; for (let i = 0; i < 3; i++) { k.render(1, 0.35); k.blink = 9; } if (move) { k.act(move); k.actions[0].w = 1; for (let i = 0; i < 12; i++) { k.actions.forEach((a) => (a.t = ACTIONS[move].shot)); k.render(1, 0.05); k.blink = 9; } }
    this.cam.position.set(...from); this.cam.lookAt(...to); const c0 = r.getClearColor(new T.Color()).clone(), a0 = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.clear(); r.render(this.sc, this.cam); r.setRenderTarget(this.out); r.clear(); r.render(this.qs, this.qc); r.readRenderTargetPixels(this.out, 0, 0, N, N, this.px); r.setRenderTarget(null); r.setClearColor(c0, a0); r.shadowMap.autoUpdate = sh;
    this.im.data.set(this.px); this.cx.putImageData(this.im, 0, 0); k.dispose(); return this.cv.toDataURL();
  },
};
}
