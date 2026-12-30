// Only on the website, and only on phones and tablets: makes the game installable, so it opens full screen from its own icon.
if (RL.phone) {
  const inApp = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches, apple = 'standalone' in navigator;
  const m = document.createElement('link'); m.rel = 'manifest'; m.href = 'app.webmanifest'; document.head.append(m);
  navigator.serviceWorker?.register('sw.js').catch(() => {}); // keeps a copy, so the app opens without internet
  // iPhones sometimes report the old screen size right after turning.
  addEventListener('resize', () => { for (const s of [250, 700]) setTimeout(() => (RL.w !== innerWidth || RL.h !== innerHeight) && RL.size(), s); });
  if (inApp) document.documentElement.classList.add('inapp');
  else {
    let ask = null; const b = document.createElement('button'); b.id = 'getapp'; b.setAttribute('aria-label', 'Get the app');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 3h3v8h4L12 17l-5.500-6h4zM4 18h16v3H4z"/></svg><span>Get app</span>';
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => b.remove());
    b.onclick = () => {
      b.blur(); RL.audio.wake(); RL.audio.blip(); if (ask) { ask.prompt(); ask = null; return; }
      RL.ui.show(`<h2>Get the app</h2><p>Plays full screen, with no browser bars.</p><ol>${apple ? '<li>Tap <b>Share</b> (the square with an arrow). If you can’t see it, tap <b>•••</b> first.</li><li>Tap <b>Add to Home Screen</b>. You may need to scroll down.</li><li>Leave <b>Open as Web App</b> on, if it’s there, and tap <b>Add</b>.</li>' : '<li>Open your browser’s menu.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li>'}</ol><p class="fine">The app keeps its own player and stats, so set up your player again there.</p>`, [['Done', () => RL.ui.hide()]]);
    };
    document.getElementById('tools').append(b); document.documentElement.classList.add('getapp');
  }
}
