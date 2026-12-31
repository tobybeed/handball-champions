// Codex handover (30 Dec): clothing fixes and graphics upgrades are already in this local build. See HANDOVER.md before merging or publishing. The shared artifact is older.
// Main: the home screen, the interface, moving between games and the frame loop.
const ORDER = RL.ORDER || ['handball', 'bullrush', 'flag', 'cricket'], ELSE = RL.ORDER ? 'Back to the start' : 'Choose another game'; // the 1v1 game sets its own list
const $ = (id) => document.getElementById(id);
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.8l-6.4 3.6L7 14.3l-5.3-5 7.2-.9z"/></svg>';
const stars = (n) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
const store = { data: {}, load() { try { this.data = JSON.parse(localStorage.getItem((RL.ORDER ? 'handball-1v1' : 'recess-lunch')) || '{}'); } catch { this.data = {}; } }, save() { try { localStorage.setItem((RL.ORDER ? 'handball-1v1' : 'recess-lunch'), JSON.stringify(this.data)); } catch { /* private mode */ } } };

// The timing meter's scale in seconds: how early it starts and how long it is. The size of the green is set in levels.js.
const TAIL = 26, METER = { from: 0.75, span: 0.97, line: 2 }; // line: how thick the white line is
// What each button is called on a keyboard and on an Xbox controller.
const ICON = { music: document.querySelector('#music svg').outerHTML, effects: document.querySelector('#effects svg').outerHTML };
const GLYPH = { keys: { move: 'WASD', a: 'Space', b: 'Shift', c: 'Enter', step: 'Backspace' }, pad: { move: 'Left stick', a: 'A', b: 'X', c: 'Y', step: 'View' } };
const glyph = (k, text = '') => { const pad = Input.device === 'pad', g = pad && k === 'b' && text === 'Sprint' ? 'RT' : GLYPH[pad ? 'pad' : 'keys'][k]; return { g, cls: pad && /^[AXY]$/.test(g) ? `x${g}` : '' }; };
const kbd = (k, text) => { const { g, cls } = glyph(k, text); return `<kbd class="${cls}">${g}</kbd>`; };
const starKey = (id) => `${id}@${RL.levels.at}`; // stars are kept for each level

// Little photos of each kid, drawn once by a spare renderer.
const photos = { got: null, take(w = 150, h = 150, full = false) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 20), sun = new THREE.DirectionalLight('#fff0cf', 2.4), out = {};
  r.setSize(w, h, false); sun.position.set(1.6, 3, 3); sc.add(new THREE.HemisphereLight('#dff2ff', '#b9a878', 1.7), sun); if (full) { cam.position.set(0.85, 1.3, 5.35); cam.lookAt(0, 0.98, 0); }
  CAST.forEach((c) => { const k = new Kid(sc, { who: c }), s = c.size; if (!full) { const [a, b, d] = RL.SHOT || [1.44, 1.36, 2.35]; cam.position.set(0.4 * s, a * s, d * s); cam.lookAt(0, b * s, 0); } k.blink = 9; k.look = cam.position; k.mouthGoal = 0.35; for (let i = 0; i < 25; i++) k.render(1, 1 / 60); r.render(sc, cam); out[c.name] = r.domElement.toDataURL(); k.dispose(); });
  r.dispose(); r.forceContextLoss(); return out;
} };

