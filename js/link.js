// Online play without signing in, for the copy of the game on its own website. One person starts a game and gets a short code,
// and up to three friends type it in or open the link. On the claude.ai page this stays out of the way and Claude makes the connection.
//
// The screens talk straight to each other. The one that started the game passes everything on to the rest, so everyone hears everyone.
// A free public service (PeerJS) only introduces them. What it gives net.js looks just like Claude's room, so the games can't tell the difference.
{
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PRE = 'hbc26-', MAX = 4, now = () => performance.now(), wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
const load = (src) => new Promise((yes, no) => { const s = document.createElement('script'); s.src = src; s.crossOrigin = 'anonymous'; s.integrity = 'sha512-iFU+yF1keEaLDC9HEwPfLMSRaS0unBHE14GEgx6pQKJXjp5v0tvX8xpfp2lgJ62XEjbYp/M5C3CAmej/PWXMyA=='; s.onload = yes; s.onerror = () => { s.remove(); no(Error('net')); }; document.head.append(s); });
const fail = (why) => Object.assign(Error(why), { why });

// Everyone in one game. `post` sends a message to whoever this screen is joined to.
class Room {
  constructor(id, post) { this.id = id; this.post = post; this.n = 0; this.mine = {}; this.st = { [id]: this.card(id, {}) }; this.last = {}; this.at = {}; this.fns = []; this.cons = []; this.up = true; this.timer = setInterval(() => this.beat(), 33); }
  card(id, presence) { const me = id === this.id; return { peer: id, sameTab: me, isMe: me, kind: 'viewer', presence }; }
  peers() { return Object.values(this.st); }
  connected() { return this.up; }
  onPeers(f) { this.fns.push(f); } onConnection(f) { this.cons.push(f); }
  tell() { this.fns.forEach((f) => f()); }
  link(up) { if (this.up !== up) { this.up = up; this.cons.forEach((f) => f(up)); } }
  presence(p) { const m = { ...this.mine }; for (const k in p) if (p[k] === null) delete m[k]; else m[k] = p[k]; this.mine = JSON.parse(JSON.stringify(m)); this.st[this.id] = this.card(this.id, this.mine); this.dirty = true; return Promise.resolve(); }
  mail() { return { p: this.id, n: ++this.n, s: this.mine }; }
  // At most thirty times a second, and once a second when nothing changes, so a lost message always mends itself.
  // If this screen was asleep itself, that time doesn't count against the others.
  beat() { const t = now(), nap = t - (this.woke || t); this.woke = t; if (nap > 2000) for (const id in this.at) this.at[id] = Math.min(t, this.at[id] + nap); if (this.dirty || t - (this.sent || 0) > 1000) { this.dirty = false; this.sent = t; this.post(this.mail()); } for (const id in this.at) if (t - this.at[id] > 6000) { this.drop(id); this.late?.(id); } }
  hear(m) { if (!m || typeof m !== 'object' || typeof m.p !== 'string' || m.p.length > 50 || m.p === this.id || !Number.isInteger(m.n) || m.n <= (this.last[m.p] || 0) || !m.s || typeof m.s !== 'object' || (!this.st[m.p] && this.peers().length >= MAX) || JSON.stringify(m.s).length > 5000) return false; this.last[m.p] = m.n; this.at[m.p] = now(); this.st[m.p] = this.card(m.p, m.s); this.tell(); return true; }
  drop(id) { delete this.at[id]; if (id !== this.id && this.st[id]) { delete this.st[id]; this.tell(); } }
  close() { clearInterval(this.timer); }
}

RL.link = {
  code: '', on: false, busy: '', error: '', follow: false,
  // Only where Claude isn't making the connection.
  get here() { return !window.claude?.use; },
  tidy(s) { s = String(s); return (s.includes('#') ? s.slice(s.lastIndexOf('#') + 1) : s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); },
  url() { return `${location.origin}${location.pathname}#${this.code}`; },
  // Get known to the service that introduces people.
  async peer(id) {
    if (!window.Peer) { try { await load(LIBS[0]); } catch { try { await load(LIBS[1]); } catch { throw fail('Couldn’t connect. Check your internet and try again.'); } } }
    return new Promise((yes, no) => { let met = false; const p = id ? new Peer(id) : new Peer(), late = setTimeout(() => { p.destroy(); no(fail('Couldn’t connect. Check your internet and try again.')); }, 12000); p.on('open', () => { met = true; clearTimeout(late); yes(p); }); p.on('disconnected', () => met && setTimeout(() => this.wake(p), 2500)); p.on('error', (e) => { if (met) return; clearTimeout(late); p.destroy(); no(Object.assign(fail('Couldn’t connect. Check your internet and try again.'), { taken: e.type === 'unavailable-id' })); }); });
  },
  // Lost touch with that service: get known again. Says whether it worked, after five seconds at most. Games already going don't need it.
  wake(p) { if (p.disconnected && !p.destroyed) p.reconnect(); },
  async known(p) { this.wake(p); for (let i = 0; i < 50 && !p.open && !p.destroyed; i++) await wait(0.1); return p.open && !p.destroyed; },
  send(c, m) { try { if (c?.open && (c.dataChannel?.bufferedAmount || 0) < 20000) c.send(m); } catch {} },
  async host() {
    const run = this.begin('Starting your game…'); if (!run) return false; let p = null;
    try { for (let i = 0; !p; i++) { this.code = Array.from(crypto.getRandomValues(new Uint32Array(5)), (v) => ABC[v % ABC.length]).join(''); try { p = await this.peer(PRE + this.code); } catch (e) { if (!e.taken || i > 3) throw e; } } } catch (e) { return this.stop(run, e.why); }
    if (this.run !== run) { p.destroy(); return false; }
    const conns = (this.conns = new Map()), all = (m, not) => conns.forEach((c, id) => id !== not && this.send(c, m)), room = (this.room = new Room(p.id, all)); this.p = p; room.late = (id) => { const c = conns.get(id); if (c) { conns.delete(id); c.close(); all({ gone: id }); } };
    p.on('connection', (c) => c.on('open', () => {
      if (!conns.has(c.peer) && conns.size >= MAX - 1) { this.send(c, { full: 1 }); setTimeout(() => c.close(), 800); return; }
      const old = conns.get(c.peer); conns.set(c.peer, c); room.at[c.peer] = now(); if (old && old !== c) old.close(); this.send(c, { hi: 1, all: room.peers().map((q) => (q.sameTab ? room.mail() : { p: q.peer, n: room.last[q.peer], s: q.presence })) });
      // Whoever sends it is who it's from, whatever it says inside.
      c.on('data', (m) => { if (conns.get(c.peer) !== c || !m || typeof m !== 'object') return; const from = { p: c.peer, n: m.n, s: m.s }; if (room.hear(from)) all(from, c.peer); });
      c.on('close', () => { if (conns.get(c.peer) !== c) return; conns.delete(c.peer); room.drop(c.peer); all({ gone: c.peer }); });
    }));
    return this.ready(run, room);
  },
  async join(text) {
    const code = this.tidy(text); if (code.length !== 5) { this.error = 'Codes are 5 letters and numbers.'; RL.net.changed(); return false; }
    const run = this.begin('Joining…'); if (!run) return false; this.code = code; let p, room, conn, shut = false; try { p = await this.peer(); } catch (e) { return this.stop(run, e.why); } if (this.run !== run) { p.destroy(); return false; } this.p = p;
    p.on('error', (e) => { if (e.type === 'peer-unavailable') conn?.nope?.(); });
    // One go at reaching the person who started it.
    const dial = () => new Promise((yes) => {
      const c = (conn = p.connect(PRE + code, { reliable: false, serialization: 'json' })); if (!c) return yes('lost'); const late = setTimeout(() => yes('lost'), 12000), end = (r) => { clearTimeout(late); yes(r); }; c.nope = () => end('none');
      c.on('data', (m) => {
        if (c !== conn || !m || typeof m !== 'object') return; this.heardAt = now(); if (m.full) return end('full');
        if (m.hi) { room ||= this.room = new Room(p.id, (q) => this.send(conn, q)); (Array.isArray(m.all) ? m.all.slice(0, MAX) : []).forEach((q) => room.hear(q)); room.link(true); room.dirty = true; return end('ok'); }
        if (typeof m.gone === 'string') room?.drop(m.gone); else room?.hear(m);
      }); c.on('close', () => { if (c === conn) { shut = true; end('lost'); } }); c.on('error', () => end('lost'));
    });
    // They may be in another app sending the code, so keep looking for half a minute.
    let r; for (const from = now(); ; ) { r = (await this.known(p)) ? await dial() : 'lost'; if (this.run !== run) return false; if (r === 'ok' || r === 'full' || now() - from > 30000) break; if (r === 'none') { this.busy = 'No game with that code yet. Still looking…'; RL.net.changed(); } conn?.close(); await wait(1.5); if (this.run !== run) return false; }
    if (r !== 'ok') return this.stop(run, r === 'full' ? 'That game is full.' : r === 'none' ? 'No game with that code. Check it, and make sure your friend still has the game open.' : 'Couldn’t reach your friend. Try with both of you on the same Wi-Fi.');
    // If the connection drops, keep trying to get back in for a while.
    shut = false; this.heardAt = now(); (async () => { let since = 0; while (this.run === run) { await wait(0.5); if (this.run !== run) return; if (!shut && now() - this.heardAt < 5000) { since = 0; continue; } since ||= now(); room.link(false); if (now() - since > 45000) return this.stop(run, 'The connection to that game has closed.'); conn?.close(); const back = await this.known(p); if (this.run !== run) return; const r = back ? await dial() : 'lost'; shut = r !== 'ok'; if (shut) await wait(1.5); } })();
    return this.ready(run, room);
  },
  begin(busy) { if (this.busy || this.on) return null; this.busy = busy; this.error = ''; this.run = {}; RL.net.changed(); return this.run; },
  ready(run, room) { this.busy = ''; this.on = true; RL.net.use(room); return true; },
  stop(run, why = '') { if (this.run === run) this.quit(why); return false; },
  quit(why = '') { this.run = null; this.busy = ''; this.on = false; this.follow = false; this.code = ''; this.error = why; this.room?.close(); this.room = null; this.p?.destroy(); this.p = null; if (location.hash) history.replaceState(null, '', location.pathname + location.search); if (RL.duo) RL.duo.tb = RL.duo.at = null; RL.net.unuse(); },

  // The screen before you're joined to anyone. Says true if it had to be shown.
  gate(then) {
    if (!this.here || this.on) return false; RL.net.onchange = null; let went = false; const go = async (what) => { RL.net.onchange = draw; if (await what && $('codein')) { went = true; this.land(then); } };
    RL.ui.show('<h2>Play online</h2><p>Start a game and send your friend the code. If they sent you one, type it here.</p><div id="codein"><input aria-label="Your friend’s code" placeholder="Code" autocomplete="off" autocapitalize="characters" spellcheck="false"><button>Join</button></div><p id="netline" aria-live="polite"></p>', [['Start a game', () => go(this.host())], ['Back', () => { RL.net.onchange = null; if (this.busy) this.quit(); this.error = ''; if (RL.mode === 'title') { RL.ui.hide(); RL.ui.drawPicks(); } else RL.toTitle(); }]]);
    const box = $('codein'), inp = box.firstChild, btn = box.lastChild, main = RL.ui.els.card.querySelector('.main'), draw = () => { if (!box.isConnected) { if (!went && RL.net.onchange === draw) RL.net.onchange = null; return; } main.disabled = !!this.busy; btn.disabled = !!this.busy || this.tidy(inp.value).length < 5; $('netline').textContent = this.busy || this.error; };
    inp.oninput = () => { if (this.busy && this.tidy(inp.value) !== this.code) this.quit(); inp.value = this.tidy(inp.value); this.error = ''; draw(); }; inp.onkeydown = (e) => { if (e.key === 'Enter' && !btn.disabled) btn.click(); }; btn.onclick = () => { RL.audio.wake(); RL.audio.blip(); inp.blur(); go(this.join(inp.value)); }; RL.net.onchange = draw; draw(); return true;
  },
  // Straight to your friend's 2v2 or tournament if they've started one.
  land(then) { RL.duo.tables().length ? RL.duo.lobby() : then(); },
  // Your code, on every online screen.
  bar() { return this.here && this.on ? `<div id="codebar"><span>Code <b>${this.code}</b></span><button data-link="send">Send link</button><button data-link="quit">Leave game</button></div>` : ''; },
  async share() { const url = this.url(); if (navigator.share && Input.device === 'touch') { try { await navigator.share({ title: 'HANDBALL CHAMPIONS 26', url }); } catch {} return; } try { await navigator.clipboard.writeText(url); RL.ui.tip('Link copied. Send it to your friend.'); } catch { RL.ui.tip(`Tell your friend the code: ${this.code}`); } },
  // Somebody opened a link with a code in it.
  async boot() { const code = this.here && !this.on && !this.busy && RL.mode === 'title' ? this.tidy(location.hash) : ''; if (code.length !== 5) return; RL.ui.hide(); this.gate(() => RL.net.lobby()); $('codein').firstChild.value = code; if (await this.join(code) && $('codein')) { this.follow = true; this.land(() => RL.net.lobby()); } },
};
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-link]'); if (!b) return; RL.audio.wake(); RL.audio.blip(); if (b.dataset.link === 'send') return RL.link.share(); RL.net.onchange = null; RL.duo.leave(); RL.link.quit(); if (RL.mode === 'title') { RL.ui.hide(); RL.ui.drawPicks(); } else RL.toTitle(); });
addEventListener('hashchange', () => RL.link.boot()); addEventListener('pagehide', () => RL.link.p?.destroy());
// Brought back by the browser's Back button: the connection closed when the page went away.
addEventListener('pageshow', (e) => { const L = RL.link; if (e.persisted && (L.on || L.busy)) L.quit('You left that game when the page closed. Start or join again.'); });
}
