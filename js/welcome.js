// First-run welcome: a one-screen "the whole game in three lines" card for brand-new players.
// Shown once on the title screen until dismissed (store.data.welcomeSeen) or until a match has been finished.
// "Play now" drops straight into Training at Beginner with a random player; "Customise first" just closes the card.
// Self-contained: delete this file and its script tag to remove the feature. Nothing here touches the hit meter, timing, difficulty or hitboxes.
{
  const fresh = () => !store.data.welcomeSeen && !(RL.stats?.all.won || RL.stats?.all.lost);
  const seen = () => { store.data.welcomeSeen = true; store.save(); };
  const show = () => {
    if (!fresh() || RL.mode !== 'title' || !RL.ui?.els.card?.hidden) return;
    const keys = Input.touch
      ? 'Drag on the left to move. Hit and Slog are on the right.'
      : `${kbd('move')} ${Input.device === 'pad' ? '' : 'or arrows '}to move, ${kbd('a')} hit, ${kbd('c')} slog, ${kbd('step')} step off`;
    RL.ui.show(
      `<h2>Welcome to Handball 26</h2><p class="aka">The whole game in three lines:</p><ol>` +
        `<li>First to 11, win by two. The ball has to bounce in your square first, then in theirs.</li>` +
        `<li>Press Hit to serve. When it comes back, get behind it and press Hit as the meter crosses the green — outside the green is a miss.</li>` +
        `<li>Hold a direction to aim. Slog (Enter) fires a rocket, but only when the meter stops in the small gold block.</li>` +
        `</ol><p>Win a point and you serve. Miss it, let it bounce twice or hit it out — they get the point.</p><p class="keys">${keys}</p>`,
      [
        ['Play now', () => {
          seen(); RL.ui.hide();
          RL.levels.at = 0; store.data.level = 0; store.save();          // Beginner
          try { if (RL.EDIT?.random && RL.editor?.set) RL.editor.set(RL.EDIT.random()); } catch { /* keep the current player */ }
          RL.enter('duel'); RL.ui.confirm();                               // Training, straight into the first match
        }],
        ['Customise first', () => { seen(); RL.ui.hide(); }],
      ]
    );
  };
  const boot = RL.boot;
  RL.boot = function () { const r = boot.call(this); setTimeout(show, 80); return r; };
}
