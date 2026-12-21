/* Песочница-конструктор: выбери тело, тапай вершины, меряй расстояния и углы. Миссии дают XP. */
window.Views = window.Views || {};
(function () {
  const { V, Geo, fmt, fdeg } = Iso; const esc = Iso.esc;
  const SOLIDS = {
    cube: { name: 'Куб', params: [['a', 'ребро a', 1, 8, 4]], make: p => [Geo.box(p.a, p.a, p.a), Geo.boxFaces] },
    box: { name: 'Прямоуг. параллелепипед', params: [['a', 'a', 1, 8, 5], ['b', 'b', 1, 8, 4], ['c', 'c', 1, 8, 3]], make: p => [Geo.box(p.a, p.b, p.c), Geo.boxFaces] },
    prism: { name: 'Правильная треуг. призма', params: [['a', 'сторона a', 1, 8, 4], ['h', 'высота h', 1, 8, 4]], make: p => [Geo.prism3(p.a, p.h), Geo.prism3Faces] },
    pyr: { name: 'Правильная четырёхуг. пирамида', params: [['a', 'сторона a', 1, 8, 4], ['h', 'высота h', 1, 8, 3]], make: p => [Geo.pyr4(p.a, p.h), Geo.pyr4Faces] },
    tetra: { name: 'Правильный тетраэдр', params: [['a', 'ребро a', 1, 8, 4]], make: p => [Geo.tetra(p.a), Geo.tetraFaces] }
  };
  const TOOLS = [
    ['len', 'Длина отрезка', 2, 'две точки'], ['ang3', 'Угол ∠ABC', 3, 'A, вершина B, C'], ['pl', 'Точка → прямая', 3, 'точка, затем 2 точки прямой'],
    ['pp', 'Точка → плоскость', 4, 'точка, затем 3 точки плоскости'], ['ll', 'Угол между прямыми', 4, '2 + 2 точки'], ['skew', 'Расстояние между прямыми', 4, '2 + 2 точки (общий перпендикуляр)'],
    ['lp', 'Угол прямая–плоскость', 5, '2 точки прямой + 3 плоскости'], ['dih', 'Угол между плоскостями', 6, '3 + 3 точки'], ['tri', 'Треугольник: площадь', 3, 'три точки'],
    ['mid', 'Середина отрезка', 2, 'создаёт новую точку'], ['proj', 'Проекция на плоскость', 4, 'точка + 3 точки плоскости → новая точка']
  ];
  const MISSIONS = [
    { id: 'm1', s: 'cube', t: 'Куб: найди расстояние между скрещивающимися AA₁ и BD.', ok: (m, P) => m.tool === 'skew' && Math.abs(m.v - P.a / Math.SQRT2) < 1e-3 },
    { id: 'm2', s: 'cube', t: 'Куб: найди угол между диагональю B₁D и плоскостью основания.', ok: (m) => m.tool === 'lp' && Math.abs(m.v - Iso.deg(Math.atan(1 / Math.SQRT2))) < 0.05 },
    { id: 'm3', s: 'cube', t: 'Куб: найди угол между плоскостями A₁BD и C₁BD.', ok: (m) => m.tool === 'dih' && Math.abs(m.v - Iso.deg(Math.acos(1 / 3))) < 0.05 },
    { id: 'm4', s: 'tetra', t: 'Тетраэдр: найди расстояние между противоположными рёбрами AD и BC.', ok: (m, P) => m.tool === 'skew' && Math.abs(m.v - P.a / Math.SQRT2) < 1e-3 },
    { id: 'm5', s: 'pyr', t: 'Пирамида: спроектируй вершину S на основание — где окажется точка?', ok: (m, P) => m.tool === 'proj' && m.src === 'S' && V.dist(m.pt, [P.a / 2, P.a / 2, 0]) < 1e-3 },
    { id: 'm6', s: 'box', t: 'Параллелепипед: найди длину диагонали AC₁ и сравни с √(a²+b²+c²).', ok: (m, P) => m.tool === 'len' && Math.abs(m.v - Math.hypot(P.a, P.b, P.c)) < 1e-3 },
    { id: 'm7', s: 'prism', t: 'Призма: найди двугранный угол между гранью ABB₁A₁ и основанием ABC.', ok: (m) => m.tool === 'dih' && Math.abs(m.v - 90) < 0.05 }
  ];

  Views.sandbox = function (main) {
    const st = Store.get(); st.sbx = st.sbx || {};
    let sk = 'cube', P = {}, tool = 'len', sel = [], meas = [], derived = [], hide = true;
    const setSolid = k => { sk = k; P = {}; SOLIDS[k].params.forEach(q => { P[q[0]] = q[4]; }); sel = []; meas = []; derived = []; };
    setSolid('cube');
    main.innerHTML = `<div class="kicker">Design Lab · конструктор</div><h1 style="margin-top:6px">Песочница</h1>
      <p class="muted" style="max-width:72ch;margin:6px 0 0">Выбери тело и инструмент, затем нажимай на вершины прямо на чертеже. Программа построит перпендикуляры и посчитает значение. Измени размеры — числа пересчитаются.</p>
      <div class="sbx">
        <div class="card panel" id="left"></div>
        <div class="card scene" id="sc"></div>
        <div class="card panel" id="right"></div>
      </div>`;
    const view = App.iso(main.querySelector('#sc'), { views: true, aria: 'Песочница' });
    const left = main.querySelector('#left'), right = main.querySelector('#right');

    function pts() {
      const [Vm] = SOLIDS[sk].make(P); const all = Object.assign({}, Vm);
      derived.forEach(d => {
        if (d.type === 'mid') all[d.name] = V.mid(all[d.a], all[d.b]);
        if (d.type === 'proj') all[d.name] = V.footPlane(all[d.p], all[d.q[0]], all[d.q[1]], all[d.q[2]]);
      });
      return all;
    }
    function compute(m, X) {
      const g = m.ids.map(i => X[i]); const r = { tool: m.tool };
      switch (m.tool) {
        case 'len': r.v = V.dist(g[0], g[1]); r.txt = fmt(r.v, 3); break;
        case 'ang3': r.v = Iso.deg(V.ang(V.sub(g[0], g[1]), V.sub(g[2], g[1]))); r.txt = fmt(r.v, 2) + '°'; break;
        case 'pl': r.H = V.footLine(g[0], g[1], g[2]); r.v = V.dist(g[0], r.H); r.txt = fmt(r.v, 3); break;
        case 'pp': r.H = V.footPlane(g[0], g[1], g[2], g[3]); r.v = V.dist(g[0], r.H); r.txt = fmt(r.v, 3); break;
        case 'll': r.v = Iso.deg(V.angLines(V.sub(g[1], g[0]), V.sub(g[3], g[2]))); r.txt = fmt(r.v, 2) + '°'; break;
        case 'skew': Object.assign(r, V.skew(g[0], g[1], g[2], g[3])); r.v = r.d; r.txt = fmt(r.v, 3) + (r.parallel ? ' (∥)' : ''); break;
        case 'lp': r.v = Iso.deg(V.angLinePlane(V.sub(g[1], g[0]), V.normal(g[2], g[3], g[4]))); r.txt = fmt(r.v, 2) + '°'; break;
        case 'dih': r.v = Iso.deg(V.angPlanes(V.normal(g[0], g[1], g[2]), V.normal(g[3], g[4], g[5]))); r.txt = fmt(r.v, 2) + '°'; break;
        case 'tri': r.v = V.len(V.cross(V.sub(g[1], g[0]), V.sub(g[2], g[0]))) / 2; r.txt = 'S = ' + fmt(r.v, 3); break;
      }
      if (!isFinite(r.v)) r.txt = '—';
      return r;
    }
    const nice = s => s.replace(/(\d+)$/, d => [...d].map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join(''));
    const TN = Object.fromEntries(TOOLS.map(t => [t[0], t]));

    function draw(S) {
      const [Vm, F] = SOLIDS[sk].make(P), X = pts();
      S.grid(0, 6, 1);
      S.solid(Vm, F, { fill: 'violet', op: 0.3, labels: false, hide });
      meas.forEach((m, i) => {
        const g = m.ids.map(id => X[id]), r = compute(m, X);
        const c = ['acc', 'blue', 'green', 'red', 'amber'][i % 5];
        if (m.tool === 'len') { S.seg(g[0], g[1], { c, w: 3 }); S.label(V.mid(g[0], g[1]), r.txt); }
        if (m.tool === 'ang3') { S.seg(g[0], g[1], { c, w: 2.4 }); S.seg(g[2], g[1], { c, w: 2.4 }); S.arc(g[1], g[0], g[2], { label: r.txt, c }); }
        if (m.tool === 'pl') { S.line(g[1], g[2], { c: 'violet', w: 2, ext: 0.3 }); S.seg(g[0], r.H, { c, w: 3 }); if (V.dist(r.H, g[1]) > 1e-6) S.right(r.H, g[0], g[1], { s: 0.25 }); S.pt(r.H, '', { c, r: 3 }); S.label(V.mid(g[0], r.H), r.txt); }
        if (m.tool === 'pp') { S.poly([g[1], g[2], g[3]], { fill: 'peach', op: 0.45, L: 1 }); S.seg(g[0], r.H, { c, w: 3 }); S.pt(r.H, '', { c, r: 3 }); S.label(V.mid(g[0], r.H), r.txt); }
        if (m.tool === 'll') { S.line(g[0], g[1], { c: 'blue', w: 2.2, ext: 0.2 }); S.line(g[2], g[3], { c: 'green', w: 2.2, ext: 0.2 }); S.label(V.mid(V.mid(g[0], g[1]), V.mid(g[2], g[3])), r.txt); }
        if (m.tool === 'skew') { S.line(g[0], g[1], { c: 'blue', w: 2.2, ext: 0.2 }); S.line(g[2], g[3], { c: 'green', w: 2.2, ext: 0.2 }); S.seg(r.P, r.Q, { c, w: 3 }); S.pt(r.P, '', { c, r: 3 }); S.pt(r.Q, '', { c, r: 3 }); S.label(V.mid(r.P, r.Q), r.txt); }
        if (m.tool === 'lp') { S.poly([g[2], g[3], g[4]], { fill: 'peach', op: 0.45, L: 1 }); S.line(g[0], g[1], { c: 'blue', w: 2.4, ext: 0.15 }); const a = V.footPlane(g[0], g[2], g[3], g[4]), b = V.footPlane(g[1], g[2], g[3], g[4]); S.seg(a, b, { c: 'green', w: 2, dash: true }); S.label(V.mid(g[0], g[1]), r.txt); }
        if (m.tool === 'dih') { S.poly([g[0], g[1], g[2]], { fill: 'peach', op: 0.5, L: 1 }); S.poly([g[3], g[4], g[5]], { fill: 'green', op: 0.45, L: 1 }); S.label(V.cen([g[0], g[1], g[2], g[3], g[4], g[5]]), r.txt); }
        if (m.tool === 'tri') { S.poly(g, { fill: 'acc', op: 0.4, L: 1, c }); S.label(V.cen(g), r.txt); }
      });
      Object.entries(X).forEach(([k, p]) => S.pt(p, nice(k), { r: derived.some(d => d.name === k) ? 3.6 : 3, id: k, sel: sel.includes(k), c: derived.some(d => d.name === k) ? 'acc' : 'ink' }));
      S.fitTo(Object.values(Vm));
    }
    view.onPick = id => {
      if (!id) return;
      const t = TN[tool]; sel.push(id);
      if (sel.length >= t[2]) {
        const ids = sel.slice(0, t[2]); sel = [];
        if (tool === 'mid' || tool === 'proj') {
          const n = (tool === 'mid' ? 'M' : 'H') + (derived.filter(d => d.type === tool).length + 1);
          derived.push(tool === 'mid' ? { type: 'mid', name: n, a: ids[0], b: ids[1] } : { type: 'proj', name: n, p: ids[0], q: ids.slice(1) });
          meas.push({ tool, ids, made: n });
          const X = pts(); mission({ tool, src: ids[0], pt: X[n] });
        } else {
          const m = { tool, ids }; meas.push(m); mission(compute(m, pts()));
        }
      }
      view.render(); renderRight();
    };
    function mission(r) {
      MISSIONS.forEach(M => { if (M.s === sk && !st.sbx[M.id] && M.ok(r, P)) { st.sbx[M.id] = true; Store.save(); Store.addXP(25, 'миссия песочницы'); } });
    }
    function renderLeft() {
      left.innerHTML = `<h3>Тело</h3><select id="sol" aria-label="Тело">${Object.entries(SOLIDS).map(([k, s]) => `<option value="${k}" ${k === sk ? 'selected' : ''}>${s.name}</option>`).join('')}</select>
        <div class="params" style="margin:10px 0 14px">${SOLIDS[sk].params.map(q => `<div class="param"><label for="sp-${q[0]}"><span>${q[1]}</span><output>${fmt(P[q[0]], 1)}</output></label><input type="range" id="sp-${q[0]}" data-k="${q[0]}" min="${q[2]}" max="${q[3]}" step="0.5" value="${P[q[0]]}"></div>`).join('')}</div>
        <label class="row small" style="margin-bottom:12px"><input type="checkbox" id="hid" ${hide ? 'checked' : ''}> пунктир для невидимых рёбер</label>
        <h3>Инструменты</h3>${TOOLS.map(t => `<button class="tool ${t[0] === tool ? 'on' : ''}" data-t="${t[0]}">${t[1]}<small>${t[3]}</small></button>`).join('')}`;
      left.querySelector('#sol').onchange = e => { setSolid(e.target.value); renderLeft(); renderRight(); view.set(draw); };
      left.querySelectorAll('input[type=range]').forEach(inp => inp.oninput = () => { P[inp.dataset.k] = +inp.value; inp.previousElementSibling.querySelector('output').textContent = fmt(+inp.value, 1); view.fit(); view.render(); renderRight(); });
      left.querySelector('#hid').onchange = e => { hide = e.target.checked; view.render(); };
      left.querySelectorAll('.tool').forEach(b => b.onclick = () => { tool = b.dataset.t; sel = []; renderLeft(); renderRight(); view.render(); });
    }
    function renderRight() {
      const t = TN[tool], X = pts();
      right.innerHTML = `<h3>Выбор</h3><div class="selbar">${esc(t[1])}: ${sel.length ? sel.map(nice).join(' → ') : '—'} <span class="muted">(${sel.length}/${t[2]})</span></div>
        <div class="row" style="margin-bottom:10px"><button class="btn sm ghost" id="clr">Сбросить выбор</button><button class="btn sm ghost" id="clrall">Очистить всё</button></div>
        <h3>Измерения</h3>${meas.length ? meas.map((m, i) => { const r = m.made ? null : compute(m, X); return `<div class="meas"><span>${esc(TN[m.tool][1])}<br><span class="mono small">${m.ids.map(nice).join(', ')}${m.made ? ' → ' + nice(m.made) : ''}</span></span><b>${r ? esc(r.txt) : ''}</b><button data-del="${i}" aria-label="Удалить">✕</button></div>`; }).join('') : '<p class="small muted">Пока пусто. Нажми на вершины на чертеже.</p>'}
        <h3 style="margin-top:16px">Миссии (+25 XP)</h3>${MISSIONS.map(M => `<div class="meas"><span>${st.sbx[M.id] ? '✅' : '◻️'}</span><span class="small">${esc(M.t)}</span>${M.s !== sk ? `<button data-go="${M.s}" title="Выбрать тело">→</button>` : ''}</div>`).join('')}`;
      right.querySelector('#clr').onclick = () => { sel = []; renderRight(); view.render(); };
      right.querySelector('#clrall').onclick = () => { sel = []; meas = []; derived = []; renderRight(); view.render(); };
      right.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
        const m = meas[+b.dataset.del];
        if (m.made) { derived = derived.filter(d => d.name !== m.made); meas = meas.filter(x => x === m || !x.ids.includes(m.made)); }
        meas = meas.filter(x => x !== m); renderRight(); view.render();
      });
      right.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { setSolid(b.dataset.go); renderLeft(); renderRight(); view.set(draw); });
    }
    renderLeft(); renderRight(); view.set(draw);
  };
})();
