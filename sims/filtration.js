/* Cake filtration at constant pressure or constant rate, and cross-flow */
(function () {
  const S = Sim, P = Physics, v = S.vals, TE = 3600, RM = 5e10; let o, xf, now, tEnd = TE;
  const bits = Array.from({ length: 90 }, (_, i) => ({ x: S.rnd(i), y: S.rnd(i + 200), r: 2.5 + (i % 4) }));
  S.choice('m', { label: 'How is the filter run?', value: 'p', options: [['p', 'Constant pressure'], ['r', 'Constant rate'], ['x', 'Cross-flow']] });
  S.slider('dP', { label: 'Pressure drop, Δ<i>P</i>', min: 20, max: 400, step: 5, value: 100, unit: 'kPa' });
  S.slider('J', { label: 'Filtrate rate held at', min: 50, max: 600, step: 10, value: 200, unit: 'L/m²·h' });
  S.slider('u', { label: 'Speed of flow along the membrane', min: 0, max: 4, step: 0.1, value: 2, dp: 1, unit: 'm/s' });
  S.slider('c', { label: 'Solids in the feed', min: 1, max: 40, step: 1, value: 10, unit: 'kg/m³' });
  S.slider('mu', { label: 'Liquid viscosity', min: 0.5, max: 5, step: 0.1, value: 1, dp: 1, unit: 'mPa·s', hint: 'Water at room temperature is about 1.' });
  S.toggle('aid', { label: 'Add a filter aid to the feed', value: false });
  S.toggle('soft', { label: 'Soft cells that squash under pressure', value: false });
  S.slider('t', { label: 'Time', min: 0, max: 60, step: 0.25, value: 20, dp: 1, unit: 'min' });
  S.readouts([['V', 'Filtrate collected', true], ['J', 'Flow rate now'], ['P', 'Pressure drop now'], ['L', 'Cake thickness'], ['R', 'Resistance from the cake']]);
  S.transport({ label: 'Start filtering', before() { if (v.t >= 59.9) S.apply({ t: 0 }); }, reset() { S.apply({ t: 0 }); }, step(dt) { S.apply({ t: v.t + dt * 5 }); S.changed(); return v.t < 60; } });
  const LMH = 3.6e6, alphaOf = dP => 1e11 * (v.aid ? 0.25 : 1) * (v.soft ? Math.pow(Math.max(1, dP / 1e5), v.aid ? 0.4 : 0.8) : 1), thick = M => M / (1100 * 0.35);   // 35% solids by volume
  function at(t) {
    if (v.m === 'p') { const V = P.cakeVolume(t, o), M = V * o.c; return { V, M, J: o.dP / (o.mu * (o.alpha * M + RM)), dP: o.dP, a: o.alpha }; }
    if (v.m === 'r') { const J = v.J / LMH, V = J * t, M = V * o.c; let d = 1e5; if (v.soft) { let lo = 1, hi = 1e13; for (let i = 0; i < 60; i++) { d = Math.sqrt(lo * hi); (o.mu * J * (alphaOf(d) * M + RM) > d) ? lo = d : hi = d; } } else d = P.constRatePressure(t, J, o); return { V, M, J, dP: d, a: alphaOf(d) }; }
    if (v.u < 0.05) { const V = P.cakeVolume(t, o), M = V * o.c; return { V, M, J: o.dP / (o.mu * (o.alpha * M + RM)), dP: o.dP, a: o.alpha }; }
    const i = Math.min(xf.length - 1, Math.sqrt(t / TE) * (xf.length - 1)), a = xf[Math.floor(i)], b = xf[Math.ceil(i)], f = i % 1, m = k => a[k] + (b[k] - a[k]) * f; return { V: m('V'), M: m('M'), J: m('J'), dP: o.dP, a: o.alpha };
  }
  const STALL = 1e6, kPa = d => d > STALL ? 'over 1,000 kPa' : S.fix(d / 1000, 0) + ' kPa';
  function update() {
    S.ctl.dP.visible(v.m !== 'r'); S.ctl.J.visible(v.m === 'r'); S.ctl.u.visible(v.m === 'x');
    o = { mu: v.mu / 1000, c: v.c, Rm: RM, dP: v.dP * 1000 }; o.alpha = alphaOf(v.m === 'r' ? 1e5 : o.dP);
    if (v.m === 'x') xf = P.crossflow(TE, v.u, o, 1500);
    now = at(v.t * 60); const share = o.mu ? now.a * now.M / (now.a * now.M + RM) : 0, J0 = o.dP / (o.mu * RM), hi = now.dP > 4e5;
    S.put('V', S.fix(now.V * 1000, 0) + ' L/m²'); S.put('J', S.fix(now.J * LMH, 0) + ' L/m²·h'); S.put('P', kPa(now.dP), hi); S.put('L', S.fix(thick(now.M) * 1000, 1) + ' mm'); S.put('R', S.fix(share * 100, 0) + '%');
    working();
    S.note(v.t === 0 ? 'The filter is clean. Press Start filtering, or drag the time slider.'
      : v.m === 'p' ? 'The push is constant but the cake keeps getting thicker, so the flow is down to ' + S.fix(now.J / J0 * 100, 0) + '% of where it began.'
      : v.m === 'r' ? (hi ? 'Holding this rate now needs more than 400 kPa. Most filters would stop here so the cake can be removed.' : 'The pump has to push harder every minute to keep the same flow through a thicker cake.')
      : v.u < 0.05 ? 'With no flow along the membrane nothing carries the solids away. This is ordinary cake filtration.' : 'Flow along the membrane sweeps solids away. Once the sweep matches the arrival of solids, the cake stops growing and the flow levels off.', hi && v.m === 'r');
  }
  function working() {
    const t = v.t * 60, m = S.sig(o.mu), L = [], a = S.sig(now.a);
    if (v.m === 'x') { L.push(['Cake on the membrane', 'M = ' + S.sig(now.M) + ' kg/m². The computer adds this up in small time steps, because solids arrive and are swept away together.'], ['Flow', 'J = ΔP/[μ(αM + R<sub>m</sub>)] = ' + S.sig(now.J) + ' m/s = ' + S.fix(now.J * LMH, 0) + ' L/m²·h']); return S.work(L); }
    if (v.m === 'r') { const J = v.J / LMH; L.push(['Rate in SI units', 'J = ' + S.fix(v.J, 0) + '/(3.6 × 10⁶) = ' + S.sig(J) + ' m/s'], ['Filtrate per square metre', 'V = Jt = ' + S.sig(J) + ' × ' + S.fix(t, 0) + ' = ' + S.sig(now.V) + ' m³/m²'], ['Pressure needed', 'ΔP = μJ(αcV + R<sub>m</sub>) = ' + m + ' × ' + S.sig(J) + ' × (' + a + ' × ' + v.c + ' × ' + S.sig(now.V) + ' + 5.00 × 10¹⁰) = ' + S.sig(now.dP) + ' Pa']); return S.work(L); }
    const A = o.mu * o.alpha * o.c / (2 * o.dP), B = o.mu * RM / o.dP;
    S.work([['The two constants', 'slope = μαc/2ΔP = ' + m + ' × ' + a + ' × ' + v.c + '/(2 × ' + S.sig(o.dP) + ') = ' + S.sig(A) + ' s/m²', 'intercept = μR<sub>m</sub>/ΔP = ' + m + ' × 5.00 × 10¹⁰/(' + S.sig(o.dP) + ') = ' + S.sig(B) + ' s/m'], ['Solve for the filtrate', S.sig(A) + ' V² + ' + S.sig(B) + ' V = t = ' + S.fix(t, 0) + ' s, so V = ' + S.sig(now.V) + ' m³/m² = ' + S.fix(now.V * 1000, 0) + ' L/m²'], ['Flow at this moment', 'J = ΔP/[μ(αcV + R<sub>m</sub>)] = ' + S.sig(now.J) + ' m/s = ' + S.fix(now.J * LMH, 0) + ' L/m²·h']]);
  }
  S.canvas('scene', (g, w, h, C) => {
    const x0 = 20, x1 = w - 20, yM = h * 0.62, cakeH = Math.min(h * 0.4, thick(now.M) * 1000 * 2.4), mov = S.playing() ? v.t * 1.1 : v.t * 0.02, fl = Math.min(1, now.J * LMH / 900), cross = v.m === 'x';
    g.fillStyle = S.alpha(C.water, 0.17); g.fillRect(x0, 34, x1 - x0, yM - 34); g.fillStyle = S.alpha(C.water, 0.08); g.fillRect(x0, yM + 9, x1 - x0, h - yM - 43);
    const n = Math.round(12 + v.c * 1.9); g.fillStyle = C.solid;
    for (let i = 0; i < n; i++) { const b = bits[i], H = yM - cakeH - 44; if (H < 8) break; const x = cross ? (b.x + mov * 0.35 * v.u) % 1 : b.x, y = (b.y + (cross ? 0.15 : 1) * mov * (0.12 + fl * 0.5)) % 1; g.beginPath(); g.arc(x0 + 6 + x * (x1 - x0 - 12), 40 + y * H, b.r, 0, 7); g.fill(); }
    if (cakeH > 1) { g.save(); g.beginPath(); g.rect(x0, yM - cakeH, x1 - x0, cakeH); g.clip(); g.fillStyle = S.alpha(C.solid, 0.45); g.fillRect(x0, yM - cakeH, x1 - x0, cakeH); g.fillStyle = C.solid; for (let y = yM - 5, k = 0; y > yM - cakeH - 6; y -= 9, k++) for (let x = x0 + (k % 2 ? 5 : 0); x < x1 + 5; x += 11) { g.beginPath(); if (v.soft) g.ellipse(x, y, 5.6, 3.6, 0, 0, 7); else g.arc(x, y, 4.3, 0, 7); g.fill(); } if (v.aid) { g.fillStyle = C.surface; for (let y = yM - 9, k = 0; y > yM - cakeH; y -= 18, k++) for (let x = x0 + (k % 2 ? 14 : 30); x < x1; x += 34) g.fillRect(x, y, 11, 4); } g.restore(); }
    g.strokeStyle = C.steel; g.lineWidth = 8; g.save(); g.lineCap = 'butt'; g.setLineDash([12, 5]); g.beginPath(); g.moveTo(x0, yM + 4); g.lineTo(x1, yM + 4); g.stroke(); g.restore();
    if (v.t > 0) { const k = Math.round(3 + fl * 14); g.fillStyle = C.water; for (let i = 0; i < k; i++) { const f = (mov * (0.4 + fl) + i * 0.37) % 1; g.beginPath(); g.arc(x0 + (i + 0.5) / k * (x1 - x0), yM + 16 + f * (h - yM - 60), 3.5, 0, 7); g.fill(); } }
    if (cross && v.u > 0.05) S.arrow(g, x0 + 10, 50, x0 + 10 + 26 * v.u, 50, C.c, 4);
    S.text(g, 'Feed', x0, 18, { color: C.text, weight: 600 }); S.text(g, kPa(now.dP) + ' push', x1, 18, { align: 'right', color: C.text, weight: 600 });
    if (cakeH > 20) S.text(g, 'Cake ' + S.fix(thick(now.M) * 1000, 1) + ' mm', (x0 + x1) / 2, yM - cakeH / 2, { align: 'center', color: C.text, weight: 600, halo: true });
    S.text(g, 'Clear filtrate', x0, h - 16, { color: C.text, weight: 600 }); S.text(g, S.fix(v.t, 1) + ' min', x1, h - 16, { align: 'right', color: C.text, weight: 600 });
  });
  S.chart('plot', () => {
    const rate = v.m === 'r', f = t => { const q = at(t * 60); return rate ? q.dP / 1000 : q.J * LMH; }, pts = []; for (let t = 0; t <= 60; t += 0.5) pts.push([t, f(t)]);
    const dead = v.m === 'x' ? pts.map(q => [q[0], o.dP / (o.mu * (o.alpha * o.c * P.cakeVolume(q[0] * 60, o) + RM)) * LMH]) : null, top = rate ? Math.min(STALL / 1000, Math.max(100, pts[pts.length - 1][1] * 1.08)) : Math.max(100, f(2) * 1.35); S.$('legend').hidden = !dead;
    return { x: { min: 0, max: 60, label: 'Time (min)' }, y: { min: 0, max: top, label: rate ? 'Pressure drop needed (kPa)' : 'Filtrate flow (L/m²·h)' },
      draw(p) { const C = p.C; if (dead) p.line(dead, C.b, { w: 2.5, dash: [7, 5] }); p.line(pts, S.alpha(C.a, 0.35), { w: 2 }); p.line(pts.filter(q => q[0] <= v.t), C.a, { w: 3.5 }); p.clip(() => p.dot(v.t, Math.min(top, f(v.t)), C.a, 6)); if (!rate) p.label('starts at ' + S.fix(f(0), 0) + ', above this chart', 2.5, top * 0.95, { size: 12, color: C.muted }); },
      hover: t => { const y = f(t), l = [S.fix(t, 0) + ' min', S.fix(y, 0) + (rate ? ' kPa' : ' L/m²·h')]; if (dead) l.push('without cross-flow: ' + S.fix(dead[Math.round(t * 2)][1], 0)); return { y: y <= top ? [y] : [], lines: l }; } };
  });
  S.chart('plot2', () => {
    const cp = v.m === 'p', V = Math.max(0.02, cp ? P.cakeVolume(TE, o) : at(TE).V), pts = []; for (let i = 1; i <= 60; i++) { const q = V * i / 60; pts.push([q, cp ? P.cakeTime(q, o) / q : 0]); }
    const b = o.mu * RM / o.dP, slope = o.mu * o.alpha * o.c / (2 * o.dP), top = pts[59][1] * 1.12;
    S.$('lin').hidden = !cp; S.$('linNums').textContent = 'Now: slope = ' + S.sig(slope) + ' s/m², intercept = ' + S.sig(b) + ' s/m.'; return { x: { min: 0, max: V * 1.02, label: 'Filtrate collected, V (m³/m²)' }, y: { min: 0, max: cp ? top : 1, label: 't / V (s/m)' },
      draw(p) { if (!cp) return; p.line([[0, b]].concat(pts), p.C.c, { w: 3 }); if (now.V > 0) p.dot(now.V, P.cakeTime(now.V, o) / now.V, p.C.c, 6); p.label('slope = μαc / 2ΔP', V * 0.48, top * 0.28, { dx: 24, size: 13 }); },
      hover: x => { const y = P.cakeTime(x, o) / x; return x > 0.001 && cp ? { y: [y], lines: ['V = ' + S.sig(x) + ' m³/m²', 't/V = ' + S.sig(y) + ' s/m'] } : null; } };
  });
  S.start({ update, say: () => 'After ' + S.fix(v.t, 0) + ' minutes: ' + S.fix(now.V * 1000, 0) + ' litres per square metre collected, flow ' + S.fix(now.J * LMH, 0) + ', pressure drop ' + kPa(now.dP) });
})();
