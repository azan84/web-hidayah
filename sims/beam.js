/* Beam with draggable loads, shear force and bending moment diagrams */
(function () {
  const S = Sim, P = Physics, v = S.vals, L = 10; let b, defl, geo, drag = null;
  S.choice('sup', { label: 'Supports', value: 's', options: [['s', 'Pin and roller'], ['o', 'Overhang'], ['c', 'Cantilever']] });
  S.slider('P1', { label: 'Point load', min: 0, max: 50, step: 1, value: 20, unit: 'kN' });
  S.slider('x1', { label: 'Its position', min: 0, max: L, step: 0.1, value: 4, dp: 1, unit: 'm from A' });
  S.slider('w', { label: 'Distributed load', min: 0, max: 10, step: 0.5, value: 0, dp: 1, unit: 'kN/m' });
  S.slider('a', { label: 'It starts at', min: 0, max: L, step: 0.1, value: 0, dp: 1, unit: 'm' });
  S.slider('e', { label: 'and ends at', min: 0, max: L, step: 0.1, value: 10, dp: 1, unit: 'm' });
  S.slider('cut', { label: 'Cut the beam at', min: 0, max: L, step: 0.1, value: 2, dp: 1, unit: 'm', hint: 'See the internal forces at this section.' });
  S.readouts([['V', 'Shear at the cut, <i>V</i>'], ['M', 'Moment at the cut, <i>M</i>'], ['R1', 'Reaction at A'], ['R2', 'Reaction at B'], ['mV', 'Largest shear'], ['mM', 'Largest moment']]);
  const f1 = x => S.fix(x, 1), xb = () => v.sup === 'o' ? 7 : L;
  function update(u) {
    if (v.e < v.a) { if (u === 'a') S.apply({ e: v.a }); else S.apply({ a: v.e }); }
    const wOn = v.w > 0; S.ctl.a.visible(wOn); S.ctl.e.visible(wOn);
    const loads = []; if (v.P1 > 0) loads.push({ type: 'P', x: v.x1, P: v.P1 }); if (wOn && v.e > v.a) loads.push({ type: 'w', a: v.a, b: v.e, w: v.w });
    b = P.beam({ L, support: v.sup === 'c' ? 'cantilever' : 'simple', xa: 0, xb: xb(), loads });
    // deflected shape: integrate M twice, then fix the support conditions (scaled for show)
    const N = 200, y = [0]; let s = 0; for (let i = 1; i <= N; i++) { const m = b.at((i - 0.5) * L / N, 1).M; y.push(y[i - 1] + (s + m * L / N / 2) * L / N); s += m * L / N; }
    if (v.sup !== 'c') { const ib = Math.round(xb() / L * N), k = y[ib] / ib; for (let i = 0; i <= N; i++) y[i] -= k * i; } const mx = Math.max(...y.map(Math.abs), 1e-9), amp = Math.min(1, mx / 600 + 0.25) / mx; defl = y.map(q => loads.length ? q * amp : 0);
    const c = b.at(v.cut, v.cut >= L ? -1 : 1), jump = Math.abs(b.at(v.cut, -1).V - c.V) > 1e-6 && v.cut > 0 && v.cut < L;
    S.put('V', jump ? f1(b.at(v.cut, -1).V) + ' to ' + f1(c.V) + ' kN' : f1(c.V) + ' kN'); S.put('M', f1(c.M) + ' kN·m'); S.put('R1', f1(b.R1) + ' kN'); S.put('R2', v.sup === 'c' ? f1(b.Mw) + ' kN·m' : f1(b.R2) + ' kN');
    S.$('readouts').children[3].querySelector('dt').textContent = v.sup === 'c' ? 'Internal moment at the wall' : 'Reaction at B'; S.put('mV', f1(b.maxV.V) + ' kN at ' + f1(b.maxV.x) + ' m'); S.put('mM', f1(b.maxM.M) + ' kN·m at ' + f1(b.maxM.x) + ' m');
    S.note(!loads.length ? 'There is no load on the beam, so there is nothing to carry. Add one.' : jump ? 'You are cutting exactly at a point force, so the shear jumps here by the size of that force.' : v.sup === 'c' ? 'The wall has to supply both a force and a moment. The moment is largest at the wall and falls to zero at the free end.'
      : c.M < -0.05 ? 'The moment is negative here, so the beam bends upwards (hogging) and the top is in tension.' : Math.abs(c.V) < 0.05 && Math.abs(c.M) > 0.05 ? 'The shear is zero here, so the slope of the moment diagram is zero: a peak, or a flat stretch.' : 'The shear is ' + (c.V > 0 ? 'positive, so the moment is climbing' : c.V < 0 ? 'negative, so the moment is falling' : 'zero, so the moment is steady') + ' as you move right.');
  }
  S.canvas('scene', (g, w, h, C) => {
    const x0 = 58, x1 = w - 16, X = x => x0 + x / L * (x1 - x0), y = h * 0.52, Yd = i => y - defl[i] * 26; geo = { X, inv: p => (p - x0) / (x1 - x0) * L, y };
    g.strokeStyle = S.alpha(C.muted, 0.6); g.lineWidth = 1; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(L), y); g.stroke(); g.setLineDash([]);
    if (v.w > 0 && v.e > v.a) { const hh = 16 + v.w * 3.4, a = X(v.a), e = X(v.e); g.fillStyle = S.alpha(C.c, 0.16); g.fillRect(a, y - 14 - hh, e - a, hh); g.strokeStyle = C.c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(a, y - 14 - hh); g.lineTo(e, y - 14 - hh); g.stroke(); const n = Math.max(1, Math.round((e - a) / 26)); for (let i = 0; i <= n; i++) S.arrow(g, a + (e - a) * i / n, y - 14 - hh, a + (e - a) * i / n, y - 12, C.c, 1.8); S.text(g, f1(v.w) + ' kN/m', Math.min(x1 - 34, Math.max(x0 + 34, (a + e) / 2)), y - 26 - hh, { align: 'center', color: C.text, weight: 600, halo: true }); }
    g.strokeStyle = C.steel; g.lineWidth = 11; g.lineCap = 'butt'; g.beginPath(); defl.forEach((_, i) => i ? g.lineTo(X(i * L / 200), Yd(i)) : g.moveTo(X(0), Yd(0))); g.stroke();
    const sup = (x, roller) => { const px = X(x), py = y + 8; g.fillStyle = C.surface; g.strokeStyle = C.text; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 13, py + 20); g.lineTo(px + 13, py + 20); g.closePath(); g.fill(); g.stroke(); if (roller) { [-7, 7].forEach(d => { g.beginPath(); g.arc(px + d, py + 25, 4, 0, 7); g.stroke(); }); } g.beginPath(); g.moveTo(px - 18, py + (roller ? 31 : 21)); g.lineTo(px + 18, py + (roller ? 31 : 21)); g.stroke(); };
    const react = (x, R, n) => { const px = X(x), py = y + 44, len = Math.min(44, 14 + Math.abs(R) * 0.6); if (Math.abs(R) > 0.05) R > 0 ? S.arrow(g, px, py + len, px, py, C.a, 3.5) : S.arrow(g, px, py, px, py + len, C.a, 3.5); S.text(g, n + ' ' + f1(R) + ' kN', Math.max(x0 + (v.cut < 1.2 ? -20 : 12), Math.min(x1 - 34, px)), py + len + 13, { align: 'center', color: C.text, weight: 600, halo: true }); };
    if (v.sup === 'c') { g.fillStyle = S.alpha(C.steel, 0.4); g.fillRect(x0 - 22, y - 46, 22, 92); g.strokeStyle = C.text; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y - 46); g.lineTo(x0, y + 46); g.stroke(); react(0, b.R1, 'A'); } else { sup(0); sup(xb(), true); react(0, b.R1, 'A'); react(xb(), b.R2, 'B'); }
    if (v.P1 > 0) { const px = X(v.x1), i = Math.round(v.x1 / L * 200), len = 30 + v.P1 * 0.75, py = Yd(i) - 7; S.arrow(g, px, py - len, px, py, C.b, 5); g.fillStyle = C.b; g.beginPath(); g.arc(px, py - len, 9, 0, 7); g.fill(); const right = px < w - 90; S.text(g, S.fix(v.P1, 0) + ' kN', px + (right ? 16 : -16), py - len, { align: right ? 'left' : 'right', color: C.text, weight: 600, halo: true }); }
    const cx = X(v.cut); g.strokeStyle = C.text; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(cx, y - 34); g.lineTo(cx, v.cut < 1.2 ? y + 34 : h - 4); g.stroke(); g.setLineDash([]); S.text(g, 'cut', cx + 6, v.cut < 1.2 ? y - 40 : h - 10, { size: 12, color: C.text });
    S.text(g, 'Drag the load or the cut', x1, 16, { align: 'right', size: 12 });
  });
  const cv = S.$('scene'), pick = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, dl = Math.abs(x - geo.X(v.x1)), dc = Math.abs(x - geo.X(v.cut)); if (e.clientY - r.top < geo.y + 14 && v.P1 > 0 && dl < 34) return 'x1'; return dc < 26 ? 'cut' : v.P1 > 0 && dl < 34 ? 'x1' : null; };
  cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', e => { drag = pick(e); if (drag) { cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
  cv.addEventListener('pointermove', e => { if (drag) { S.apply({ [drag]: Math.round(Math.max(0, Math.min(L, geo.inv(e.clientX - cv.getBoundingClientRect().left))) * 10) / 10 }); S.changed(drag); } else cv.style.cursor = pick(e) ? 'ew-resize' : ''; });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { drag = null; }));
  const diag = (id, key, label, unit, col) => S.chart(id, () => {
    const ys = b.pts.map(p => p[key]), lo = Math.min(0, ...ys, key === 'M' ? b.maxM.M : 0), hi = Math.max(0, ...ys, key === 'M' ? b.maxM.M : 0), pad = Math.max((hi - lo) * 0.18, 1);
    return { x: { min: 0, max: L, label: 'Distance from A (m)' }, y: { min: lo < 0 ? lo - pad : 0, max: hi > 0 ? hi + pad : lo < 0 ? pad * 0.4 : 1, label: label + ' (' + unit + ')' },
      draw(p) { const C = p.C, c = C[col], q = b.pts.map(k => [k.x, k[key]]), cut = b.at(v.cut, v.cut >= L ? -1 : 1)[key], m = key === 'V' ? b.maxV : b.maxM; p.area(q, 0, S.alpha(c, 0.18)); p.line([[0, 0], [L, 0]], C.line, { w: 1.5 }); p.line(q, c, { w: 3 }); p.line([[v.cut, p.box ? lo - pad : 0], [v.cut, hi + pad]], C.text, { w: 1.3, dash: [6, 4] }); if (Math.abs(m[key]) > 0.05) p.label(f1(m[key]), Math.min(9.6, Math.max(0.45, m.x)), m[key], { dy: m[key] > 0 ? -11 : 13, align: 'center', weight: 700 }); p.dot(v.cut, cut, c, 5.5); },
      hover: x => { const y = b.at(x, 1)[key]; return { y: [y], lines: ['x = ' + f1(x) + ' m', key + ' = ' + f1(y) + ' ' + unit] }; } };
  });
  diag('plot', 'V', 'Shear force, V', 'kN', 'a'); diag('plot2', 'M', 'Bending moment, M', 'kN·m', 'b');
  S.start({ update, say: () => 'At ' + f1(v.cut) + ' metres, shear ' + S.$('readouts').children[0].querySelector('dd').textContent + ', moment ' + S.$('readouts').children[1].querySelector('dd').textContent });
})();
