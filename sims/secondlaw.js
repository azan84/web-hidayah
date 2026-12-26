/* Heat engines, refrigerators and entropy: can this machine exist? */
(function () {
  const S = Sim, P = Physics, v = S.vals; let r, flow = 0;
  S.choice('m', { label: 'Machine', value: 'e', options: [['e', 'Heat engine'], ['f', 'Refrigerator']] });
  S.slider('TH', { label: 'Hot side temperature, <i>T<sub>H</sub></i>', min: 300, max: 1500, step: 5, value: 900, unit: 'K' });
  S.slider('TL', { label: 'Cold side temperature, <i>T<sub>L</sub></i>', min: 200, max: 400, step: 5, value: 300, unit: 'K' });
  S.slider('eff', { label: 'Claimed thermal efficiency', min: 0, max: 90, step: 1, value: 40, unit: '%', hint: 'The engine takes in 1,000 kJ of heat.' });
  S.slider('cop', { label: 'Claimed COP', min: 0.5, max: 15, step: 0.1, value: 2, dp: 1, hint: 'COP is heat removed divided by work used. The refrigerator removes 100 kJ.' });
  S.readouts([['ok', 'Can it exist?', true], ['Sg', 'Entropy generated, <i>S</i><sub>gen</sub>'], ['best', 'Best possible'], ['W', 'Work'], ['QH', 'Heat at the hot side'], ['QL', 'Heat at the cold side'], ['lost', 'Work lost to irreversibility']]);
  S.transport({ label: 'Run the machine', resetLabel: 'Reset', reset() { S.apply({ m: 'e', TH: 900, TL: 300, eff: 40, cop: 2 }); }, step(dt) { flow += dt; S.draw(); } });
  const eng = () => v.m === 'e', kJ = x => S.fix(x, 1) + ' kJ', kjk = x => S.fix(x, 3) + ' kJ/K', bestT = b => eng() ? S.fix(b * 100, 1) + '%' : 'COP ' + (isFinite(b) ? S.fix(b, 2) : 'no limit');
  function update(u) {
    const e = eng(); S.ctl.eff.visible(e); S.ctl.cop.visible(!e);
    if (v.TL >= v.TH) S.apply(u === 'TH' ? { TL: Math.min(400, v.TH - 5) } : { TH: v.TL + 5 });
    r = e ? P.engine(v.TH, v.TL, 1000, v.eff / 100) : P.fridge(v.TH, v.TL, 100, v.cop);
    const ok = r.Sgen > 1e-9, rev = Math.abs(r.Sgen) <= 1e-9, no = !ok && !rev, W0 = e ? 1000 * r.best : 100 / r.best;
    S.put('ok', no ? 'No, impossible' : rev ? 'Only if perfect' : 'Yes', no); S.put('Sg', kjk(r.Sgen), no); S.put('best', bestT(r.best)); S.put('W', kJ(r.W) + (e ? ' out' : ' in')); S.put('QH', kJ(r.QH) + (e ? ' in' : ' out')); S.put('QL', kJ(r.QL) + (e ? ' out' : ' in')); S.put('lost', no ? 'not possible' : kJ(Math.abs(W0 - r.W)));
    S.note(no ? 'Energy balances, so the first law is happy. But total entropy would fall, and the second law never allows that. The claim must be wrong.'
      : rev ? 'Total entropy stays the same. This is a reversible (Carnot) machine: a limit to aim for, not something you can build.'
      : e ? 'The hot side loses ' + S.fix(-r.dSH, 3) + ' kJ/K of entropy and the cold side gains ' + S.fix(r.dSL, 3) + '. The extra ' + S.fix(r.Sgen, 3) + ' was created by friction and other losses.' : 'The cold space loses ' + S.fix(-r.dSL, 3) + ' kJ/K of entropy and the room gains ' + S.fix(r.dSH, 3) + '. The gain is larger, so the refrigerator is allowed.', no);
  }
  S.canvas('scene', (g, w, h, C) => {
    const small = w < 520, cx = w * (small ? 0.3 : 0.32), bw = Math.min(210, w * 0.5), my = h / 2, e = eng(), R = Math.min(34, h * 0.13), mx = Math.max(r.QH, r.QL, r.W);
    const box = (y, col, t) => { g.fillStyle = S.alpha(col, 0.22); g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.roundRect(cx - bw / 2, y, bw, 40, 8); g.fill(); g.stroke(); S.text(g, t, cx, y + 20, { align: 'center', color: C.text, weight: 600 }); };
    box(12, C.hot, (e ? 'Hot source, ' : 'Warm room, ') + S.fix(v.TH, 0) + ' K'); box(h - 52, C.cold, (e ? 'Cold sink, ' : 'Cold space, ') + S.fix(v.TL, 0) + ' K');
    const band = (x1, y1, x2, y2, q, col) => { const t = Math.max(1.5, q / mx * 26), L = Math.hypot(x2 - x1, y2 - y1); g.save(); g.lineCap = 'butt'; g.strokeStyle = S.alpha(col, 0.45); g.lineWidth = t; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore(); if (q > 0.01) { const f = (flow * 45 % 26); for (let d = f; d < L - 4; d += 26) { const a = Math.atan2(y2 - y1, x2 - x1), px = x1 + (x2 - x1) * d / L, py = y1 + (y2 - y1) * d / L; g.save(); g.translate(px, py); g.rotate(a); g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-3, -5); g.lineTo(3, 0); g.lineTo(-3, 5); g.stroke(); g.restore(); } } };
    if (e) { band(cx, 54, cx, my - R, r.QH, C.hot); band(cx, my + R, cx, h - 54, r.QL, C.cold); band(cx + R, my, cx + R + w * 0.15, my, r.W, C.a); } else { band(cx, my - R, cx, 54, r.QH, C.hot); band(cx, h - 54, cx, my + R, r.QL, C.cold); band(cx + R + w * 0.15, my, cx + R, my, r.W, C.a); }
    g.fillStyle = C.surface; g.strokeStyle = C.steel; g.lineWidth = 4; g.beginPath(); g.arc(cx, my, R, 0, 7); g.fill(); g.stroke(); S.text(g, e ? 'engine' : 'fridge', cx, my, { align: 'center', color: C.text, weight: 600, size: 12.5 });
    S.text(g, 'QH ' + S.fix(r.QH, 0), cx - 22, (54 + my - R) / 2, { align: 'right', color: C.text, weight: 600 }); S.text(g, 'QL ' + S.fix(r.QL, 0), cx - 22, (my + R + h - 54) / 2, { align: 'right', color: C.text, weight: 600 }); S.text(g, 'W ' + S.fix(r.W, 0), cx + R + w * 0.075, my - 24, { align: 'center', color: C.text, weight: 600 });
    // entropy account
    const x0 = w * (small ? 0.66 : 0.66), aw = w - x0 - 16, mid = x0 + aw / 2, m = Math.max(0.05, Math.abs(r.dSH), Math.abs(r.dSL), Math.abs(r.Sgen)); S.text(g, small ? 'Entropy' : 'Entropy change (kJ/K)', mid, 24, { align: 'center', color: C.text, weight: 600 });
    [['Hot side', r.dSH, C.hot], ['Cold side', r.dSL, C.cold], ['Total', r.Sgen, r.Sgen < -1e-9 ? C.warn : C.a]].forEach((q, i) => { const y = 58 + i * Math.min(80, (h - 80) / 3), l = q[1] / m * aw * 0.48; g.fillStyle = S.alpha(C.text, 0.07); g.fillRect(x0, y + 10, aw, 18); g.fillStyle = q[2]; g.fillRect(Math.min(mid, mid + l), y + 10, Math.abs(l), 18); g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(mid, y + 6); g.lineTo(mid, y + 32); g.stroke(); S.text(g, q[0], x0, y - 2, { color: C.text, size: 12.5 }); S.text(g, S.fix(q[1], 2), x0 + aw, y - 2, { align: 'right', color: C.text, weight: 600, size: 12.5 }); });
  });
  S.chart('plot', () => {
    const e = eng(), f = T => e ? (1 - v.TL / T) * 100 : v.TL / (T - v.TL), lo = v.TL + (e ? 0 : 1), hi = e ? 1500 : Math.max(v.TL + 150, v.TH + 20), top = e ? 100 : 16, pts = []; for (let i = 0; i <= 120; i++) { const T = lo + (hi - lo) * i / 120; pts.push([T, f(T)]); } const y = e ? v.eff : v.cop;
    return { x: { min: v.TL, max: hi, label: e ? 'Hot side temperature (K)' : 'Room temperature (K)' }, y: { min: 0, max: top, label: e ? 'Thermal efficiency (%)' : 'COP of the refrigerator' },
      draw(p) { const C = p.C; p.area(pts, 0, S.alpha(C.a, 0.13)); p.line(pts, C.a, { w: 3 }); p.label('possible', v.TL + (hi - v.TL) * (e ? 0.62 : 0.16), top * (e ? 0.2 : 0.1), { align: 'center', color: C.muted }); p.label('impossible', v.TL + (hi - v.TL) * (e ? 0.2 : 0.7), top * 0.88, { align: 'center', color: C.muted }); p.dot(v.TH, y, r.Sgen < -1e-9 ? C.warn : C.b, 6.5); p.label('your machine', v.TH, y, { dy: -16, align: v.TH > v.TL + (hi - v.TL) * 0.8 ? 'right' : 'center', weight: 600 }); },
      hover: T => T <= lo ? null : { y: [Math.min(top, f(T))], lines: [S.fix(T, 0) + ' K', 'limit: ' + (e ? S.fix(f(T), 1) + '%' : 'COP ' + S.fix(f(T), 2))] } };
  });
  S.start({ update, say: () => S.$('readouts').querySelector('dd').textContent + '. Entropy generated ' + kjk(r.Sgen) + '. Best possible ' + bestT(r.best) });
})();
