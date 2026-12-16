const QS = new URLSearchParams(location.search);
await Promise.all([
  '600 84px Fredoka',
  '600 116px Fredoka',
  '600 42px Fredoka',
  '600 22px Inter',
  '600 26px Inter',
  '500 25px Inter',
  '600 32px Inter',
].map(f => document.fonts.load(f, '50 voters Opposite winner 3-2')));

const mod = await import('./film.js');
const R = await mod.build(QS);
const a = +(QS.get('a') ?? 0);
const b = +(QS.get('b') ?? mod.DUR);

window.render = t => { R.render(a + (t || 0)); };
window.DUR = b - a;
window.EV = (window.EV || []).filter(e => e.t >= a && e.t < b).map(e => ({ ...e, t: +(e.t - a).toFixed(3) }));
window.render(0);
window.READY = true;
