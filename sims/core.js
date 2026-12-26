/* ============================================================
   Shared interface for the class simulators:
   sliders, readouts, play controls, canvas scenes and charts.
   ============================================================ */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); kids.forEach(k => e.append(k)); return e; };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const vals = {}, ctl = {}, outs = {};
  let render = () => {}, sayText = () => '', sayTimer = 0;

  const fix = (v, d) => (Object.is(+v.toFixed(d), -0) ? 0 : v).toFixed(d).replace('-', '\u2212');
  /* 3 significant figures, with powers of ten written out for very large or small numbers */
  function sig(v, n) {
    n = n || 3;
    if (!isFinite(v)) return '\u2013';
    if (v === 0) return '0';
    const a = Math.abs(v), e = Math.floor(Math.log10(a));
    if (e >= 5 || e < -3) {
      let m = v / Math.pow(10, e), ee = e; if (Math.abs(+m.toFixed(n - 1)) >= 10) { m /= 10; ee++; }
      return fix(m, n - 1) + ' \u00d7 10' + String(ee).replace(/./g, c => ({ '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3' })[c] || String.fromCharCode(0x2070 + +c));
    }
    return fix(v, Math.max(0, n - 1 - e));
  }
  function time(s) {
    if (!isFinite(s)) return 'never';
    if (s < 1) return sig(s * 1000, 2) + ' ms';
    if (s < 90) return sig(s, 2) + ' s';
    if (s < 5400) return sig(s / 60, 2) + ' min';
    if (s < 172800) return sig(s / 3600, 2) + ' h';
    if (s < 3.15e7 * 2) return sig(s / 86400, 2) + ' days';
    return sig(s / 3.156e7, 2) + ' years';
  }

  function changed(user) {
    render(user);
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { const s = $('simSay'); if (s) s.textContent = sayText(); }, 700);
  }

  function slider(id, o) {
    const toPos = v => o.log ? Math.log(v / o.min) / Math.log(o.max / o.min) * 1000 : v;
    const fromPos = p => o.log ? o.min * Math.pow(o.max / o.min, p / 1000) : +p;
    const inp = el('input', { type: 'range', id: 'c-' + id });
    const out = el('output', { className: 'ctl-val' }); out.htmlFor = 'c-' + id;
    const range = () => { inp.min = o.log ? 0 : o.min; inp.max = o.log ? 1000 : o.max; inp.step = o.log ? 1 : (o.step || 1); };
    range();
    const text = v => (o.fmt ? o.fmt(v) : fix(v, o.dp || 0)) + (o.unit ? '\u00a0' + o.unit : '');
    const show = () => {
      const t = text(vals[id]); out.textContent = t; inp.setAttribute('aria-valuetext', t);
      const lo = +inp.min, hi = +inp.max; inp.style.setProperty('--fill', (hi > lo ? (inp.value - lo) / (hi - lo) * 100 : 0) + '%');
    };
    const row = el('div', { className: 'ctl' }, el('div', { className: 'ctl-top' }, el('label', { htmlFor: 'c-' + id, innerHTML: o.label }), out), inp);
    if (o.hint) { const h = el('p', { className: 'ctl-hint', id: 'h-' + id, innerHTML: o.hint }); inp.setAttribute('aria-describedby', h.id); row.append(h); }
    $('controls').append(row);
    const set = v => { v = Math.min(o.max, Math.max(o.min, v)); inp.value = toPos(v); vals[id] = v; show(); };
    set(o.value);
    inp.addEventListener('input', () => { vals[id] = fromPos(inp.value); show(); changed(id); });
    ctl[id] = { set, show, row, limits(min, max) { o.min = min; o.max = max; range(); set(vals[id]); }, visible(b) { row.hidden = !b; } };
  }

  function choice(id, o) {
    const fs = el('fieldset', { className: 'ctl seg' }, el('legend', { innerHTML: o.label }));
    const box = el('div', { className: 'seg-row' }); fs.append(box);
    o.options.forEach(([v, label]) => {
      const r = el('input', { type: 'radio', name: id, value: v, id: 'c-' + id + '-' + v });
      r.addEventListener('change', () => { vals[id] = v; changed(id); });
      box.append(r, el('label', { htmlFor: r.id, innerHTML: label }));
    });
    $('controls').append(fs);
    const set = v => { vals[id] = v; fs.querySelectorAll('input').forEach(r => { r.checked = r.value === String(v); }); };
    set(o.value); ctl[id] = { set, row: fs, visible(b) { fs.hidden = !b; } };
  }

  function toggle(id, o) {
    const c = el('input', { type: 'checkbox', id: 'c-' + id });
    const row = el('div', { className: 'ctl tog' }, c, el('label', { htmlFor: c.id, innerHTML: o.label }));
    c.addEventListener('change', () => { vals[id] = c.checked; changed(id); });
    $('controls').append(row);
    const set = v => { c.checked = !!v; vals[id] = !!v; };
    set(o.value); ctl[id] = { set, row, visible(b) { row.hidden = !b; } };
  }

  function readouts(list) {
    const dl = $('readouts');
    list.forEach(([id, label, main]) => {
      const dd = el('dd'), d = el('div', { className: main ? 'ro ro-main' : 'ro' }, el('dt', { innerHTML: label }), dd);
      dl.append(d); outs[id] = { d, dd };
    });
  }
  function put(id, text, warn) { const o = outs[id]; if (o.dd.textContent !== text) o.dd.textContent = text; o.d.classList.toggle('warn', !!warn); }
  /* A plain-language line under the readouts: what the current settings mean */
  function note(text, warn) { const n = $('simNote'); if (n.innerHTML !== text) n.innerHTML = text; n.classList.toggle('warn', !!warn); }

  /* ---------- Play controls ---------- */
  const player = { on: false, step: null, last: 0 };
  let playBtn;
  function tick(t) {
    if (!player.on) return;
    const dt = Math.min(0.05, (t - player.last) / 1000 || 0); player.last = t;
    if (player.step(dt) === false) setPlay(false); else requestAnimationFrame(tick);
  }
  function setPlay(on) {
    if (on === player.on) return;
    player.on = on; if (playBtn) playBtn.textContent = on ? 'Pause' : player.label;
    if (on) { player.last = performance.now(); requestAnimationFrame(tick); } else changed();
  }
  function transport(o) {
    player.step = o.step; player.label = o.label || 'Play';
    playBtn = el('button', { type: 'button', className: 'btn btn-primary', textContent: player.label });
    playBtn.addEventListener('click', () => { if (!player.on && o.before) o.before(); setPlay(!player.on); });
    const reset = el('button', { type: 'button', className: 'btn', textContent: o.resetLabel || 'Start again' });
    reset.addEventListener('click', () => { setPlay(false); o.reset(); changed(); });
    $('transport').append(playBtn, reset);
  }

  /* ---------- Canvas ---------- */
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  let C = {};
  function readColours() {
    const probe = el('span'); probe.style.display = 'none'; document.body.append(probe);
    const get = v => { probe.style.color = 'var(' + v + ')'; return getComputedStyle(probe).color; };
    C = { text: get('--color-text'), muted: get('--color-text-muted'), line: get('--sim-line'), grid: get('--sim-grid'), surface: get('--color-surface'),
      a: get('--s1'), b: get('--s2'), c: get('--s3'), water: get('--sim-water'), steel: get('--sim-steel'), solid: get('--sim-solid'), hot: get('--sim-hot'), cold: get('--sim-cold'), warn: get('--sim-warn') };
    probe.remove();
  }
  const alpha = (rgb, a) => rgb.replace(/rgba?\(([^)]+)\)/, (_, s) => 'rgba(' + s.split(',').slice(0, 3).join(',') + ',' + a + ')');
  const canvases = [];
  function canvas(id, draw) {
    const cv = $(id), g = cv.getContext('2d'), o = { cv, g, w: 0, h: 0 };
    o.draw = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); if (!r.width) return;
      const W = Math.round(r.width * d), H = Math.round(r.height * d);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      o.w = r.width; o.h = r.height; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, o.w, o.h);
      g.font = '500 13px Inter, sans-serif'; g.lineJoin = 'round'; g.lineCap = 'round'; g.textBaseline = 'middle'; g.textAlign = 'left';
      draw(g, o.w, o.h, C);
    };
    canvases.push(o); new ResizeObserver(() => o.draw()).observe(cv);
    return o;
  }

  function text(g, s, x, y, o) {
    o = o || {}; g.save(); g.fillStyle = o.color || C.muted; g.textAlign = o.align || 'left';
    g.font = (o.weight || 500) + ' ' + (o.size || 13) + 'px Inter, sans-serif';
    if (o.halo) { g.strokeStyle = C.surface; g.lineWidth = 4; g.strokeText(s, x, y); }
    g.fillText(s, x, y); g.restore();
  }
  function arrow(g, x1, y1, x2, y2, color, w) {
    const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return;
    const h = Math.min(10, L * 0.6);
    g.save(); g.strokeStyle = g.fillStyle = color; g.lineWidth = w || 2.5; g.beginPath(); g.moveTo(x1, y1);
    g.lineTo(x2 - Math.cos(a) * h * 0.8, y2 - Math.sin(a) * h * 0.8); g.stroke(); g.beginPath(); g.moveTo(x2, y2);
    g.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45)); g.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45)); g.fill(); g.restore();
  }

  function ticks(min, max, n) {
    const raw = (max - min) / (n || 5), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p, s = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p, out = [];
    for (let v = Math.ceil(min / s - 1e-9) * s; v <= max + s * 1e-6; v += s) out.push(Math.abs(v) < s * 1e-6 ? 0 : v);
    return out;
  }

  /* A line chart on a canvas. spec() returns
     {x:{min,max,log,label,fmt}, y:{...}, draw(p), hover(x) -> {x, y, lines[]} } */
  function chart(id, spec) {
    let mouse = null, s, box;
    const cv = $(id), tip = el('div', { className: 'tip', hidden: true }); tip.setAttribute('role', 'status'); cv.tabIndex = 0; let px0 = 0.5; cv.parentElement.append(tip);
    const o = canvas(id, (g, w, h) => {
      s = spec(w, h); const m = { l: 58, r: 16, t: 30, b: 44 }; box = { x: m.l, y: m.t, w: w - m.l - m.r, h: h - m.t - m.b };
      const conv = (a, len, flip) => v => { const f = a.log ? Math.log(v / a.min) / Math.log(a.max / a.min) : (v - a.min) / (a.max - a.min); return (flip ? 1 - f : f) * len; };
      const fx = conv(s.x, box.w), fy = conv(s.y, box.h, true), X = v => box.x + fx(v), Y = v => box.y + fy(v);
      const tk = (a, n) => { if (!a.log) return ticks(a.min, a.max, n); const r = []; for (let e = Math.ceil(Math.log10(a.min) - 1e-9); e <= Math.log10(a.max) + 1e-9; e++) r.push(Math.pow(10, e)); return r; };
      const lab = (a, v, all) => a.fmt ? a.fmt(v) : a.log ? sig(v, 1) : fix(v, Math.max(0, -Math.floor(Math.log10((all[1] - all[0]) || 1) + 1e-9)));
      g.lineWidth = 1; g.strokeStyle = C.grid;
      const xt = tk(s.x, Math.max(3, Math.floor(box.w / 85))), yt = tk(s.y, Math.max(3, Math.floor(box.h / 50)));
      xt.forEach(v => { g.beginPath(); g.moveTo(X(v), box.y); g.lineTo(X(v), box.y + box.h); g.stroke(); text(g, lab(s.x, v, xt), X(v), box.y + box.h + 13, { align: 'center', size: 12 }); });
      yt.forEach(v => { g.beginPath(); g.moveTo(box.x, Y(v)); g.lineTo(box.x + box.w, Y(v)); g.stroke(); text(g, lab(s.y, v, yt), box.x - 8, Y(v), { align: 'right', size: 12 }); });
      g.strokeStyle = C.line; g.beginPath(); g.moveTo(box.x, box.y); g.lineTo(box.x, box.y + box.h); g.lineTo(box.x + box.w, box.y + box.h); g.stroke();
      text(g, s.x.label, box.x + box.w / 2, h - 11, { align: 'center', color: C.text });
      text(g, s.y.label, 6, 13, { color: C.text });
      const p = {
        g, X, Y, box, C,
        clip(fn) { g.save(); g.beginPath(); g.rect(box.x, box.y - 1, box.w + 1, box.h + 2); g.clip(); fn(); g.restore(); },
        path(pts) { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); },
        line(pts, color, q) { q = q || {}; p.clip(() => { g.strokeStyle = color; g.lineWidth = q.w || 2.5; g.setLineDash(q.dash || []); p.path(pts); g.stroke(); }); },
        area(pts, base, color) { if (pts.length < 2) return; p.clip(() => { p.path(pts); g.lineTo(X(pts[pts.length - 1][0]), Y(base)); g.lineTo(X(pts[0][0]), Y(base)); g.closePath(); g.fillStyle = color; g.fill(); }); },
        dot(x, y, color, r) { g.beginPath(); g.arc(X(x), Y(y), (r || 5) + 2, 0, 7); g.fillStyle = C.surface; g.fill(); g.beginPath(); g.arc(X(x), Y(y), r || 5, 0, 7); g.fillStyle = color; g.fill(); },
        label(str, x, y, q) { q = q || {}; text(g, str, X(x) + (q.dx || 0), Y(y) + (q.dy || 0), Object.assign({ halo: true, color: C.text }, q)); }
      };
      s.draw(p);
      tip.hidden = true;
      if (mouse != null && s.hover) {
        const f = Math.min(1, Math.max(0, (mouse - box.x) / box.w)), xv = s.x.log ? s.x.min * Math.pow(s.x.max / s.x.min, f) : s.x.min + f * (s.x.max - s.x.min), r = s.hover(xv);
        if (r) {
          const px = X(r.x == null ? xv : r.x); g.strokeStyle = C.muted; g.lineWidth = 1; g.beginPath(); g.moveTo(px, box.y); g.lineTo(px, box.y + box.h); g.stroke();
          (r.y || []).forEach(v => { if (isFinite(v)) p.dot(r.x == null ? xv : r.x, v, C.text, 3.5); });
          tip.replaceChildren(...r.lines.map(l => el('span', { textContent: l }))); tip.hidden = false;
          tip.style.left = Math.min(w - tip.offsetWidth - 4, Math.max(4, px + (px > w * 0.6 ? -tip.offsetWidth - 10 : 10))) + 'px'; tip.style.top = cv.offsetTop + box.y + 6 + 'px';
        }
      }
    });
    const move = e => { mouse = e.clientX - cv.getBoundingClientRect().left; o.draw(); };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move);
    cv.addEventListener('pointerleave', () => { mouse = null; o.draw(); });
    cv.addEventListener('keydown', e => {          // arrow keys walk along the chart
      const d = { ArrowLeft: -0.02, ArrowRight: 0.02 }[e.key]; if (!d || !box) return;
      e.preventDefault(); px0 = Math.min(1, Math.max(0, px0 + d)); mouse = box.x + px0 * box.w; o.draw();
    });
    cv.addEventListener('blur', () => { mouse = null; o.draw(); });
    return o;
  }

  const draw = () => canvases.forEach(o => o.draw());
  function start(o) {
    render = u => { o.update(u); draw(); }; sayText = o.say || (() => '');
    readColours();
    new MutationObserver(() => { readColours(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColours(); draw(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => {
      setPlay(false); apply(JSON.parse(b.dataset.set)); if (o.onPreset) o.onPreset(); changed();
      $('sim').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    }));
    window.addEventListener('pagehide', () => setPlay(false));
    render();
  }
  function apply(set) { Object.keys(set).forEach(k => ctl[k].set(set[k])); }

  /* steady scattered positions, the same on every visit */
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  /* numbered working, each step [title, line, line...] */
  const work = steps => { $('work').innerHTML = steps.map(q => '<li><strong>' + q[0] + '</strong>' + q.slice(1).map(x => '<span>' + x + '</span>').join('') + '</li>').join(''); };

  window.Sim = { $, rnd, work, vals, ctl, slider, choice, toggle, readouts, put, note, transport, setPlay, playing: () => player.on, canvas, chart, text, arrow, alpha, start, apply, draw, changed, sig, fix, time, calm, colours: () => C };
})();
