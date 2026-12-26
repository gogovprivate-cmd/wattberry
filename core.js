/* Wattberry 1.2: общите сметки. Mac и Windows ползват този файл направо, iPhone и Android имат същото на Swift и Kotlin.
   Пробите са в vectors.json (node next/test.js). Точка: [t секунди, процент, на зарядно 0/1, гореща 0/1]. tz: отместване от UTC в секунди. */
(function (root) {
  'use strict';
  const H = 3600, D = 86400, GAP = 6 * H;
  const med = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const quant = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
  const hourOf = (t, tz) => Math.floor((((t + tz) % D) + D) % D / H);

  /** Разход без зарядно: по час от деня и по дни. Паузите над 6 часа и покачванията на процента не се броят. */
  function rates(pts, now, tz, days = 30) {
    const time = Array(24).fill(0), drop = Array(24).fill(0), day = {}; let T = 0, P = 0, first = null, last = null;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dt = b[0] - a[0];
      if (a[0] < now - days * D || b[0] > now) continue;
      if (first === null) first = a[0]; last = b[0];
      if (a[2] || b[2] || dt <= 0 || dt > GAP || b[1] > a[1]) continue;
      const dp = a[1] - b[1]; T += dt; P += dp;
      const k = Math.floor((a[0] + tz) / D), x = day[k] || (day[k] = [0, 0]); x[0] += dt; x[1] += dp;
      for (let t = a[0]; t < b[0];) { const e = Math.min(b[0], (Math.floor((t + tz) / H) + 1) * H - tz), h = hourOf(t, tz); time[h] += e - t; drop[h] += dp * (e - t) / dt; t = e; }
    }
    const all = T ? P / (T / H) : 0;
    const hour = time.map((_, h) => { let t = 0, p = 0; for (const d of [-1, 0, 1]) { const q = (h + d + 24) % 24; t += time[q]; p += drop[q]; } return t >= H ? p / (t / H) : all; });
    const perDay = Object.values(day).filter(x => x[0] >= 2 * H).map(x => x[1] / (x[0] / H));
    return { all, hour, perDay, hours: T / H, span: first === null ? 0 : (last - first) / D, ready: T >= 10 * H && perDay.length >= 3 && all > 0 };
  }

  /** Ще стигне ли до `until`. left е очакваният процент, worst и best са границите от твоите по-тежки и по-леки дни. */
  function lasts(pts, now, pct, until, tz) {
    const r = rates(pts, now, tz); if (!r.ready || until <= now) return { ready: false, days: r.perDay.length, hours: r.hours };
    const need = stop => { let u = 0; for (let t = now; t < stop;) { const e = Math.min(stop, (Math.floor((t + tz) / H) + 1) * H - tz); u += r.hour[hourOf(t, tz)] * (e - t) / H; t = e; } return u; };
    const mid = need(until), hi = Math.max(1.1, quant(r.perDay, .8) / r.all), lo = Math.min(.9, quant(r.perDay, .2) / r.all);
    const c = v => Math.max(0, Math.round(v)), left = c(pct - mid), worst = c(pct - mid * hi), best = c(pct - mid * lo);
    let empty = now, p = pct; while (p > 0 && empty < now + 4 * D) { const e = (Math.floor((empty + tz) / H) + 1) * H - tz, u = r.hour[hourOf(empty, tz)], q = u * (e - empty) / H; if (q >= p && u > 0) { empty += p / u * H; p = 0; } else { p -= q; empty = e; } }
    return { ready: true, left, worst, best, empty: Math.round(empty), verdict: worst >= 10 ? 'yes' : left >= 5 ? 'likely' : best > 0 ? 'tight' : 'no' };
  }

  /** Числата за отрязък от време. */
  function stats(pts, from, to) {
    const p = pts.filter(x => x[0] >= from && x[0] <= to); let T = 0, P = 0, high = 0, hot = 0, lows = 0, charges = 0; const days = new Set();
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], dt = Math.min(b[0] - a[0], GAP); days.add(Math.floor(a[0] / D));
      if (!a[2] && !b[2] && b[1] <= a[1] && b[0] - a[0] <= GAP) { T += dt; P += a[1] - b[1]; }
      // Едно мерене не важи за целия отрязък: пълна, докато и следващото е такова; гореща най-много час.
      if (a[2] && a[1] >= 90) high += b[2] && b[1] >= 90 ? dt : Math.min(dt, H / 2); if (a[3]) hot += Math.min(dt, b[3] ? H : H / 2);
      if (b[2] && !a[2]) charges++; if (b[1] < 10 && a[1] >= 10) lows++;
    }
    return { drain: T >= H ? P / (T / H) : null, bat: T / H, high: high / H, hot: hot / H, lows, charges, days: days.size };
  }

  /** Седмичният отчет: последните 7 дни срещу предишните 7 и един съвет. */
  function week(pts, now) {
    const a = stats(pts, now - 7 * D, now), b = stats(pts, now - 14 * D, now - 7 * D), ready = a.days >= 3 && a.drain !== null;
    const change = ready && b.days >= 3 && b.bat >= 5 && a.bat >= 5 && b.drain ? Math.round(100 * (a.drain - b.drain) / b.drain) : null;
    const tip = !ready ? 'wait' : a.hot >= 2 ? 'hot' : a.lows >= 3 ? 'low' : a.high >= 20 ? 'high' : change !== null && change >= 20 ? 'up' : 'good';
    return { ready, now: a, before: b, change, tip };
  }

  /** Оценка за грижата: 100 минус точки за часовете пълна на зарядно (до 40), горещината (до 40) и паданията под 10% (до 20), все на ден. */
  function care(x) {
    const d = Math.max(1, x.days), cuts = { high: Math.min(40, Math.round(x.high / d * 5)), hot: Math.min(40, Math.round(x.hot / d * 20)), low: Math.min(20, Math.round(x.lows / d * 35)) };
    return { score: 100 - cuts.high - cuts.hot - cuts.low, cuts };
  }
  /** Твоят месец: оценката за 30 дни, кое я сваля най-много, накъде отива (последните 14 дни срещу предишните 14) и часът, в който пада най-бързо. */
  function month(pts, now, tz) {
    const a = stats(pts, now - 30 * D, now), ready = a.days >= 7, c = care(a), k = c.cuts, top = Math.max(k.high, k.hot, k.low);
    const x = stats(pts, now - 14 * D, now), y = stats(pts, now - 28 * D, now - 14 * D), r = rates(pts, now, tz), v = care(x).score - care(y).score;
    return { ready, score: c.score, cuts: k, level: c.score >= 85 ? 'good' : c.score >= 65 ? 'ok' : 'bad', worst: top < 3 ? 'none' : k.high === top ? 'high' : k.hot === top ? 'hot' : 'low',
      change: ready && x.days >= 5 && y.days >= 5 ? (Math.abs(v) < 2 ? 0 : v) : null, peak: r.ready ? r.hour.indexOf(Math.max(...r.hour)) : null, now: a };
  }

  /** Преди и след промяна: 7 дни преди нея срещу дните след нея, най-много 14. Под 7% разлика е обичайното люлеене. */
  function compare(pts, start, now) {
    const a = stats(pts, start - 7 * D, start), b = stats(pts, start, Math.min(now, start + 14 * D)), ok = x => x.days >= 3 && x.bat >= 5 && x.drain;
    if (!ok(a)) return { state: 'nobefore', a, b, need: 0 };
    if (!ok(b)) return { state: 'wait', a, b, need: Math.max(1, 3 - Math.floor((now - start) / D)) };
    const diff = Math.round(100 * (b.drain - a.drain) / a.drain);
    return { state: diff <= -7 ? 'better' : diff >= 7 ? 'worse' : 'same', diff, a, b, need: 0 };
  }

  /** Смяна на батерията срещу ново устройство. Цените ги въвежда човекът. rated: цикли до 80%. */
  function replace(health, perYear, rated, price, fresh, freshYears) {
    const state = health < 80 ? 'now' : health < 85 ? 'soon' : 'fine';
    if (!(price > 0) || !(fresh > 0)) return { state, better: null };
    const life = Math.min(6, Math.max(1.5, rated / Math.max(60, perYear))), fy = Math.min(10, Math.max(1, freshYears || 5)), a = price / life, b = fresh / fy;
    return { state, life: Math.round(life * 10) / 10, perBattery: Math.round(a), perFresh: Math.round(b), better: a < b * .9 ? 'battery' : a > b * 1.1 ? 'fresh' : 'even' };
  }

  /** Тест на зарядно: ватове, мерени всяка секунда или две, от включването. Над 80% всяка батерия намалява сама. */
  function charger(watts, pct, hot, few) {      // few: малко, но наистина нови стойности (macOS ги сменя веднъж на минута)
    const w = watts.filter(x => x > .3), v = few ? w : w.slice(Math.floor(w.length / 4)); if (v.length < (few ? 2 : 8)) return { ok: false, why: 'short' };
    const m = med(v), swing = med(v.map(x => Math.abs(x - m))) / m;
    return { ok: true, w: Math.round(m * 10) / 10, sure: !(pct >= 80 || hot || swing > .25), why: pct >= 80 ? 'full' : hot ? 'hot' : swing > .25 ? 'swing' : '' };
  }

  /** Рязък скок: обичайният разход на програмата по дни срещу сегашния. Искат се поне 4 дни и поне 1,5 W. */
  function spike(usual, nowW) { const u = usual.filter(x => x > 0); if (u.length < 4 || nowW < 1.5) return null; const m = med(u), k = nowW / Math.max(.3, m); return k >= 2 ? Math.round(k * 10) / 10 : null; }

  /** Колко бързо пада: сегашният разход срещу обичайния, в проценти на час. 0 много бавно, 1 бавно, 2 нормално, 3 бързо, 4 много бързо. */
  function pace(rate, usual) { if (!(rate >= 0) || !(usual > 0)) return null; const k = rate / usual; return k < .5 ? 0 : k < .8 ? 1 : k <= 1.3 ? 2 : k <= 2 ? 3 : 4; }
  /** Проценти на час от последното ползване без зарядно, най-много 3 часа назад. null, докато времето и падането са малко за честен отговор. */
  function recent(pts, now) {
    let i = pts.length - 1; if (i < 1 || pts[i][2] || now - pts[i][0] > H / 2) return null; const z = pts[i];
    while (i > 0) { const a = pts[i - 1], b = pts[i]; if (a[2] || a[1] < b[1] || z[0] - a[0] > 3 * H) break; i--; }
    const t = (z[0] - pts[i][0]) / H, p = pts[i][1] - z[1]; return t >= 1.5 || t >= .5 && p >= 5 ? Math.round(p / t * 10) / 10 : null;
  }

  // Паспорт в линк. Всичко е след знака #, а браузърът не праща тази част на сървъра.
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true });
  const fnv = b => { let h = 0x811c9dc5; for (const x of b) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const b64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const KINDS = ['mac', 'iphone', 'android', 'windows'];
  /** p: {kind,name,os,health,measured,cycles,design,made,since,caps:[[ден,процент]],by}. Дните са брой от 1970. Празното е 0 или ''. */
  function pack(p) {
    const caps = (p.caps || []).slice(-12).map(x => [Math.round(x[0]), Math.round(x[1])]);
    const b = enc.encode(JSON.stringify([1, KINDS.indexOf(p.kind), p.name.slice(0, 40), p.os.slice(0, 24), Math.round(p.health || 0), p.measured ? 1 : 0, Math.round(p.cycles || 0), Math.round(p.design || 0), Math.round(p.made), Math.round(p.since || 0), caps, (p.by || '').slice(0, 32)]));
    return '1.' + b64(b) + '.' + fnv(b);
  }
  /** Връща null, ако кодът е непълен или сгрешен. Това пази от грешки при копиране, не от измама. */
  function unpack(s) {
    try {
      const code = String(s).trim().replace(/^.*#/, ''), m = /^1\.([\w-]{20,1500})\.([0-9a-f]{8})$/.exec(code); if (!m) return null;
      const b = un64(m[1]); if (fnv(b) !== m[2]) return null;
      const a = JSON.parse(dec.decode(b)), n = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi, t = (x, l) => typeof x === 'string' && x.length <= l;
      if (!Array.isArray(a) || a.length !== 12 || a[0] !== 1 || !KINDS[a[1]] || !t(a[2], 40) || !t(a[3], 24) || !n(a[4], 0, 110) || !n(a[6], 0, 20000) || !n(a[7], 0, 200000) || !n(a[8], 18000, 60000) || !n(a[9], 0, 60000) || !t(a[11], 32)) return null;
      if (!Array.isArray(a[10]) || a[10].length > 12 || !a[10].every(x => Array.isArray(x) && x.length === 2 && n(x[0], 10000, 60000) && n(x[1], 1, 110))) return null;
      return { kind: KINDS[a[1]], name: a[2], os: a[3], health: a[4], measured: a[5] === 1, cycles: a[6], design: a[7], made: a[8], since: a[9], caps: a[10], by: a[11], code };
    } catch (e) { return null; }
  }

  // QR код: байтов режим, корекция L, версии 1–25. Връща квадрат от 0/1.
  function qr(text) {
    const data = enc.encode(text), ECL = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26], BL = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12];
    const raw = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
    let v = 1; for (; ; v++) { if (v > 25) return null; if (4 + (v < 10 ? 8 : 16) + 8 * data.length <= (Math.floor(raw(v) / 8) - ECL[v] * BL[v]) * 8) break; }
    const cap = Math.floor(raw(v) / 8) - ECL[v] * BL[v], bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); };
    put(4, 4); put(data.length, v < 10 ? 8 : 16); for (const x of data) put(x, 8); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let x = 0xEC; cw.length < cap; x ^= 0xEC ^ 0x11) cw.push(x);
    const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z; };
    const deg = ECL[v], g = Array(deg).fill(0); g[deg - 1] = 1; for (let i = 0, r = 1; i < deg; i++, r = mul(r, 2)) for (let j = 0; j < deg; j++) { g[j] = mul(g[j], r); if (j + 1 < deg) g[j] ^= g[j + 1]; }
    const rem = d => { const r = Array(deg).fill(0); for (const x of d) { const f = x ^ r.shift(); r.push(0); g.forEach((c, i) => r[i] ^= mul(c, f)); } return r; };
    const total = Math.floor(raw(v) / 8), nb = BL[v], short = nb - total % nb, sl = Math.floor(total / nb), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = cw.slice(k, k + sl - deg + (i < short ? 0 : 1)); k += d.length; const e = rem(d); if (i < short) d.push(null); blocks.push(d.concat(e)); }
    const out = []; for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] !== null) out.push(b[i]);
    const n = v * 4 + 17, M = Array.from({ length: n }, () => Array(n).fill(0)), F = Array.from({ length: n }, () => Array(n).fill(false)), set = (x, y, d) => { M[y][x] = d ? 1 : 0; F[y][x] = true; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); }
    const al = []; if (v > 1) { const c = Math.floor(v / 7) + 2, st = Math.floor((v * 8 + c * 3 + 5) / (c * 4 - 4)) * 2; for (let i = 0, p = n - 7; i < c - 1; i++, p -= st) al.unshift(p); al.unshift(6); }
    al.forEach((x, i) => al.forEach((y, j) => { const L = al.length - 1; if (i === 0 && j === 0 || i === 0 && j === L || i === L && j === 0) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const fmt = m => { const d = 1 << 3 | m; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const b = (d << 10 | r) ^ 0x5412, q = i => b >>> i & 1; for (let i = 0; i <= 5; i++) set(8, i, q(i)); set(8, 7, q(6)); set(8, 8, q(7)); set(7, 8, q(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, q(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, q(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, q(i)); set(8, n - 8, 1); };
    fmt(0); if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const q = b >>> i & 1, x = n - 11 + i % 3, y = Math.floor(i / 3); set(x, y, q); set(y, x, q); } }
    let k = 0; for (let r = n - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? n - 1 - i : i; if (!F[y][x] && k < out.length * 8) { M[y][x] = out[k >>> 3] >>> 7 - (k & 7) & 1; k++; } } }
    const masks = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const flip = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && masks[m](x, y) === 0) M[y][x] ^= 1; };
    const cost = () => { let s = 0, dark = 0; for (const T of [0, 1]) for (let y = 0; y < n; y++) { let run = 0, c = -1, line = ''; for (let x = 0; x < n; x++) { const q = T ? M[x][y] : M[y][x]; line += q; if (q === c) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { run = 1; c = q; } } for (const p of ['10111010000', '00001011101']) for (let i = line.indexOf(p); i >= 0; i = line.indexOf(p, i + 1)) s += 40; } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += M[y][x]; if (x < n - 1 && y < n - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) s += 3; } return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; };
    let best = 0, min = Infinity; for (let m = 0; m < 8; m++) { flip(m); fmt(m); const c = cost(); if (c < min) { min = c; best = m; } flip(m); } flip(best); fmt(best);
    return M;
  }

  const api = { rates, lasts, stats, week, care, month, compare, replace, charger, spike, pace, recent, pack, unpack, qr, med };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WBNext = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
