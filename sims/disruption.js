/* Breaking cells: high-pressure homogeniser and ultrasonic probe */
(function () {
  const S = Sim, P = Physics, v = S.vals, T0 = 5; let rows, sh = 0, clock = 1e9, rel;
  const cells = Array.from({ length: 60 }, (_, i) => ({ x: (i % 10 + 0.15 + 0.7 * S.rnd(i)) / 10, y: (Math.floor(i / 10) + 0.15 + 0.7 * S.rnd(i + 90)) / 6, k: ((i * 37) % 60 + 0.5) / 60, a: i * 1.7 }));
  S.choice('m', { label: 'Method', value: 'h', options: [['h', 'High-pressure homogeniser'], ['u', 'Ultrasonic probe']] });
  S.choice('cell', { label: 'Cell', value: 'yeast', options: [['yeast', "Baker's yeast"], ['ecoli', '<i>E. coli</i>']] });
  S.slider('p', { label: 'Operating pressure', min: 20, max: 200, step: 5, value: 60, unit: 'MPa' });
  S.slider('n', { label: 'Passes through the valve', min: 1, max: 6, value: 1, fmt: x => x });
  S.toggle('cool', { label: 'Chill back to 5 °C between passes', value: true });
  S.slider('t', { label: 'Time with the probe on', min: 0, max: 300, step: 5, value: 60, unit: 's' });
  S.slider('th', { label: 'Time constant, θ', min: 20, max: 200, step: 0.1, value: 50.75, dp: 1, unit: 's', hint: 'The time to release 63% of the product. Tougher cells or a weaker probe need longer.' });
  S.slider('cm', { label: 'Most product available, <i>C</i><sub>max</sub>', min: 1, max: 10, step: 0.01, value: 5.033, dp: 2, unit: 'mg/mL' });
  S.readouts([['rel', 'Product released', true], ['act', 'Still active after heating'], ['T', 'Hottest temperature'], ['E', 'Energy used'], ['psi', 'Same pressure in psi'], ['C', 'Concentration']]);
  S.transport({ label: 'Break the cells', before() { if (clock >= 4) clock = 0; }, reset() { clock = 1e9; S.apply({ m: 'h', cell: 'yeast', p: 60, n: 1, cool: true, t: 60, th: 50.75, cm: 5.033 }); }, step(dt) { clock += dt; S.changed(); return clock < 4; } });
  const pct = x => S.fix(x * 100, 0) + '%', hom = () => v.m === 'h';

  function update(u) {
    const h = hom(); if (u) clock = 1e9; working();
    ['cell', 'p', 'n', 'cool'].forEach(k => S.ctl[k].visible(h)); ['t', 'th', 'cm'].forEach(k => S.ctl[k].visible(!h));
    const o = S.$('readouts').children; [1, 2, 3, 4].forEach(i => { o[i].hidden = !h; }); o[5].hidden = h;
    if (h) {
      rows = P.homogeniserRun(v.cell, v.p, Math.round(v.n), v.cool, T0); const N = rows.length - 1, k = Math.min(N, Math.floor(Math.min(clock, 4) / 4 * N + 1e-9)), e = rows[k], Tm = Math.max(...rows.slice(0, k + 1).map(r => r.T)); rel = e.released;
      S.put('rel', pct(rel)); S.put('act', pct(e.active), e.active < rel * 0.9); S.put('T', Tm > 100 ? 'boiling (over 100 °C)' : S.fix(Tm, 0) + ' °C', Tm > 45); S.put('E', S.fix(v.p * k / 3.6, 0) + ' kWh/m³'); S.put('psi', (Math.round(v.p * 145.038 / 100) * 100).toLocaleString('en') + ' psi');
      S.note(k < N ? 'Cells are going through the valve. Pass ' + (k + 1) + ' of ' + N + '.' : e.active < rel * 0.9 ? 'You broke the cells but cooked part of the product. Each pass at this pressure heats the liquid by ' + S.fix(P.heatPerPass(v.p), 0) + ' °C. Chill between passes or lower the pressure.'
        : rel < 0.5 ? 'More than half of the product is still locked inside whole cells. Raise the pressure or add a pass.' : 'Most of the product is out and has stayed cool enough to survive. Is there a setting that does this with less energy?', e.active < rel * 0.9);
    } else {
      rel = P.sonicate(v.t * Math.min(clock, 4) / 4, v.th); S.put('rel', pct(rel)); S.put('C', S.fix(rel * v.cm, 2) + ' mg/mL');
      S.note(rel > 0.95 ? 'The curve is nearly flat. Extra time now mostly adds heat and breaks debris into finer pieces that are harder to remove.' : 'Release is fast at first because many cells are whole. Each extra minute finds fewer cells left to break.');
    }
  }

  function working() {
    if (!hom()) { const R = P.sonicate(v.t, v.th); return S.work([['Share released', 'C/C<sub>max</sub> = 1 − exp(−t/θ) = 1 − exp(−' + S.fix(v.t, 0) + '/' + S.fix(v.th, 1) + ') = ' + S.fix(R, 3)], ['Concentration', 'C = ' + S.fix(v.cm, 2) + ' × ' + S.fix(R, 3) + ' = ' + S.fix(R * v.cm, 2) + ' mg/mL']]); }
    const c = P.CELLS[v.cell], N = Math.round(v.n), x = c.K * N * Math.pow(v.p, c.a), dT = P.heatPerPass(v.p);
    S.work([['Share released', 'KNP<sup>a</sup> = ' + S.sig(c.K) + ' × ' + N + ' × ' + S.fix(v.p, 0) + '<sup>' + c.a + '</sup> = ' + S.sig(x), 'R = 1 − exp(−' + S.sig(x) + ') = ' + S.fix(1 - Math.exp(-x), 3)], ['Heating in each pass', 'ΔT = P/(ρc<sub>p</sub>) = ' + S.fix(v.p, 0) + ' × 10⁶/(1000 × 4180) = ' + S.fix(dT, 1) + ' °C'], ['Energy', 'P × N = ' + S.fix(v.p, 0) + ' × ' + N + ' = ' + S.fix(v.p * N, 0) + ' MJ/m³. Divide by 3.6 to get ' + S.fix(v.p * N / 3.6, 0) + ' kWh/m³']]);
  }
  function cell(g, x, y, r, broken, C, ecoli, a) {
    g.save(); g.translate(x, y); g.rotate(a);
    if (!broken) { g.fillStyle = S.alpha(C.a, 0.3); g.strokeStyle = C.a; g.lineWidth = 2.2; g.beginPath(); if (ecoli) g.roundRect(-r * 1.3, -r * 0.6, r * 2.6, r * 1.2, r * 0.6); else g.arc(0, 0, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = C.b; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc((i - 1) * r * 0.45, (i % 2) * r * 0.25, 2, 0, 7); g.fill(); } }
    else { g.strokeStyle = S.alpha(C.a, 0.75); g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(Math.cos(i * 2.1) * r * 0.5, Math.sin(i * 2.1) * r * 0.5, r * 0.75, i * 2.1 - 0.5, i * 2.1 + 0.5); g.stroke(); } g.fillStyle = C.b; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(Math.cos(i * 2.3 + 1) * r * 1.5, Math.sin(i * 2.3 + 1) * r * 1.5, 2, 0, 7); g.fill(); } }
    g.restore();
  }
  S.canvas('scene', (g, w, h, C) => {
    const t = Math.min(clock, 4), ec = hom() && v.cell === 'ecoli', r = 8, vx = w * 0.46, my = h * 0.5, live = S.playing();
    if (hom()) {
      const N = Math.round(v.n), pass = Math.min(N, Math.floor(t / 4 * N) + 1), f = t >= 4 ? 1 : (t / 4 * N) % 1, before = rows[pass - 1].released, after = rows[pass].released;
      const gap = 13, H = h * 0.3; g.fillStyle = S.alpha(C.water, 0.16); g.fillRect(12, my - H, vx - 34, H * 2); g.fillRect(vx - 22, my - gap, 44, gap * 2); g.fillRect(vx + 22, my - H, w - vx - 34, H * 2);
      g.fillStyle = C.steel; g.beginPath(); g.roundRect(vx - 22, my - H - 8, 44, H + 8 - gap, 4); g.fill(); g.beginPath(); g.roundRect(vx - 22, my + gap, 44, H + 8 - gap, 4); g.fill(); g.fillRect(vx + 58, my - 34, 9, 68);
      g.strokeStyle = C.steel; g.lineWidth = 5; g.beginPath(); g.moveTo(12, my - H); g.lineTo(vx - 22, my - H); g.moveTo(12, my + H); g.lineTo(vx - 22, my + H); g.moveTo(vx + 22, my - H); g.lineTo(w - 12, my - H); g.moveTo(vx + 22, my + H); g.lineTo(w - 12, my + H); g.stroke();
      cells.forEach(c => {
        const left = 24 + c.x * (vx - 64), done = !live || f > c.x * 0.15 + (1 - c.x) * 0.7 + 0.12, go = live ? Math.max(0, Math.min(1, (f - (1 - c.x) * 0.7) / 0.12)) : 1; let x, y;
        const yl = my + (c.y - 0.5) * (H * 2 - 30), xr = vx + 84 + c.x * (w - vx - 112);
        if (go < 0.5) { const q = go * 2; x = left + (vx - left) * q; y = yl + (my - yl) * q; } else { const q = go * 2 - 1; x = vx + (xr - vx) * q; y = my + (yl - my) * q; }
        cell(g, x, y, r, c.k < (go >= 0.5 ? after : before), C, ec, c.a);
      });
      S.text(g, 'High pressure, ' + S.fix(v.p, 0) + ' MPa', 16, 22, { color: C.text, weight: 600 }); S.text(g, 'Low pressure', w - 14, 22, { align: 'right', color: C.text, weight: 600 });
      S.text(g, 'Valve gap', vx, h - 16, { align: 'center' }); S.text(g, 'Pass ' + pass + ' of ' + N, 16, h - 16, { color: C.text }); S.text(g, (rows[pass].T > 100 ? 'over 100' : S.fix(rows[pass].T, 0)) + ' °C after the valve', w - 14, h - 16, { align: 'right', color: rows[pass].T > 45 ? C.warn : C.text });
    } else {
      const now = P.sonicate(v.t * t / 4, v.th), bx = w * 0.18, bw = w * 0.64, top = 46, bot = h - 34; g.fillStyle = S.alpha(C.water, 0.16); g.fillRect(bx, top + 18, bw, bot - top - 18); g.strokeStyle = C.steel; g.lineWidth = 5; g.beginPath(); g.moveTo(bx, top); g.lineTo(bx, bot); g.lineTo(bx + bw, bot); g.lineTo(bx + bw, top); g.stroke();
      const shake = live ? Math.sin(clock * 60) * 1.5 : 0; g.fillStyle = C.steel; g.fillRect(w / 2 - 11, 0, 22, h * 0.4 + shake); g.strokeStyle = S.alpha(C.c, 0.6); g.lineWidth = 2; for (let i = 0; i < 3; i++) { const R = 14 + ((live ? clock * 40 : 0) + i * 22) % 66; g.globalAlpha = 1 - R / 84; g.beginPath(); g.arc(w / 2, h * 0.4 + 4, R, 0.35, Math.PI - 0.35); g.stroke(); } g.globalAlpha = 1;
      cells.forEach(c => { let x = bx + 16 + c.x * (bw - 32), y = top + 34 + c.y * (bot - top - 50); if (Math.abs(x - w / 2) < 24 && y < h * 0.44) x += x < w / 2 ? -26 : 26; if (live) { x += Math.sin(clock * 5 + c.a) * 4; y += Math.cos(clock * 4 + c.a) * 4; } cell(g, x, y, r, c.k < now, C, false, c.a); });
      S.text(g, S.fix(v.t * t / 4, 0) + ' s', bx + 4, 22, { color: C.text, weight: 600 }); S.text(g, S.fix(now * v.cm, 2) + (w < 520 ? ' mg/mL' : ' mg/mL released'), bx + bw, 22, { align: 'right', color: C.text, weight: 600 });
    }
  });

  S.chart('plot', () => {
    const h = hom(), C = S.colours(); S.$('legend').hidden = !h; S.$('plot').setAttribute('aria-label', h ? 'Product released and still active against operating pressure' : 'Product concentration against time');
    if (!h) return { x: { min: 0, max: 300, label: 'Time (s)' }, y: { min: 0, max: Math.ceil(v.cm * 1.15), label: 'Concentration (mg/mL)' },
      draw(p) { const c = []; for (let t = 0; t <= 300; t += 3) c.push([t, v.cm * P.sonicate(t, v.th)]); p.line([[0, v.cm], [300, v.cm]], C.muted, { w: 1.5, dash: [5, 4] }); p.label('Cmax', 296, v.cm, { dy: -10, align: 'right', size: 12, color: C.muted }); p.line(c, C.a, { w: 3 }); p.dot(v.t * Math.min(clock, 4) / 4, v.cm * rel, C.a, 6); },
      hover: t => ({ y: [v.cm * P.sonicate(t, v.th)], lines: [S.fix(t, 0) + ' s', S.fix(v.cm * P.sonicate(t, v.th), 2) + ' mg/mL'] }) };
    const run = p => { const a = P.homogeniserRun(v.cell, p, Math.round(v.n), v.cool, T0); return a[a.length - 1]; };
    return { x: { min: 20, max: 200, label: 'Operating pressure (MPa)' }, y: { min: 0, max: 105, label: 'Share of the product (%)' },
      draw(p) { const a = [], b = []; for (let q = 20; q <= 200; q += 2) { const e = run(q); a.push([q, e.released * 100]); b.push([q, e.active * 100]); } p.line(a, C.a, { w: 3 }); p.line(b, C.b, { w: 3, dash: [7, 5] }); const e = run(v.p); p.dot(v.p, e.released * 100, C.a, 6); p.dot(v.p, e.active * 100, C.b, 5); },
      hover: q => { const e = run(q); return { y: [e.released * 100, e.active * 100], lines: [S.fix(q, 0) + ' MPa', 'released ' + pct(e.released), 'still active ' + pct(e.active)] }; } };
  });
  S.start({ update, onPreset() { clock = 1e9; }, say: () => pct(rel) + ' of the product released' + (hom() ? ', ' + pct(rows[rows.length - 1].active) + ' still active' : '') });
})();
