/* iso.js — крошечный изометрический 3D-движок на SVG (без зависимостей).
   Ось z направлена вверх. Ортографическая проекция с поворотом камеры (yaw) и наклоном (pitch). */
(function (G) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const D2R = Math.PI / 180;
  const ISO_PITCH = Math.atan(1 / Math.SQRT2); // 35.264° — истинная изометрия
  // По умолчанию — чуть повернутая «изо»-камера: в чистой изометрии у куба совпадают вершины A₁ и C.
  const DEF_YAW = 33 * D2R, DEF_PITCH = 29 * D2R;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------------- векторная алгебра и геометрия ---------------- */
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    mid: (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    cen: pts => { const s = [0, 0, 0]; pts.forEach(p => { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return V.mul(s, 1 / pts.length); },
    dist: (a, b) => V.len(V.sub(a, b)),
    footLine(P, A, B) { const d = V.sub(B, A); const t = V.dot(V.sub(P, A), d) / V.dot(d, d); return V.add(A, V.mul(d, t)); },
    distLine(P, A, B) { return V.dist(P, V.footLine(P, A, B)); },
    normal: (A, B, C) => V.norm(V.cross(V.sub(B, A), V.sub(C, A))),
    footPlane(P, A, B, C) { const n = V.normal(A, B, C); return V.sub(P, V.mul(n, V.dot(V.sub(P, A), n))); },
    distPlane(P, A, B, C) { return Math.abs(V.dot(V.sub(P, A), V.normal(A, B, C))); },
    ang(u, v) { return Math.acos(clamp(V.dot(u, v) / ((V.len(u) * V.len(v)) || 1), -1, 1)); },
    angLines(u, v) { const a = V.ang(u, v); return Math.min(a, Math.PI - a); },
    angLinePlane(u, n) { return Math.asin(clamp(Math.abs(V.dot(V.norm(u), V.norm(n))), 0, 1)); },
    angPlanes(n1, n2) { return Math.acos(clamp(Math.abs(V.dot(V.norm(n1), V.norm(n2))), 0, 1)); },
    skew(A, B, C, D) {
      const u = V.sub(B, A), v = V.sub(D, C), w = V.sub(A, C);
      const a = V.dot(u, u), b = V.dot(u, v), c = V.dot(v, v), d = V.dot(u, w), e = V.dot(v, w);
      const den = a * c - b * b;
      if (Math.abs(den) < 1e-9 * a * c) { const Q = V.footLine(A, C, D); return { d: V.dist(A, Q), P: A, Q, parallel: true }; }
      const s = (b * e - c * d) / den, t = (a * e - b * d) / den;
      const P = V.add(A, V.mul(u, s)), Q = V.add(C, V.mul(v, t));
      return { d: V.dist(P, Q), P, Q };
    },
    rot(p, O, axis, ang) { // Родриг
      const k = V.norm(axis), q = V.sub(p, O), c = Math.cos(ang), s = Math.sin(ang);
      const r = V.add(V.add(V.mul(q, c), V.mul(V.cross(k, q), s)), V.mul(k, V.dot(k, q) * (1 - c)));
      return V.add(O, r);
    },
    basis(n) { n = V.norm(n); const t = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; const u = V.norm(V.cross(n, t)); return [u, V.cross(n, u)]; }
  };

  /* -------- форматирование чисел по-русски -------- */
  function fmt(x, d = 2) {
    if (!isFinite(x)) return '—';
    const r = Math.round(x * 10 ** d) / 10 ** d;
    return String(r).replace('.', ',').replace('-', '−');
  }
  const deg = r => r / D2R;
  const fdeg = (r, d = 1) => fmt(deg(r), d) + '°';

  /* ---------------- готовые тела ---------------- */
  const Geo = {
    box(a, b, c, o = [0, 0, 0]) {
      const P = (x, y, z) => V.add(o, [x, y, z]);
      return { A: P(0, 0, 0), B: P(a, 0, 0), C: P(a, b, 0), D: P(0, b, 0), A1: P(0, 0, c), B1: P(a, 0, c), C1: P(a, b, c), D1: P(0, b, c) };
    },
    boxFaces: [['A', 'B', 'C', 'D'], ['A1', 'B1', 'C1', 'D1'], ['A', 'B', 'B1', 'A1'], ['B', 'C', 'C1', 'B1'], ['C', 'D', 'D1', 'C1'], ['D', 'A', 'A1', 'D1']],
    prism3(a, h) {
      const s = a * Math.sqrt(3) / 2;
      const A = [0, 0, 0], B = [a, 0, 0], C = [a / 2, s, 0];
      return { A, B, C, A1: [0, 0, h], B1: [a, 0, h], C1: [a / 2, s, h] };
    },
    prism3Faces: [['A', 'B', 'C'], ['A1', 'B1', 'C1'], ['A', 'B', 'B1', 'A1'], ['B', 'C', 'C1', 'B1'], ['C', 'A', 'A1', 'C1']],
    pyr4(a, h) { return { A: [0, 0, 0], B: [a, 0, 0], C: [a, a, 0], D: [0, a, 0], S: [a / 2, a / 2, h] }; },
    pyr4Faces: [['A', 'B', 'C', 'D'], ['A', 'B', 'S'], ['B', 'C', 'S'], ['C', 'D', 'S'], ['D', 'A', 'S']],
    tetra(a) { const s = a * Math.sqrt(3) / 2; const c = [a / 2, s / 3, 0]; return { A: [0, 0, 0], B: [a, 0, 0], C: [a / 2, s, 0], D: [c[0], c[1], a * Math.sqrt(2 / 3)] }; },
    tetraFaces: [['A', 'B', 'C'], ['A', 'B', 'D'], ['B', 'C', 'D'], ['C', 'A', 'D']]
  };

  /* ---------------- построитель сцены ---------------- */
  class Scene {
    constructor() { this.items = []; this.pts = []; this.fitPts = null; }
    _p(...ps) { ps.forEach(p => this.pts.push(p)); }
    fitTo(pts) { this.fitPts = pts; return this; }
    grid(z = 0, n = 6, step = 1, at) { this.items.push({ t: 'grid', z, n, step, at, L: -1 }); return this; }
    seg(a, b, o = {}) { this.items.push({ t: 'seg', a, b, c: o.c || 'ink', w: o.w || 2, dash: o.dash, op: o.op, L: o.L ?? 2 }); if (!o.nofit) this._p(a, b); return this; }
    line(a, b, o = {}) {
      const e = o.ext ?? 0.4, d = V.sub(b, a);
      const p = V.sub(a, V.mul(d, e)), q = V.add(b, V.mul(d, e));
      this.seg(p, q, Object.assign({ w: 1.7 }, o));
      if (o.label) this.label(V.add(q, V.mul(V.norm(d), 0.001)), o.label, { c: o.c, dx: 6, dy: -6, plain: true });
      return this;
    }
    poly(pts, o = {}) { this.items.push({ t: 'poly', pts, fill: o.fill || 'violet', c: o.c || 'ink', op: o.op ?? 0.6, w: o.w ?? 1.2, dash: o.dash, L: o.L ?? 0 }); if (!o.nofit) this._p(...pts); return this; }
    plane(C, u, v, su, sv, o = {}) {
      u = V.norm(u); v = V.norm(v);
      const P = (i, j) => V.add(C, V.add(V.mul(u, su * i), V.mul(v, sv * j)));
      const pts = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)];
      this.poly(pts, Object.assign({ fill: 'green', op: 0.45, w: 1 }, o));
      if (o.label) this.label(V.lerp(pts[1], pts[2], 0.12), o.label, { plain: true, c: o.lc || 'mut', dx: -16, dy: -2 });
      return pts;
    }
    hplane(C, su, sv, o) { return this.plane(C, [1, 0, 0], [0, 1, 0], su, sv ?? su, o); }
    pt(p, label, o = {}) { this.items.push({ t: 'pt', p, label, c: o.c || 'ink', r: o.r || 4, L: 4, off: o.off, id: o.id, sel: o.sel }); if (!o.nofit) this._p(p); return this; }
    label(p, text, o = {}) { this.items.push({ t: 'lab', p, text, pill: !o.plain, c: o.c, dx: o.dx || 0, dy: o.dy || 0, L: 5 }); return this; }
    pl(pts, o = {}) { this.items.push({ t: 'pl', pts, c: o.c || 'ink', w: o.w || 1.6, dash: o.dash, closed: o.closed, fill: o.fill, op: o.op, L: o.L ?? 3 }); if (o.fit) this._p(...pts); return this; }
    right(Vx, P1, P2, o = {}) {
      const l1 = V.dist(P1, Vx), l2 = V.dist(P2, Vx);
      const s = o.s || Math.min(l1, l2, o.max || 1e9) * 0.22;
      const d1 = V.mul(V.norm(V.sub(P1, Vx)), s), d2 = V.mul(V.norm(V.sub(P2, Vx)), s);
      return this.pl([V.add(Vx, d1), V.add(V.add(Vx, d1), d2), V.add(Vx, d2)], { c: o.c || 'acc', w: 1.7 });
    }
    arc(Vx, P1, P2, o = {}) {
      const u = V.norm(V.sub(P1, Vx)), w = V.norm(V.sub(P2, Vx));
      const r = o.r || Math.min(V.dist(P1, Vx), V.dist(P2, Vx)) * 0.3;
      const a = V.ang(u, w), pts = [Vx];
      const n = V.cross(u, w); const nn = V.len(n) < 1e-9 ? V.basis(u)[0] : V.norm(n);
      for (let i = 0; i <= 20; i++) pts.push(V.add(Vx, V.mul(V.rot(u, [0, 0, 0], nn, a * i / 20), r)));
      this.items.push({ t: 'arc', pts, c: o.c || 'acc', L: 3 });
      if (o.label) { const bis = V.norm(V.add(u, w)); this.label(V.add(Vx, V.mul(bis, r * 1.55)), o.label, { plain: true, c: o.c || 'acc' }); }
      return this;
    }
    circle(C, n, r, o = {}) {
      const [u, v] = V.basis(n), pts = [];
      for (let i = 0; i < 64; i++) { const t = i / 64 * 2 * Math.PI; pts.push(V.add(C, V.add(V.mul(u, r * Math.cos(t)), V.mul(v, r * Math.sin(t))))); }
      this.pl(pts, Object.assign({ closed: true }, o)); this._p(...pts.filter((_, i) => i % 8 === 0));
      return pts;
    }
    sphere(C, r, o = {}) { this.items.push({ t: 'sph', C, r, c: o.c || 'violet', L: 0 }); this._p(V.add(C, [r, 0, 0]), V.add(C, [-r, 0, 0]), V.add(C, [0, 0, r]), V.add(C, [0, 0, -r]), V.add(C, [0, r, 0]), V.add(C, [0, -r, 0])); this.circle(C, [0, 0, 1], r, { c: o.c || 'violet', dash: true, w: 1.2 }); return this; }
    solid(Vm, faces, o = {}) {
      this.items.push({ t: 'solid', V: Vm, faces, fill: o.fill || 'violet', op: o.op ?? 0.55, c: o.c || 'ink', hide: o.hide !== false });
      this._p(...Object.values(Vm));
      if (o.labels !== false) Object.entries(Vm).forEach(([k, p]) => { if (!(o.skip || []).includes(k)) this.pt(p, k, { r: 2.6, id: o.pick ? k : undefined, sel: o.sel && o.sel.includes(k) }); });
      return Vm;
    }
  }

  /* ---------------- вид (камера + отрисовка) ---------------- */
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

  class IsoView {
    constructor(host, o = {}) {
      this.host = host; this.o = o;
      host.classList.add('iso');
      host.innerHTML = '';
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('role', 'img');
      this.svg.setAttribute('aria-label', o.aria || 'Интерактивный 3D-чертёж');
      host.appendChild(this.svg);
      this.def = { yaw: o.yaw ?? DEF_YAW, pitch: o.pitch ?? DEF_PITCH };
      this.yaw = this.def.yaw; this.pitch = this.def.pitch; this.zoom = 1;
      this.c = [0, 0, 0]; this.R = 1; this.build = null; this.hits = [];
      if (!o.noctl) this._controls();
      if (o.views) this._views();
      if (o.hint !== false && !o.noctl) { const h = document.createElement('div'); h.className = 'hint'; h.textContent = 'тяни — вращай'; host.appendChild(h); }
      this._pointer();
      this.ro = new ResizeObserver(() => this.render());
      this.ro.observe(host);
    }
    _controls() {
      const d = document.createElement('div'); d.className = 'ctl';
      d.innerHTML = '<button type="button" data-z="1.2" aria-label="Приблизить">+</button><button type="button" data-z="0.83" aria-label="Отдалить">−</button><button type="button" data-r="1" aria-label="Сбросить вид">⟲</button>';
      d.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.z) { this.zoom = clamp(this.zoom * +b.dataset.z, 0.4, 4); this.render(); }
        if (b.dataset.r) { this.zoom = 1; this.animTo(this.def.yaw, this.def.pitch); }
      });
      d.addEventListener('pointerdown', e => e.stopPropagation());
      this.host.appendChild(d);
    }
    _views() {
      const d = document.createElement('div'); d.className = 'views';
      const vs = [['Изо', 33, 29], ['Сверху', 0, 89.9], ['Спереди', 0, 0], ['Сбоку', 90, 0]];
      d.innerHTML = vs.map(v => `<button type="button" data-y="${v[1]}" data-p="${v[2]}">${v[0]}</button>`).join('');
      d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.animTo(+b.dataset.y * D2R, +b.dataset.p * D2R); });
      d.addEventListener('pointerdown', e => e.stopPropagation());
      this.host.appendChild(d);
    }
    animTo(y, p) {
      const y0 = this.yaw, p0 = this.pitch, t0 = performance.now();
      let dy = y - y0; dy = ((dy + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      const step = t => { const k = Math.min(1, (t - t0) / 450), e = 1 - (1 - k) ** 3; this.yaw = y0 + dy * e; this.pitch = p0 + (p - p0) * e; this.render(); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    _pointer() {
      const P = new Map(); let pinch0 = 0, z0 = 1, moved = 0;
      this.host.addEventListener('pointerdown', e => {
        if (e.target.closest('.ctl,.views')) return;
        this.host.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
        if (P.size === 2) { const [a, b] = [...P.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = this.zoom; }
      });
      this.host.addEventListener('pointermove', e => {
        if (!P.has(e.pointerId)) return;
        const prev = P.get(e.pointerId); const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
        P.set(e.pointerId, [e.clientX, e.clientY]);
        if (P.size === 1) {
          moved += Math.abs(dx) + Math.abs(dy);
          if (moved > 4 && this.o.rotate !== false) { this.yaw -= dx * 0.009; this.pitch = clamp(this.pitch + dy * 0.009, -0.2, 89.9 * D2R); this.render(); }
        } else if (P.size === 2) {
          moved = 99; const [a, b] = [...P.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch0) { this.zoom = clamp(z0 * d / pinch0, 0.4, 4); this.render(); }
        }
      });
      const up = e => {
        if (!P.has(e.pointerId)) return;
        if (P.size === 1 && moved < 6 && this.onPick) {
          const r = this.svg.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
          let best = null, bd = 26;
          this.hits.forEach(h => { const d = Math.hypot(h.x - x, h.y - y); if (d < bd) { bd = d; best = h; } });
          this.onPick(best ? best.id : null);
        }
        P.delete(e.pointerId); if (P.size < 2) pinch0 = 0;
      };
      this.host.addEventListener('pointerup', up);
      this.host.addEventListener('pointercancel', up);
      this.host.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); this.zoom = clamp(this.zoom * (e.deltaY < 0 ? 1.1 : 0.9), 0.4, 4); this.render(); }, { passive: false });
    }
    set(build, refit = true) { this.build = build; if (refit) this.fit(); this.render(); return this; }
    fit() {
      if (!this.build) return;
      const S = new Scene(); this.build(S);
      const pts = S.fitPts || S.pts; if (!pts.length) return;
      const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      pts.forEach(p => { for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i]); mx[i] = Math.max(mx[i], p[i]); } });
      this.c = V.mid(mn, mx); this.R = Math.max(0.5, ...pts.map(p => V.dist(p, this.c)));
    }
    project(p) {
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const x = p[0] - this.c[0], y = p[1] - this.c[1], z = p[2] - this.c[2];
      const x1 = x * cy - y * sy, y1 = x * sy + y * cy;
      return [this.W / 2 + this.k * x1, this.H / 2 - this.k * (z * cp + y1 * sp), y1 * cp - z * sp];
    }
    viewDir() { const cp = Math.cos(this.pitch); return [-Math.sin(this.yaw) * cp, -Math.cos(this.yaw) * cp, Math.sin(this.pitch)]; } // к зрителю
    render() {
      if (!this.build) return;
      const W = this.host.clientWidth, H = this.host.clientHeight; if (!W || !H) return;
      this.W = W; this.H = H; this.k = Math.min(W, H) * 0.43 * this.zoom / this.R;
      const S = new Scene(); let ret;
      try { ret = this.build(S); } catch (err) { console.error(err); return; }
      this.ret = ret;
      const pr = p => this.project(p);
      const toward = this.viewDir();
      const cs = pr(this.c);
      const out = [[], [], [], [], [], [], []]; // слои -1..5 => 0..6
      const push = (L, depth, svg) => out[L + 1].push([depth, svg]);
      const P2 = q => q[0].toFixed(1) + ',' + q[1].toFixed(1);
      this.hits = [];
      for (const it of S.items) {
        if (it.t === 'grid') {
          const st = it.step, n = it.n, o = it.at || [Math.round(this.c[0] / st) * st, Math.round(this.c[1] / st) * st];
          let s = '';
          for (let i = -n; i <= n; i++) {
            const a = pr([o[0] + i * st, o[1] - n * st, it.z]), b = pr([o[0] + i * st, o[1] + n * st, it.z]);
            const c = pr([o[0] - n * st, o[1] + i * st, it.z]), d = pr([o[0] + n * st, o[1] + i * st, it.z]);
            s += `M${P2(a)}L${P2(b)}M${P2(c)}L${P2(d)}`;
          }
          push(-1, 0, `<path d="${s}" class="iso-grid" fill="none"/>`);
        } else if (it.t === 'seg') {
          const a = pr(it.a), b = pr(it.b);
          push(it.L, (a[2] + b[2]) / 2, `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="s-${it.c}" stroke-width="${it.w}" stroke-linecap="round"${it.dash ? ' stroke-dasharray="6 5"' : ''}${it.op ? ` opacity="${it.op}"` : ''}/>`);
        } else if (it.t === 'poly') {
          const q = it.pts.map(pr); const dp = q.reduce((s, x) => s + x[2], 0) / q.length;
          push(it.L, dp, `<polygon points="${q.map(P2).join(' ')}" class="ff-${it.fill} s-${it.c}" fill-opacity="${it.op}" stroke-width="${it.w}" stroke-linejoin="round"${it.dash ? ' stroke-dasharray="5 4"' : ''}/>`);
        } else if (it.t === 'pl') {
          const q = it.pts.map(pr); const dp = q.reduce((s, x) => s + x[2], 0) / q.length;
          push(it.L, dp, `<${it.closed ? 'polygon' : 'polyline'} points="${q.map(P2).join(' ')}" class="s-${it.c} ${it.fill ? 'ff-' + it.fill : 'ff-none'}" ${it.op ? `fill-opacity="${it.op}"` : ''} stroke-width="${it.w}" stroke-linejoin="round"${it.dash ? ' stroke-dasharray="5 4"' : ''}/>`);
        } else if (it.t === 'arc') {
          const q = it.pts.map(pr);
          push(3, q[0][2], `<polygon points="${q.map(P2).join(' ')}" class="ff-acc" fill-opacity=".55" stroke="none"/><polyline points="${q.slice(1).map(P2).join(' ')}" class="s-${it.c} ff-none" stroke-width="1.7"/>`);
        } else if (it.t === 'sph') {
          const c = pr(it.C);
          push(0, c[2] + it.r, `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(it.r * this.k).toFixed(1)}" class="ff-violet s-${it.c}" fill-opacity=".35" stroke-width="1.4"/>`);
        } else if (it.t === 'solid') {
          const Vm = it.V, all = Object.values(Vm), cen = V.cen(all);
          const fInfo = it.faces.map(f => {
            const pts = f.map(k => Vm[k]); let n = V.normal(pts[0], pts[1], pts[2]);
            if (V.dot(n, V.sub(V.cen(pts), cen)) < 0) n = V.mul(n, -1);
            return { f, pts, front: V.dot(n, toward) > 1e-6 };
          });
          fInfo.forEach(fi => {
            if (!fi.front) return;
            const q = fi.pts.map(pr); const dp = q.reduce((s, x) => s + x[2], 0) / q.length;
            push(1, dp, `<polygon points="${q.map(P2).join(' ')}" class="ff-${it.fill}" fill-opacity="${it.op}" stroke="none"/>`);
          });
          const edges = new Map();
          fInfo.forEach(fi => fi.f.forEach((k, i) => { const k2 = fi.f[(i + 1) % fi.f.length]; const key = [k, k2].sort().join('|'); const e = edges.get(key) || { a: k, b: k2, front: false }; e.front = e.front || fi.front; edges.set(key, e); }));
          edges.forEach(e => {
            const a = pr(Vm[e.a]), b = pr(Vm[e.b]); const hid = it.hide && !e.front;
            push(2, (a[2] + b[2]) / 2 + (hid ? 1e4 : 0), `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="${hid ? 's-mut' : 's-' + it.c}" stroke-width="${hid ? 1.3 : 2}" stroke-linecap="round"${hid ? ' stroke-dasharray="5 5"' : ''}/>`);
          });
        } else if (it.t === 'pt') {
          const p = pr(it.p); let s = `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${it.sel ? it.r + 3 : it.r}" class="f-${it.sel ? 'acc' : it.c}" stroke="var(--paper)" stroke-width="1.5"/>`;
          if (it.label) {
            let dx = p[0] - cs[0], dy = p[1] - cs[1]; const l = Math.hypot(dx, dy);
            if (it.off) { dx = it.off[0]; dy = it.off[1]; } else if (l < 1) { dx = 1; dy = -1; }
            const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
            const anc = dx > 0.35 ? 'start' : dx < -0.35 ? 'end' : 'middle';
            s += `<text class="lb" x="${(p[0] + dx * 12).toFixed(1)}" y="${(p[1] + dy * 13 + 4.5).toFixed(1)}" text-anchor="${anc}">${esc(it.label).replace(/([A-ZА-Яa-z])(\d+)$/, '$1<tspan font-size="10" dy="3">$2</tspan>')}</text>`;
          }
          if (it.id) this.hits.push({ id: it.id, x: p[0], y: p[1] });
          push(4, p[2], s);
        } else if (it.t === 'lab') {
          const p = pr(it.p); const x = p[0] + it.dx, y = p[1] + it.dy;
          if (it.pill) {
            const w = String(it.text).length * 7.6 + 16;
            push(5, p[2], `<g><rect class="pillbg" x="${(x - w / 2).toFixed(1)}" y="${(y - 12).toFixed(1)}" width="${w.toFixed(1)}" height="22" rx="6"/><text class="pl" x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="middle">${esc(it.text)}</text></g>`);
          } else push(5, p[2], `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle"${it.c ? ` class="f-${it.c}"` : ''}>${esc(it.text)}</text>`);
        }
      }
      let html = '';
      out.forEach(layer => { layer.sort((a, b) => b[0] - a[0]); layer.forEach(x => { html += x[1]; }); });
      this.svg.innerHTML = html;
      if (this.onRender) this.onRender(ret);
    }
    destroy() { this.ro.disconnect(); }
  }

  /* -------- безопасный разбор ответа: 2√5, 3/4, sqrt(2)/2, 1,5, 30°, π/3 -------- */
  function parseNum(str) {
    let s = String(str).trim().toLowerCase().replace(/,/g, '.').replace(/°|град\w*|см|дм|мм|м²|м|кг|фут\w*/g, '').replace(/\s+/g, '')
      .replace(/sqrt/g, '√').replace(/корень/g, '√').replace(/pi|пи/g, 'π').replace(/[×·]/g, '*').replace(/[−–]/g, '-').replace(/:/g, '/');
    if (!s) return NaN;
    let i = 0;
    const peek = () => s[i];
    function num() { let j = i; while (i < s.length && /[0-9.]/.test(s[i])) i++; if (j === i) throw 0; return parseFloat(s.slice(j, i)); }
    function atom() {
      const c = peek();
      if (c === '(') { i++; const v = expr(); if (s[i] !== ')') throw 0; i++; return v; }
      if (c === '√') { i++; return Math.sqrt(power()); }
      if (c === 'π') { i++; return Math.PI; }
      if (c === '-') { i++; return -power(); }
      if (c === '+') { i++; return power(); }
      return num();
    }
    function power() { let b = atom(); if (peek() === '^') { i++; b = Math.pow(b, power()); } return b; }
    function term() {
      let v = power();
      for (;;) {
        const c = peek();
        if (c === '*') { i++; v *= power(); } else if (c === '/') { i++; v /= power(); }
        else if (c === '√' || c === '(' || c === 'π' || (c && /[0-9]/.test(c))) v *= power();
        else break;
      }
      return v;
    }
    function expr() { let v = term(); for (;;) { const c = peek(); if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else break; } return v; }
    try { const v = expr(); return i === s.length ? v : NaN; } catch (e) { return NaN; }
  }

  G.Iso = { V, Geo, Scene, IsoView, fmt, deg, fdeg, D2R, ISO_PITCH, parseNum, esc, clamp };
})(window);
