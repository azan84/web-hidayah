/* Boundary work and the first law for air in a cylinder */
(function () {
  const S = Sim, P = Physics, v = S.vals, V1 = 0.1;
  let r, n; const dots = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28 }));
  const NAMES = { p: 'constant pressure', t: 'constant temperature', a: 'adiabatic', n: 'polytropic', v: 'rigid tank' };
  S.choice('path', { label: 'How does the gas change?', value: 'p', options: [['p', 'Constant pressure'], ['t', 'Constant temperature'], ['a', 'Adiabatic'], ['n', 'Polytropic'], ['v', 'Rigid tank']] });
  S.slider('P1', { label: 'Starting pressure', min: 100, max: 500, step: 10, value: 200, unit: 'kPa' });
  S.slider('n', { label: 'Exponent <i>n</i> in <i>PV<sup>n</sup></i>', min: 0.2, max: 1.8, step: 0.05, value: 1.25, dp: 2 });
  S.slider('V2', { label: 'Final volume', min: 0.03, max: 0.3, step: 0.005, value: 0.3, dp: 3, unit: 'm³', hint: 'Starts at 0.100 m³ and 300 K. Go below 0.100 to compress.' });
  S.slider('ratio', { label: 'Final pressure', min: 0.5, max: 3, step: 0.05, value: 2, fmt: x => S.fix(x * v.P1, 0), unit: 'kPa' });
  S.readouts([['W', 'Work done by the gas, <i>W</i>', true], ['Q', 'Heat added, <i>Q</i>'], ['dU', 'Change in internal energy, Δ<i>U</i>'], ['T2', 'Temperature'], ['P2', 'Pressure']]);
  let anim = 1;
  S.transport({ label: 'Run the process', before() { if (anim >= 1) anim = 0; }, reset() { anim = 1; S.apply({ path: 'p', P1: 200, n: 1.25, V2: 0.3, ratio: 2 }); }, step(dt) { anim = Math.min(1, anim + dt / 2.5); S.changed(); return anim < 1; } });
  const kJ = x => S.fix(Math.abs(x) < 1e-9 ? 0 : x, 1) + ' kJ';
  function at(f) { return v.path === 'v' ? P.rigidTank(v.P1, V1, 300, v.P1 * (1 + (v.ratio - 1) * f)) : P.polytropic(v.P1, V1, 300, n, V1 + (v.V2 - V1) * f); }

  function update(u) {
    const rigid = v.path === 'v'; if (u) anim = 1;
    S.ctl.n.visible(v.path === 'n'); S.ctl.V2.visible(!rigid); S.ctl.ratio.visible(rigid); S.ctl.ratio.show();
    n = { p: 0, t: 1, a: P.AIR.k, n: v.n, v: 0 }[v.path]; r = at(1); const c = at(anim);
    S.put('W', kJ(c.W)); S.put('Q', kJ(c.Q)); S.put('dU', kJ(c.dU)); S.put('T2', S.fix(c.T2, 0) + ' K'); S.put('P2', S.fix(c.P2, 0) + ' kPa');
    const up = v.V2 > V1 + 1e-6, still = Math.abs(v.V2 - V1) < 1e-6;
    S.note(rigid ? 'The walls cannot move, so no boundary work is done. All of the heat goes into (or comes out of) internal energy.'
      : still ? 'The volume has not changed, so there is no boundary work. Move the final volume slider.'
      : v.path === 't' ? 'The temperature is fixed, so an ideal gas keeps the same internal energy. ' + (up ? 'Every kilojoule of heat added leaves again as work.' : 'The work you put in has to leave as heat.')
      : v.path === 'a' ? 'The cylinder is insulated, so Q is zero. ' + (up ? 'The gas pays for the work out of its own internal energy and cools down.' : 'All the work you put in stays in the gas, so it heats up.')
      : v.path === 'p' ? (up ? 'The heat does two jobs: it pushes the piston and it warms the gas. That is why c<sub>p</sub> is larger than c<sub>v</sub>.' : 'The gas is being cooled at constant pressure, so it shrinks and the surroundings do work on it.')
      : up ? 'The gas expands and does work. A larger n makes the pressure fall faster, which leaves less area under the curve.' : 'The gas is being compressed, so work done by the gas is negative.');
  }

  S.canvas('scene', (g, w, h, C) => {
    const q = at(anim), small = w < 520, x0 = 26, y0 = 62, ch = Math.min(130, h * 0.44), len = w * (small ? 0.46 : 0.5), gasW = v.path === 'v' ? len * 0.45 : Math.max(18, q.V2 / 0.3 * len), t = performance.now() / 1000;
    const warm = Math.max(-1, Math.min(1, (q.T2 - 300) / 350));
    g.fillStyle = S.alpha(warm >= 0 ? C.hot : C.cold, 0.1 + 0.42 * Math.abs(warm)); g.fillRect(x0, y0, gasW, ch);
    g.fillStyle = C.text; const mv = S.playing() ? t * Math.sqrt(q.T2 / 300) : 0;
    dots.forEach(d => { const px = x0 + 5 + (gasW - 10) * Math.abs((d.x * 2 + mv * 0.35 * Math.cos(d.a) + 20) % 2 - 1), py = y0 + 5 + (ch - 10) * Math.abs((d.y * 2 + mv * 0.5 * Math.sin(d.a) + 20) % 2 - 1); g.globalAlpha = 0.65; g.beginPath(); g.arc(px, py, 2.3, 0, 7); g.fill(); }); g.globalAlpha = 1;
    g.strokeStyle = C.steel; g.lineWidth = 6; g.beginPath();
    if (v.path === 'v') g.rect(x0 - 3, y0 - 3, gasW + 6, ch + 6); else { g.moveTo(x0 + len + 22, y0 - 3); g.lineTo(x0 - 3, y0 - 3); g.lineTo(x0 - 3, y0 + ch + 3); g.lineTo(x0 + len + 22, y0 + ch + 3); } g.stroke();
    if (v.path === 'a') { g.save(); g.strokeStyle = S.alpha(C.solid, 0.8); g.lineWidth = 7; g.setLineDash([3, 7]); g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0 + len + 22, y0 - 13); g.lineTo(x0 - 13, y0 - 13); g.lineTo(x0 - 13, y0 + ch + 13); g.lineTo(x0 + len + 22, y0 + ch + 13); g.stroke(); g.restore(); }
    if (v.path !== 'v') { g.fillStyle = C.steel; g.fillRect(x0 + gasW, y0 + 1, 13, ch - 2); g.fillRect(x0 + gasW + 13, y0 + ch / 2 - 5, Math.max(12, len * 0.24), 10); }
    S.text(g, 'Air, ' + S.fix(r.m, 3) + ' kg' + (v.path === 'a' ? ', insulated' : ''), x0, 24, { color: C.text, weight: 600 });
    S.text(g, S.fix(q.P2, 0) + ' kPa    ' + S.fix(q.T2, 0) + ' K    ' + S.fix(q.V2, 3) + ' m³', x0, y0 + ch + 32, { color: C.text, size: 14 });
    // energy account: Q = W + dU
    const bx = w * (small ? 0.62 : 0.68), bw = w - bx - 18, rows = [['Q', q.Q, C.b], ['W', q.W, C.a], ['ΔU', q.dU, C.c]], mx = Math.max(10, Math.abs(r.Q), Math.abs(r.W), Math.abs(r.dU)), mid = bx + bw / 2;
    S.text(g, small ? 'Q = W + ΔU' : 'Energy account: Q = W + ΔU', small ? w - 14 : mid, 24, { align: small ? 'right' : 'center', color: C.text, weight: 600 });
    rows.forEach((o, i) => { const y = 62 + i * Math.min(66, (h - 90) / 3), l = o[1] / mx * bw * 0.48; g.fillStyle = S.alpha(C.text, 0.07); g.fillRect(bx, y + 9, bw, 18); g.fillStyle = o[2]; g.fillRect(Math.min(mid, mid + l), y + 9, Math.abs(l), 18); g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(mid, y + 5); g.lineTo(mid, y + 31); g.stroke(); S.text(g, o[0], bx, y - 3, { color: C.text, weight: 600 }); S.text(g, kJ(o[1]), bx + bw, y - 3, { align: 'right', color: C.text }); });
    if (h > 240) S.text(g, small ? '− left, + right' : 'negative to the left, positive to the right', mid, h - 14, { align: 'center', size: 12 });
  });

  const curve = (k, V2) => Array.from({ length: 61 }, (_, i) => { const V = V1 + (V2 - V1) * i / 60; return [V, v.P1 * Math.pow(V1 / V, k)]; });
  S.chart('plot', () => {
    const rigid = v.path === 'v', top = 1.12 * Math.max(v.P1 * 1.1, r.P2, rigid ? 0 : v.P1 * Math.pow(V1 / v.V2, P.AIR.k));
    S.$('legend').children[0].textContent = rigid ? 'Your path (no area, so no work)' : 'Your path, area = work'; S.$('legend').children[1].hidden = rigid;
    return {
      x: { min: 0, max: 0.32, label: 'Volume (m³)' }, y: { min: 0, max: top, label: 'Pressure (kPa)' },
      draw(p) {
        const C = p.C;
        if (!rigid) {
          [[0, 'p'], [1, 't'], [P.AIR.k, 'a']].forEach(([k, id]) => { if (id !== v.path) { const c = curve(k, v.V2); p.line(c, C.muted, { w: 1.3, dash: [4, 4] }); } });
          const c = curve(n, V1 + (v.V2 - V1) * anim); p.area(c, 0, S.alpha(C.a, 0.2)); p.line(curve(n, v.V2), S.alpha(C.a, 0.4), { w: 2 }); p.line(c, C.a, { w: 3.5 });
          if (Math.abs(v.V2 - V1) > 0.06) p.label('W', (V1 + v.V2) / 2, Math.min(v.P1, r.P2) * 0.42, { align: 'center', weight: 700, size: 16 });
        } else p.line([[V1, v.P1], [V1, at(anim).P2]], C.a, { w: 3.5 });
        const q = at(anim); p.dot(V1, v.P1, C.text, 5); p.label('1', V1, v.P1, { dy: -16, align: 'center', weight: 700 }); p.dot(q.V2, q.P2, C.b, 6); if (anim === 1) p.label('2', q.V2, q.P2, { dy: rigid && q.P2 < v.P1 ? 17 : -16, align: 'center', weight: 700 });
      },
      hover: rigid ? null : x => { const a = Math.min(V1, v.V2), b = Math.max(V1, v.V2); if (x < a || x > b) return null; const y = v.P1 * Math.pow(V1 / x, n); return { y: [y], lines: ['V = ' + S.fix(x, 3) + ' m³', 'P = ' + S.fix(y, 0) + ' kPa', 'W so far = ' + kJ(P.polytropic(v.P1, V1, 300, n, x).W)] }; }
    };
  });
  S.start({ update, onPreset() { anim = 1; }, say: () => NAMES[v.path] + ': work ' + kJ(r.W) + ', heat ' + kJ(r.Q) + ', internal energy change ' + kJ(r.dU) });
})();
