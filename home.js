// Начална страница: плодът се зарежда, страницата влиза в него, годините го сбръчкват.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .12 });
  $$('.up').forEach(e => io.observe(e));

  // плодът: задържане зарежда, пускане изтощава; под 25% губи цвят
  const stage = $('.stage'), b = $('.berry.main'), out = $('.pct'); let p = 76, hold = false, s = 0, v = 0, popped = false, seen = true;
  const show = () => { b.style.setProperty('--p', p.toFixed(1)); b.style.setProperty('--dull', clamp((28 - p) / 28, 0, .9).toFixed(2)); out.textContent = Math.round(p) + '%' };
  const splash = () => { if (calm) return; for (let i = 0; i < 12; i++) { const d = document.createElement('i'), a = i / 12 * 6.283 + .3, r = 260 + (i * 73) % 160; d.className = 'drop'; stage.append(d); d.animate([{ transform: 'translate(-50%,-50%) scale(1.6)' }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(.2)`, opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => d.remove() } };
  stage.addEventListener('pointerdown', () => { hold = true; popped = p >= 99.5; run() }); ['pointerup', 'pointercancel', 'blur'].forEach(k => addEventListener(k, () => hold = false));
  new IntersectionObserver(es => { seen = es[0].isIntersecting; run() }).observe(stage);
  // вълната на мощността
  if ($('.d-bolt')) {
  const ln = $('.d-bolt .ln'), ar = $('.d-bolt .ar'), wt = $('[data-w]'), sep = wt.textContent.includes(',') ? ',' : '.', W = Array.from({ length: 40 }, (_, i) => 8.4 + Math.sin(i / 3) * 1.6 + Math.sin(i / 1.3)); let wn = 0;
  const wave = () => { const q = W.map((y, i) => `${(i / 39 * 600).toFixed(1)} ${(150 - y * 9).toFixed(1)}`).join('L'); ln.setAttribute('d', 'M' + q); ar.setAttribute('d', `M0 160L${q}L600 160Z`) };
  wave(); if (!calm) setInterval(() => { const r = wt.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || document.hidden) return; wn++; W.push(clamp(8.4 + Math.sin(wn / 3) * 1.8 + Math.sin(wn / 1.7) * 1.3, 4, 13)); W.shift(); wave(); if (wn % 3 == 0) wt.textContent = W[39].toFixed(1).replace('.', sep) + ' W' }, 420);
  }
  let on = false, last = 0;
  const step = now => { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    p = clamp(p + (hold ? 34 : p > 12 ? -1.1 : 0) * dt, 0, 100); if (p >= 100 && !popped) { popped = true; v = 9; splash() }
    v += ((hold ? .075 : 0) - s) * 190 * dt - v * 9 * dt; s += v * dt; b.style.setProperty('--sx', (1 + s).toFixed(4)); b.style.setProperty('--sy', (1 - s).toFixed(4)); show();
    if (seen && !document.hidden) requestAnimationFrame(step); else on = false };
  const run = () => { if (!on && seen && !(calm && !hold)) { on = true; last = performance.now(); requestAnimationFrame(step) } };
  document.addEventListener('visibilitychange', run); show(); run();

  // превъртане: влизаме в плода, думите светват, кривата се рисува
  const hero = $('.hero'), pin = $('.pin'), words = $$('.words span'), pv = $('.words'), cu = $('.curve'), wide = matchMedia('(min-width: 861px)'); let tick = false;
  const scroll = () => { tick = false; const h = innerHeight;
    if (wide.matches && !calm) { const k = clamp(scrollY / (hero.offsetHeight - h), 0, 1), z = 1 + Math.pow(k, 2.4) * 5.2; pin.style.setProperty('--z', z.toFixed(3)); pin.style.setProperty('--say', clamp(1 - k * 3, 0, 1).toFixed(2)); pin.style.setProperty('--veil', clamp((k - .45) * 2.4, 0, 1).toFixed(2)) } else pin.removeAttribute('style');
    const w = pv.getBoundingClientRect(), n = clamp((h * .82 - w.top) / (w.height + h * .15), 0, 1) * words.length; words.forEach((e, i) => e.classList.toggle('on', calm || i < n));
    if (!calm && cu) { const c = cu.getBoundingClientRect(); cu.style.setProperty('--k', clamp((h * .9 - c.top) / (c.height * .95), 0, 1).toFixed(3)) } };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(scroll) } }, { passive: true }); addEventListener('resize', scroll); scroll();

  // години: пример с обичайно износване
  const yr = $('#yr'), old = $('.berry.old'); if (yr) yr.oninput = () => { const y = yr.value - 2026, c = Math.round(100 - y * 3.1 - y * y * .12); $('.yy').textContent = yr.value; $('.yc').textContent = c + '%'; old.style.setProperty('--dull', (y / 10 * .85).toFixed(2)); old.style.setProperty('--sx', (1 - y * .006).toFixed(3)); old.style.setProperty('--sy', (1 - y * .016).toFixed(3)) }; if (yr) yr.value = 2026;

  // стената с благодарности: само на домейна, на който работи сървърът ѝ
  const wall = $('#wall'); if (wall && location.hostname && new URL(wall.dataset.u).hostname === location.hostname) fetch(wall.dataset.u).then(r => r.ok ? r.json() : Promise.reject()).then(l => { if (!Array.isArray(l) || !l.length) return; l.slice(0, 80).forEach(e => { const s = document.createElement('span'); s.textContent = ['', '☕️ ', '🫐 ', '💚 '][clamp(e.tier | 0, 0, 3)] + e.name; wall.querySelector('.wl').append(s) }); wall.hidden = false }).catch(() => {});
})();
// филмът „как се ползва“: копчето върху снимката го пуска със звук
document.querySelectorAll('.how').forEach(h => { const b = h.querySelector('.playb'), v = h.querySelector('video'); b.onclick = () => { h.classList.add('on'); v.hidden = false; v.play().catch(() => {}); v.focus() } });
// новото: примерният разговор и забравените програми; числата, часовете и месеците се изписват на езика на страницата
(() => { const f = document.querySelector('.fresh'); if (!f) return;
  const L = document.documentElement.lang, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, num = (v, o) => { try { return new Intl.NumberFormat(L, { maximumFractionDigits: 1, ...o }).format(v) } catch { return String(v) } }, ltr = v => '\u2066' + v + '\u2069', W = v => ltr(num(v) + '\u00a0W'), GB = v => ltr(num(v) + '\u00a0GB');
  const log = f.querySelector('.log'), vb = f.querySelector('.vb'); let tm = 0;
  const A = { know: a => a, left: a => a.replace('{0}', num(8.6, { style: 'unit', unit: 'hour', unitDisplay: 'long' })), top: a => a.replace('{0}', `${ltr('App\u00a0A')} (${W(3.4)}), ${ltr('App\u00a0B')} (${W(1.9)})`), rep: a => a.replace('{0}', num(92)).replace('{1}', num(412)).replace('{0}', num(31)).split('|').join(' ') };
  const say = (c, s) => { const p = document.createElement('p'); p.className = c; p.textContent = s; log.append(p); while (log.children.length > 4) log.firstChild.remove() };
  const ask = b => { clearTimeout(tm); const r = () => { vb.classList.remove('on'); say('wb', A[b.dataset.k](b.dataset.a)) }; say('me', b.textContent); vb.classList.add('on'); tm = setTimeout(r, calm ? 0 : 900) };
  f.querySelectorAll('.qs button').forEach(b => b.onclick = () => { if (!vb.classList.contains('on')) ask(b) });
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); const q = f.querySelectorAll('.qs button'); ask(q[0]); setTimeout(() => { if (log.children.length == 2) ask(q[1]) }, 2400) } }, { threshold: .5 }).observe(log);
  f.querySelectorAll('[data-m]').forEach(e => { try { e.textContent = new Intl.RelativeTimeFormat(L, { numeric: 'always' }).format(-e.dataset.m, 'month') } catch {} }); f.querySelectorAll('[data-gb]').forEach(e => e.textContent = GB(+e.dataset.gb));
  if (!f.querySelector('.sum')) return;
  const sum = f.querySelector('.sum'), I = [...f.querySelectorAll('.unu input')], upd = () => sum.textContent = sum.dataset.s.replace('{0}', GB(I.reduce((a, i) => a + (i.checked ? +i.value : 0), 0))); I.forEach(i => i.onchange = upd); upd();
})();