// ---------- home: pick your kid in the middle of the yard, then pick a game ----------
class Hub extends Game {
  constructor() {
    super(); this.untimed = true; this.C = RL.HUB || { x: 9, z: 4 }; 
    this.me = this.star(0);
    this.view = RL.editor?.view || 'full';
    this.zoomStep = 0;
  }
  label() { return ''; }
  askLeave() {}
  star(from) { const k = this.kid({ who: Kid.look(), x: this.C.x + from, z: this.C.z, speed: 8, accel: 60, yaw: 0 }); k.ghost = true; k.star = true; RL.world.tint?.(k); return k; }
  // The old kid jogs off one side while the new one runs on from the other.
  swap(dir) {
    const old = this.me, w = RL.reduced ? 0 : 3.6; old.end(); old.off = this.C.x - dir * 4.6; if (RL.reduced) this.drop(old); this.me = this.star(dir * w); this.me.yaw = (-dir * Math.PI) / 2;

  }
  // The editor: turn your kid round, or swap them for the new look on the spot with a little bounce.
  spin(d) { this.angle = (this.angle || 0) + (d * Math.PI) / 4; }
  // Look at one part of the player: the face for hair, the feet for shoes and so on.
  zoom(delta) {
    this.zoomStep = clamp(this.zoomStep + delta, -5, 5);
  }
  look(v, reset = false) { if (reset || v !== this.view) this.zoomStep = 0; const was = this.view; this.view = v; if (v === 'back') this.angle = Math.PI - 0.5; else if (was === 'back') this.angle = 0; }
  party() { const k = this.me; k.end(); if (this.view !== 'full') this.look('full'); k.celebrate(); }
  restyle(quick) { const o = this.me, k = this.star(0); ['yaw', 'phase', 'idle', 'headYaw'].forEach((p) => (k[p] = o[p])); k.pos.copy(o.pos); k.prev.copy(o.pos); if (!quick) k.land.v = 1.1; k.actions = o.actions; k.blink = 1.5; this.me = k; this.drop(o); RL.busyAt = performance.now(); RL.tidy(); }
  drop(k) { k.dispose(); this.kids = this.kids.filter((q) => q !== k); }
  update(dt) {
    const cam = RL.cam.goalPos;
    for (const k of [...this.kids]) {
      if (k.off !== undefined) { k.face = null; if (k.go(k.off, this.C.z, 8, 0.2) < 0.3) this.drop(k); continue; }
      if (k.star) { const d = k.go(this.C.x, this.C.z, 8, 0.5); k.face = d < 0.6 ? cam : null; k.yawLock = d < 0.6 && this.angle ? this.angle : undefined; k.look = this.angle && Math.cos(this.angle) < 0.3 ? null : cam; k.mouthGoal = 0.35; }

    }
  }
  // Fit the kid in the gap the page leaves between the title and the name plate, whatever the screen shape.
  camera() {
    const a = $('gap').getBoundingClientRect(), f = 30, asp = RL.w / RL.h, tan = Math.min(Math.tan((37 * Math.PI) / 180), Math.tan((f * Math.PI) / 360) * Math.max(1, 1.35 / asp)), 
      tab = RL.editor?.tab,
      views = { face: [0.72, 1.58], eyes: [0.59, 1.56], hair: [0.99, 1.61], hat: [1.14, 1.65],
        top: [1.62, 1.04], legs: [1.36, 0.53], feet: [0.86, 0.26], back: [1.62, 1.03],
        who: [1.38, 1.23], full: [2.17, 0.98] },
      preset = this.view === 'face' ? (views[tab] || views.face) : this.view === 'full' && tab === 'who' ? views.who : views[this.view] || views.full,
      tall = clamp(preset[0] * 1.23 ** -this.zoomStep, 0.52, 2.85),
      mid = lerp(preset[1], 0.98, clamp((tall - preset[0]) / Math.max(0.1, 2.25 - preset[0]), 0, 1)),
      per = ((tall * this.me.o.size) / 1.14) / Math.max(80, a.height), D = (per * RL.h) / 2 / tan, y = (mid * this.me.o.size) / 1.14 + ((a.top + a.bottom) / 2 - RL.h / 2) * per, sway = RL.reduced ? 0 : Math.sin(this.t * 0.25) * 0.1 * tall, side = (RL.w / 2 - (a.left + a.right) / 2) * per;
    this.arenaCentre = (a.left + a.right) / (2 * RL.w); RL.cam.set(this.C.x + side + sway, y + 0.19 * tall, this.C.z + D, this.C.x + side, y, this.C.z, f, 6);
  }
}
// ---------- interface ----------
RL.ui = {
  init() {
    this.els = {}; ['hud', 'score', 'status', 'clock', 'call', 'tip', 'floats', 'card', 'title', 'btnA', 'btnB', 'btnC', 'stam', 'wipe', 'pause', 'full', 'step'].forEach((i) => (this.els[i] = $(i)));
    // Music and sound effects each have their own switch, by the score and in the pause menu. All of them stay in step.
    document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-snd]'); if (!b) return; if (b.dataset.snd === 'music') store.data.rallyMusic = store.data.rallyMusic === false; else store.data.effects = store.data.effects === false; store.save(); this.sounds(); RL.audio.wake(); RL.audio.blip(); if (b.closest('#tools')) b.blur(); }); this.sounds();
    this.els.pause.onclick = () => RL.pause(); this.els.full.onclick = () => { this.fullscreen(); this.els.full.blur(); };
    this.els.step.onclick = () => { this.els.step.blur(); if (RL.playing) RL.current.askLeave?.(); };
    if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) this.els.full.hidden = true;
    document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; this.els.full.classList.toggle('off', on); this.els.full.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); });
    if (RL.phone) Input.device = 'touch'; // phones and tablets start with the touch buttons
    this.drawHome(); this.drawPicks(); this.touch(); this.prompts();
  },
  fullscreen() { const d = document, e = d.documentElement; try { const r = d.fullscreenElement ? d.exitFullscreen() : (e.requestFullscreen || e.webkitRequestFullscreen).call(e, { navigationUI: 'hide' }); r?.catch?.(() => this.tip('Full screen is blocked here')); } catch { this.tip('Full screen is blocked here'); } },
  drawPicks() {
    const place = (id) => ['online', 'duo', 'versus', 'duel', 'cup'].indexOf(id); // the order of the buttons
    const small = (id, i) => (i.cup ? `<small>${RL.cup.note(false)}</small>` : i.net ? `<small id="netnote">${RL.net.note()}</small>` : i.duo ? `<small id="duonote">${RL.duo.note()}</small>` : i.two ? '<small>On this computer</small>' : '<small>1v1 against the computer</small>'), icon = { cup: '<path d="M7 3h10v6a5 5 0 01-10 0zM7 5H3c0 3 1.500 5 4.300 5M17 5h4c0 3-1.500 5-4.300 5M12 14v4M8 21h8M9.500 18h5"/>', duel: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>', duo: '<circle cx="8.500" cy="8" r="3.500"/><path d="M2 20c0-4 2.700-6.500 6.500-6.500S15 16 15 20M15.500 4.800a3.500 3.500 0 010 6.400M18 14.200c2.500.8 4 2.900 4 5.800"/>', versus: '<rect x="2.500" y="4" width="19" height="12.500" rx="2"/><path d="M8 21h8M12 16.500V21"/>', online: '<circle cx="12" cy="12" r="9.500"/><path d="M2.500 12h19M12 2.500c5.500 5.500 5.500 13.500 0 19M12 2.500c-5.500 5.500-5.500 13.500 0 19"/>' };
    $('picks').innerHTML = ORDER.filter((id) => !(RL.phone && id === 'versus')).sort((a, b) => place(a) - place(b)).map((id) => `<button data-g="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon[id] || ''}</svg><b>${RL.games[id].info.cup ? 'Solo Cup' : RL.games[id].info.play || RL.games[id].info.name}</b>${small(id, RL.games[id].info)}</button>`).join(''); $('picks').querySelectorAll('button').forEach((b) => { const i = RL.games[b.dataset.g].info; b.onclick = () => (i.cup ? RL.cup.open(false) : i.net ? RL.net.lobby() : i.duo ? RL.duo.open() : RL.free(b.dataset.g)); });
    $('cupbox').innerHTML = `<button data-g="cup">${RL.cup.logo()}<span><b class="cupWord">2v2 Tournament</b><small><em>Online</em>${RL.cup.note(true)}</small></span></button>`; $('cupbox').firstChild.onclick = () => RL.cup.open(true);
  },
  // The difficulty buttons, on the card you get after choosing a mode. Put levels() in the card, then call drawLevels(). id: show the stars won in this mode. then: called with every change.
  levels() { return '<div id="pickLevel"><b>Difficulty</b><div id="levels" role="group" aria-label="Difficulty"></div><p id="about" aria-live="polite"></p></div>'; },
  drawLevels(id, then) {
    const L = RL.levels, row = $('levels'); if (!row) return; row.innerHTML = L.names.map((n, i) => `<button data-l="${i}">${n}</button>`).join('');
    const paint = () => { [...row.children].forEach((b, i) => b.setAttribute('aria-pressed', i === L.at)); $('about').innerHTML = `<span>${L.about[L.at]}</span>${id ? stars(store.data[starKey(id)] || 0) : ''}`; };
    [...row.children].forEach((b, i) => (b.onclick = () => { L.at = i; store.data.level = i; store.save(); this.audioTap(); paint(); then?.(); })); paint();
  },
  stepLevel(d) { if ($('levels')) document.querySelector(`#levels [data-l="${clamp(RL.levels.at + d, 0, 6)}"]`).click(); },
  sounds() {
    const D = store.data; RL.audio.setMuted(D.effects === false); document.querySelectorAll('[data-snd]').forEach((b) => { const on = D[b.dataset.snd === 'music' ? 'rallyMusic' : 'effects'] !== false; b.setAttribute('aria-pressed', on); b.classList.toggle('off', !on); b.querySelector('b').textContent = on ? 'On' : 'Off'; });
  },
  audioTap() { RL.audio.wake(); RL.audio.blip(); },
  // The kid picker: arrows, a row of faces and your name. Everything saves as you go.
  drawHome() {
    if (RL.editor) return RL.editor.draw();
    photos.got ||= photos.take(); const f = $('name'), row = $('faces'); row.innerHTML = CAST.map((c) => `<button data-n="${c.name}" aria-label="${c.name}" title="${c.name}"><img alt="" src="${photos.got[c.name]}"></button>`).join('');
    row.querySelectorAll('button').forEach((b) => (b.onclick = () => this.choose(b.dataset.n))); $('prev').onclick = () => this.turn(-1); $('next').onclick = () => this.turn(1);
    f.value = Kid.you.name; f.oninput = () => this.keep(); f.onkeydown = (e) => { if (e.key === 'Enter' || e.key === 'Escape') f.blur(); }; this.mark();
  },
  keep() { Kid.you.name = $('name').value.trim().slice(0, 12); store.data.you = { ...Kid.you }; store.save(); RL.net?.say(); },
  mark() { const n = Kid.look().name; $('name').placeholder = 'Your name'; $('kid').textContent = n; $('faces').querySelectorAll('button').forEach((b) => { const on = b.dataset.n === n; b.setAttribute('aria-pressed', on); if (on) { const r = $('faces'); r.scrollTo({ left: b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2, behavior: RL.reduced ? 'auto' : 'smooth' }); } }); },
  turn(d) { if (RL.editor) return RL.current.spin?.(d); const i = CAST.indexOf(Kid.look()); this.choose(CAST[(i + d + CAST.length) % CAST.length].name, d); },
  choose(n, d) { const i = CAST.indexOf(Kid.look()), j = CAST.findIndex((c) => c.name === n); if (i === j) return; Kid.you.look = n; this.keep(); this.mark(); RL.audio.wake(); RL.audio.blip(); if (RL.current instanceof Hub) RL.current.swap(d || Math.sign(j - i)); },
  text(el, t) { if (el._t !== t) { el._t = t; el.textContent = t; } },
  hud(g) {
    if (g instanceof Hub) return; this.text(this.els.score, g.tally ? g.tally() : `${Math.round(g.score)}`); this.text(this.els.status, g.label());
    const c = this.els.clock; if (g.untimed) c.hidden = true; else { c.hidden = false; const s = Math.ceil(g.clock); this.text(c, `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`); c.classList.toggle('low', s <= 10); }
  },
  call(text, kind = 'good', sub = '') {
    const e = this.els.call; e.innerHTML = ''; const b = document.createElement('b'); b.textContent = text; e.append(b); if (sub) { const s = document.createElement('span'); s.textContent = sub; e.append(s); } e.className = kind; e.getAnimations().forEach((a) => a.cancel());
    e.animate(RL.reduced ? [{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }] : [{ opacity: 0, transform: 'scale(.5) rotate(-4deg)' }, { opacity: 1, transform: 'scale(1.1) rotate(-2deg)', offset: 0.1 }, { opacity: 1, transform: 'scale(1) rotate(-2deg)', offset: 0.17 }, { opacity: 1, transform: 'scale(1) rotate(-2deg)', offset: 0.82 }, { opacity: 0, transform: 'translateY(-18px) scale(.96) rotate(-2deg)' }], { duration: 1500, easing: 'ease-out', fill: 'both' });
  },
  // After every point: a banner in the winner's colour that slides in from their side, with their new score.
  pointTo({ text, why, sad, near, col, score }) {
    const e = this.els.call, add = (to, tag, cls, t) => { const q = document.createElement(tag); q.className = cls; q.textContent = t; to.append(q); return q; }; e.getAnimations({ subtree: true }).forEach((a) => a.cancel()); e.innerHTML = ''; e.className = `point${sad ? ' lost' : ''}`; e.style.setProperty('--who', col);
    const bar = add(e, 'div', 'who', ''), s = (add(bar, 'b', '', text), add(bar, 'em', '', '')), n = score.map((v, i) => { if (i) add(s, 'i', '', ':'); return add(s, 'u', '', v); })[near ? 0 : 1]; n.classList.add('up'); add(e, 'span', '', why);
    const time = { duration: 2000, easing: 'ease-out', fill: 'both' }, y = near ? 90 : -90; if (RL.reduced) return void e.animate([{ opacity: 1 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }], time);
    e.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none', offset: 0.13 }, { opacity: 1, transform: 'none', offset: 0.86 }, { opacity: 0, transform: `translateY(${y / 3}px)` }], time);
    bar.animate([{ clipPath: 'inset(-20px 50% -20px 50%)' }, { clipPath: 'inset(-20px -30px -20px -30px)' }], { duration: 380, delay: 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
    n.animate([{ transform: 'translateY(60%) scale(.4)', opacity: 0 }, { transform: 'scale(1.55)', opacity: 1, offset: 0.55 }, { transform: 'none' }], { duration: 520, delay: 360, easing: 'ease-out', fill: 'both' });
  },
  // The score in the corner jumps in the colour of whoever just scored.
  scored(col) { if (!RL.reduced) this.els.score.animate([{ transform: 'none' }, { transform: 'scale(1.35)', color: col, offset: 0.25 }, { transform: 'none' }], { duration: 650, easing: 'ease-out' }); },
  tip(text) { const e = this.els.tip; e.textContent = text; e.getAnimations().forEach((a) => a.cancel()); e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none', offset: 0.08 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }], { duration: 2600, fill: 'both' }); },
  screen(p, up = 0) { const v = this._v || (this._v = new THREE.Vector3()); v.set(p.x, (p.y || 0) + up, p.z).project(RL.camera); return { x: (v.x * 0.5 + 0.5) * RL.w, y: (-v.y * 0.5 + 0.5) * RL.h, on: v.z < 1 }; },
  float(text, p, cls = '') { const s = this.screen(p, 1.7), e = document.createElement('div'); e.textContent = text; e.className = cls; e.style.left = `${clamp(s.x, 60, RL.w - 60)}px`; e.style.top = `${clamp(s.y, 90, RL.h - 60)}px`; this.els.floats.append(e); e.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-14px) scale(1.12)', offset: 0.15 }, { opacity: 1, transform: 'translate(-50%,-30px) scale(1)', offset: 0.65 }, { opacity: 0, transform: 'translate(-50%,-58px) scale(1)' }], { duration: 1100, easing: 'ease-out' }).onfinish = () => e.remove(); },
  button(k, text) { const e = this.els[`btn${k.toUpperCase()}`]; if (e._t === text && e._d === Input.device) return; e._t = text; e._d = Input.device; e.querySelector('span').textContent = text; e.classList.toggle('none', !text); this.key1(e.firstElementChild, k, text); },
  key1(el, k, text) { const { g, cls } = glyph(k, text); el.textContent = g; el.className = cls; },
  // Redraw every button hint for whatever is in your hands right now.
  prompts() { const d = Input.device; document.body.classList.toggle('pad', d === 'pad'); document.body.classList.toggle('touch', d === 'touch'); Input.touch = d === 'touch'; ['a', 'b', 'c'].forEach((k) => { const e = this.els[`btn${k.toUpperCase()}`]; e._d = null; this.button(k, e._t || ''); }); this.key1(this.els.step.firstElementChild, 'step'); const c = $('keys'); if (c && this.how) c.innerHTML = this.how(); },
  // Menus with a controller: move between buttons, A presses, B goes back, LB and RB change the level.
  padMenu(x, y, hit) {
    if (this.wiping) return; const card = !this.els.card.hidden, now = performance.now(), dir = Math.hypot(x, y) > 0.5 ? (Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, -Math.sign(y)]) : null, seen = (b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden';
    const all = [...document.querySelectorAll(card ? '#card button:not(:disabled)' : '#title button, #opts input[type=range], #tools button')].filter(seen), on = all.includes(document.activeElement) ? document.activeElement : null;
    if (hit(0)) { if (!on) return card ? this.confirm() : $('picks').firstElementChild.focus(); const box = on.closest('[id]:not(button)'), same = JSON.stringify(on.dataset); on.click(); if (!on.isConnected && box?.isConnected && this.els.card.hidden) [...box.querySelectorAll('button')].find((b) => JSON.stringify(b.dataset) === same)?.focus(); return; }
    if (card) { if (hit(1)) { const b = this.els.card.querySelectorAll('.row button'); (RL.paused ? b[0] : b[b.length - 1]).click(); return; } if (hit(9) && RL.paused) return this.confirm(); if (hit(4, 5)) return this.stepLevel(Input.held[5] ? 1 : -1); }
    if (dir?.[0] && on?.type === 'range') { if (now < (this.navAt || 0)) return; this.navAt = now + 110; dir[0] > 0 ? on.stepUp() : on.stepDown(); on.dispatchEvent(new Event('input')); return; }
    if (!dir) { this.navAt = 0; return; } if (now < (this.navAt || 0)) return; this.navAt = now + (this.navAt ? 130 : 360);
    if (!on) return (card ? all[0] : $('picks').firstElementChild)?.focus();
    const r = on.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = null, bs = 1e9;
    for (const b of all) { if (b === on) continue; const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, along = dx * dir[0] + dy * dir[1]; if (along < 6) continue; const off = dir[0] ? Math.max(0, q.top - r.bottom, r.top - q.bottom) + Math.abs(dy) * 0.3 : Math.max(0, q.left - r.right, r.left - q.right) + Math.abs(dx) * 0.3, s = along + off * 3; if (s < bs) { bs = s; best = b; } }
    if (best) { best.focus(); RL.audio.blip(); }
  },
  // The timing meter in handball, up beside your head. It keeps the same spot next to you as you move and never swaps sides.
  // The colours are painted half a line wider than the timing in levels.js, so a shot counts only when the whole white line is inside. Any part of it over the edge is a miss.
  // Green is a good Hit. The gold block inside it, with green showing all round, is the only part that makes a Slog.
  // m: { e: seconds early (minus) or late (plus), win: the green and gold as [early, late] seconds, idle, at: where the player is, home: the middle of their square, col, slog, tone: 'crisp' | 'full' once you've swung }.
  meters: [],
  meter(m, n = 0) {
    let M = this.meters[n]; if (!m) { if (M && M.cls !== 'meter off') M.el.className = M.cls = 'meter off'; return; }
    if (!M) {
      const path = (c) => `<path class="${c}" d="${c === 'rim' ? 'M22.9 190.8L24 188Q58 106 24 24L22.9 21.2' : 'M24 188Q58 106 24 24'}" pathLength="100"/>`, tag = (c, t) => `<g class="tag ${c}"><path/><text>${t}</text></g>`;
      const el = document.createElement('div'); el.className = 'meter'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = `<svg viewBox="0 0 104 200"><g class="tube">${['rim', 'bed', 'zone hit', 'edge', 'zone slog'].map(path).join('')}${path('tail').repeat(TAIL)}<path class="mark"/></g>${tag('hit', 'HIT')}${tag('slog', 'SLOG')}</svg>`; this.els.hud.append(el); const track = el.querySelector('.bed');
      M = this.meters[n] = { el, track, len: track.getTotalLength(), tube: el.querySelector('.tube'), mark: el.querySelector('.mark'), tail: [...el.querySelectorAll('.tail')], edge: el.querySelector('.edge'), zone: { hit: el.querySelector('.zone.hit'), slog: el.querySelector('.zone.slog') }, tag: { hit: el.querySelector('.tag.hit'), slog: el.querySelector('.tag.slog') } }; M.tail.forEach((e, i) => { const k = 1 - i / TAIL; e.style.strokeWidth = 5 + 19 * k; e.style.opacity = 0.42 * k ** 1.7; });
    }
    const { el, track, mark, tail, zone, len } = M; if (m.at) this.pin(M, m.at, m.home); const pad = (METER.line / 2 / len) * METER.span;
    if (M.win !== m.win) { // paint the zones for this ball, and hang each name beside its own colour
      M.win = m.win; const u = 100 / METER.span, dash = (e, a, b) => (e.style.strokeDasharray = `0 ${(METER.from - a) * u} ${(a + b) * u} 300`); for (const k in zone) dash(zone[k], m.win[k][0] + pad, m.win[k][1] + pad); dash(M.edge, m.win.slog[0] + pad + 0.7 / u, m.win.slog[1] + pad + 0.7 / u);
      const at = (e) => track.getPointAtLength(clamp((METER.from + e) / METER.span) * len), s = at((m.win.slog[1] - m.win.slog[0]) / 2), g = at(-(m.win.hit[0] + m.win.slog[0]) / 2), off = M.left ? 56 : 0, y = Math.max(g.y, s.y + 19), side = M.left ? -1 : 1; M.tube.setAttribute('transform', `translate(${off} 0)`);
      [['slog', s, s.y], ['hit', g, y]].forEach(([k, q, ty]) => { const [line, text] = M.tag[k].children, x = q.x + off + side * 19; line.setAttribute('d', `M${x} ${q.y}L${x + side * 6} ${ty}`); text.setAttribute('x', x + side * 8); text.setAttribute('y', ty + 5); text.setAttribute('text-anchor', M.left ? 'end' : 'start'); });
    }
    const cls = `meter ${m.idle ? 'idle' : ''} ${m.tone ? (m.slog ? 'did-slog' : 'did-hit') : ''} ${m.tone || ''}`; if (M.cls !== cls) el.className = M.cls = cls; if (M.col !== m.col && m.col) { M.col = m.col; el.style.setProperty('--acc', m.col); }
    const f = clamp((m.e + METER.from) / METER.span), d = track.getPointAtLength(f * len); tail.forEach((e, i) => { const b = f * 100 - i * 1.6, a = Math.max(0, b - 1.65); e.style.strokeDasharray = b > 0 ? `0 ${a} ${b - a} 300` : '0 300'; }); const a = track.getPointAtLength(Math.max(0, f * len - 1)), b = track.getPointAtLength(Math.min(len, f * len + 1)), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (-(b.y - a.y) / l) * 18, ny = ((b.x - a.x) / l) * 18; mark.setAttribute('d', `M${(d.x - nx).toFixed(2)} ${(d.y - ny).toFixed(2)}L${(d.x + nx).toFixed(2)} ${(d.y + ny).toFixed(2)}`); // square to the track, so its edges line up with the colours' // a comet: a bright head with a tail that narrows and fades
  },
  // Size depends only on the screen, never on the level or where the camera has got to. Near the right edge of a narrow screen it slides up over your head instead of jumping to the other side.
  pin(M, k, home) {
    const spot = (q) => { const h = this.screen({ x: q.x, y: 0, z: q.z }, 1.5), f = this.screen({ x: q.x, y: 0, z: q.z }); return { x: h.x, y: h.y, tall: Math.abs(f.y - h.y) }; }, base = spot(home).tall, head = spot(k), h = clamp(Math.min(RL.h, RL.w / 1.35) * (RL.current.duo ? 0.237 : 0.28), 190, 310), w = h * 0.52, fresh = !M.cls || M.cls === 'meter off';
    if (M.h !== h) { M.h = h; M.el.style.height = `${h}px`; }
    const want = head.x + base * 0.42 + 10, x = clamp(want, 6, RL.w - w - 6), over = clamp((want - x) / (base * 0.42 + 10)), y = clamp(head.y + base * 0.4 * (1 - over) - over * 14 - h, 74, RL.h - h - 80), dt = Input.frameDt || 0.016;
    if (fresh) { M.x = x; M.y = y; } else { M.x = damp(M.x, x, 70, dt); M.y = damp(M.y, y, 70, dt); }
    M.el.style.transform = `translate(${M.x.toFixed(1)}px,${M.y.toFixed(1)}px)`;
  },
  recharge(on) { this.els.btnA.classList.toggle('wait', !!on); },
  button3(text) { this.els.step.hidden = !text; if (text) this.els.step.lastElementChild.textContent = text; },
  stamina(v, puffed) { const s = this.els.stam; s.hidden = v > 0.995; s.firstElementChild.style.transform = `scaleX(${v.toFixed(3)})`; s.classList.toggle('puffed', !!puffed); },
  key(e) { if (RL.mode === 'title' && this.els.card.hidden && !this.wiping && /^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(e.code)) this.turn(/Left|A$/.test(e.code) ? -1 : 1); if (e.code === 'Backspace' && RL.playing) { e.preventDefault(); RL.current.askLeave?.(); } if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey) this.fullscreen(); if (e.code === 'Escape' || e.code === 'KeyP') { if (RL.playing) RL.pause(); else if (RL.paused) this.confirm(); } },
  confirm() { if (!this.els.card.hidden) this.els.card.querySelector('.row button')?.click(); else if (RL.mode === 'title') (document.activeElement?.closest('#foot button') || $('picks').firstChild).click(); },
  show(html, actions) { const c = this.els.card; c.innerHTML = `<div class="sheet">${html}<div class="row">${actions.map((a, i) => `<button class="${i ? '' : 'main'}">${a[0]}</button>`).join('')}</div></div>`; c.hidden = false; const b = c.querySelectorAll('.row button'); actions.forEach((a, i) => (b[i].onclick = () => { RL.audio.wake(); RL.audio.blip(); a[1](); })); b[0].focus({ preventScroll: true }); if (!RL.reduced) c.firstChild.animate([{ transform: 'translateY(40px) scale(.94)', opacity: 0 }, { transform: 'translateY(-5px) scale(1.01)', opacity: 1, offset: 0.65 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); },
  // Two players: each person presses hit on whatever they're holding, and that becomes theirs.
  held(dev) {
    const k = (t, c = '') => `<kbd class="${c}">${t}</kbd>`; if (dev === 'left') return `<b>Left of the keyboard</b><p>${k('WASD')} move, ${k('Space')} hit, ${k('G')} slog</p>`; if (dev === 'right') return `<b>Right of the keyboard</b><p>${k('Arrows')} move, ${k('/')} hit, ${k(',')} slog</p>`;
    if (dev) return `<b>Controller</b><p>${k('Left stick')} move, ${k('A', 'xA')} hit, ${k('Y', 'xY')} slog</p>`; return '<b>Press hit to join</b><p>A on a controller, Space for the left of the keyboard, or / for the right.</p>';
  },
  join() {
    const S = RL.seats, g = RL.current; S.forEach((s) => { if (/^pad/.test(s.dev) && !Input.pads.some((p) => `pad${p.index}` === s.dev)) s.dev = ''; });
    this.show(`<h2>2 players</h2><p class="aka">Same computer, first to 11</p>${this.levels()}<div id="slots"></div>`, [['Play', () => { if (S.every((s) => s.dev)) RL.start(); }], ['Change controls', () => { S.forEach((s) => (s.dev = '')); fill(); }], ['New look for player 2', () => { RL.friend = null; RL.enter('versus'); }], ['Back', () => RL.toTitle()]]);
    this.drawLevels(); const play = this.els.card.querySelector('.main'), fill = () => { const ready = S.every((s) => s.dev); $('slots').innerHTML = S.map((s, i) => `<div style="--acc:${(i ? g.foe : g.me).glow}" class="${s.dev ? 'in' : ''}"><i></i>${this.held(s.dev)}</div>`).join(''); [g.me, g.foe].forEach((k, i) => { $('slots').children[i].firstChild.textContent = k.name; }); play.disabled = !ready; if (ready) play.focus({ preventScroll: true }); };
    fill(); Input.was = {}; Input.joining = (id) => { if (this.wiping) return; if (id === 'back') return RL.toTitle(); const mine = S.find((s) => s.dev === id), free = S.find((s) => !s.dev); if (mine) { if (!free && /^pad/.test(id)) play.click(); return; } if (free) { free.dev = id; RL.audio.wake(); RL.audio.blip(); fill(); } };
  },
  hide() { Input.joining = null; this.els.card.hidden = true; this.els.card.innerHTML = ''; document.activeElement?.blur?.(); },
  // Cover the screen, swap what's behind, uncover.
  wipe(swap) {
    const w = this.els.wipe; if (!this.leaving) { this.leaving = true; this.guard ||= addEventListener('click', (e) => { if (this.leaving) { e.preventDefault(); e.stopImmediatePropagation(); } }, true) || true; } // the old screen's buttons stop working the moment you have chosen where to go
    if (this.wiping) { this.queued = swap; return; } this.wiping = true; const d = RL.reduced ? 1 : 300; w.style.visibility = 'visible';
    w.animate([{ transform: 'translateX(-104%)' }, { transform: 'translateX(0)' }], { duration: d, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' });
    setTimeout(() => { this.leaving = !!this.queued; swap(); requestAnimationFrame(() => { w.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(104%)' }], { duration: d, delay: 60, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }); setTimeout(() => { w.style.visibility = 'hidden'; this.wiping = false; const q = this.queued; if (q) { this.queued = null; this.wipe(q); } }, d + 80); }); }, d + 20);
  },
  touch() {
    const zone = $('stick'), nub = $('nub'); let id = null, ox = 0, oy = 0; const R = 52;
    // A press anywhere on or near a button goes to the closest one, so a thumb that lands a bit off still counts and can't set off both.
    const acts = $('acts'), keys = [['a', this.els.btnA], ['b', this.els.btnB], ['c', this.els.btnC]], on = new Map(), NEAR = 30;
    const press = (e) => { if (on.has(e.pointerId)) return; let best = null, bd = NEAR; for (const [k, el] of keys) { if (el.classList.contains('none')) continue; const r = el.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - r.width / 2; if (d < bd) { bd = d; best = [k, el]; } } if (!best) return; e.preventDefault(); const [k, el] = best; on.set(e.pointerId, best); Input.tap[k] = true; Input.press(k); el.classList.add('down'); try { acts.setPointerCapture(e.pointerId); } catch {} };
    const lift = (e) => { const q = on.get(e.pointerId); if (!q) return; on.delete(e.pointerId); if ([...on.values()].some((o) => o[0] === q[0])) return; Input.tap[q[0]] = false; q[1].classList.remove('down'); };
    acts.addEventListener('pointerdown', press); ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, lift, true));
    $('pad').addEventListener('touchstart', (e) => e.cancelable && e.preventDefault(), { passive: false }); // stops an iPhone treating quick taps and long presses as zooming or selecting
    // The first touch after a controller or keyboard brings the touch buttons back, and counts as a press too.
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') Input.use('keys'); else { const back = Input.device !== 'touch'; Input.use('touch'); if (back && RL.playing && !e.target.closest?.('button')) press(e); } RL.audio.wake(); }, true); addEventListener('pointerup', () => RL.audio.wake(), true); // iPhones only let sound start when a finger lifts
    zone.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; id = e.pointerId; ox = e.clientX; oy = e.clientY; zone.setPointerCapture(id); nub.style.opacity = 1; nub.style.left = `${ox}px`; nub.style.top = `${oy}px`; nub.firstElementChild.style.transform = 'none'; e.preventDefault(); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > R) { ox += dx * (1 - R / d); oy += dy * (1 - R / d); dx *= R / d; dy *= R / d; nub.style.left = `${ox}px`; nub.style.top = `${oy}px`; } nub.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / R); Input.stick = m < 0.16 ? { x: 0, y: 0 } : { x: dx / R, y: -dy / R }; });
    const up = (e) => { if (e.pointerId !== id) return; id = null; Input.stick = { x: 0, y: 0 }; nub.style.opacity = 0; }; zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
    // An iPhone slides the page up for its keyboard and can leave it there, so taps land beside the buttons. Put it back.
    if (RL.phone) addEventListener('focusout', () => setTimeout(() => { if (!(document.activeElement instanceof HTMLInputElement)) scrollTo(0, 0); }, 60));
  },
};

// ---------- flow ----------
Object.assign(RL, {
  mode: 'title', playing: false, paused: false, timeScale: 1, slowS: 1, slowT: 0, stopT: 0,
  // Clothes, prints and hair that nobody on screen has on any more are cleared off the graphics card, or changing outfits slowly fills it up.
  tidy() {
    const M = this.renderer.info.memory, K = this.kept; if (K && M.textures < K.t + (this.phone ? 16 : 48) && M.geometries < K.g + (this.phone ? 30 : 250)) return; const used = new Set(), see = (v) => v?.isTexture && used.add(v);
    for (const s of [this.scene, this.editor?.sc]) s?.traverse((o) => { if (o.geometry) used.add(o.geometry); for (const m of [].concat(o.material || [])) { Object.values(m).forEach(see); for (const u of [m.uniforms, m.userData.u]) if (u) Object.values(u).forEach((q) => see(q?.value)); } });
    const gone = new Set(); for (const [k, t] of Outfit.maps) if (!used.has(t)) { gone.add(t); Outfit.maps.delete(k); t.dispose(); t.image.width = t.image.height = 0; }
    for (const k in Paint.mats) if (gone.has(Paint.mats[k].map)) delete Paint.mats[k]; const bits = (q) => [q.geo, q.fur, q.hang, q.tash, q.tail?.geo, ...(q.plaits || []).map((p) => p.geo)].filter((g) => g?.isBufferGeometry);
    for (const B of [Hair.built, Beard.built]) for (const k in B) if (!bits(B[k]).some((g) => used.has(g))) { bits(B[k]).forEach((g) => g.dispose()); delete B[k]; } // hairstyles and beards are the heaviest shapes of all
    for (const k in Shape.geos) { const g = Shape.geos[k]; if (g?.isBufferGeometry && !used.has(g)) { g.dispose(); if (this.phone) delete Shape.geos[k]; } }
    this.kept = { t: M.textures, g: M.geometries };
  },
  slow(s, t) { if (!RL.reduced) { this.slowS = s; this.slowT = t; } }, hitstop(t) { if (!RL.reduced) this.stopT = Math.max(this.stopT, t); },
  load(make) { Kid.deck = []; this.ui.button3(''); this.ui.button('c', ''); this.ui.recharge(false); this.current?.dispose(); for (let i = 0; i < 4; i++) this.ui.meter(null, i); this.ui.els.stam.hidden = true; this.slowT = 0; this.stopT = 0; this.timeScale = 1; this.acc = 0; Input.clear(); this.current = make(); this.tidy(); this.current.render(1, 0.016); this.cam.snap(); this.ui.hud(this.current); },
  toTitle() { this.ui.wipe(() => { this.ui.hide(); if (RL.net) RL.net.onchange = null; this.mode = 'title'; this.playing = false; this.paused = false; document.body.dataset.view = 'title'; this.load(() => new Hub()); RL.duo?.leave(); this.ui.drawPicks(); RL.net?.say(); }); },
  free(id) { this.audio.wake(); this.audio.blip(); this.ui.wipe(() => this.enter(id)); },
  enter(id) { this.id = id; const G = this.games[id], i = G.info; this.mode = 'game'; document.body.dataset.view = 'play'; this.playing = false; this.paused = false; this.load(() => new G()); this.ui.button('a', i.a); this.ui.button('b', i.b); this.ui.button('c', i.c || ''); this.ui.how = () => (Input.touch ? 'Drag on the left to move. Buttons are on the right.' : `${kbd('move')} ${Input.device === 'pad' ? '' : 'or arrows '}to move, ${kbd('a')} ${i.a.toLowerCase()}, ${i.b ? `${kbd('b', i.b)} ${i.b.toLowerCase()}, ` : ''}${i.c ? `${kbd('c')} ${i.c.toLowerCase()}, ` : ''}${kbd('step')} ${(i.off || 'Step off').toLowerCase()}`);
    RL.net?.say(); if (i.net || i.cup) return this.start(); if (i.join) return i.join(); if (i.two) return this.ui.join();
    const fresh = !RL.stats?.all.won && !RL.stats?.all.lost; // the rules are open until you've finished a match
    this.ui.show(`<h2>${i.title || i.name}</h2><p class="aka">${i.aka}</p>${this.ui.levels()}<button id="howto" aria-expanded="${fresh}" aria-controls="howbox">How to play</button><div id="howbox"${fresh ? '' : ' hidden'}><ol>${i.how.map((h) => `<li>${h}</li>`).join('')}</ol><p>${i.rule}</p><p class="keys" id="keys">${this.ui.how()}</p></div>`, [['Play', () => this.start()], ['Back', () => this.toTitle()]]);
    this.ui.drawLevels(id); $('howto').onclick = () => { const on = $('howbox').hidden; $('howbox').hidden = !on; $('howto').setAttribute('aria-expanded', on); this.ui.audioTap(); }; },
  start() { if (!RL.ORDER) this.audio.bell(1.7); this.ui.hide(); Input.clear(); this.playing = true; this.ui.button3(this.games[this.id].info.off || 'Step off'); const g = this.current; (g.duo ? g.sq : g.two ? [g.me, g.foe] : [g.me]).forEach((k) => this.ui.float(k.name, k.view, 'gold')); },
  pause() { if (!this.playing) return; this.playing = false; this.paused = true; const a = [['Keep playing', () => { this.ui.hide(); this.paused = false; this.playing = true; Input.clear(); this.current.onPause?.(); }]]; const cup = this.current.cup; if (this.mode === 'game' && !this.current.net && !cup) a.push(['Start again', () => this.ui.wipe(() => { this.ui.hide(); this.enter(this.id); })]); a.push(cup ? ['Forfeit the match', () => this.current.forfeit()] : [this.current.net ? 'Leave the match' : ELSE, () => this.toTitle()]); this.ui.show(`<h2>Paused</h2>${cup ? '<p>If you forfeit, you’re out of the tournament.</p>' : ''}<div class="snd"><button data-snd="music">${ICON.music}<span>Music</span><b></b></button><button data-snd="effects">${ICON.effects}<span>Sound effects</span><b></b></button></div>`, a); this.ui.sounds(); this.current.onPause?.(); },
  finish(r) {
    this.playing = false; this.ui.button3(''); const two = this.current.two; if (!two) store.data[starKey(this.id)] = Math.max(store.data[starKey(this.id)] || 0, r.stars); store.save(); const jingle = () => (r.stars ? this.audio.big() : this.audio.sad()); if (two) this.audio.big(); else if (RL.ORDER) jingle(); else { this.audio.bell(2.3); setTimeout(jingle, 2500); }
    const head = [this.current.steppedOff ? 'Fair enough' : 'Rough one', 'Not bad', 'Good on ya', 'Legend'][r.stars], html = two ? `<h2 id="won"></h2><p class="big">${r.notes.join(' ')}</p><p id="netline" aria-live="polite"></p>` : `<h2>${head}</h2><p class="lvl">${RL.levels.name}</p>${stars(r.stars)}<p class="big">${r.score} ${r.score === 1 ? r.unit.replace(/s$/, '') : r.unit}</p><p>${r.notes.join(' ')}</p>`;
    let ask; const net = this.current.net, again = net ? [this.current.duo ? 'Play again' : 'Rematch', () => ask?.()] : ['Play again', () => this.ui.wipe(() => { this.ui.hide(); this.enter(this.id); this.ui.confirm(); })], home = [ELSE, () => this.toTitle()]; const level = two ? [] : [['Change difficulty', () => this.free(this.id)]]; const actions = this.current.steppedOff && !net ? [home, again, ...level] : [again, ...level, home]; const share = this.shareText(two, r); if (share) actions.push(['Share result', () => this.shareResult(share)]); this.ui.show(html, actions); if (two) $('won').textContent = this.current.head; if (net) ask = this.current.duo ? RL.duo.again() : RL.net.again();
  },
  // "Share result": one line of result plus the game link — copied to the clipboard, or the share sheet on touch.
  // Only reads the finished match; it does not touch the hit meter, timing, difficulty or hitboxes.
  shareText(two, r) {
    const g = this.current, p = g?.pts; if (!p) return '';
    const won = p[1] > p[0], kind = Kid.look()?.kind, who = kind && kind !== 'human' ? ` as the ${kind[0].toUpperCase()}${kind.slice(1)}` : '', rally = g.stats?.rally > 1 ? ` · longest rally ${g.stats.rally}` : '';
    const line = two ? `HANDBALL CHAMPIONS 26 — ${g.head || r?.notes?.[0] || 'Good game'}` : `HANDBALL CHAMPIONS 26 — ${g.steppedOff ? 'played' : won ? 'beat' : 'lost to'} ${RL.levels.name} ${p[1]}–${p[0]}${who}${rally}`;
    return `${line}\nPlay it: ${RL.link?.here ? location.origin + location.pathname : 'https://tobybeed.github.io/handball-champions/'}`;
  },
  async shareResult(text) {
    if (navigator.share && Input.device === 'touch') { try { await navigator.share({ title: 'HANDBALL CHAMPIONS 26', text }); return; } catch (e) { if (e.name === 'AbortError') return; /* closed without sharing */ } }
    const say = (t) => { const b = [...document.querySelectorAll('#card .row button')].find((b) => /^(Share result|Copied|Can’t copy)$/.test(b.textContent)); if (b) b.textContent = t; }; // on the button itself: tips are behind the card
    try { await navigator.clipboard.writeText(text); say('Copied'); } catch { say('Can’t copy'); }
  },

  // Fixed 120 Hz simulation with interpolated drawing: motion is identical on a 60, 120 or 144 Hz screen.
  tick(dt) {
    const H = 1 / 120; Input.frameDt = dt; Input.poll(); this.time = (this.time || 0) + dt; const g = this.current; let sim = 0;
    if (this.playing || this.mode === 'title') {
      if (this.stopT > 0) this.stopT -= dt; else { Input.now += dt; this.slowT -= dt; this.timeScale = damp(this.timeScale, this.slowT > 0 ? this.slowS : 1, this.slowT > 0 ? 30 : 9, dt); sim = dt * this.timeScale; }
      this.acc = (this.acc || 0) + sim; while (this.acc >= H) { this.acc -= H; this.current.step(H); if (!this.playing && this.mode !== 'title') { this.acc = 0; break; } }
    }
    if (this.current === g) { g.render(clamp((this.acc || 0) / H), sim); this.ui.hud(g); }
    this.audio.music(this.mode === 'title'); this.audio.rally(this.mode === 'game' && this.playing && !this.paused); if (!this.playing) this.editor?.work?.(); this.audio.ambience?.(this.mode === 'game' && this.playing); this.fx.update(sim); this.world.update(this.paused ? 0 : dt * Math.min(1, this.timeScale + 0.2), this.time, this.current.kids); this.cam.update(dt, this.time); (this.post || this.renderer).render(this.scene, this.camera);
  },
  // If this machine can't keep up, trade sharpness for smoothness. If that turns out not to help, the machine is holding every game back (an iPhone in Low Power Mode shows 30 pictures a second), so the sharpness comes back.
  pace(raw, now) {
    const P = (this.paced ||= { t: 0, n: 0 }), sharp = (q) => { this.quality = q; this.renderer.setPixelRatio(q); this.size(); };
    if (now - (this.busyAt ?? -1e9) < 1500 || document.hidden) { P.t = P.n = 0; return; } // drawing clothes is slow for a moment, that's no reason to turn the graphics down
    if (raw >= 0.25) return; P.t += raw; if (++P.n < 90) return; const each = P.t / P.n; P.t = P.n = 0; if (each <= 1 / (this.phone ? 55 : 48) || (P.held && each < P.held * 1.2)) return;
    P.was ||= { each, q: this.quality };
    if (this.quality > (this.phone ? 1.05 : 0.8)) sharp(this.quality > 1 ? Math.max(1, this.quality * 0.8) : 0.75);
    else if (!P.held && each > P.was.each * 0.92) { P.held = P.was.each; sharp(P.was.q); }
    else if (this.world.sun.shadow.mapSize.x > 1024) { this.world.sun.shadow.mapSize.set(1024, 1024); this.world.sun.shadow.map?.dispose(); this.world.sun.shadow.map = null; } else RL.lite = true;
  },
  size() { this.w = innerWidth; this.h = innerHeight; this.renderer.setSize(this.w, this.h, false); this.camera.aspect = this.w / this.h; this.camera.fov = 0; },
  boot() {
    store.load(); const y = store.data.you; if (y && typeof y.name === 'string') Kid.you = { name: y.name.slice(0, 12), look: y.look, ...(typeof MAIN !== 'undefined' ? { main: { ...RL.EDIT.clean(y.main?.kind ? y.main : { glow: y.main?.glow }), name: 'You' } } : {}) }; if (RL.ORDER && !(store.data.v >= 2)) { const m = Kid.you.main; if (m?.cut === 'messy') m.cut = 'buzz'; if (m?.mouth === 'smile') m.mouth = 'calm'; store.data.v = 2; if (m) { store.data.you = { ...Kid.you }; store.save(); } } if (store.data.level >= 0 && store.data.level <= 6) RL.levels.at = store.data.level | 0; for (const id of ORDER) if (store.data[id] >= 0) { store.data[`${id}@3`] ??= store.data[id]; delete store.data[id]; } if (RL.ORDER) [['easy', 1], ['medium', 3], ['hard', 5]].forEach(([o, l]) => { if (store.data[o] >= 0) { store.data[`duel@${l}`] ??= store.data[o]; delete store.data[o]; } }); const cv = $('view'); this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !this.phone, // RL.post smooths the picture anyway
      powerPreference: 'high-performance' }); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Modest supersampling on standard desktop displays, within a pixel budget.
    const nativeScale = Math.min(devicePixelRatio || 1, this.phone ? Math.sqrt(1450000 / Math.max(1, innerWidth * innerHeight)) : 2);
    const extraScale = matchMedia('(pointer: fine)').matches && this.renderer.capabilities.isWebGL2
      ? Math.min(1.5, Math.sqrt(4600000 / Math.max(1, innerWidth * innerHeight))) : 1;
    this.quality = Math.max(nativeScale, extraScale); this.renderer.setPixelRatio(this.quality);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(42, 1, 0.3, 220); this.cam.init(this.camera); this.size(); addEventListener('resize', () => this.size());
    this.post?.init(this.renderer); this.world.init(this.scene); this.fx.init(this.scene); this.ui.init(); document.body.dataset.view = 'title'; this.load(() => new Hub()); $('loading').remove(); this.audio.wake(); RL.net?.connect(); RL.link?.boot();
    let last = performance.now(); const loop = (now) => { const raw = (now - last) / 1000; last = now; requestAnimationFrame(loop); this.tick(clamp(raw, 0, 0.06)); this.pace(raw, now);
    }; requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { if (document.hidden && RL.playing) RL.pause(); });
  },
});
{
  const go = () => { try { RL.boot(); } catch (e) { console.error(e); const l = $('loading'); if (l) l.textContent = 'This game needs WebGL, which this browser has turned off.'; } };
  if (!window.THREE) $('loading').textContent = 'Couldn’t load the 3D library. Check your connection and reload.';
  else Promise.race([document.fonts.load(`800 40px "${RL.FONT || 'Lilita One'}"`), new Promise((r) => setTimeout(r, 1500))]).then(go, go);
}
