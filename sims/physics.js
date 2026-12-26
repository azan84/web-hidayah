/* ============================================================
   Physics for the class simulators. Pure functions, no DOM.
   Units are written next to every quantity.
   ============================================================ */
(function (root) {
  'use strict';

  /* ---------- Water and steam (IAPWS-IF97 regions 1, 2, 4) ----------
     T in K, p in MPa, v in m3/kg, h in kJ/kg, s in kJ/kg.K            */
  const R = 0.461526, TC = 647.096, PC = 22.064, RHOC = 322;
  // IAPWS-IF97 published coefficients
  const I1 = [0,0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,3,3,3,4,4,4,5,8,8,21,23,29,30,31,32];
  const J1 = [-2,-1,0,1,2,3,4,5,-9,-7,-1,0,1,3,-3,0,1,3,17,-4,0,6,-5,-2,10,-8,-11,-6,-29,-31,-38,-39,-40,-41];
  const N1 = [0.14632971213167,-0.84548187169114,-3.756360367204,3.3855169168385,-0.95791963387872,0.15772038513228,-0.016616417199501,0.00081214629983568,0.00028319080123804,-0.00060706301565874,-0.018990068218419,-0.032529748770505,-0.021841717175414,-5.283835796993e-05,-0.00047184321073267,-0.00030001780793026,4.7661393906987e-05,-4.4141845330846e-06,-7.2694996297594e-16,-3.1679644845054e-05,-2.8270797985312e-06,-8.5205128120103e-10,-2.2425281908e-06,-6.5171222895601e-07,-1.4341729937924e-13,-4.0516996860117e-07,-1.2734301741641e-09,-1.7424871230634e-10,-6.8762131295531e-19,1.4478307828521e-20,2.6335781662795e-23,-1.1947622640071e-23,1.8228094581404e-24,-9.3537087292458e-26];
  const J0 = [0,1,-5,-4,-3,-2,-1,2,3];
  const N0 = [-9.6927686500217,10.086655968018,-0.005608791128302,0.071452738081455,-0.40710498223928,1.4240819171444,-4.383951131945,-0.28408632460772,0.021268463753307];
  const I2 = [1,1,1,1,1,2,2,2,2,2,3,3,3,3,3,4,4,4,5,6,6,6,7,7,7,8,8,9,10,10,10,16,16,18,20,20,20,21,22,23,24,24,24];
  const J2 = [0,1,2,3,6,1,2,4,7,36,0,1,3,6,35,1,2,3,7,3,16,35,0,11,25,8,36,13,4,10,14,29,50,57,20,35,48,21,53,39,26,40,58];
  const N2 = [-0.0017731742473213,-0.017834862292358,-0.045996013696365,-0.057581259083432,-0.05032527872793,-3.3032641670203e-05,-0.00018948987516315,-0.0039392777243355,-0.043797295650573,-2.6674547914087e-05,2.0481737692309e-08,4.3870667284435e-07,-3.227767723857e-05,-0.0015033924542148,-0.040668253562649,-7.8847309559367e-10,1.2790717852285e-08,4.8225372718507e-07,2.2922076337661e-06,-1.6714766451061e-11,-0.0021171472321355,-23.895741934104,-5.905956432427e-18,-1.2621808899101e-06,-0.038946842435739,1.1256211360459e-11,-8.2311340897998,1.9809712802088e-08,1.0406965210174e-19,-1.0234747095929e-13,-1.0018179379511e-09,-8.0882908646985e-11,0.10693031879409,-0.33662250574171,8.9185845355421e-25,3.0629316876232e-13,-4.2002467698208e-06,-5.9056029685639e-26,3.7826947613457e-06,-1.2768608934681e-15,7.3087610595061e-29,5.5414715350778e-17,-9.436970724121e-07];

  function region1(T, p) {
    const pi = p / 16.53, tau = 1386 / T, a = 7.1 - pi, b = tau - 1.222;
    let g = 0, gp = 0, gt = 0;
    for (let i = 0; i < N1.length; i++) {
      const A = Math.pow(a, I1[i]), B = Math.pow(b, J1[i]);
      g += N1[i] * A * B;
      gp -= N1[i] * I1[i] * Math.pow(a, I1[i] - 1) * B;
      gt += N1[i] * A * J1[i] * Math.pow(b, J1[i] - 1);
    }
    return { v: pi * gp * R * T / p / 1000, h: tau * gt * R * T, s: R * (tau * gt - g) };
  }

  function region2(T, p) {
    const pi = p, tau = 540 / T, b = tau - 0.5;
    let g = Math.log(pi), gp = 1 / pi, gt = 0;
    for (let i = 0; i < N0.length; i++) {
      g += N0[i] * Math.pow(tau, J0[i]);
      gt += N0[i] * J0[i] * Math.pow(tau, J0[i] - 1);
    }
    for (let i = 0; i < N2.length; i++) {
      const A = Math.pow(pi, I2[i]), B = Math.pow(b, J2[i]);
      g += N2[i] * A * B;
      gp += N2[i] * I2[i] * Math.pow(pi, I2[i] - 1) * B;
      gt += N2[i] * A * J2[i] * Math.pow(b, J2[i] - 1);
    }
    return { v: pi * gp * R * T / p / 1000, h: tau * gt * R * T, s: R * (tau * gt - g) };
  }

  const N4 = [0, 1167.0521452767, -724213.16703206, -17.073846940092, 12020.82470247, -3232555.0322333,
    14.91510861353, -4823.2657361591, 405113.40542057, -0.23855557567849, 650.17534844798];
  function psat(T) {
    const t = T + N4[9] / (T - N4[10]);
    const A = t * t + N4[1] * t + N4[2], B = N4[3] * t * t + N4[4] * t + N4[5], C = N4[6] * t * t + N4[7] * t + N4[8];
    return Math.pow(2 * C / (-B + Math.sqrt(B * B - 4 * A * C)), 4);
  }
  function bisect(f, lo, hi, n) {           // f increasing
    for (let i = 0; i < (n || 60); i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }
  const tsat = p => bisect(T => psat(T) - p, 273.16, TC);

  /* Saturation properties at p. Valid to 16.5 MPa (623.15 K). */
  function sat(p) {
    const T = tsat(p), f = region1(T, p), g = region2(T, p);
    return { T, p, vf: f.v, vg: g.v, hf: f.h, hg: g.h, sf: f.s, sg: g.s };
  }
  /* The top of the dome (above 623 K), from the IAPWS saturation equations, for drawing only. */
  function domePoint(T) {
    if (T <= 623.15) { const q = sat(psat(T)); return { T, vf: q.vf, vg: q.vg, sf: q.sf, sg: q.sg }; }
    const th = T / TC, t = 1 - th, P = Math.pow;
    const rf = RHOC * (1 + 1.99274064 * P(t, 1 / 3) + 1.09965342 * P(t, 2 / 3) - 0.510839303 * P(t, 5 / 3)
      - 1.75493479 * P(t, 16 / 3) - 45.5170352 * P(t, 43 / 3) - 674694.45 * P(t, 110 / 3));
    const rg = RHOC * Math.exp(-2.0315024 * P(t, 1 / 3) - 2.6830294 * P(t, 2 / 3) - 5.38626492 * P(t, 4 / 3)
      - 17.2991605 * P(t, 3) - 44.7586581 * P(t, 37 / 6) - 63.9201063 * P(t, 71 / 6));
    const phi = 1000 / TC * (2319.5246 + 19 / 20 * -5.65134998e-8 * P(th, -20) + 2690.66631 * Math.log(th)
      + 9 / 7 * 127.287297 * P(th, 3.5) + 5 / 4 * -135.003439 * P(th, 4) + 109 / 107 * 0.981825814 * P(th, 53.5));
    const T2 = Math.min(T, TC - 0.01), dp = (psat(T2 + 0.005) - psat(T2 - 0.005)) / 0.01 * 1e6;
    return { T, vf: 1 / rf, vg: 1 / rg, sf: (phi + dp / rf) / 1000, sg: (phi + dp / rg) / 1000 };
  }
  function dome(n) {
    const out = []; n = n || 90;
    for (let i = 0; i <= n; i++) out.push(domePoint(273.16 + (TC - 273.16) * (1 - Math.pow(1 - i / n, 1.7))));
    return out;
  }

  /* State from pressure and enthalpy or entropy. key = 'h' or 's'. */
  function stateFrom(p, key, val) {
    const q = sat(p), f = q[key + 'f'], g = q[key + 'g'];
    if (val >= f && val <= g) {
      const x = (val - f) / (g - f), mix = k => q[k + 'f'] + x * (q[k + 'g'] - q[k + 'f']);
      return { p, T: q.T, x, v: mix('v'), h: mix('h'), s: mix('s'), phase: 'mix', sat: q };
    }
    const liq = val < f, reg = liq ? region1 : region2;
    const T = bisect(t => reg(t, p)[key] - val, liq ? 273.16 : q.T, liq ? q.T : 1073.15);
    return Object.assign({ p, T, x: null, phase: liq ? 'liquid' : 'vapour', sat: q }, reg(T, p));
  }
  function superheated(T, p) { return Object.assign({ p, T, x: null, phase: 'vapour' }, region2(T, p)); }

  /* ---------- Rankine cycle ----------
     o: {pb, pc (MPa), T3 (K), etaT, etaP (0-1), reheat, pr (MPa)}; reheat returns to T3 */
  function rankine(o) {
    const c = sat(o.pc);
    const s1 = { p: o.pc, T: c.T, x: 0, v: c.vf, h: c.hf, s: c.sf, phase: 'satliq' };
    const wps = s1.v * (o.pb - o.pc) * 1000, wp = wps / o.etaP;
    const s2 = stateFrom(o.pb, 'h', s1.h + wp);
    const s3 = superheated(o.T3, o.pb);
    const expand = (a, p) => {
      const is = stateFrom(p, 's', a.s), h = a.h - o.etaT * (a.h - is.h);
      return Object.assign(stateFrom(p, 'h', h), { hs: is.h });
    };
    let states, wt, qin, last;
    if (o.reheat) {
      const s4 = expand(s3, o.pr), s5 = superheated(o.T3, o.pr), s6 = expand(s5, o.pc);
      states = [s1, s2, s3, s4, s5, s6]; last = s6;
      wt = s3.h - s4.h + s5.h - s6.h; qin = s3.h - s2.h + s5.h - s4.h;
    } else {
      const s4 = expand(s3, o.pc);
      states = [s1, s2, s3, s4]; last = s4; wt = s3.h - s4.h; qin = s3.h - s2.h;
    }
    const wnet = wt - wp;
    return { states, wt, wp, qin, qout: last.h - s1.h, wnet, eta: wnet / qin, x: last.x, carnot: 1 - s1.T / o.T3 };
  }

  /* ---------- Closed system: air in a cylinder ----------
     P in kPa, V in m3, T in K, energy in kJ. PV^n = constant, constant specific heats */
  const AIR = { R: 0.287, cv: 0.718, cp: 1.005, k: 1 + 0.287 / 0.718 };   // k = 1.3997
  function polytropic(P1, V1, T1, n, V2) {
    const m = P1 * V1 / (AIR.R * T1), P2 = P1 * Math.pow(V1 / V2, n), T2 = T1 * P2 * V2 / (P1 * V1);
    const W = Math.abs(n - 1) < 1e-9 ? P1 * V1 * Math.log(V2 / V1) : (P2 * V2 - P1 * V1) / (1 - n);
    const dU = m * AIR.cv * (T2 - T1);
    return { m, P2, V2, T2, W, dU, Q: W + dU };
  }
  function rigidTank(P1, V1, T1, P2) {
    const m = P1 * V1 / (AIR.R * T1), T2 = T1 * P2 / P1, dU = m * AIR.cv * (T2 - T1);
    return { m, P2, V2: V1, T2, W: 0, dU, Q: dU };
  }

  /* ---------- Cell disruption ---------- */
  const CELLS = {                                  // K chosen for teaching, exponents from published fits
    yeast: { name: "Baker's yeast", a: 2.9, K: 0.75 / Math.pow(60, 2.9) },
    ecoli: { name: 'E. coli', a: 2.2, K: 1.1 / Math.pow(60, 2.2) }
  };
  const homogenise = (cell, P, N) => 1 - Math.exp(-CELLS[cell].K * N * Math.pow(P, CELLS[cell].a));
  const heatPerPass = P => P * 1e6 / (1000 * 4180);         // K, all pressure energy becomes heat
  const survive = T => 1 / (1 + Math.exp((T - 55) / 4));    // illustrative heat-sensitive enzyme
  function homogeniserRun(cell, P, N, cooled, T0) {
    const rows = [{ pass: 0, T: T0, released: 0, active: 0 }];
    let T = T0, active = 0;
    for (let i = 1; i <= N; i++) {
      T = (cooled ? T0 : T) + heatPerPass(P);
      const rel = homogenise(cell, P, i);
      active = (active + rel - rows[i - 1].released) * survive(T);
      rows.push({ pass: i, T, released: rel, active });
    }
    return rows;
  }
  const sonicate = (t, theta) => 1 - Math.exp(-t / theta);

  /* ---------- Cake filtration, per m2 of filter ----------
     mu Pa.s, alpha m/kg, c kg/m3, Rm 1/m, dP Pa, V m3/m2 */
  const cakeTime = (V, o) => o.mu * o.alpha * o.c / (2 * o.dP) * V * V + o.mu * o.Rm / o.dP * V;
  function cakeVolume(t, o) {
    const a = o.mu * o.alpha * o.c / (2 * o.dP), b = o.mu * o.Rm / o.dP;
    return (-b + Math.sqrt(b * b + 4 * a * t)) / (2 * a);
  }
  const constRatePressure = (t, J, o) => o.mu * J * (o.alpha * o.c * J * t + o.Rm);
  /* Cross-flow: the sweeping flow lifts cake off at up to E*u kg/m2.s (illustrative constant) */
  const SWEEP = 1.2e-3;
  function crossflow(tEnd, u, o, n) {
    n = n || 600; const out = [], at = i => tEnd * i * i / (n * n); let M = 0, V = 0;   // short steps early, when the cake grows fastest
    const flux = m => o.dP / (o.mu * (o.alpha * m + o.Rm));
    for (let i = 0; i <= n; i++) {
      const J = flux(M), dt = at(i + 1) - at(i); out.push({ t: at(i), J, V, M });
      const rate = m => { const r = flux(m) * o.c - SWEEP * u; return m <= 0 && r < 0 ? 0 : r; };
      const mid = Math.max(0, M + rate(M) * dt / 2);
      V += flux(mid) * dt; M = Math.max(0, M + rate(mid) * dt);
    }
    return out;
  }

  /* ---------- Settling ----------  SI units; positive velocity is downwards */
  const G = 9.81;
  function settle(o) {
    const v0 = o.d * o.d * (o.rhoP - o.rhoF) * G * o.Z / (18 * o.mu);
    const v = v0 * Math.pow(1 - (o.phi || 0), 4.65);
    return { v0, v, Re: o.rhoF * Math.abs(v) * o.d / o.mu };
  }

  /* ---------- Second law ----------  T in K, Q and W in kJ, S in kJ/K */
  function engine(TH, TL, QH, eff) {
    const W = QH * eff, QL = QH - W;
    return { QH, QL, W, best: 1 - TL / TH, dSH: -QH / TH, dSL: QL / TL, Sgen: QL / TL - QH / TH };
  }
  function fridge(TH, TL, QL, cop) {
    const W = QL / cop, QH = QL + W;
    return { QH, QL, W, best: TL / (TH - TL), dSH: QH / TH, dSL: -QL / TL, Sgen: QH / TH - QL / TL };
  }

  /* ---------- Beam ----------
     loads: [{type:'P', x, P}] in kN and m, or [{type:'w', a, b, w}] in kN/m. Down is positive. */
  function beam(o) {
    const L = o.L; let F = 0, M0 = 0;
    o.loads.forEach(q => {
      const f = q.type === 'P' ? q.P : q.w * (q.b - q.a), x = q.type === 'P' ? q.x : (q.a + q.b) / 2;
      F += f; M0 += f * x;
    });
    let R1, R2 = 0, Mw = 0;
    if (o.support === 'cantilever') { R1 = F; Mw = -M0; }
    else { const s = o.xa || 0, e = o.xb == null ? L : o.xb; R2 = (M0 - F * s) / (e - s); R1 = F - R2; }
    const xa = o.support === 'cantilever' ? 0 : (o.xa || 0), xb = o.xb == null ? L : o.xb;
    /* side: values just left (-1) or just right (+1) of x */
    function at(x, side) {
      const inc = p => side < 0 ? p < x - 1e-9 : p <= x + 1e-9;
      let V = 0, M = 0;
      if (inc(xa)) { V += R1; M += R1 * (x - xa) + Mw; }
      if (o.support !== 'cantilever' && inc(xb)) { V += R2; M += R2 * (x - xb); }
      o.loads.forEach(q => {
        if (q.type === 'P') { if (inc(q.x)) { V -= q.P; M -= q.P * (x - q.x); } }
        else { const l = Math.max(0, Math.min(x, q.b) - q.a); V -= q.w * l; M -= q.w * l * (x - q.a - l / 2); }
      });
      return { V, M };
    }
    const xs = [0, L, xa, xb]; for (let i = 0; i <= 200; i++) xs.push(L * i / 200);
    o.loads.forEach(q => q.type === 'P' ? xs.push(q.x) : xs.push(q.a, q.b));
    const pts = [];
    [...new Set(xs)].sort((a, b) => a - b).forEach(x => {
      const l = x <= 1e-9 ? { V: 0, M: 0 } : at(x, -1), r = x >= L - 1e-9 ? { V: 0, M: 0 } : at(x, 1);
      pts.push({ x, V: l.V, M: x <= 1e-9 ? r.M : l.M }); pts.push({ x, V: r.V, M: x >= L - 1e-9 ? l.M : r.M });
    });
    let maxV = pts[0], maxM = pts[0];
    pts.forEach(p => { if (Math.abs(p.V) > Math.abs(maxV.V) + 1e-9) maxV = p; if (Math.abs(p.M) > Math.abs(maxM.M) + 1e-9) maxM = p; });
    /* exact zero-shear points inside distributed loads can beat the sampled maximum */
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (a.V * b.V < 0 && b.x > a.x) { const x = a.x + (b.x - a.x) * a.V / (a.V - b.V), m = at(x, 1).M; if (Math.abs(m) > Math.abs(maxM.M)) maxM = { x, V: 0, M: m }; }
    }
    return { R1, R2, Mw, F, at, pts, maxV, maxM };
  }

  const api = { region1, region2, psat, tsat, sat, dome, stateFrom, superheated, rankine, TC, PC, AIR, polytropic, rigidTank,
    CELLS, homogenise, heatPerPass, survive, homogeniserRun, sonicate, cakeTime, cakeVolume, constRatePressure, crossflow, SWEEP,
    settle, G, engine, fridge, beam };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Physics = api;
})(this);
