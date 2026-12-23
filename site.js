// общо за всички страници: тема, език, затваряне на менютата
(() => {
  const H = document.documentElement, menus = [...document.querySelectorAll('details.langs')], save = (k, v) => { try { localStorage.setItem(k, v) } catch {} };
  const paint = () => document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-checked', b.dataset.t === H.dataset.theme));
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { H.dataset.theme = b.dataset.t; save('theme', b.dataset.t); save('mode', b.dataset.t == 'light' ? 'day' : 'night'); b.closest('details').open = false; paint() });
  document.querySelectorAll('[data-l]').forEach(a => a.addEventListener('click', () => save('lang', a.dataset.l)));
  addEventListener('click', e => menus.forEach(d => d.contains(e.target) || (d.open = false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menus.forEach(d => { if (d.open) { d.open = false; d.firstElementChild.focus() } }) });
  paint();
})();
