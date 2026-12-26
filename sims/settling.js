/* Stokes settling: two particles race down a 10 cm tube, by gravity or in a centrifuge */
(function () {
  const S = Sim, P = Physics, v = S.vals, H = 0.1; let A, B, t = 0;
  const seeds = Array.from({ length: 26 }, (_, i) => ({ x: S.rnd(i), y: (i + S.rnd(i + 50)) / 26 * 0.92 }));
  const um = x => S.sig(x, 2);
  S.slider('dA', { label: 'Particle A diameter', min: 0.2, max: 100, value: 5, log: true, fmt: um, unit: 'µm' });
  S.slider('rA', { label: 'Particle A density', min: 950, max: 1400, step: 5, value: 1100, unit: 'kg/m³' });
  S.slider('dB', { label: 'Particle B diameter', min: 0.2, max: 100, value: 1, log: true, fmt: um, unit: 'µm' });
  S.slider('rB', { label: 'Particle B density', min: 950, max: 1400, step: 5, value: 1100, unit: 'kg/m³' });
  S.slider('rF', { label: 'Liquid density', min: 950, max: 1400, step: 5, value: 1000, unit: 'kg/m³' });
  S.slider('mu', { label: 'Liquid viscosity', min: 0.5, max: 10, value: 1, log: true, fmt: x => S.sig(x, 2), unit: 'mPa·s' });
  S.slider('Z', { label: 'Force on the particles', min: 1, max: 15000, value: 1, log: true, fmt: x => S.sig(x, 2) + ' × g', hint: '1 × g is ordinary settling. Slide right for a centrifuge.' });
  S.slider('phi', { label: 'How crowded: solids by volume, φ', min: 0, max: 30, step: 1, value: 0, unit: '%', hint: 'Crowded particles slow each other down. This is called hindered settling.' });
  S.readouts([['tA', 'A clears the 10 cm tube in', true], ['tB', 'B clears it in', true], ['vA', 'Speed of A'], ['vB', 'Speed of B'], ['ReA', 'Reynolds number, A'], ['ReB', 'Reynolds number, B']]);
  S.transport({ label: 'Let them settle', before() { if (t >= 6) t = 0; }, reset() { t = 0; }, step(dt) { t += dt; S.draw(); return t < 6; } });
  const spd = x => x === 0 ? '0' : Math.abs(x) >= 1e-3 ? S.sig(Math.abs(x) * 1000) + ' mm/s' : S.sig(Math.abs(x) * 1e6) + ' µm/s', clear = q => q.v === 0 ? Infinity : H / Math.abs(q.v);
  /* one screen second stands for this many real seconds: the faster particle finishes in 2 s */
  const scale = () => { const f = Math.min(clear(A), clear(B)); return isFinite(f) ? f / 2 : 1; };
  function update(u) {
    if (u) t = 0; const mk = (d, r) => P.settle({ d: d * 1e-6, rhoP: r, rhoF: v.rF, mu: v.mu / 1000, Z: v.Z, phi: v.phi / 100 }); A = mk(v.dA, v.rA); B = mk(v.dB, v.rB);
    const bad = A.Re > 0.2 || B.Re > 0.2;
    [['A', A], ['B', B]].forEach(([k, q]) => { S.put('t' + k, q.v === 0 ? 'never, it hangs still' : S.time(clear(q)) + (q.v < 0 ? ' (it floats up)' : '')); S.put('v' + k, spd(q.v)); S.put('Re' + k, S.sig(q.Re, 2), q.Re > 0.2); });
    working();
    const ratio = A.v && B.v ? Math.abs(A.v / B.v) : 0;
    S.note(bad ? 'The Reynolds number is above 0.2, so Stokes’ law no longer holds and the real particle would be slower than shown.'
      : A.v === 0 || B.v === 0 ? 'A particle with the same density as the liquid feels no net force. This balance point is what isopycnic separation uses.'
      : A.v < 0 || B.v < 0 ? 'A particle lighter than the liquid rises instead of settling.'
      : Math.abs(ratio - 1) < 0.05 ? 'Both particles fall at almost the same speed, so settling cannot separate them, even though they are different.'
      : 'Particle ' + (ratio > 1 ? 'A' : 'B') + ' falls ' + S.sig(Math.max(ratio, 1 / ratio), 2) + ' times faster. ' + (Math.min(clear(A), clear(B)) > 86400 ? 'Even so, it needs more than a day. This is why small cells go in a centrifuge.' : ''), bad);
  }
  function working() {
    const z = v.Z > 1.05, g = x => S.sig(x), d = g(v.dA) + ' × 10⁻⁶', L = [
      ['Put everything in SI units', 'd = ' + d + ' m, μ = ' + S.sig(v.mu / 1000) + ' Pa·s, ρ<sub>p</sub> − ρ<sub>f</sub> = ' + S.fix(v.rA, 0) + ' − ' + S.fix(v.rF, 0) + ' = ' + S.fix(v.rA - v.rF, 0) + ' kg/m³'],
      ['Stokes’ law', 'v = d²(ρ<sub>p</sub> − ρ<sub>f</sub>)g' + (z ? ' × ' + S.sig(v.Z) : '') + '/18μ = (' + d + ')² × (' + S.fix(v.rA - v.rF, 0) + ') × 9.81' + (z ? ' × ' + S.sig(v.Z) : '') + '/(18 × ' + S.sig(v.mu / 1000) + ') = ' + S.sig(A.v0) + ' m/s']];
    if (v.phi > 0) L.push(['Hindered settling', 'v = ' + S.sig(A.v0) + ' × (1 − ' + S.fix(v.phi / 100, 2) + ')<sup>4.65</sup> = ' + S.sig(A.v) + ' m/s']);
    L.push(['Time to clear the tube', A.v ? 't = height/speed = 0.10/(' + S.sig(Math.abs(A.v)) + ') = ' + S.sig(clear(A)) + ' s, which is ' + S.time(clear(A)) : 'The speed is zero, so it never settles.']);
    L.push(['Check the Reynolds number', 'Re = ρ<sub>f</sub>vd/μ = ' + S.sig(A.Re, 2) + (A.Re > 0.2 ? '. Above 0.2, so Stokes’ law should not be used.' : '. Below 0.2, so Stokes’ law is fine.')]); S.work(L);
  }
  S.canvas('scene', (g, w, h, C) => {
    const top = 48, bot = h - 40, tw = Math.min(110, w * 0.24), xs = [w * 0.27, w * 0.6], real = t * scale();
    [[A, v.dA, C.a, 'A'], [B, v.dB, C.b, 'B']].forEach(([q, d, col, name], i) => {
      const x0 = xs[i] - tw / 2, L = bot - top, move = q.v * real / H, r = 2.5 + 4.5 * Math.log(d / 0.2) / Math.log(500); let sed = 0;
      g.fillStyle = S.alpha(C.water, 0.15); g.fillRect(x0, top, tw, L);
      seeds.forEach((s, k) => { let y = s.y + move; const per = Math.floor((tw - 6) / (r * 2)); if ((move > 0 && y >= 1 - r / L) || (move < 0 && y <= r / L)) { const c = sed % per, rw = Math.floor(sed / per); sed++; const px = x0 + 3 + r + c * r * 2, off = r + rw * r * 1.8; y = move > 0 ? bot - off : top + off; dot(px, y, r, col, name); } else dot(x0 + r + 2 + s.x * (tw - 2 * r - 4), top + Math.min(1 - r / L, Math.max(r / L, y)) * L, r, col, name); });
      g.strokeStyle = C.steel; g.lineWidth = 4; g.beginPath(); g.moveTo(x0 - 2, top - 8); g.lineTo(x0 - 2, bot + 2); g.lineTo(x0 + tw + 2, bot + 2); g.lineTo(x0 + tw + 2, top - 8); g.stroke();
      S.text(g, name + ', ' + um(d) + ' µm', xs[i], 20, { align: 'center', color: C.text, weight: 600 }); S.text(g, spd(q.v) + (q.v < 0 ? ' up' : ''), xs[i], h - 16, { align: 'center', color: C.text });
    });
    function dot(x, y, r, col, name) { g.fillStyle = col; g.beginPath(); if (name === 'A') g.arc(x, y, r, 0, 7); else g.rect(x - r * 0.86, y - r * 0.86, r * 1.72, r * 1.72); g.fill(); }
    // forces on A, drawn to a common scale
    const fx = w * 0.87, fy = (top + bot) / 2 - 4, mg = v.rA, bu = v.rF, dr = mg - bu, k = Math.min(74, h * 0.24) / 1400; g.fillStyle = C.a; g.beginPath(); g.arc(fx, fy, 11, 0, 7); g.fill();
    S.arrow(g, fx, fy + 13, fx, fy + 13 + mg * k, C.text, 3); S.arrow(g, fx - 6, fy - 13, fx - 6, fy - 13 - bu * k, C.c, 3); if (Math.abs(dr) > 1) S.arrow(g, fx + 7, fy + (dr > 0 ? -13 : 13), fx + 7, fy + (dr > 0 ? -13 - Math.max(12, dr * k) : 13 + Math.max(12, -dr * k)), C.b, 3);
    S.text(g, 'Forces on A', fx, 20, { align: 'center', color: C.text, weight: 600 }); S.text(g, v.Z > 1.5 ? 'spin' : 'weight', fx + 8, fy + 28 + mg * k, { align: 'center', size: 12, color: C.text }); S.text(g, 'buoyancy', fx - 8, fy - 24 - bu * k, { align: 'center', size: 12, color: C.text }); if (Math.abs(dr) > 1) S.text(g, 'drag', fx + 15, fy + (dr >= 0 ? -20 : 24), { size: 12, color: C.text });
    if (w <= 420) S.text(g, S.time(real), fx, h - 16, { align: 'center', color: C.text, weight: 600 });
    if (w > 420) S.text(g, S.time(real), w * 0.435, h * 0.45, { align: 'center', color: C.text, weight: 600, size: 15 }); if (w > 420) S.text(g, 'elapsed', w * 0.435, h * 0.45 + 18, { align: 'center', size: 12 });
  });
  S.chart('plot', () => {
    const f = (d, r) => Math.abs(P.settle({ d: d * 1e-6, rhoP: r, rhoF: v.rF, mu: v.mu / 1000, Z: v.Z, phi: v.phi / 100 }).v) * 1e6, line = r => { const o = []; for (let i = 0; i <= 40; i++) { const d = 0.2 * Math.pow(500, i / 40); o.push([d, f(d, r)]); } return o; };
    const all = [f(0.2, v.rA), f(100, v.rA), f(0.2, v.rB), f(100, v.rB)].filter(x => x > 0), lo = all.length ? Math.pow(10, Math.floor(Math.log10(Math.min(...all)))) : 0.001, hi = all.length ? Math.pow(10, Math.ceil(Math.log10(Math.max(...all)))) : 1000;
    return { x: { min: 0.1, max: 100, log: true, label: 'Particle diameter (µm), log scale', fmt: x => String(+x.toPrecision(1)) }, y: { min: lo, max: hi, log: true, label: 'Settling speed (µm/s), log scale' },
      draw(p) { const C = p.C; if (B.v) p.line(line(v.rB), C.b, { w: 2.5, dash: [7, 5] }); if (A.v) p.line(line(v.rA), C.a, { w: 2.5 }); if (A.v) { p.dot(v.dA, f(v.dA, v.rA), C.a, 6); p.label('A', v.dA, f(v.dA, v.rA), { dy: -16, align: 'center', weight: 700 }); } if (B.v) { p.dot(v.dB, f(v.dB, v.rB), C.b, 6); p.label('B', v.dB, f(v.dB, v.rB), { dy: 18, align: 'center', weight: 700 }); } },
      hover: d => d < 0.2 ? null : { y: [A.v ? f(d, v.rA) : NaN, B.v ? f(d, v.rB) : NaN], lines: [um(d) + ' µm', 'density of A: ' + spd(f(d, v.rA) / 1e6), 'density of B: ' + spd(f(d, v.rB) / 1e6)] } };
  });
  S.start({ update, onPreset() { t = 0; }, say: () => 'Particle A clears the tube in ' + S.time(clear(A)) + ', particle B in ' + S.time(clear(B)) });
})();
