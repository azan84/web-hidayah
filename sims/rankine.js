/* Steam power plant: schematic, T-s diagram, state table */
(function () {
  const S = Sim, P = Physics, v = S.vals, K = 273.15, dome = P.dome(120); let r, flow = 0;
  S.slider('pb', { label: 'Boiler pressure', min: 1, max: 15, step: 0.5, value: 8, dp: 1, unit: 'MPa' });
  S.slider('T3', { label: 'Turbine inlet temperature', min: 300, max: 620, step: 5, value: 500, unit: '°C' });
  S.slider('pc', { label: 'Condenser pressure', min: 5, max: 100, value: 10, log: true, fmt: x => S.sig(x, 2), unit: 'kPa' });
  S.slider('et', { label: 'Turbine isentropic efficiency', min: 60, max: 100, step: 1, value: 85, unit: '%', hint: 'Real work compared with a perfect turbine. 100% is ideal.' });
  S.slider('ep', { label: 'Pump isentropic efficiency', min: 40, max: 100, step: 1, value: 80, unit: '%' });
  S.toggle('rh', { label: 'Reheat the steam halfway', value: false });
  S.slider('pr', { label: 'Reheat pressure', min: 0.1, hint: 'Where the first turbine stops and the steam goes back to the boiler.', max: 8, step: 0.1, value: 2, dp: 1, unit: 'MPa' });
  S.readouts([['eta', 'Thermal efficiency', true], ['w', 'Net work'], ['q', 'Heat added'], ['x', 'Steam quality at turbine exit'], ['bwr', 'Share of work used by pump'], ['c', 'Carnot limit'], ['m', 'Steam needed for 100 MW']]);
  S.transport({ label: 'Run the plant', resetLabel: 'Reset', reset() { S.apply({ pb: 8, T3: 500, pc: 10, et: 85, ep: 80, rh: false, pr: 2 }); }, step(dt) { flow += dt; S.draw(); } });
  const pct = (x, d) => S.fix(x * 100, d == null ? 1 : d) + '%';
  const ptxt = p => p < 1 ? S.sig(p * 1000, 3) + ' kPa' : S.fix(p, 1) + ' MPa';

  function update() {
    S.ctl.pr.visible(v.rh); S.ctl.pr.limits(0.1, Math.min(8, v.pb * 0.7));
    const boil = P.tsat(v.pb) - K, low = Math.max(300, Math.ceil((boil + 1) / 5) * 5), moved = v.T3 < low; S.ctl.T3.limits(low, 620);
    r = P.rankine({ pb: v.pb, pc: v.pc / 1000, T3: v.T3 + K, etaT: v.et / 100, etaP: v.ep / 100, reheat: v.rh, pr: v.pr });
    const wet = r.x != null && r.x < 0.9;
    S.put('eta', pct(r.eta)); S.put('w', S.fix(r.wnet, 0) + ' kJ/kg'); S.put('q', S.fix(r.qin, 0) + ' kJ/kg'); S.put('x', r.x == null ? 'dry (superheated)' : S.fix(r.x, 3), wet);
    S.put('bwr', pct(r.wp / r.wt)); S.put('c', pct(r.carnot)); S.put('m', S.fix(100000 / r.wnet, 1) + ' kg/s');
    S.note((moved ? 'At this pressure water boils at ' + S.fix(boil, 0) + ' °C, so the turbine inlet has been raised to ' + low + ' °C. ' : '') + (wet ? pct(1 - r.x, 0) + ' of the steam leaving the turbine is liquid. Droplets above about 10% wear the blades. Try hotter steam or reheat.'
      : 'Of every 100 units of heat from the fuel, about ' + S.fix(r.eta * 100, 0) + ' become work and ' + S.fix(100 - r.eta * 100, 0) + ' leave through the condenser.'), wet || moved);
    work();
    const tb = S.$('states').tBodies[0]; tb.replaceChildren(...r.states.map((s, i) => { const tr = document.createElement('tr'), n = i + 1;
      [n + '. ' + ['Leaving condenser', 'Leaving pump', 'Entering turbine', v.rh ? 'Leaving first turbine' : 'Leaving turbine', 'After reheat', 'Leaving second turbine'][i], ptxt(s.p), S.fix(s.T - K, 1), S.fix(s.h, 1), S.fix(s.s, 4), s.x == null ? (s.phase === 'liquid' ? 'liquid' : 'superheated') : S.fix(s.x, 3)].forEach((c, j) => { const d = document.createElement(j ? 'td' : 'th'); if (!j) d.scope = 'row'; d.textContent = c; tr.append(d); }); return tr; }));
  }

  /* the same calculation a student would write out, with the current numbers */
  function work() {
    const s = r.states, f = (x, d) => S.fix(x, d == null ? 1 : d), eT = f(v.et / 100, 2), eP = f(v.ep / 100, 2), L = [];
    L.push(['Pump work', 'w<sub>pump</sub> = v₁(P₂ − P₁)/η<sub>P</sub> = ' + s[0].v.toFixed(6) + ' × (' + f(v.pb * 1000, 0) + ' − ' + f(v.pc, 1) + ')/' + eP + ' = ' + f(r.wp) + ' kJ/kg']);
    L.push(['State 2', 'h₂ = h₁ + w<sub>pump</sub> = ' + f(s[0].h) + ' + ' + f(r.wp) + ' = ' + f(s[1].h) + ' kJ/kg']);
    const turb = (i, name) => L.push([name, 'Ideal exit: s<sub>' + (i + 2) + 's</sub> = s<sub>' + (i + 1) + '</sub> = ' + f(s[i].s, 4) + ', which gives h<sub>' + (i + 2) + 's</sub> = ' + f(s[i + 1].hs) + ' kJ/kg', 'Real exit: h<sub>' + (i + 2) + '</sub> = h<sub>' + (i + 1) + '</sub> − η<sub>T</sub>(h<sub>' + (i + 1) + '</sub> − h<sub>' + (i + 2) + 's</sub>) = ' + f(s[i].h) + ' − ' + eT + ' × (' + f(s[i].h) + ' − ' + f(s[i + 1].hs) + ') = ' + f(s[i + 1].h) + ' kJ/kg']);
    turb(2, v.rh ? 'First turbine' : 'Turbine'); if (v.rh) turb(4, 'Second turbine');
    L.push(['Turbine work', v.rh ? 'w<sub>turb</sub> = (h₃ − h₄) + (h₅ − h₆) = ' + f(r.wt) + ' kJ/kg' : 'w<sub>turb</sub> = h₃ − h₄ = ' + f(r.wt) + ' kJ/kg']);
    L.push(['Heat added', v.rh ? 'q<sub>in</sub> = (h₃ − h₂) + (h₅ − h₄) = ' + f(r.qin) + ' kJ/kg' : 'q<sub>in</sub> = h₃ − h₂ = ' + f(s[2].h) + ' − ' + f(s[1].h) + ' = ' + f(r.qin) + ' kJ/kg']);
    L.push(['Efficiency', 'η<sub>th</sub> = (w<sub>turb</sub> − w<sub>pump</sub>)/q<sub>in</sub> = (' + f(r.wt) + ' − ' + f(r.wp) + ')/' + f(r.qin) + ' = ' + pct(r.eta)]);
    S.work(L);
  }

  S.canvas('scene', (g, w, h, C) => {
    const L = w * 0.17, Rr = w * 0.8, T = 58, B = h - 50, bw = Math.min(92, w * 0.2), bh = B - T - 24, small = w < 520, mid = (L + Rr) / 2, rc = T + Math.min(98, B - T - 62);
    const pipe = (pts, col) => {
      g.strokeStyle = S.alpha(col, 0.35); g.lineWidth = 9; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
      g.save(); g.strokeStyle = col; g.lineWidth = 4; g.setLineDash([4, 14]); g.lineDashOffset = -flow * 46; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
    };
    pipe([[L, T + 12], [L, T - 14], [Rr - 22, T - 14], [Rr - 22, T + 22]], C.hot);
    pipe([[Rr + 26, T + 60], [Rr + 26, B - 42]], C.cold);
    pipe([[Rr - 30, B - 14], [mid + 16, B - 14]], C.cold); pipe([[mid - 16, B - 14], [L, B - 14], [L, B - 26]], C.water);
    if (v.rh) { pipe([[Rr + 2, T + 70], [Rr + 2, rc], [L + bw / 2 + 6, rc]], C.solid); pipe([[L + bw / 2 + 6, Math.min(T + 64, rc - 22)], [mid + 20, Math.min(T + 64, rc - 22)], [mid + 20, T + 36], [Rr - 30, T + 36]], C.hot); }
    g.fillStyle = C.surface; g.strokeStyle = C.steel; g.lineWidth = 3;
    g.beginPath(); g.roundRect(L - bw / 2, T + 10, bw, bh, 8); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { const fx = L - bw * 0.3 + bw * 0.2 * i, fh = 26 + (S.playing() ? 6 * Math.sin(flow * 9 + i * 2) : 0), by = T + bh; g.fillStyle = C.b; g.beginPath(); g.moveTo(fx - 7, by); g.quadraticCurveTo(fx - 7, by - fh / 2, fx, by - fh); g.quadraticCurveTo(fx + 7, by - fh / 2, fx + 7, by); g.fill(); }
    S.text(g, 'Boiler', L, T + 34, { align: 'center', color: C.text, weight: 600 });
    g.fillStyle = C.surface; g.beginPath(); g.moveTo(Rr - 34, T + 22); g.lineTo(Rr + 40, T); g.lineTo(Rr + 40, T + 78); g.lineTo(Rr - 34, T + 56); g.closePath(); g.fill(); g.stroke();
    S.text(g, 'Turbine', Rr + 3, T + 39, { align: 'center', color: C.text, weight: 600 });
    g.save(); g.translate(Rr + 54, T + 39); g.rotate(flow * 5); g.strokeStyle = C.a; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); } g.restore();
    g.fillStyle = C.surface; g.strokeStyle = C.steel; g.beginPath(); g.roundRect(Rr - 34, B - 42, 76, 44, 20); g.fill(); g.stroke(); S.text(g, 'Condenser', Rr + 4, B - 20, { align: 'center', color: C.text, weight: 600, size: small ? 11.5 : 13 });
    g.beginPath(); g.arc(mid, B - 14, 18, 0, 7); g.fill(); g.stroke(); S.text(g, 'Pump', mid, B - 42, { align: 'center', color: C.text, weight: 600 });
    g.save(); g.translate(mid, B - 14); g.rotate(-flow * 6); g.strokeStyle = C.a; g.lineWidth = 3; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke(); g.restore();
    const tag = (s, x, y) => { g.fillStyle = C.text; g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.fill(); S.text(g, s, x, y + 0.5, { align: 'center', color: C.surface, weight: 700, size: 12 }); };
    tag('1', (Rr + mid) / 2 - 8, B - 14); tag('2', (L + mid) / 2, B - 14); tag('3', mid, T - 14); if (v.rh) { tag('4', mid - 44, rc); tag('5', mid - 14, Math.min(T + 64, rc - 22)); tag('6', Rr + 26, (T + B) / 2 + 22); } else tag('4', Rr + 26, (T + B) / 2 + 22);
    const o = { size: small ? 11.5 : 13, color: C.text };
    S.text(g, 'heat in ' + S.fix(r.qin, 0), L, B + 28, Object.assign({ align: 'center' }, o)); S.text(g, 'work in ' + S.fix(r.wp, 0), mid, B + 28, Object.assign({ align: 'center' }, o)); S.text(g, 'heat out ' + S.fix(r.qout, 0), Rr, B + 28, Object.assign({ align: 'center' }, o)); S.text(g, 'work out ' + S.fix(r.wt, 0), w - 8, 18, Object.assign({ align: 'right' }, o)); S.text(g, 'kJ per kg of steam', 8, 18, { size: 12 });
  });

  function isobar(p, h1, h2) { const o = []; for (let i = 0; i <= 50; i++) { const q = P.stateFrom(p, 'h', h1 + (h2 - h1) * i / 50); o.push([q.s, q.T - K]); } return o; }
  S.chart('plot', () => {
    const s = r.states, n = s.length, segs = [[[s[0].s, s[0].T - K], [s[1].s, s[1].T - K]], isobar(s[1].p, s[1].h, s[2].h)];
    segs.push([[s[2].s, s[2].T - K], [s[3].s, s[3].T - K]]); if (v.rh) { segs.push(isobar(s[3].p, s[3].h, s[4].h)); segs.push([[s[4].s, s[4].T - K], [s[5].s, s[5].T - K]]); }
    segs.push(isobar(s[0].p, s[n - 1].h, s[0].h)); const loop = [].concat(...segs);
    return {
      x: { min: 0, max: Math.max(9, Math.ceil(Math.max(...s.map(q => q.s)) + 0.3)), label: 'Entropy, s (kJ/kg·K)' }, y: { min: 0, max: 700, label: 'Temperature (°C)' },
      draw(p) {
        const C = p.C; p.line(dome.map(d => [d.sf, d.T - K]).concat(dome.slice().reverse().map(d => [d.sg, d.T - K])), C.muted, { w: 1.8 });
        p.area(loop, loop[0][1], S.alpha(C.a, 0.14)); segs.forEach((q, i) => p.line(q, i === 1 || (v.rh && i === 3) ? C.b : i === segs.length - 1 ? C.c : C.a, { w: 3 }));
        const lb = [[14, 12], [-12, -12], [0, -17], [15, 10], [0, -17], [15, 12]]; s.forEach((q, i) => { p.dot(q.s, q.T - K, C.text, 4.5); p.label(String(i + 1), q.s, q.T - K, { dx: lb[i][0], dy: lb[i][1], align: 'center', weight: 700 }); });
      },
      hover(x) { let b = loop[0]; loop.forEach(q => { if (Math.abs(q[0] - x) < Math.abs(b[0] - x) - 1e-9 || (Math.abs(q[0] - x) < 0.04 && q[1] > b[1])) b = q; }); return Math.abs(b[0] - x) > 0.3 ? null : { x: b[0], y: [b[1]], lines: ['s = ' + S.fix(b[0], 2) + ' kJ/kg·K', 'T = ' + S.fix(b[1], 0) + ' °C'] }; }
    };
  });
  S.start({ update, say: () => 'Thermal efficiency ' + pct(r.eta) + ', net work ' + S.fix(r.wnet, 0) + ' kilojoules per kilogram, turbine exit ' + (r.x == null ? 'superheated' : 'quality ' + S.fix(r.x, 2)) });
})();
