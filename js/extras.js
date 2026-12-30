// Match music that builds with the rally, and My players (saved looks). Nothing here touches timing, difficulty, the hit meter or hitboxes.
// Each block stands alone: delete one and the rest still work. Load after main.js.

// Match music that builds. Muffled and low between points, it opens up as a rally gets longer, then settles when the point ends.
{
  const A = RL.audio, rally = A.rally;
  A.heat = 0;
  A.rally = function (on) {
    const was = this.track; rally.call(this, on); const t = this.track;
    if (t && t !== was) { const c = this.ctx; t.tone = c.createBiquadFilter(); t.tone.type = 'lowpass'; t.tone.Q.value = 0.4; t.tone.frequency.value = 900; t.lift = c.createGain(); t.lift.gain.value = 0.8; t.gain.disconnect(); t.gain.connect(t.tone).connect(t.lift).connect(this.out); t.heat = -1; }
    if (t && Math.abs(t.heat - this.heat) > 0.01) { const now = this.ctx.currentTime, slow = this.heat < t.heat ? 0.5 : 0.3; t.heat = this.heat; t.tone.frequency.setTargetAtTime(900 * 16 ** this.heat, now, slow); t.lift.gain.setTargetAtTime(0.8 + 0.25 * this.heat, now, slow); }
  };
}

// Keeps the music in step with the rally.
{ const P = Object.getPrototypeOf(RL.games.duel.prototype), draw = P.draw; P.draw = function () { draw.call(this); RL.audio.heat = this.phase === 'dead' || this.phase === 'wait' ? 0 : clamp((this.rally - 2) / 12); }; }

// Saved looks: keep up to six players and swap between them, in the Who tab.
{
  const E = RL.EDIT, ed = RL.editor, fill = ed.fill, MAX = 6, old = () => { try { return JSON.parse(localStorage.getItem('handball-1v1-claude-test')).looks || []; } catch { return []; } }, all = () => (store.data.looks ||= old()); // old: players saved in the test copy
  let bin = false;
  const key = (l) => JSON.stringify({ ...E.clean(l), glow2: 0 }), same = (l) => key(l) === key(Kid.look()); // glow2 is worked out from glow, so it is not part of the match
  ed.fill = function (keep) {
    fill.call(this, keep); if (this.tab !== 'who') { bin = false; return; } const L = all(), shot = E.tabs.who.groups.find((g) => !g.k)?.pic || 'head', row = document.createElement('div'); if (!L.length) bin = false;
    row.className = 'grp pics'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'My players');
    row.innerHTML = `<span>My players</span>${L.map((l, i) => `<button class="pic" data-my="${i}" aria-label="${bin ? 'Remove' : 'Use'} player ${i + 1}" aria-pressed="${!bin && same(l)}"><i></i><small>${bin ? 'Remove' : `Player ${i + 1}`}</small></button>`).join('')}<div class="mine">${L.length < MAX && !bin ? '<button data-my="add">Save this player</button>' : ''}${L.length ? `<button data-my="bin">${bin ? 'Done' : 'Remove one'}</button>` : ''}</div>`;
    const first = $('opts').querySelector('[aria-label="Play as"]'); first ? first.after(row) : $('opts').append(row);
    row.querySelectorAll('button').forEach((b) => {
      const q = b.dataset.my, look = L[q]; if (look) this.picture(b.firstElementChild, E.clean(look), shot);
      b.onclick = () => {
        RL.audio.wake(); if (look && !bin) { Kid.look().kind = look.kind || 'human'; this.set(E.clean(look)); return; }
        RL.audio.blip(); if (q === 'add') { if (L.some(same)) RL.ui.tip('You’ve already saved this player'); else L.push(E.pack(E.clean(Kid.look()))); } else if (q === 'bin') bin = !bin; else L.splice(q, 1); store.save(); this.fill(true);
        ($('opts').querySelector(`[data-my="${q}"]`) || $('opts').querySelector('[data-my]'))?.focus({ preventScroll: true });
      };
    });
  };
}
if (RL.mode === 'title') RL.editor.fill(true);
