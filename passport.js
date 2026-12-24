// Паспортът в линка: чете се само тук, в браузъра. Няма заявки и нищо не се записва.
(() => {
  const P = document.querySelector('.pp'), T = JSON.parse(P.dataset.t0), L = document.documentElement.lang, $ = s => P.querySelector(s), day = d => new Date(d * 864e5).toLocaleDateString(L, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }), sh = d => new Date(d * 864e5).toLocaleDateString(L, { year: 'numeric', month: 'short', timeZone: 'UTC' }), num = x => x.toLocaleString(L);
  const S = (n, a, t) => { const x = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) x.setAttribute(k, a[k]); if (t != null) x.textContent = t; return x };
  function chart(caps) {
    const f = $('figure'), g = f.querySelector('svg'); g.replaceChildren(); f.hidden = caps.length < 2; if (f.hidden) return;
    const W = Math.max(300, Math.min(700, f.clientWidth || 700)); g.setAttribute('viewBox', `0 0 ${W} 220`);
    const c = [...caps].sort((a, b) => a[0] - b[0]), lo = Math.max(0, Math.floor((Math.min(...c.map(x => x[1])) - 4) / 5) * 5), hi = Math.max(100, ...c.map(x => x[1])), a = c[0][0], z = Math.max(a + 1, c[c.length - 1][0]);
    const X = d => 50 + (d - a) / (z - a) * (W - 80), Y = v => 180 - (v - lo) / (hi - lo) * 150;
    for (const v of [lo, Math.round((lo + hi) / 2), hi]) g.append(S('path', { d: `M50 ${Y(v)}H${W - 30}`, class: 'gr' }), S('text', { x: 42, y: Y(v) + 5, 'text-anchor': 'end' }, v + '%'));
    g.append(S('path', { d: 'M' + c.map(x => X(x[0]).toFixed(1) + ' ' + Y(x[1]).toFixed(1)).join('L'), class: 'ln' })); c.forEach(x => g.append(S('circle', { cx: X(x[0]), cy: Y(x[1]), r: 5 })));
    g.append(S('text', { x: 50, y: 210 }, sh(a)), S('text', { x: W - 30, y: 210, 'text-anchor': 'end' }, sh(z)));
  }
  function draw() {
    const p = WBNext.unpack(location.hash); $('.none').hidden = !!p; $('.card').hidden = $('.chk').hidden = !p; if (!p) return;
    const row = (k, v) => { const r = $(`[data-r=${k}]`); r.hidden = !v; r.lastElementChild.textContent = v || '' };
    $('.card h1').textContent = p.name; $('.how2').textContent = p.health ? (p.measured ? T.read : T.hand) : ''; $('.ph1').textContent = p.health ? p.health + '%' : ''; $('.card .berry').style.setProperty('--p', Math.min(100, p.health)); $('.card').classList.toggle('low', p.health > 0 && p.health < 80);
    row('health', p.health && p.health + '%'); row('cycles', p.cycles && num(p.cycles)); row('design', p.design && (p.kind === 'windows' ? num(Math.round(p.design / 100) / 10) + ' Wh' : num(p.design) + ' mAh')); row('os', p.os); row('made', day(p.made)); row('since', p.since && day(p.since)); row('by', p.by);
    chart(p.caps);
  }
  P.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; if (b.dataset.do === 'print') return print(); navigator.clipboard.writeText(location.href).then(() => { b.textContent = T.copied; setTimeout(() => b.textContent = T.copy, 2000) }, () => {}) });
  // смяната на езика пази паспорта
  document.querySelectorAll('[data-l]').forEach(a => a.addEventListener('click', () => { a.hash = location.hash }));
  addEventListener('hashchange', draw); addEventListener('resize', draw); draw();
})();
