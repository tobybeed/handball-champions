// Online play for HANDBALL CHAMPIONS 26, between two people who both have the page open. Loaded only by the 1v1 page.
//
// How it stays fair and smooth: whoever the ball is coming to runs that ball for real on their own screen, so your meter and your
// timing never wait for the internet. Whether you hit it, missed it or were hit out is decided on your screen and sent across.
// The delay is hidden in the ball you have just hit: it flies away a touch slower, by exactly as long as the reply takes to come back.
//
// Everything travels as "presence" (what each person is showing right now). The last few things that happened are always included, numbered,
// so a dropped message fixes itself with the next one. What comes from the other person is checked before it is used.
RL.net = {
  room: null, state: 'idle', app: {}, last: '', seen: {}, match: null, rtt: 0.16, n: 0,
  now: () => performance.now(),
  // Join everyone who has this page open on claude.ai. Anywhere else, link.js makes the connection with a code instead.
  async connect() {
    if (this.state !== 'idle' || RL.link.here) return;
    this.state = 'joining'; this.changed();
    let room; try { room = await window.claude.use('room'); } catch {}
    if (!room) { this.state = 'none'; return this.changed(); } this.use(room);
  },
  use(room) { const lost = () => { this.state = 'none'; this.changed(); }; this.room = room; this.state = 'on'; room.onPeers(() => this.room === room && this.heard(), lost); room.onConnection(() => this.changed(), lost); this.say({ inv: null }); this.heard(); },
  unuse() { this.room = null; this.state = 'idle'; this.app = {}; this.last = ''; this.changed(); },
  me() { return this.room?.peers().find((p) => p.sameTab); },
  others() { return this.room ? this.room.peers().filter((p) => !p.sameTab && p.kind === 'viewer' && p.presence.hb === 1) : []; },
  peer(id) { return this.others().find((p) => p.peer === id); },
  name(p) { return this.clean(p?.presence.nm) || 'Your friend'; },
  clean(s) { return typeof s === 'string' ? s.replace(/[^\p{L}\p{N} '._-]/gu, '').trim().slice(0, 12) : ''; },
  // Only looks the editor could have made get through.
  look(o) { return { ...RL.EDIT.clean(o), name: 'Them' }; },
  say(more = {}) {
    if (this.state !== 'on') return; Object.assign(this.app, more); const lk = RL.EDIT.pack(Kid.look()); this.room.presence({ hb: 1, nm: this.clean(Kid.you.name), lk, busy: RL.mode === 'game' ? (RL.current?.over ? 0 : RL.current?.net ? 2 : 1) : 0, ...this.app }).catch(() => {});
  },
  asks() { return this.others().filter((p) => { const i = p.presence.inv; return i && typeof i === 'object' && i.to === this.me()?.peer && typeof i.id === 'string' && i.id.length < 60 && i.id !== this.last; }); },
  heard() {
    if (this.match) RL.current.heard?.(); else for (const p of this.asks()) { const i = p.presence.inv; if (this.seen[p.peer] !== i.id) { this.seen[p.peer] = i.id; RL.ui.tip(`${this.name(p)} wants to play you online`); RL.audio.point(); } }
    this.pair(); if (!this.match) RL.duo.heard(); this.changed();
  },
  // Why online isn't available right now, if it isn't.
  trouble() { const L = RL.link; return L.here && !L.on ? L.busy || L.error || 'Not connected' : this.state === 'none' ? 'Couldn’t connect. You both need to be signed in to Claude, and your friend needs to be invited by email from this page’s Share menu.' : this.state !== 'on' || !this.room.connected() ? 'Connecting…' : ''; },
  // Asking someone who has already asked you is the same as saying yes.
  invite(id) { const p = this.peer(id); if (!p) return; RL.link.follow = false; const theirs = this.asks().find((q) => q.peer === id)?.presence.inv; this.say({ inv: theirs ? { to: id, id: theirs.id, lvl: theirs.lvl } : { to: id, id: `${this.me().peer}-${++this.n}`, lvl: RL.levels.at } }); this.pair(); this.changed(); },
  cancel() { if (this.app.inv && this.app.inv.id !== this.last) this.say({ inv: null }); },
  // Both of you have asked each other: that's a match. If you asked at the same moment, both screens pick the same one of the two.
  pair() {
    const mine = this.app.inv; if (!mine || mine.id === this.last || RL.playing) return; const p = this.asks().find((q) => q.peer === mine.to); if (!p) return;
    const theirs = p.presence.inv, use = mine.id <= theirs.id ? mine : theirs, me = this.me().peer; this.last = use.id;
    this.match = { id: use.id, peer: p.peer, first: use.id.startsWith(me), lvl: Number.isInteger(use.lvl) && use.lvl >= 0 && use.lvl <= 6 ? use.lvl : 3, name: this.name(p), look: this.look(p.presence.lk) };
    RL.audio.wake(); RL.audio.big(); RL.ui.wipe(() => { RL.ui.hide(); RL.enter('online'); });
  },
  changed() { const e = $('netnote'); if (e) e.textContent = this.note(); this.onchange?.(); },
  note() { const a = this.state === 'on' ? this.asks()[0] : null, n = this.others().length; return a ? `${this.name(a)} wants to play!` : n ? `${n} here now` : 'Against a friend'; },
  // The screen where you find each other.
  lobby() {
    RL.audio.wake(); RL.audio.blip(); this.connect(); if (RL.link.gate(() => this.lobby())) return; let sig = '';
    RL.ui.show(`<h2>Play online</h2><p class="aka">First to 11</p>${RL.link.bar()}${RL.ui.levels()}<p id="netline" aria-live="polite"></p><div id="slots"></div>`, [['Back', () => { RL.ui.hide(); this.changed(); }]]);
    RL.ui.drawLevels(); const line = $('netline'), box = $('slots'), draw = () => {
      if (!line.isConnected) { this.onchange = null; this.cancel(); return; }
      if (RL.link.follow && RL.duo.tables().length) { RL.link.follow = false; return RL.duo.lobby(); }
      const on = this.state === 'on', list = on ? this.others() : [], me = this.me()?.peer, mine = this.app.inv?.id !== this.last ? this.app.inv?.to : null, asking = this.asks();
      const text = this.trouble() ? this.trouble() : list.length ? `You’re online as ${this.clean(Kid.you.name) || 'Your friend'}. Your invites use the difficulty above.` : RL.link.on ? 'Send your friend the link or the code. They’ll show up here.' : 'You’re online. Get your friend to open this page and they’ll show up here.';
      const now = JSON.stringify([text, me, mine, list.map((p) => [p.peer, this.name(p), p.presence.busy, asking.includes(p), p.presence.lk?.glow])]); if (now === sig) return; sig = now; line.textContent = text;
      const had = box.contains(document.activeElement); box.replaceChildren(...list.map((p) => {
        const d = document.createElement('div'), i = document.createElement('i'), s = document.createElement('p'), b = document.createElement('button'), ask = asking.includes(p), wait = mine === p.peer, busy = p.presence.busy;
        d.className = 'peer in'; d.style.setProperty('--acc', this.look(p.presence.lk).glow); i.textContent = this.name(p) + (p.isMe ? ' (your other window)' : ''); s.textContent = ask ? `Wants to play on ${RL.levels.names[p.presence.inv.lvl] || 'Professional'}` : wait ? 'Waiting for them to say yes' : busy === 2 ? 'In an online match' : busy ? 'Playing the computer' : 'Ready to play';
        b.textContent = ask ? 'Play' : wait ? 'Invited' : 'Invite'; b.disabled = (wait && !ask) || (busy === 2 && !ask); b.onclick = () => { RL.audio.wake(); RL.audio.blip(); this.invite(p.peer); }; d.append(i, s, b); return d;
      })); if (had || document.activeElement === document.body) (box.querySelector('button:not(:disabled)') || RL.ui.els.card.querySelector('.main')).focus({ preventScroll: true });
    }; this.onchange = draw; draw();
  },
  // After a match: ask for another, or say yes to theirs.
  again() {
    const m = this.match, line = $('netline'), b = RL.ui.els.card.querySelector('.main'); this.match = null; this.say(); if (!line) return;
    const draw = () => { if (!line.isConnected) { this.onchange = null; if (!this.match) this.cancel(); return; } const p = this.peer(m.peer), ask = p && this.asks().includes(p), wait = this.app.inv?.to === m.peer && this.app.inv.id !== this.last; line.textContent = !p ? `${m.name} has left` : ask ? `${m.name} wants a rematch!` : wait ? `Waiting for ${m.name} to say yes` : ''; b.disabled = !p || (wait && !ask); };
    this.onchange = draw; draw(); return () => { this.invite(m.peer); };
  },
};

RL.games.online = class extends RL.games.versus {
  static info = { name: 'Play online', play: 'Online', net: true, two: true, aka: 'First to 11', a: 'Hit', b: '', c: 'Slog', off: 'Step off', length: 'First to 11', how: [] };
  net = true;
  lineUp() {
    const N = RL.net, m = N.match; this.net = true; this.m = m; this.keep = RL.levels.at; RL.levels.at = m.lvl; super.lineUp(); Input.seats = null; this.srv = m.first ? 1 : 0;
    this.me.name = N.clean(Kid.you.name) || 'You'; this.foe.name = m.name; this.foe.accel = 70; const idle = { x: 0, z: 0, m: 0 };
    this.seats = [this.seat(this.me, Input), { ...this.seat(this.foe, { world: () => idle, consume: () => false, clear() {} }), far: true }];
    this.log = []; this.sent = 0; this.got = 0; this.inbox = []; this.sentAt = {}; this.saidAt = -1e9; this.lostT = this.lateT = 0; this.spot = null; N.rtt = Math.min(N.rtt, 0.3); N.say();
  }
  // Their own look, unless it's too close to yours to tell apart: then only the colour changes, and only on your screen.
  rival() { const l = RL.net.match.look, me = Kid.look().glow; if (this.apart(me, l.glow) >= 0.14) return { ...l, glow2: this.kin(l.glow, l.glow2), pop: true, name: 'Them' }; const c = ['#ff2b2b', '#ff7a00', '#ffe000', '#2dff3a', '#00e5ff', '#2f6bff', '#a04dff', '#ff2fa0'].sort((a, b) => this.apart(me, b) - this.apart(me, a))[0]; return { ...l, glow: c, glow2: this.kin(c, '#ffffff'), pop: true, name: 'Them' }; }
  label() { return `You v ${this.foe.name}${this.pinged ? `, ${Math.round(RL.net.rtt * 1000)} ms` : ''}`; }
  side(i) { return i ? 'you' : this.foe.name; }
  outText(k, mine) { return mine ? `Point to ${this.foe.name}` : 'Your point'; }
  serveTip(k) { return k === this.me ? 'Your serve! Press Hit, then return in the green' : `${this.foe.name} to serve`; }
  wonText(i) { return (this.head = i ? 'You win!' : `${this.foe.name} wins!`); }

  // ---- sending ----
  // Positions go across measured from the middle of the court. Their court is ours turned right round, so left and right, near and far swap.
  tell(kind, d) { this.log.push({ n: ++this.sent, k: kind, el: this.heardAt ? Math.round(RL.net.now() - this.heardAt) : 0, d }); this.log = this.log.slice(-5); this.sentAt[this.sent] = RL.net.now(); this.speak(); }
  speak() { const r = (v) => Math.round(v * 100) / 100, m = this.me; this.saidAt = RL.net.now(); if (RL.net.state === 'on') RL.net.room.presence({ g: { i: this.m.id, p: [r(m.pos.x - this.C.x), r(m.pos.z - this.C.z), r(m.vel.x), r(m.vel.z)], pz: RL.paused ? 1 : 0, ev: this.log } }).catch(() => {}); }
  onPause() { this.speak(); }
  // ---- hearing ----
  heard() {
    const p = RL.net.peer(this.m.peer), g = p?.presence.g; if (!g || typeof g !== 'object' || g.i !== this.m.id) return; this.here = true; const num = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v) && Math.abs(v) < 200);
    if (num(g.p, 4)) this.spot = { x: this.C.x - clamp(g.p[0], -9, 9), z: this.C.z - clamp(g.p[1], -9, 9), vx: -g.p[2], vz: -g.p[3] };
    if (this.away !== !!g.pz) { this.away = !!g.pz; if (this.away && !this.over) RL.ui.tip(`${this.foe.name} has paused`); }
    for (const e of Array.isArray(g.ev) ? g.ev : []) {
      if (!e || !Number.isInteger(e.n) || e.n <= this.got) continue; this.got = e.n; this.heardAt = RL.net.now();
      if (e.k === 'hit' ? num(e.d, 17) : e.k === 'out' ? Array.isArray(e.d) && num(e.d.slice(0, 5), 5) : e.k === 'bye') this.inbox.push(e);
      // How long the round trip took: from sending my last hit to this answer, less the time it spent being played over there.
      if (e.k !== 'bye' && e.el > 0 && this.sentAt[this.sent]) { const t = (this.heardAt - this.sentAt[this.sent] - e.el) / 1000; if (t > 0 && t < 3) { RL.net.rtt = this.pinged ? lerp(RL.net.rtt, t, 0.4) : t; this.pinged = true; } }
    }
  }
  take() {
    while (this.inbox.length && !this.over && this.phase !== 'leave') {
      const e = this.inbox[0]; if (e.k !== 'bye' && (this.phase === 'dead' || this.phase === 'wait')) return; this.inbox.shift(); const d = e.d, C = this.C;
      if (e.k === 'bye') return this.gone(`${this.foe.name} stepped off`);
      if (e.k === 'out') { const why = ['Full!', 'Out!', 'Bounced twice!', 'Missed it!', 'Roller!', 'Too far!'][d[1]] || 'Out!'; this.pts = [clamp(d[4] | 0, 0, 15), clamp(d[3] | 0, 0, 15)]; this.ruled = true; this.out(d[0] ? 0 : 1, why, this.b.pos.x, this.b.pos.z); this.ruled = false; continue; }
      const b = this.b, f = this.foe, [x, y, z, vx, vy, vz, pace, kind, tone, lx, lz, ux, uz, tHit, rise, , rally] = d, name = kind === 2 ? 'slog' : 'normal', at = { x: C.x - x, y: clamp(y, 0.12, 3), z: C.z - z };
      f.end('carry'); f.end('ready'); const from = b.view.clone(); b.holder = null; b.place(at.x, at.y, at.z); b.off = from.sub(b.pos); this.answering = true; this.hit(f, 0, C.x - lx, C.z - lz, name); this.answering = false; this.rally = rally;
      b.vel.set(-vx, vy, -vz); b.pace = clamp(pace, 0.4, 4); this.land = { x: C.x - lx, z: C.z - lz, ux: -ux, uz: -uz, tHit: clamp(tHit, 0.1, 5), rise: clamp(rise, 0.02, 2), at: this.t, sx: C.x - lx - ux * d[15], sz: C.z - lz - uz * d[15] }; this.recv = this.rankAt(this.land.x, this.land.z, 0.05);
      if (tone === 2) RL.ui.float('Mistimed', at); else if (name === 'slog') { RL.ui.float('Slog!', at, 'gold'); }
    }
  }
  hit(k, r, x, z, kind = 'normal') { super.hit(k, r, x, z, kind); if (!this.answering) this.fresh = kind; }
  full(c) { super.full(c); if (!this.answering) this.bad = true; }
  // My shot is on its way: tell them exactly how it left, then ease it off here by the length of the round trip.
  post() {
    const b = this.b, l = this.land, C = this.C, r = (v) => Math.round(v * 1000) / 1000; this.tell('hit', [b.pos.x - C.x, b.pos.y, b.pos.z - C.z, b.vel.x, b.vel.y, b.vel.z, b.pace, this.fresh === 'slog' ? 2 : 0, this.bad ? 2 : 1, l.x - C.x, l.z - C.z, l.ux, l.uz, l.tHit, l.rise, Math.hypot(l.sx - l.x, l.sz - l.z), this.rally].map(r));
    this.fresh = null; this.bad = false; const f = Math.max(0.5, l.tHit / (l.tHit + Math.min(0.5, RL.net.rtt))); b.pace *= f; l.tHit /= f; l.rise /= f;
  }
  // Only the person the ball is coming to can call it, so both screens always agree.
  out(r, why, x, z) {
    if (!this.ruled) { if (this.hitter === 1) return; const sw = this.seats[0].swung; if (r === 1 && sw?.tone === 'crisp' && !sw.gone) why = 'Too far!'; this.tell('out', [r, Math.max(0, ['Full!', 'Out!', 'Bounced twice!', 'Missed it!', 'Roller!', 'Too far!'].indexOf(why)), 0, this.pts[0], this.pts[1]]); }
    super.out(r, why, x, z);
  }
  drawMeter(q, i) { if (!q.far) super.drawMeter(q, i); }
  play(q) { if (!q.far) return super.play(q); const f = q.k, b = this.b; this.run(q); if (this.phase === 'play' && this.recv === 0 && this.hitter === 1) { f.act('ready'); if (Math.hypot(b.pos.x - f.pos.x, b.pos.z - f.pos.z) < 1.5) f.reach(b.pos.x, b.pos.y, b.pos.z); } else f.end('ready'); }
  run(q) { if (!q.far) return super.run(q); const f = q.k, s = this.spot; f.face = this.b.pos; if (!s) return f.stop(); let x = s.vx + (s.x + s.vx * 0.05 - f.pos.x) * 9, z = s.vz + (s.z + s.vz * 0.05 - f.pos.z) * 9; const v = Math.hypot(x, z); if (v > 11) { x *= 11 / v; z *= 11 / v; } f.want.x = v < 0.15 ? 0 : x; f.want.z = v < 0.15 ? 0 : z; }
  update(dt) { this.take(); if (this.over) return; if (this.phase === 'serve' && this.srv === 0) this.serveT = 0; super.update(dt); if (this.fresh) this.post(); }
  draw() {
    super.draw(); const N = RL.net, now = N.now(), dt = Math.min(0.1, (now - (this.drawnAt || now)) / 1000); this.drawnAt = now; if (now - this.saidAt > 50 && !this.over) this.speak(); if (this.over || this.phase === 'leave' || this.ended) return;
    const linked = N.state === 'on' && N.room.connected(), p = linked && N.peer(this.m.peer), joined = p && (!this.here || p.presence.g?.i === this.m.id); this.lostT = joined ? 0 : this.lostT + dt; this.lateT = this.here ? 0 : this.lateT + dt;
    if (this.lostT > 2 && !this.warned) { this.warned = true; RL.ui.tip(linked ? `Waiting for ${this.foe.name}` : 'Reconnecting'); } if (!this.lostT) this.warned = false;
    if (N.state !== 'on' || this.lostT > (linked ? 6 : 15) || this.lateT > 15) this.gone(linked ? `${this.foe.name} left` : 'Connection lost');
  }
  // Says goodbye too, so a friend who comes back later doesn't sit in a match that is already finished.
  gone(head) { if (this.ended || this.over) return; this.tell('bye'); this.ended = true; this.head = head; this.phase = 'dead'; this.timers = []; this.notes = [`It was ${this.pts[1]} to ${this.pts[0]}.`]; this.kids.forEach((k) => k.stop()); if (RL.paused) { RL.ui.hide(); RL.paused = false; RL.playing = true; } RL.ui.call(head, 'good'); this.after(1.4, () => this.finish(0)); }
  stepOff() { this.tell('bye'); this.ended = true; super.stepOff(); }
  dispose() { if (!this.over && !this.ended) this.tell('bye'); if (RL.net.match === this.m) RL.net.match = null; RL.levels.at = this.keep; super.dispose(); }
};
RL.ORDER.push('online');
