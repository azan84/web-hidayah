/* Boiling water at constant pressure: cylinder view and T-v diagram */
(function () {
  const S = Sim, P = Physics, v = S.vals, K = 273.15;
  const dome = P.dome(120), H0 = 20;
  let st, sat, hMax, bub = [], path = [];
  for (let i = 0; i < 46; i++) bub.push({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 5, s: 0.4 + Math.random() });
  const hStart = p => P.region1(H0 + K, p).h, hEnd = p => P.region2(600 + K, p).h;
  const liq = q => q.phase === 'liquid', vap = q => q.phase === 'vapour';

  S.slider('p', { label: 'Pressure', min: 0.01, max: 15, value: 0.1, log: true, fmt: x => x < 1 ? S.sig(x * 1000) + ' kPa' : S.sig(x) + ' MPa', hint: 'The weight on the piston sets this.' });
  S.slider('q', { label: 'Heat added', min: 0, max: hEnd(0.1) - hStart(0.1), value: 0, step: 1, unit: 'kJ/kg', hint: 'Starting from liquid water at 20 °C.' });
  const jump = document.createElement('div'); jump.className = 'jump';
  [['Saturated liquid', 'hf'], ['Saturated vapour', 'hg']].forEach(([t, k]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; b.addEventListener('click', () => { S.setPlay(false); S.apply({ q: P.sat(v.p)[k] - hStart(v.p) }); S.changed(); }); jump.append(b); });
  S.$('controls').append(jump);
  S.readouts([['phase', 'The water is now', true], ['T', 'Temperature'], ['Ts', 'Boiling point at this pressure'], ['x', 'Quality, <i>x</i>'], ['v', 'Specific volume, <i>v</i>'], ['u', 'Internal energy, <i>u</i>'], ['h', 'Enthalpy, <i>h</i>'], ['s', 'Entropy, <i>s</i>']]);
  S.transport({ label: 'Heat the water', before() { if (v.q >= hMax - hStart(v.p) - 1) S.apply({ q: 0 }); }, reset() { S.apply({ q: 0 }); },
    step(dt) { const top = hMax - hStart(v.p); S.apply({ q: v.q + dt * top / 14 }); S.changed(); return v.q < top - 0.01; } });

  function update(u) {
    const a = hStart(v.p), b = hEnd(v.p); hMax = b; S.ctl.q.limits(0, b - a);
    sat = P.sat(v.p); let h = a + v.q; [sat.hf, sat.hg].forEach(k => { if (Math.abs(h - k) < 1e-6) h = k; });
    st = P.stateFrom(v.p, 'h', h);
    const row = { p: v.p < 1 ? S.sig(v.p * 1000) + ' kPa' : S.sig(v.p) + ' MPa', T: S.fix(sat.T - K, 1), vf: sat.vf.toFixed(6), vg: S.sig(sat.vg, 4), uf: S.fix(sat.hf - sat.vf * v.p * 1000, 1), ug: S.fix(sat.hg - sat.vg * v.p * 1000, 1), hf: S.fix(sat.hf, 1), hfg: S.fix(sat.hg - sat.hf, 1), hg: S.fix(sat.hg, 1), sf: S.fix(sat.sf, 4), sg: S.fix(sat.sg, 4) };
    S.$('sat').tBodies[0].rows[0].replaceChildren(...Object.values(row).map(x => { const d = document.createElement('td'); d.textContent = x; return d; }));
    if (u === 'p' || !path.length || path.p !== v.p) {
      path = []; for (let i = 0; i <= 160; i++) { const q = P.stateFrom(v.p, 'h', a + i / 160 * (b - a)); path.push([q.v, q.T - K, q]); } path.p = v.p;
    }
    S.put('phase', liq(st) ? 'Compressed liquid' : vap(st) ? 'Superheated vapour' : st.x === 0 ? 'Saturated liquid' : st.x === 1 ? 'Saturated vapour' : 'Liquid and vapour mixture');
    S.put('T', S.fix(st.T - K, 1) + ' °C'); S.put('Ts', S.fix(sat.T - K, 1) + ' °C');
    S.put('x', st.x == null ? 'not defined' : S.fix(st.x, 3)); S.put('v', S.sig(st.v, 4) + ' m³/kg'); S.put('u', S.fix(st.h - st.v * v.p * 1000, 0) + ' kJ/kg'); S.put('h', S.fix(st.h, 0) + ' kJ/kg'); S.put('s', S.fix(st.s, 3) + ' kJ/kg·K');
    S.note(liq(st) ? 'All the heat is raising the temperature. The volume barely changes, so the line on the chart is almost vertical.'
      : vap(st) ? 'The last drop has gone. Heat raises the temperature again, and the vapour expands as it warms.'
      : st.x === 0 ? 'The water is about to boil. It is still all liquid, so x = 0. Any more heat makes the first bubble.' : st.x === 1 ? 'The last drop has just gone. It is all vapour, so x = 1. Any more heat makes it superheated.'
      : 'The temperature has stopped rising. Every kilojoule now goes into turning liquid into vapour: ' + S.fix(st.x * 100, 0) + '% of the mass has changed so far.');
  }

  S.canvas('scene', (g, w, h, C) => {
    const cw = Math.min(210, w * 0.42), x0 = w * 0.5 - cw / 2, base = h - 52, top = 34, full = base - top - 34;
    const frac = Math.min(1, Math.max(0, Math.log(st.v / 0.001) / Math.log(path[path.length - 1][0] / 0.001))), hPist = full * (0.24 + 0.74 * frac), yP = base - hPist;
    const x = liq(st) ? 0 : vap(st) ? 1 : st.x, liqH = full * 0.24 * (1 - x), yL = base - liqH;
    const t = performance.now() / 1000, heat = Math.max(0, Math.min(1, (st.T - 293) / 500));
    g.fillStyle = S.alpha(C.water, 0.12 + 0.12 * (1 - heat)); g.fillRect(x0, yP, cw, hPist);
    if (heat > 0.1) { g.fillStyle = S.alpha(C.hot, 0.16 * heat); g.fillRect(x0, yP, cw, hPist); }
    if (liqH > 0.5) { g.fillStyle = S.alpha(C.water, 0.85); g.fillRect(x0, yL, cw, liqH); }
    const move = S.playing() ? t : 0;
    if (!liq(st)) {                       // vapour molecules, count follows x
      const n = Math.round(46 * Math.max(0.05, x)); g.fillStyle = S.alpha(C.water, 0.9);
      for (let i = 0; i < n; i++) { const b = bub[i], H = yL - yP - 14; if (H < 6) break; const px = x0 + 8 + (cw - 16) * Math.abs(((b.x + move * 0.13 * b.s) % 2) - 1), py = yP + 8 + H * Math.abs(((b.y * 2 + move * 0.21 * b.s) % 2) - 1); g.beginPath(); g.arc(px, py, 2.2, 0, 7); g.fill(); }
    }
    if (st.phase === 'mix' && liqH > 6) { // boiling bubbles
      g.strokeStyle = C.surface; g.lineWidth = 1.5;
      for (let i = 0; i < 22; i++) { const b = bub[i], f = (b.y + move * 0.6 * b.s) % 1; if (b.r * 2 > liqH) continue; g.beginPath(); g.arc(x0 + 10 + (cw - 20) * b.x, base - b.r - f * (liqH - b.r * 2), b.r * (0.5 + f / 2), 0, 7); g.stroke(); }
    }
    g.strokeStyle = C.steel; g.lineWidth = 6; g.beginPath(); g.moveTo(x0 - 3, top - 6); g.lineTo(x0 - 3, base + 3); g.lineTo(x0 + cw + 3, base + 3); g.lineTo(x0 + cw + 3, top - 6); g.stroke();
    g.fillStyle = C.steel; g.fillRect(x0 + 1, yP - 13, cw - 2, 13);
    const k = (Math.log10(v.p) + 2) / 3.2, bw = 34 + 70 * k, bh = 12 + 12 * k; g.fillRect(x0 + cw / 2 - bw / 2, yP - 13 - bh, bw, bh);
    const pl = v.p < 1 ? S.sig(v.p * 1000) + ' kPa' : S.sig(v.p) + ' MPa';
    S.text(g, pl, x0 - 16, yP - 14, { align: 'right', color: C.text, weight: 600 }); S.text(g, S.fix(st.T - K, 0) + ' °C', x0 + cw + 16, yP + hPist / 2, { color: C.text, weight: 600, size: 17 });
    if (st.phase === 'mix') { if (liqH > 14) S.text(g, 'liquid', x0 - 16, yL + liqH / 2, { align: 'right' }); if (yL - yP > 24) S.text(g, 'vapour', x0 - 16, (yL + yP) / 2 + 6, { align: 'right' }); }
    for (let i = 0; i < 5; i++) {         // burner
      const fx = x0 + cw * (0.14 + 0.18 * i), fh = S.playing() ? 24 + 5 * Math.sin(t * 9 + i * 2) : 12, by = base + 40; g.fillStyle = S.playing() ? C.b : S.alpha(C.steel, 0.5);
      g.beginPath(); g.moveTo(fx - 7, by); g.quadraticCurveTo(fx - 7, by - fh * 0.5, fx, by - fh); g.quadraticCurveTo(fx + 7, by - fh * 0.5, fx + 7, by); g.fill();
    }
    S.text(g, 'height not to scale', w - 10, 16, { align: 'right', size: 12 });
  });

  S.chart('plot', () => ({
    x: { min: 0.001, max: 100, log: true, label: 'Specific volume, v (m³/kg), log scale', fmt: x => x < 0.01 ? '0.001' : String(+x.toPrecision(1)) },
    y: { min: 0, max: 600, label: 'Temperature (°C)' },
    draw(p) {
      const C = p.C, f = dome.map(d => [d.vf, d.T - K]), g = dome.map(d => [d.vg, d.T - K]);
      p.area(f.concat(g.slice().reverse()), 0, S.alpha(C.a, 0.1)); p.line(f, C.a, { w: 2 }); p.line(g, C.a, { w: 2 });
      p.line(path, C.muted, { w: 1.5, dash: [5, 4] });
      p.line(path.filter(q => q[2].h <= st.h).concat([[st.v, st.T - K]]), C.b, { w: 3.5 });
      p.label('liquid', 0.001, 470, { dx: 5, size: 12, color: C.muted }); p.label('liquid + vapour', 0.09, 60, { align: 'center', size: 12, color: C.muted }); p.label('superheated vapour', 12, 330, { align: 'center', size: 12, color: C.muted });
      p.dot(1 / 322, 373.9, C.a, 4); p.label('critical point', 1 / 322, 373.9, { dy: -15, dx: p.box.w < 400 ? -34 : 6, size: 12, color: C.muted });
      p.dot(st.v, st.T - K, C.b, 6);
    },
    hover(x) { if (x < path[0][0] || x > path[path.length - 1][0]) return null; let b = path[0]; path.forEach(q => { if (Math.abs(Math.log(q[0] / x)) < Math.abs(Math.log(b[0] / x))) b = q; }); const q = b[2]; return { x: b[0], y: [b[1]], lines: [S.fix(b[1], 1) + ' °C', S.sig(b[0]) + ' m³/kg', q.x == null ? (q.phase === 'liquid' ? 'liquid' : 'vapour') : 'x = ' + S.fix(q.x, 2)] }; }
  }));
  S.start({ update, say: () => S.$('readouts').querySelector('dd').textContent + ', ' + S.fix(st.T - K, 0) + ' degrees Celsius' + (st.x == null ? '' : ', quality ' + S.fix(st.x, 2)) });
})();
