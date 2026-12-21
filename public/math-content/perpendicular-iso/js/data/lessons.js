/* Уроки-«острова». Каждый шаг: текст + интерактивная изометрическая сцена + живые показатели (pills) + быстрая проверка.
   Теория и примеры — по учебнику «Математика. 10 класс. Часть 2» (НИШ, 2022), раздел 7. */
(function () {
  const { V, Geo, fmt, fdeg, D2R } = Iso;
  const r = x => x * D2R;
  const P = (k, v, s) => ({ k, v, s });
  const yes = b => (b ? 'да' : 'нет');
  const cube = (S, a, o = {}) => S.solid(Geo.box(a, a, a), Geo.boxFaces, o);
  const lab = (S, p, t, c = 'blue') => S.label(p, t, { plain: true, c });
  const s3 = Math.sqrt(3), s2 = Math.SQRT2;

  window.LESSONS = [
    /* ===================== 1 ===================== */
    {
      id: 'l1', title: 'Перпендикулярные прямые в пространстве', sub: 'Угол 90° бывает и у прямых, которые не пересекаются.',
      goals: ['10.3.2.9'], min: 10, level: 'Базовый', tb: '§ 7.1',
      steps: [
        {
          t: 'Угол 90°', h: 'Когда прямые перпендикулярны',
          text: `<p>Две прямые в пространстве <b>перпендикулярны</b>, если угол между ними равен 90°. Пишут <code>a ⊥ b</code>. Символ «⊥» предложил Пьер Эригон в 1634 году.</p><p>Покрути ползунок: угол между прямыми — это меньший из углов, которые они образуют.</p>`,
          params: [{ id: 'phi', label: 'Угол между a и b', min: 10, max: 170, step: 1, v: 55, unit: '°' }],
          anim: { id: 'phi', from: 15, to: 90, ms: 2600 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 0, 0], 3.4, 3.4, { label: 'α' });
            const u = [1, 0, 0], w = [Math.cos(r(p.phi)), Math.sin(r(p.phi)), 0];
            S.seg(V.mul(u, -3.2), V.mul(u, 3.2), { c: 'blue', w: 2.4 }); lab(S, V.mul(u, 3.4), 'a');
            S.seg(V.mul(w, -3.2), V.mul(w, 3.2), { c: 'acc', w: 2.4 }); lab(S, V.mul(w, 3.45), 'b', 'acc');
            const ang = Math.min(p.phi, 180 - p.phi);
            if (Math.abs(p.phi - 90) < 0.6) S.right([0, 0, 0], [1, 0, 0], w, { s: 0.55 });
            else S.arc([0, 0, 0], p.phi <= 90 ? [1, 0, 0] : [-1, 0, 0], w, { r: 0.9, label: fmt(ang, 0) + '°' });
            S.pt([0, 0, 0], 'O');
            return [P('∠(a, b)', fmt(ang, 0) + '°', 'hi'), P('a ⊥ b', yes(Math.abs(p.phi - 90) < 0.6), Math.abs(p.phi - 90) < 0.6 ? 'ok' : 'bad')];
          },
          check: { q: 'Прямые образуют углы 70° и 110°. Чему равен угол между прямыми (в градусах)?', a: 70 }
        },
        {
          t: 'Скрещивающиеся', h: 'Перпендикулярные скрещивающиеся прямые',
          text: `<p>Угол между <b>скрещивающимися</b> прямыми — это угол между пересекающимися прямыми, им параллельными.</p><div class="rule">Если этот угол 90°, скрещивающиеся прямые тоже называют перпендикулярными.</div><p>В кубе ребро <code>AB</code> и ребро <code>CC₁</code> не пересекаются. Сдвинь копию <code>CC₁</code> к точке <code>B</code> — получится <code>BB₁</code>, и угол <code>ABB₁ = 90°</code>.</p>`,
          params: [{ id: 't', label: 'Перенос CC₁ → B', min: 0, max: 1, step: 0.01, v: 0.3 }],
          anim: { id: 't', from: 0, to: 1, ms: 2200 },
          scene(S, p) {
            const Q = cube(S, 4, { fill: 'violet', op: 0.35 });
            S.seg(Q.A, Q.B, { c: 'blue', w: 3.2 }); S.seg(Q.C, Q.C1, { c: 'acc', w: 3.2 });
            const sh = V.mul(V.sub(Q.B, Q.C), p.t);
            S.seg(V.add(Q.C, sh), V.add(Q.C1, sh), { c: 'acc', w: 2, dash: true });
            if (p.t > 0.97) S.right(Q.B, Q.A, Q.B1, { s: 0.7 });
            return [P('AB и CC₁', 'скрещиваются'), P('∠(AB, CC₁)', '90°', 'ok'), P('AB ⊥ CC₁', 'да', 'ok')];
          },
          check: { q: 'В кубе ABCDA₁B₁C₁D₁: сколько рёбер перпендикулярны ребру AA₁ (включая скрещивающиеся)?', a: 8 }
        },
        {
          t: 'Теорема', h: 'Лемма о параллельных прямых',
          text: `<div class="rule">Если одна из двух параллельных прямых перпендикулярна третьей прямой, то и другая перпендикулярна ей.</div><p><code>a ∥ b, a ⊥ c ⇒ b ⊥ c</code>. Двигай прямую <code>b</code>: угол с <code>c</code> не меняется, потому что угол между прямыми определяется через параллельные им прямые.</p>`,
          params: [{ id: 'y', label: 'Сдвиг прямой b', min: 0.6, max: 3.5, step: 0.05, v: 2.2 }],
          anim: { id: 'y', from: 0.6, to: 3.5, ms: 2600 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0.4, 1.4, 0], 3.2, 3, { label: 'γ' });
            S.seg([-2.6, 0, 0], [3.2, 0, 0], { c: 'green', w: 2.4 }); lab(S, [3.4, 0, 0], 'c', 'green');
            S.seg([0, 0, -0.5], [0, 0, 3.2], { c: 'blue', w: 2.4 }); lab(S, [0, 0, 3.45], 'a');
            S.seg([0, p.y, -0.5], [0, p.y, 3.2], { c: 'acc', w: 2.4 }); lab(S, [0, p.y, 3.45], 'b', 'acc');
            S.seg([-2, p.y, 0], [2.6, p.y, 0], { c: 'green', w: 1.4, dash: true }); lab(S, [2.8, p.y, 0], "c'", 'green');
            S.right([0, 0, 0], [1, 0, 0], [0, 0, 1], { s: 0.45 }); S.right([0, p.y, 0], [1, p.y, 0], [0, p.y, 1], { s: 0.45 });
            return [P('a ∥ b', 'да', 'ok'), P('a ⊥ c', 'да', 'ok'), P('⇒ b ⊥ c', 'да', 'hi')];
          },
          check: { q: 'Верно ли: если две прямые перпендикулярны третьей, то они параллельны?', options: ['Всегда', 'Иногда', 'Никогда'], a: 1, why: 'В кубе AB ⊥ BB₁ и BC ⊥ BB₁, но AB и BC пересекаются. А AB и DC — параллельны. Значит «иногда».' }
        },
        {
          t: 'Задача 7.4', h: 'Три попарно перпендикулярных отрезка',
          text: `<p>Отрезки <code>AK, BK, CK</code> попарно перпендикулярны. Каждая пара даёт прямоугольный треугольник, значит работает теорема Пифагора.</p><p>Подвигай длины и посмотри на стороны треугольника <code>ABC</code>.</p><p class="note">Учебник, № 7.4.</p>`,
          params: [{ id: 'a', label: 'AK', min: 1, max: 8, step: 1, v: 8 }, { id: 'b', label: 'BK', min: 1, max: 8, step: 1, v: 6 }, { id: 'c', label: 'CK', min: 1, max: 8, step: 1, v: 4 }],
          scene(S, p) {
            const K = [0, 0, 0], A = [p.a, 0, 0], B = [0, p.b, 0], C = [0, 0, p.c];
            S.poly([A, B, C], { fill: 'peach', op: 0.45 });
            S.seg(K, A, { c: 'blue' }); S.seg(K, B, { c: 'blue' }); S.seg(K, C, { c: 'blue' });
            S.seg(A, B, { c: 'acc' }); S.seg(B, C, { c: 'acc' }); S.seg(A, C, { c: 'acc' });
            S.right(K, A, B, { s: 0.5 }); S.right(K, B, C, { s: 0.5 }); S.right(K, A, C, { s: 0.5 });
            S.pt(K, 'K'); S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C');
            return [P('AB', fmt(Math.hypot(p.a, p.b))), P('BC', fmt(Math.hypot(p.b, p.c))), P('AC', fmt(Math.hypot(p.a, p.c)))];
          },
          check: { q: 'AK = 8, BK = 6, CK = 4 (попарно ⊥). Найди AB.', a: 10 }
        }
      ]
    },
    /* ===================== 2 ===================== */
    {
      id: 'l2', title: 'Прямая, перпендикулярная плоскости', sub: 'Определение, признак и связь с параллельностью.',
      goals: ['10.3.2.10'], min: 12, level: 'Базовый', tb: '§ 7.2',
      steps: [
        {
          t: 'Определение', h: 'Столб и земля',
          text: `<div class="rule">Прямая перпендикулярна плоскости, если она перпендикулярна <b>любой</b> прямой этой плоскости.</div><p>Крути прямую <code>b</code> в плоскости — угол со столбом <code>a</code> всегда 90°, даже если <code>b</code> не проходит через основание (тогда прямые скрещиваются).</p>`,
          params: [{ id: 'psi', label: 'Поворот прямой b', min: 0, max: 360, step: 1, v: 30, unit: '°' }, { id: 'sh', label: 'Сдвиг b от основания', min: 0, max: 2, step: 0.05, v: 0 }],
          anim: { id: 'psi', from: 0, to: 360, ms: 4000 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 0, 0], 3.4, 3.4, { label: 'α' });
            S.seg([0, 0, 0], [0, 0, 4], { c: 'blue', w: 3 }); lab(S, [0, 0, 4.25], 'a');
            const u = [Math.cos(r(p.psi)), Math.sin(r(p.psi)), 0], n = [-u[1], u[0], 0], o = V.mul(n, p.sh);
            S.seg(V.add(o, V.mul(u, -3)), V.add(o, V.mul(u, 3)), { c: 'acc', w: 2.4 }); lab(S, V.add(o, V.mul(u, 3.25)), 'b', 'acc');
            if (p.sh < 0.05) S.right([0, 0, 0], u, [0, 0, 1], { s: 0.5 });
            else { S.seg([0, 0, 0], V.mul(u, 2.2), { c: 'acc', dash: true, w: 1.3 }); S.right([0, 0, 0], u, [0, 0, 1], { s: 0.5 }); }
            S.pt([0, 0, 0], 'O');
            return [P('∠(a, b)', '90°', 'ok'), P('b', p.sh < 0.05 ? 'пересекает a' : 'скрещивается с a'), P('a ⊥ α', 'да', 'hi')];
          }
        },
        {
          t: 'Признак', h: 'Признак перпендикулярности прямой и плоскости',
          text: `<div class="rule">Если прямая перпендикулярна двум <b>пересекающимся</b> прямым плоскости, то она перпендикулярна плоскости.</div><p>Наклоняй прямую <code>a</code>. Она станет ⊥ α только когда оба угла — с <code>b</code> и с <code>c</code> — равны 90°. Проверять «все прямые» не нужно: хватает двух.</p>`,
          params: [{ id: 'tx', label: 'Наклон a по оси x', min: -35, max: 35, step: 1, v: 18, unit: '°' }, { id: 'ty', label: 'Наклон a по оси y', min: -35, max: 35, step: 1, v: -10, unit: '°' }],
          anim: { id: 'tx', from: 30, to: 0, ms: 2000 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 0, 0], 3.4, 3.4, { label: 'α' });
            const a = V.norm([Math.tan(r(p.tx)), Math.tan(r(p.ty)), 1]);
            const b = [1, 0, 0], c = [Math.cos(r(60)), Math.sin(r(60)), 0];
            S.seg(V.mul(b, -3), V.mul(b, 3), { c: 'green', w: 2.2 }); lab(S, V.mul(b, 3.25), 'b', 'green');
            S.seg(V.mul(c, -3), V.mul(c, 3), { c: 'violet', w: 2.2 }); lab(S, V.mul(c, 3.25), 'c', 'violet');
            S.seg([0, 0, 0], V.mul(a, 4), { c: 'blue', w: 3 }); lab(S, V.mul(a, 4.3), 'a');
            const ab = Iso.deg(V.ang(a, b)), ac = Iso.deg(V.ang(a, c)); const ok = Math.abs(ab - 90) < 0.6 && Math.abs(ac - 90) < 0.6;
            if (ok) S.right([0, 0, 0], b, a, { s: 0.5 });
            S.pt([0, 0, 0], 'O');
            return [P('∠(a, b)', fmt(ab, 0) + '°', Math.abs(ab - 90) < 0.6 ? 'ok' : 'bad'), P('∠(a, c)', fmt(ac, 0) + '°', Math.abs(ac - 90) < 0.6 ? 'ok' : 'bad'), P('a ⊥ α', yes(ok), ok ? 'ok' : 'bad')];
          },
          check: { q: 'Прямая c перпендикулярна прямой b плоскости β, b пересекает прямую a в β. Верно ли, что c ⊥ β? (№ 7.10)', options: ['Да, всегда', 'Нет, не обязательно'], a: 1, why: 'Нужна перпендикулярность двум пересекающимся прямым; про ∠(c, a) ничего не известно.' }
        },
        {
          t: 'Свойства', h: 'Перпендикулярность и параллельность',
          text: `<div class="rule">1) Если <code>a ∥ b</code> и <code>a ⊥ α</code>, то <code>b ⊥ α</code>.<br>2) Если <code>a ⊥ α</code> и <code>b ⊥ α</code>, то <code>a ∥ b</code>.</div><p>Двигай вторую прямую по плоскости: все перпендикуляры к одной плоскости — как колонны здания, они параллельны друг другу.</p><p class="note">Ещё: две плоскости, перпендикулярные одной прямой, параллельны.</p>`,
          params: [{ id: 'x', label: 'Положение прямой b', min: -2.5, max: 2.5, step: 0.05, v: 1.8 }],
          anim: { id: 'x', from: -2.5, to: 2.5, ms: 3000 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 0, 0], 3.2, 3.2, { label: 'α' });
            const A = [-1.5, -1, 0], B = [p.x, 1.4, 0];
            S.seg(A, V.add(A, [0, 0, 3.6]), { c: 'blue', w: 3 }); lab(S, V.add(A, [0, 0, 3.85]), 'a');
            S.seg(B, V.add(B, [0, 0, 3.6]), { c: 'acc', w: 3 }); lab(S, V.add(B, [0, 0, 3.85]), 'b', 'acc');
            S.seg(A, B, { c: 'green', dash: true, w: 1.4 });
            S.right(A, B, V.add(A, [0, 0, 1]), { s: 0.4 }); S.right(B, A, V.add(B, [0, 0, 1]), { s: 0.4 });
            S.pt(A, 'A'); S.pt(B, 'B');
            return [P('a ⊥ α', 'да', 'ok'), P('b ⊥ α', 'да', 'ok'), P('⇒ a ∥ b', 'да', 'hi')];
          },
          check: { q: '№ 7.12: прямые AA₁ и BB₁ ⊥ плоскости, AB = 10, AA₁ = 13,2, BB₁ = 19,2 (A и B по одну сторону). Найди A₁B₁.', a: 8 }
        },
        {
          t: 'Столб', h: 'Как монтажнику проверить столб?',
          text: `<p>Приложи угольник к столбу в одном направлении — получишь 90° с одной прямой земли. Этого мало: столб может «завалиться» вбок.</p><div class="rule">Нужно два угольника в <b>разных</b> (пересекающихся) направлениях — это и есть признак.</div><p>Поверни второй угольник. Если направления совпадают (0° или 180°), проверка не работает.</p>`,
          params: [{ id: 'g', label: 'Угол между угольниками', min: 0, max: 180, step: 5, v: 90, unit: '°' }],
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 0, 0], 3, 3, { label: 'земля', fill: 'peach' });
            S.seg([0, 0, 0], [0, 0, 4.2], { c: 'ink', w: 6 });
            const sq = (ang, col) => { const u = [Math.cos(r(ang)), Math.sin(r(ang)), 0]; S.poly([[0, 0, 0], V.mul(u, 1.8), [0, 0, 1.8]].map(q => V.add(q, V.mul(u, 0.06))), { fill: col, op: 0.7 }); S.right([0, 0, 0], u, [0, 0, 1], { s: 0.35 }); };
            sq(0, 'blue'); sq(p.g, 'green');
            const okk = p.g > 2 && p.g < 178;
            return [P('Угольник 1', '90°', 'ok'), P('Угольник 2', '90°', 'ok'), P('Направления пересекаются', yes(okk), okk ? 'ok' : 'bad'), P('Вывод: столб ⊥ земле', okk ? 'доказано' : 'не доказано', okk ? 'hi' : 'bad')];
          },
          check: { q: 'Сколько угольников (в разных направлениях) минимально нужно приложить к столбу?', a: 2 }
        }
      ]
    },
    /* ===================== 3 ===================== */
    {
      id: 'l3', title: 'Перпендикуляр, наклонная, проекция', sub: 'Три отрезка из одной точки — и самый короткий из них.',
      goals: ['10.3.2.10', '10.3.3.3'], min: 12, level: 'Базовый', tb: '§ 7.3',
      steps: [
        {
          t: 'Термины', h: 'Перпендикуляр, наклонная и проекция',
          text: `<p>Из точки <code>A</code> вне плоскости: <b>перпендикуляр</b> <code>AB</code> (B — основание), <b>наклонная</b> <code>AC</code>, <b>проекция наклонной</b> <code>BC</code>.</p><div class="rule">AC² = AB² + BC² — треугольник ABC прямоугольный, поэтому перпендикуляр короче любой наклонной.</div>`,
          params: [{ id: 'd', label: 'Длина проекции BC', min: 0.3, max: 5, step: 0.1, v: 3 }],
          anim: { id: 'd', from: 0.3, to: 5, ms: 2600 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([1.2, 0, 0], 3.6, 2.6, { label: 'α' });
            const A = [0, 0, 3], B = [0, 0, 0], C = [p.d, 0, 0];
            S.seg(A, B, { c: 'acc', w: 3 }); S.seg(A, C, { c: 'blue', w: 3 }); S.seg(B, C, { c: 'green', w: 3 });
            S.right(B, A, C, { s: 0.4 }); S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C');
            S.label(V.mid(A, C), 'наклонная', { dx: 46, dy: -6 });
            return [P('AB (перпендикуляр)', '3', 'hi'), P('BC (проекция)', fmt(p.d, 1)), P('AC (наклонная)', fmt(Math.hypot(3, p.d))), P('AB < AC', 'да', 'ok')];
          },
          check: { q: 'Перпендикуляр 6, наклонная 10 из той же точки. Найди проекцию наклонной.', a: 8 }
        },
        {
          t: 'Равные наклонные', h: 'Равные наклонные ⇔ равные проекции',
          text: `<div class="rule">Из одной точки: равные наклонные имеют равные проекции, и обратно.</div><p>Основания всех наклонных одной длины лежат на окружности с центром в основании перпендикуляра (№ 7.194: это окружность, а не круг!).</p>`,
          params: [{ id: 'L', label: 'Длина наклонных', min: 3.1, max: 6, step: 0.1, v: 4.5 }],
          scene(S, p) {
            S.grid(0, 5, 1);
            const h = 3, rr = Math.sqrt(p.L * p.L - h * h);
            S.hplane([0, 0, 0], Math.max(3, rr + 0.8), Math.max(3, rr + 0.8), { label: 'α' });
            const A = [0, 0, h]; S.seg(A, [0, 0, 0], { c: 'acc', w: 3 }); S.pt(A, 'A'); S.pt([0, 0, 0], 'O');
            S.circle([0, 0, 0], [0, 0, 1], rr, { c: 'green', w: 2 });
            for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * Math.PI; const C = [rr * Math.cos(t), rr * Math.sin(t), 0]; S.seg(A, C, { c: 'blue', w: 1.8 }); S.seg([0, 0, 0], C, { c: 'green', w: 1.2, dash: true }); }
            return [P('AO', '3', 'hi'), P('Все наклонные', fmt(p.L, 1)), P('Все проекции', fmt(rr), 'ok')];
          },
          check: { q: '№ 7.14(4): «Если из двух РАЗНЫХ точек проведены две равные наклонные, то их проекции всегда равны». Верно?', options: ['Верно', 'Неверно'], a: 1, why: 'Точки могут быть на разной высоте — тогда проекции разные.' }
        },
        {
          t: 'Сравнение', h: 'Большей наклонной — большая проекция',
          text: `<p>Из <b>одной</b> точки: чем длиннее проекция, тем длиннее наклонная (№ 7.17 — Мадияр прав).</p><p>Типичная задача (№ 7.88): наклонные 17 и 10, разность проекций 9. Обозначь высоту <code>h</code> и запиши Пифагора для обеих.</p>`,
          params: [{ id: 'p1', label: 'Проекция BC₁', min: 1, max: 15, step: 1, v: 15 }, { id: 'p2', label: 'Проекция BC₂', min: 1, max: 15, step: 1, v: 6 }],
          scene(S, p) {
            const h = 8, k = 0.3; S.grid(0, 6, 1);
            S.hplane([0, 0, 0], 5, 3.5, { label: 'α' });
            const A = [0, 0, h * k], B = [0, 0, 0], C1 = [p.p1 * k, 0, 0], C2 = [-p.p2 * k * 0.6, p.p2 * k * 0.8, 0];
            S.seg(A, B, { c: 'acc', w: 3 }); S.seg(A, C1, { c: 'blue', w: 2.6 }); S.seg(A, C2, { c: 'violet', w: 2.6 });
            S.seg(B, C1, { c: 'green', dash: true }); S.seg(B, C2, { c: 'green', dash: true });
            S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C1, 'C₁'); S.pt(C2, 'C₂');
            const l1 = Math.hypot(h, p.p1), l2 = Math.hypot(h, p.p2);
            return [P('h', '8', 'hi'), P('AC₁', fmt(l1)), P('AC₂', fmt(l2)), P('BC₁ > BC₂ ⇔ AC₁ > AC₂', yes((p.p1 > p.p2) === (l1 > l2)), 'ok')];
          },
          check: { q: '№ 7.88: наклонные 17 и 10, разность их проекций 9. Найди расстояние от точки до плоскости.', a: 8 }
        },
        {
          t: 'Расстояние', h: 'Расстояние от точки до плоскости',
          text: `<div class="rule">Расстояние от точки до плоскости — длина перпендикуляра, опущенного из точки на плоскость.</div><p>Если отрезок пересекает плоскость, расстояния от его концов складываются «по разные стороны» (№ 7.21). Если не пересекает — расстояние от середины равно полусумме (№ 7.84).</p>`,
          params: [{ id: 'm', label: 'Расстояние M до α', min: 0.5, max: 4, step: 0.1, v: 1 }, { id: 'n', label: 'Расстояние N до α', min: -4, max: 4, step: 0.1, v: 3 }],
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 0, 0], 3.5, 2.5, { label: 'α' });
            const M = [-2, -0.5, p.m], N = [2, 0.5, p.n], K = V.mid(M, N);
            S.seg(M, N, { c: 'blue', w: 2.6 });
            [[M, 'M'], [N, 'N'], [K, 'K']].forEach(([X, l]) => { S.seg(X, [X[0], X[1], 0], { c: 'acc', dash: true }); S.pt(X, l); S.pt([X[0], X[1], 0], '', { r: 2.5, c: 'acc' }); });
            return [P('d(M)', fmt(p.m, 1)), P('d(N)', fmt(Math.abs(p.n), 1)), P('d(середины K)', fmt(Math.abs((p.m + p.n) / 2)), 'hi'), P('MN пересекает α', yes(p.n < 0))];
          },
          check: { q: '№ 7.84(1): концы отрезка удалены от плоскости на 3 дм и 7 дм и лежат по одну сторону. Расстояние от середины?', a: 5 }
        }
      ]
    },
    /* ===================== 4 ===================== */
    {
      id: 'l4', title: 'Теорема о трёх перпендикулярах', sub: 'Главный инструмент стереометрии: перенос прямого угла с проекции на наклонную.',
      goals: ['10.3.2.5'], min: 15, level: 'Средний', tb: '§ 7.4',
      steps: [
        {
          t: 'Эксперимент', h: 'Найди положение, где оба угла прямые',
          text: `<p>В плоскости α через основание наклонной <code>C</code> проходит прямая <code>m</code>. Поворачивай её и следи за двумя углами: с проекцией <code>BC</code> и с наклонной <code>AC</code>.</p><p>Они становятся равными 90° <b>одновременно</b>.</p>`,
          params: [{ id: 'th', label: 'Поворот прямой m', min: 5, max: 175, step: 1, v: 40, unit: '°' }],
          anim: { id: 'th', from: 20, to: 90, ms: 2600 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([1.2, 0.3, 0], 3.6, 3, { label: 'α' });
            const A = [-1.2, 0, 2.8], B = [-1.2, 0, 0], C = [1.8, 0, 0], m = [Math.cos(r(p.th)), Math.sin(r(p.th)), 0];
            S.seg(A, B, { c: 'acc', w: 2.6 }); S.seg(A, C, { c: 'blue', w: 2.6 }); S.seg(B, C, { c: 'green', w: 2.6 });
            S.seg(V.add(C, V.mul(m, -2.6)), V.add(C, V.mul(m, 2.6)), { c: 'violet', w: 2.6 }); lab(S, V.add(C, V.mul(m, 2.85)), 'm', 'violet');
            S.right(B, A, C, { s: 0.35 });
            const a1 = Iso.deg(V.angLines(m, V.sub(C, B))), a2 = Iso.deg(V.angLines(m, V.sub(C, A)));
            if (Math.abs(a1 - 90) < 0.6) { S.right(C, B, V.add(C, m), { s: 0.35, c: 'green' }); S.right(C, A, V.add(C, m), { s: 0.35, c: 'blue' }); }
            S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C');
            return [P('∠(m, BC) — проекция', fmt(a1, 0) + '°', Math.abs(a1 - 90) < 0.6 ? 'ok' : ''), P('∠(m, AC) — наклонная', fmt(a2, 0) + '°', Math.abs(a2 - 90) < 0.6 ? 'ok' : '')];
          }
        },
        {
          t: 'Доказательство', h: 'Доказательство в три шага',
          text: `<div class="rule">Если прямая плоскости, проведённая через основание наклонной, перпендикулярна её проекции, то она перпендикулярна и самой наклонной.</div><ol><li><code>m ⊥ BC</code> — по условию.</li><li><code>m ⊥ AB</code>, потому что <code>AB ⊥ α</code>, а <code>m ⊂ α</code>.</li><li><code>BC</code> и <code>AB</code> пересекаются ⇒ <code>m ⊥ (ABC)</code> (признак) ⇒ <code>m ⊥ AC</code>.</li></ol><p>Ползунок показывает шаги на чертеже. «Три перпендикуляра» — это <code>AB</code>, <code>BC</code> и <code>AC</code> к прямой <code>m</code>.</p>`,
          params: [{ id: 'k', label: 'Шаг доказательства', min: 1, max: 3, step: 1, v: 1 }],
          anim: { id: 'k', from: 1, to: 3, ms: 2400 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([1.2, 0.3, 0], 3.6, 3, { label: 'α' });
            const A = [-1.2, 0, 2.8], B = [-1.2, 0, 0], C = [1.8, 0, 0], m = [0, 1, 0];
            if (p.k >= 3) S.poly([A, B, C], { fill: 'peach', op: 0.6 });
            S.seg(A, B, { c: 'acc', w: p.k === 2 ? 4 : 2.4 }); S.seg(A, C, { c: 'blue', w: p.k === 3 ? 4 : 2.4 }); S.seg(B, C, { c: 'green', w: p.k === 1 ? 4 : 2.4 });
            S.seg(V.add(C, V.mul(m, -2.6)), V.add(C, V.mul(m, 2.6)), { c: 'violet', w: 2.6 }); lab(S, V.add(C, V.mul(m, 2.85)), 'm', 'violet');
            S.right(C, B, V.add(C, m), { s: 0.35, c: 'green' });
            if (p.k >= 2) { S.seg(B, V.add(B, V.mul(m, 1.4)), { c: 'violet', dash: true, w: 1.3 }); S.right(B, A, V.add(B, m), { s: 0.35 }); }
            if (p.k >= 3) S.right(C, A, V.add(C, m), { s: 0.35, c: 'blue' });
            S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C');
            const steps = ['m ⊥ BC (дано)', 'm ⊥ AB (AB ⊥ α)', 'm ⊥ (ABC) ⇒ m ⊥ AC'];
            return steps.map((s, i) => P('Шаг ' + (i + 1), s, i < p.k ? (i === p.k - 1 ? 'hi' : 'ok') : ''));
          }
        },
        {
          t: 'Обратная', h: 'Обратная теорема',
          text: `<div class="rule">Если прямая плоскости перпендикулярна наклонной, то она перпендикулярна и её проекции.</div><p>Меняй высоту точки <code>A</code>: наклонная меняется, а прямой угол между <code>m</code> и проекцией остаётся. Формулировка в учебнике: если <code>ZD ⊥ α, b ⊂ α, b ⊥ ZK</code>, то <code>b ⊥ DK</code>.</p>`,
          params: [{ id: 'h', label: 'Высота точки A', min: 0.5, max: 4.5, step: 0.1, v: 2.8 }],
          anim: { id: 'h', from: 0.5, to: 4.5, ms: 2600 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([1.2, 0.3, 0], 3.6, 3, { label: 'α' });
            const A = [-1.2, 0, p.h], B = [-1.2, 0, 0], C = [1.8, 0, 0], m = [0, 1, 0];
            S.seg(A, B, { c: 'acc', w: 2.4 }); S.seg(A, C, { c: 'blue', w: 2.8 }); S.seg(B, C, { c: 'green', w: 2.4 });
            S.seg(V.add(C, V.mul(m, -2.6)), V.add(C, V.mul(m, 2.6)), { c: 'violet', w: 2.6 }); lab(S, V.add(C, V.mul(m, 2.85)), 'm', 'violet');
            S.right(C, A, V.add(C, m), { s: 0.35, c: 'blue' }); S.right(C, B, V.add(C, m), { s: 0.35, c: 'green' });
            S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C');
            return [P('m ⊥ AC', 'дано', 'ok'), P('⇒ m ⊥ BC', 'да', 'hi'), P('∠ACB', fmt(Iso.deg(Math.atan(p.h / 3)), 0) + '°')];
          },
          check: { q: '№ 7.27: BM ⊥ плоскости правильного △ABC, K — середина AC. Какая прямая перпендикулярна AC по ТТП?', options: ['MK', 'MA', 'MC', 'BK не ⊥ AC'], a: 0, why: 'BK ⊥ AC (медиана = высота), BK — проекция MK ⇒ MK ⊥ AC.' }
        },
        {
          t: 'Пример 7.24', h: 'Расстояние от точки до стороны ромба',
          text: `<p>Ромб <code>ABCD</code>: <code>AB = AD = 4</code>, <code>∠BAD = 60°</code>. <code>MB ⊥ (ABC)</code>, <code>MB = 2</code>. Найти расстояние от <code>M</code> до <code>AD</code>.</p><ol><li>Проводим <code>BK ⊥ AD</code>: <code>BK = AB·sin 60° = 2√3</code>.</li><li><code>BK</code> — проекция <code>MK</code>, по ТТП <code>MK ⊥ AD</code>.</li><li><code>MK = √(MB² + BK²) = √(4 + 12) = 4</code>.</li></ol>`,
          scene(S) {
            const A = [0, 0, 0], D = [4, 0, 0], B = [2, 2 * s3, 0], C = [6, 2 * s3, 0], K = [2, 0, 0], M = [2, 2 * s3, 2];
            S.grid(0, 6, 1, [3, 1.7]); S.poly([A, B, C, D], { fill: 'violet', op: 0.45 });
            S.seg(M, B, { c: 'acc', w: 2.6 }); S.seg(B, K, { c: 'green', w: 2.2, dash: true }); S.seg(M, K, { c: 'blue', w: 2.8 });
            S.right(B, M, K, { s: 0.35 }); S.right(K, D, B, { s: 0.35, c: 'green' }); S.right(K, D, M, { s: 0.35, c: 'blue' });
            [[A, 'A'], [B, 'B'], [C, 'C'], [D, 'D'], [K, 'K'], [M, 'M']].forEach(([X, l]) => S.pt(X, l));
            S.arc(A, D, B, { r: 0.8, label: '60°' });
            return [P('BK', '2√3 ≈ 3,46'), P('MB', '2'), P('MK = d(M, AD)', '4', 'hi')];
          },
          check: { q: 'Чему равно расстояние MK?', a: 4 }
        }
      ]
    },
    /* ===================== 5 ===================== */
    {
      id: 'l5', title: 'Расстояние от точки до прямой', sub: 'Алгоритм: перпендикуляр к плоскости → перпендикуляр к прямой → ТТП → Пифагор.',
      goals: ['10.3.2.11'], min: 12, level: 'Средний', tb: '§ 7.5',
      steps: [
        {
          t: 'Алгоритм', h: 'Алгоритм через ТТП',
          text: `<div class="rule">Расстояние от точки до прямой — длина перпендикуляра, опущенного из точки на прямую.</div><ol><li>Есть <code>SO ⊥ α</code>.</li><li>В плоскости проводим <code>OK ⊥ l</code>.</li><li>По ТТП <code>SK ⊥ l</code>.</li><li><code>SK = √(SO² + OK²)</code>.</li></ol>`,
          params: [{ id: 'h', label: 'SO', min: 0.5, max: 5, step: 0.1, v: 3 }, { id: 'd', label: 'OK', min: 0.5, max: 4, step: 0.1, v: 2 }],
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 1, 0], 3.6, 3, { label: 'α' });
            const O = [0, -1, 0], K = [0, -1 + p.d, 0], Sx = [0, -1, p.h];
            S.seg([-3, K[1], 0], [3, K[1], 0], { c: 'violet', w: 2.6 }); lab(S, [3.25, K[1], 0], 'l', 'violet');
            S.seg(Sx, O, { c: 'acc', w: 2.6 }); S.seg(O, K, { c: 'green', w: 2.4 }); S.seg(Sx, K, { c: 'blue', w: 2.8 });
            S.right(O, Sx, K, { s: 0.3 }); S.right(K, O, [1, K[1], 0], { s: 0.3, c: 'green' }); S.right(K, Sx, [1, K[1], 0], { s: 0.3, c: 'blue' });
            S.pt(Sx, 'S'); S.pt(O, 'O'); S.pt(K, 'K');
            return [P('SO', fmt(p.h, 1)), P('OK', fmt(p.d, 1)), P('SK = d(S, l)', fmt(Math.hypot(p.h, p.d)), 'hi')];
          }
        },
        {
          t: 'Задача 7.33', h: 'Равнобедренный треугольник и перпендикуляр',
          text: `<p><code>AB = AC = 10</code>, <code>BC = 12</code>, <code>AD ⊥ (ABC)</code>, <code>AD = 4</code>. Найти расстояния от <code>A</code> и <code>D</code> до прямой <code>BC</code>.</p><ol><li>Медиана <code>AM</code> — высота: <code>AM = √(100 − 36) = 8</code>.</li><li>По ТТП <code>DM ⊥ BC</code>.</li><li><code>DM = √(64 + 16) = √80 = 4√5</code>.</li></ol>`,
          scene(S) {
            const B = [-6, 0, 0], C = [6, 0, 0], A = [0, 8, 0], M = [0, 0, 0], D = [0, 8, 4];
            S.poly([A, B, C], { fill: 'violet', op: 0.45 });
            S.seg(A, D, { c: 'acc', w: 2.6 }); S.seg(A, M, { c: 'green', dash: true, w: 2 }); S.seg(D, M, { c: 'blue', w: 2.8 }); S.seg(D, B, { c: 'mut', w: 1 }); S.seg(D, C, { c: 'mut', w: 1 });
            S.right(A, D, M, { s: 0.7 }); S.right(M, C, A, { s: 0.7, c: 'green' }); S.right(M, C, D, { s: 0.7, c: 'blue' });
            [[A, 'A'], [B, 'B'], [C, 'C'], [M, 'M'], [D, 'D']].forEach(([X, l]) => S.pt(X, l));
            return [P('d(A, BC) = AM', '8'), P('d(D, BC) = DM', '4√5 ≈ 8,94', 'hi')];
          },
          check: { q: 'Найди DM (можно ввести 4√5).', a: Math.sqrt(80) }
        },
        {
          t: 'Задача 7.35', h: 'Перпендикуляр к квадрату',
          text: `<p><code>CT ⊥ (ABCD)</code>, <code>CT = 12</code>, <code>AB = 6</code>. Выбирай прямую — программа строит основание перпендикуляра из <code>C</code> и считает <code>d(T, прямая)</code>.</p><p class="note">Если прямая проходит через <code>C</code>, расстояние равно <code>CT</code>: сама <code>CT</code> к ней перпендикулярна.</p>`,
          params: [{ id: 'w', label: 'Прямая', min: 0, max: 5, step: 1, v: 4, names: ['AB', 'AD', 'BC', 'CD', 'BD', 'AC'] }],
          scene(S, p) {
            const A = [0, 0, 0], B = [6, 0, 0], C = [6, 6, 0], D = [0, 6, 0], T = [6, 6, 12];
            const L = [[A, B], [A, D], [B, C], [C, D], [B, D], [A, C]][p.w];
            S.poly([A, B, C, D], { fill: 'violet', op: 0.45 });
            S.seg(L[0], L[1], { c: 'violet', w: 4 });
            const H = V.footLine(C, L[0], L[1]); const d = V.distLine(T, L[0], L[1]);
            S.seg(C, T, { c: 'acc', w: 2.6 }); S.seg(T, H, { c: 'blue', w: 2.6 });
            if (V.dist(C, H) > 0.01) { S.seg(C, H, { c: 'green', dash: true, w: 2 }); S.right(H, L[0] === H ? L[1] : L[0], C, { s: 0.6, c: 'green' }); }
            [[A, 'A'], [B, 'B'], [C, 'C'], [D, 'D'], [T, 'T']].forEach(([X, l]) => S.pt(X, l)); if (V.dist(C, H) > 0.01) S.pt(H, 'H', { c: 'acc' });
            return [P('Прямая', ['AB', 'AD', 'BC', 'CD', 'BD', 'AC'][p.w], 'hi'), P('CH', fmt(V.dist(C, H))), P('d(T, прямая)', fmt(d), 'ok')];
          },
          check: { q: 'Найди расстояние от T до прямой BD (можно ввести 9√2).', a: 9 * s2 }
        }
      ]
    },
    /* ===================== 6 ===================== */
    {
      id: 'l6', title: 'Угол между прямой и плоскостью', sub: 'Угол с проекцией — самый маленький из всех возможных.',
      goals: ['10.3.3.1'], min: 12, level: 'Средний', tb: '§ 7.6',
      steps: [
        {
          t: 'Определение', h: 'Угол между наклонной и её проекцией',
          text: `<div class="rule">Угол между прямой и пересекающей её плоскостью — угол между прямой и её проекцией на плоскость.</div><p>Опусти перпендикуляр <code>AO</code>, соедини <code>O</code> с <code>C</code>: <code>∠ACO = φ</code>, <code>sin φ = AO / AC</code>.</p>`,
          params: [{ id: 'h', label: 'AO (высота)', min: 0.3, max: 5, step: 0.1, v: 2.5 }],
          anim: { id: 'h', from: 0.3, to: 5, ms: 2600 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0.5, 0, 0], 3.4, 2.6, { label: 'α' });
            const A = [2, 0, p.h], O = [2, 0, 0], C = [-1.5, 0, 0];
            S.seg(A, O, { c: 'acc', w: 2.4, dash: true }); S.seg(C, A, { c: 'blue', w: 3 }); S.seg(C, O, { c: 'green', w: 2.6 });
            S.seg(A, V.add(A, V.mul(V.norm(V.sub(A, C)), 1)), { c: 'blue', w: 1.2, dash: true });
            S.right(O, A, C, { s: 0.3 }); const ph = Math.atan2(p.h, 3.5);
            S.arc(C, O, A, { r: 1.1, label: fdeg(ph, 0) });
            S.pt(A, 'A'); S.pt(O, 'O'); S.pt(C, 'C');
            return [P('φ = ∠ACO', fdeg(ph), 'hi'), P('sin φ', fmt(Math.sin(ph), 3)), P('tg φ = AO/OC', fmt(Math.tan(ph), 3))];
          }
        },
        {
          t: 'Минимум', h: 'Почему именно проекция',
          text: `<p>Поворачивай прямую <code>l</code> в плоскости через точку <code>C</code>. Угол между <code>AC</code> и <code>l</code> никогда не бывает меньше φ.</p><div class="rule">Угол между прямой и её проекцией — наименьший из углов с прямыми плоскости, проходящими через основание наклонной.</div>`,
          params: [{ id: 'th', label: 'Поворот прямой l', min: 0, max: 180, step: 1, v: 50, unit: '°' }],
          anim: { id: 'th', from: 90, to: 0, ms: 2500 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0.5, 0, 0], 3.4, 3, { label: 'α' });
            const A = [2, 0, 2.5], O = [2, 0, 0], C = [-1.5, 0, 0], l = [Math.cos(r(p.th)), Math.sin(r(p.th)), 0];
            S.seg(A, O, { c: 'acc', dash: true }); S.seg(C, A, { c: 'blue', w: 3 }); S.seg(C, O, { c: 'green', w: 2, dash: true });
            S.seg(V.add(C, V.mul(l, -2.4)), V.add(C, V.mul(l, 2.6)), { c: 'violet', w: 2.6 }); lab(S, V.add(C, V.mul(l, 2.85)), 'l', 'violet');
            const phi = Iso.deg(Math.atan2(2.5, 3.5)), a = Iso.deg(V.angLines(l, V.sub(A, C)));
            S.pt(A, 'A'); S.pt(O, 'O'); S.pt(C, 'C');
            return [P('φ (с проекцией)', fmt(phi, 1) + '°', 'hi'), P('∠(AC, l)', fmt(a, 1) + '°', Math.abs(a - phi) < 0.6 ? 'ok' : ''), P('∠(AC, l) ≥ φ', yes(a >= phi - 0.05), 'ok')];
          }
        },
        {
          t: 'Особые случаи', h: '0° и 90°',
          text: `<p>Если прямая ⊥ плоскости, её проекция — точка, и угол считают равным <b>90°</b>. Если прямая параллельна плоскости или лежит в ней — угол <b>0°</b>.</p><p>Значит, угол между прямой и плоскостью всегда в пределах <code>0° ≤ φ ≤ 90°</code>.</p>`,
          params: [{ id: 'a', label: 'Наклон прямой', min: 0, max: 90, step: 1, v: 35, unit: '°' }],
          anim: { id: 'a', from: 0, to: 90, ms: 2600 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 0, 0], 3.2, 2.4, { label: 'α' });
            const u = [Math.cos(r(p.a)), 0, Math.sin(r(p.a))], O = [0, 0, 0.001];
            S.seg(V.mul(u, -0.2), V.mul(u, 3.5), { c: 'blue', w: 3 }); lab(S, V.mul(u, 3.75), 'a');
            const Hp = [3.5 * u[0], 0, 0]; S.seg(V.mul(u, 3.5), Hp, { c: 'acc', dash: true }); S.seg(O, Hp, { c: 'green', w: 2.6 });
            if (p.a > 0.5 && p.a < 89.5) S.arc(O, [1, 0, 0], u, { r: 0.9, label: p.a + '°' });
            if (p.a >= 89.5) S.right(O, [1, 0, 0], u, { s: 0.4 });
            S.pt(O, 'O');
            return [P('∠(a, α)', p.a + '°', 'hi'), P('проекция', p.a >= 89.5 ? 'точка' : 'отрезок ' + fmt(3.5 * Math.cos(r(p.a)))), P('случай', p.a < 0.5 ? 'a ∥ α' : p.a >= 89.5 ? 'a ⊥ α' : 'наклонная')];
          },
          check: { q: 'Какой наибольший угол может быть между прямой и плоскостью (в градусах)?', a: 90 }
        },
        {
          t: 'Куб 7.42', h: 'Угол в кубе: AD₁ и плоскость ADC₁',
          text: `<p>В кубе плоскость <code>ADC₁</code> — это диагональное сечение <code>AB₁C₁D</code>. Грань <code>DCC₁D₁ ⊥</code> сечению (сечение содержит <code>AD</code>, а <code>AD ⊥</code> этой грани), поэтому перпендикуляр из <code>D₁</code> падает на линию <code>DC₁</code>: <code>H</code> — центр грани <code>DCC₁D₁</code>.</p><p><code>D₁H = a√2/2</code>, <code>AD₁ = a√2</code> ⇒ <code>sin φ = 1/2</code>, <code>φ = 30°</code>.</p>`,
          scene(S) {
            const Q = cube(S, 4, { fill: 'violet', op: 0.25 });
            S.poly([Q.A, Q.B1, Q.C1, Q.D], { fill: 'peach', op: 0.55 });
            const H = V.footPlane(Q.D1, Q.A, Q.D, Q.C1);
            S.seg(Q.A, Q.D1, { c: 'blue', w: 3 }); S.seg(Q.D1, H, { c: 'acc', w: 2.4, dash: true }); S.seg(Q.A, H, { c: 'green', w: 2.4 });
            S.right(H, Q.D1, Q.A, { s: 0.4 }); S.arc(Q.A, H, Q.D1, { r: 1.2, label: '30°' }); S.pt(H, 'H', { c: 'acc' });
            return [P('D₁H', '2√2'), P('AD₁', '4√2'), P('sin φ', '1/2'), P('φ', '30°', 'hi')];
          },
          check: { q: 'Найди угол между AD₁ и плоскостью ABC в кубе (градусы).', a: 45 }
        }
      ]
    },
    /* ===================== 7 ===================== */
    {
      id: 'l7', title: 'Двугранный угол', sub: 'Угол между плоскостями измеряют линейным углом.',
      goals: ['10.3.3.2'], min: 15, level: 'Средний', tb: '§ 7.7–7.8',
      steps: [
        {
          t: 'Что это', h: 'Двугранный угол и его линейный угол',
          text: `<p><b>Двугранный угол</b> — фигура из двух полуплоскостей (граней) с общей прямой (ребром). Чтобы измерить его, в каждой грани из точки ребра проводят луч ⊥ ребру — получается <b>линейный угол</b>.</p><p>Открывай «книжку».</p>`,
          params: [{ id: 'f', label: 'Двугранный угол', min: 15, max: 165, step: 1, v: 60, unit: '°' }],
          anim: { id: 'f', from: 15, to: 165, ms: 3000 },
          scene(S, p) {
            const u = [Math.cos(r(p.f)), 0, Math.sin(r(p.f))];
            S.poly([[0, 0, 0], [0, 4, 0], [3, 4, 0], [3, 0, 0]], { fill: 'green', op: 0.5 });
            S.poly([[0, 0, 0], [0, 4, 0], V.add([0, 4, 0], V.mul(u, 3)), V.mul(u, 3)], { fill: 'violet', op: 0.55 });
            S.seg([0, -0.4, 0], [0, 4.4, 0], { c: 'ink', w: 3 }); lab(S, [0, 4.7, 0], 'ребро', 'ink');
            const O = [0, 2, 0], M = V.add(O, V.mul(u, 2.4)), N = [2.4, 2, 0];
            S.seg(O, M, { c: 'acc', w: 2.6 }); S.seg(O, N, { c: 'acc', w: 2.6 });
            S.arc(O, N, M, { r: 0.9, label: p.f + '°' });
            S.right(O, N, [0, 3, 0], { s: 0.3, c: 'green' }); S.right(O, M, [0, 3, 0], { s: 0.3, c: 'violet' });
            S.pt(O, 'O'); S.pt(M, 'M'); S.pt(N, 'N');
            return [P('∠MON', p.f + '°', 'hi'), P('вид', p.f < 90 ? 'острый' : p.f === 90 ? 'прямой' : 'тупой'), P('угол между плоскостями', Math.min(p.f, 180 - p.f) + '°')];
          },
          check: { q: '№ 7.49: один из двугранных углов при пересечении плоскостей 52°. Чему равен смежный с ним (градусы)?', a: 128 }
        },
        {
          t: 'Все равны', h: 'Все линейные углы равны',
          text: `<p>Двигай точку <code>O</code> по ребру: линейные углы получаются параллельным переносом друг друга, поэтому они равны (№ 7.48).</p><div class="rule">Плоскость линейного угла перпендикулярна ребру (по признаку: ребро ⊥ двум сторонам угла).</div>`,
          params: [{ id: 'y', label: 'Положение O на ребре', min: 0.3, max: 3.7, step: 0.05, v: 1 }],
          anim: { id: 'y', from: 0.3, to: 3.7, ms: 2600 },
          scene(S, p) {
            const f = 70, u = [Math.cos(r(f)), 0, Math.sin(r(f))];
            S.poly([[0, 0, 0], [0, 4, 0], [3, 4, 0], [3, 0, 0]], { fill: 'green', op: 0.45 });
            S.poly([[0, 0, 0], [0, 4, 0], V.add([0, 4, 0], V.mul(u, 3)), V.mul(u, 3)], { fill: 'violet', op: 0.5 });
            S.seg([0, -0.4, 0], [0, 4.4, 0], { c: 'ink', w: 3 });
            const O1 = [0, 3.2, 0]; S.seg(O1, V.add(O1, V.mul(u, 2.2)), { c: 'mut', dash: true }); S.seg(O1, [2.2, 3.2, 0], { c: 'mut', dash: true });
            const O = [0, p.y, 0]; S.poly([O, V.add(O, V.mul(u, 2.4)), [2.4, p.y, 0]], { fill: 'peach', op: 0.6 });
            S.seg(O, V.add(O, V.mul(u, 2.4)), { c: 'acc', w: 2.6 }); S.seg(O, [2.4, p.y, 0], { c: 'acc', w: 2.6 });
            S.arc(O, [1, p.y, 0], V.add(O, u), { r: 0.8, label: f + '°' }); S.pt(O, 'O');
            return [P('Линейный угол', f + '°', 'ok'), P('O на ребре', fmt(p.y, 2)), P('плоскость угла ⊥ ребру', 'да', 'hi')];
          }
        },
        {
          t: 'Метод ТТП', h: 'Как найти двугранный угол в задаче',
          text: `<ol><li>Из точки <code>M</code> одной грани опусти <code>MH ⊥</code> другой грани.</li><li>Из <code>H</code> проведи <code>HK ⊥</code> ребру.</li><li>По ТТП <code>MK ⊥</code> ребру ⇒ <code>∠MKH</code> — линейный.</li><li><code>tg φ = MH / HK</code>, <code>sin φ = MH / MK</code>.</li></ol><p class="note">№ 7.53: точка грани удалена от ребра вдвое больше, чем от другой грани ⇒ sin φ = 1/2 ⇒ φ = 30°.</p>`,
          params: [{ id: 'f', label: 'Двугранный угол', min: 15, max: 85, step: 1, v: 40, unit: '°' }],
          scene(S, p) {
            const u = [Math.cos(r(p.f)), 0, Math.sin(r(p.f))];
            S.poly([[0, 0, 0], [0, 4, 0], [3.4, 4, 0], [3.4, 0, 0]], { fill: 'green', op: 0.45 });
            S.poly([[0, 0, 0], [0, 4, 0], V.add([0, 4, 0], V.mul(u, 3)), V.mul(u, 3)], { fill: 'violet', op: 0.5 });
            S.seg([0, -0.3, 0], [0, 4.3, 0], { c: 'ink', w: 3 });
            const K = [0, 2, 0], M = V.add(K, V.mul(u, 2.6)), H = [M[0], 2, 0];
            S.seg(M, H, { c: 'acc', w: 2.4, dash: true }); S.seg(H, K, { c: 'green', w: 2.4 }); S.seg(M, K, { c: 'blue', w: 2.6 });
            S.right(H, M, K, { s: 0.25 }); S.right(K, H, [0, 3, 0], { s: 0.25, c: 'green' }); S.arc(K, H, M, { r: 0.7 });
            S.pt(M, 'M'); S.pt(H, 'H'); S.pt(K, 'K');
            return [P('MH', fmt(M[2])), P('HK', fmt(H[0])), P('tg φ = MH/HK', fmt(M[2] / H[0], 3)), P('φ', p.f + '°', 'hi')];
          },
          check: { q: '№ 7.53: расстояние от точки грани до ребра вдвое больше, чем до другой грани. Найди двугранный угол (градусы).', a: 30 }
        },
        {
          t: 'Куб 7.54', h: 'Угол между плоскостями A₁BD и C₁BD',
          text: `<p>Обе плоскости проходят через <code>BD</code>. Пусть <code>O</code> — центр основания. Треугольники <code>A₁BD</code> и <code>C₁BD</code> равнобедренные, поэтому <code>OA₁ ⊥ BD</code> и <code>OC₁ ⊥ BD</code> — линейный угол <code>A₁OC₁</code>.</p><p>При ребре 1: векторы <code>OA₁ = (−½, −½, 1)</code>, <code>OC₁ = (½, ½, 1)</code>, <code>cos φ = 0,5 / 1,5 = 1/3</code> ⇒ <code>φ ≈ 70,5°</code>.</p>`,
          scene(S) {
            const Q = cube(S, 4, { fill: 'violet', op: 0.2 }); const O = V.mid(Q.B, Q.D);
            S.poly([Q.A1, Q.B, Q.D], { fill: 'peach', op: 0.55 }); S.poly([Q.C1, Q.B, Q.D], { fill: 'green', op: 0.5 });
            S.seg(O, Q.A1, { c: 'acc', w: 2.6 }); S.seg(O, Q.C1, { c: 'acc', w: 2.6 }); S.seg(Q.B, Q.D, { c: 'ink', w: 2.4 });
            S.arc(O, Q.A1, Q.C1, { r: 1, label: '70,5°' }); S.pt(O, 'O', { c: 'acc' });
            return [P('cos φ', '1/3'), P('φ', '≈ 70,5°', 'hi')];
          },
          check: { q: 'Найди угол между плоскостями A₁BD и C₁BD (градусы, округли до десятых).', a: Iso.deg(Math.acos(1 / 3)) }
        }
      ]
    },
    /* ===================== 8 ===================== */
    {
      id: 'l8', title: 'Перпендикулярные плоскости', sub: 'Дверь на петлях — живая иллюстрация признака.',
      goals: ['10.3.2.12'], min: 12, level: 'Средний', tb: '§ 7.9',
      steps: [
        {
          t: 'Дверь', h: 'Почему дверь всегда ⊥ полу',
          text: `<p>Плоскости перпендикулярны, если угол между ними 90°. Открывай дверь: она перпендикулярна стене только при 90°, а <b>полу — всегда</b>.</p><p>Причина: дверь проходит через петлевую ось, а ось ⊥ полу.</p>`,
          params: [{ id: 'd', label: 'Дверь открыта на', min: 0, max: 150, step: 1, v: 50, unit: '°' }],
          anim: { id: 'd', from: 0, to: 120, ms: 3000 },
          scene(S, p) {
            S.grid(0, 4, 1, [1.5, 1.5]);
            S.poly([[-0.2, -0.2, 0], [4, -0.2, 0], [4, 4, 0], [-0.2, 4, 0]], { fill: 'peach', op: 0.45 });
            S.poly([[0, 0, 0], [4, 0, 0], [4, 0, 3.4], [0, 0, 3.4]], { fill: 'blue', op: 0.35 });
            const u = [Math.cos(r(p.d)), Math.sin(r(p.d)), 0];
            S.poly([[0, 0, 0], V.mul(u, 1.8), V.add(V.mul(u, 1.8), [0, 0, 3]), [0, 0, 3]], { fill: 'violet', op: 0.7 });
            S.seg([0, 0, 0], [0, 0, 3.6], { c: 'acc', w: 3.4 }); lab(S, [0, 0, 3.85], 'ось петель', 'acc');
            S.right([0, 0, 0], u, [0, 0, 1], { s: 0.4 });
            const okw = Math.abs(p.d - 90) < 0.6;
            return [P('дверь ⊥ пол', 'всегда', 'ok'), P('угол со стеной', Math.min(p.d, 180 - p.d) + '°'), P('дверь ⊥ стена', yes(okw), okw ? 'ok' : 'bad')];
          }
        },
        {
          t: 'Признак', h: 'Признак перпендикулярности плоскостей',
          text: `<div class="rule">Если плоскость проходит через прямую, перпендикулярную другой плоскости, то плоскости перпендикулярны.</div><p>Доказательство: <code>AB ⊥ α</code>. В α проводим <code>BC ⊥ DE</code> (линия пересечения). <code>∠ABC</code> — линейный, и он прямой, так как <code>AB ⊥ BC</code>.</p>`,
          params: [{ id: 'q', label: 'Поворот плоскости β вокруг AB', min: 0, max: 180, step: 1, v: 30, unit: '°' }],
          anim: { id: 'q', from: 0, to: 180, ms: 3200 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 0, 0], 3.2, 3.2, { label: 'α' });
            const e = [Math.cos(r(p.q)), Math.sin(r(p.q)), 0], n = [-e[1], e[0], 0];
            S.poly([V.mul(e, -2.6), V.mul(e, 2.6), V.add(V.mul(e, 2.6), [0, 0, 3.2]), V.add(V.mul(e, -2.6), [0, 0, 3.2])], { fill: 'violet', op: 0.5 });
            lab(S, V.add(V.mul(e, 2.3), [0, 0, 2.9]), 'β', 'violet');
            S.seg(V.mul(e, -2.8), V.mul(e, 2.8), { c: 'ink', w: 2.4 }); lab(S, V.mul(e, 3.05), 'DE', 'ink');
            const B = [0, 0, 0], A = [0, 0, 2.6], C = V.mul(n, 1.8);
            S.seg(B, A, { c: 'acc', w: 3 }); S.seg(B, C, { c: 'green', w: 2.6 });
            S.right(B, A, C, { s: 0.35 }); S.right(B, C, e, { s: 0.35, c: 'green' });
            S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C');
            return [P('AB ⊥ α', 'да', 'ok'), P('∠ABC', '90°', 'ok'), P('β ⊥ α', 'всегда', 'hi')];
          },
          check: { q: '№ 7.74(2): сколько плоскостей, перпендикулярных данной, можно провести через прямую, перпендикулярную ей?', options: ['одну', 'две', 'бесконечно много', 'ни одной'], a: 2, why: 'Любая плоскость через эту прямую ⊥ данной (признак).' }
        },
        {
          t: 'Свойство', h: 'Свойство перпендикулярных плоскостей',
          text: `<div class="rule">Если α ⊥ β и прямая в α перпендикулярна линии пересечения <code>c</code>, то она ⊥ β (№ 7.75).</div><p>Наклоняй прямую <code>l</code> в вертикальной плоскости: она станет ⊥ полу ровно тогда, когда ⊥ <code>c</code>. Обрати внимание: «любая прямая α ⊥ β» — неверно (№ 7.73).</p>`,
          params: [{ id: 'a', label: 'Угол между l и c', min: 15, max: 165, step: 1, v: 60, unit: '°' }],
          anim: { id: 'a', from: 30, to: 90, ms: 2400 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 1.5, 0], 3, 2, { label: 'β' });
            S.poly([[-3, 0, 0], [3, 0, 0], [3, 0, 3.5], [-3, 0, 3.5]], { fill: 'violet', op: 0.45 }); lab(S, [2.7, 0, 3.2], 'α', 'violet');
            S.seg([-3.2, 0, 0], [3.2, 0, 0], { c: 'ink', w: 2.6 }); lab(S, [3.45, 0, 0], 'c', 'ink');
            const u = [Math.cos(r(p.a)), 0, Math.sin(r(p.a))], O = [0, 0, 0];
            S.seg(O, V.mul(u, 3.4), { c: 'acc', w: 3 }); lab(S, V.mul(u, 3.65), 'l', 'acc');
            const ok = Math.abs(p.a - 90) < 0.6;
            if (ok) { S.right(O, [1, 0, 0], u, { s: 0.4 }); S.right(O, [0, 1, 0], u, { s: 0.4, c: 'green' }); }
            else S.arc(O, [1, 0, 0], u, { r: 0.8, label: p.a + '°' });
            S.pt(O, 'O');
            return [P('α ⊥ β', 'да', 'ok'), P('∠(l, c)', p.a + '°'), P('l ⊥ β', yes(ok), ok ? 'ok' : 'bad')];
          }
        },
        {
          t: 'Задача 7.76', h: 'Три попарно перпендикулярные плоскости',
          text: `<p>Точка <code>T</code> удалена от трёх попарно перпендикулярных плоскостей на 8, 6 и 24. Расстояния — это рёбра прямоугольного параллелепипеда, а искомое расстояние до общей точки — его диагональ:</p><p><code>√(8² + 6² + 24²) = √676 = 26</code>.</p>`,
          scene(S) {
            const k = 0.2, T = [8 * k, 6 * k, 24 * k];
            S.poly([[0, 0, 0], [2.4, 0, 0], [2.4, 2.4, 0], [0, 2.4, 0]], { fill: 'green', op: 0.35 });
            S.poly([[0, 0, 0], [2.4, 0, 0], [2.4, 0, 5.4], [0, 0, 5.4]], { fill: 'violet', op: 0.3 });
            S.poly([[0, 0, 0], [0, 2.4, 0], [0, 2.4, 5.4], [0, 0, 5.4]], { fill: 'blue', op: 0.3 });
            const Bx = Geo.box(T[0], T[1], T[2]); S.solid(Bx, Geo.boxFaces, { fill: 'peach', op: 0.15, labels: false });
            S.seg([0, 0, 0], T, { c: 'acc', w: 3 }); S.pt(T, 'T'); S.pt([0, 0, 0], 'O');
            S.label([T[0] / 2, 0, -0.25], '8', { plain: true }); S.label([T[0] + 0.3, T[1] / 2, 0], '6', { plain: true }); S.label([T[0] + 0.25, T[1], T[2] / 2], '24', { plain: true });
            return [P('TO', '√(64 + 36 + 576)'), P('TO', '26', 'hi')];
          },
          check: { q: 'Найди расстояние TO.', a: 26 }
        }
      ]
    },
    /* ===================== 9 ===================== */
    {
      id: 'l9', title: 'Расстояния в пространстве', sub: 'От точки до плоскости и между скрещивающимися прямыми.',
      goals: ['10.3.3.3'], min: 15, level: 'Продвинутый', tb: '§ 7.10–7.11',
      steps: [
        {
          t: 'Точка–плоскость', h: '№ 7.89: от A₁ до плоскости MB₁D₁',
          text: `<p>Куб с ребром <code>6√2</code>, <code>M</code> — середина <code>AA₁</code>, <code>K</code> — середина <code>B₁D₁</code>.</p><ol><li><code>A₁K ⊥ B₁D₁</code> и <code>MK ⊥ B₁D₁</code> ⇒ <code>B₁D₁ ⊥ (MA₁K)</code> ⇒ плоскости перпендикулярны.</li><li>Искомое расстояние — высота <code>A₁F</code> прямоугольного △<code>MA₁K</code>.</li><li><code>A₁F = MA₁·A₁K / MK = 3√2·6 / 3√6 = 2√3</code>.</li></ol>`,
          scene(S) {
            const a = 6 * s2, Q = cube(S, a, { fill: 'violet', op: 0.2 });
            const M = V.mid(Q.A, Q.A1), K = V.mid(Q.B1, Q.D1), F = V.footPlane(Q.A1, M, Q.B1, Q.D1);
            S.poly([M, Q.B1, Q.D1], { fill: 'peach', op: 0.6 });
            S.seg(Q.A1, K, { c: 'green', w: 2 }); S.seg(M, K, { c: 'green', w: 2 }); S.seg(Q.A1, F, { c: 'acc', w: 3 });
            S.right(F, Q.A1, K, { s: 0.6 }); S.pt(M, 'M', { c: 'acc' }); S.pt(K, 'K', { c: 'acc' }); S.pt(F, 'F', { c: 'acc' });
            return [P('MA₁', '3√2'), P('A₁K', '6'), P('MK', '3√6'), P('A₁F', '2√3 ≈ 3,46', 'hi')];
          },
          check: { q: 'Чему равно расстояние A₁F?', a: 2 * s3 }
        },
        {
          t: 'Скрещивающиеся', h: 'Общий перпендикуляр',
          text: `<div class="rule">Расстояние между скрещивающимися прямыми — длина их общего перпендикуляра.</div><p>Он короче любого другого отрезка с концами на этих прямых. Выбирай пары рёбер/диагоналей куба с ребром 2 (№ 7.95) — программа строит общий перпендикуляр <code>PQ</code>.</p>`,
          params: [{ id: 'k', label: 'Пара прямых', min: 0, max: 3, step: 1, v: 0, names: ['CC₁ и AD', 'DD₁ и AC', 'CC₁ и B₁D', 'AA₁ и B₁D₁'] }],
          scene(S, p) {
            const Q = cube(S, 2, { fill: 'violet', op: 0.2 });
            const pr = [[Q.C, Q.C1, Q.A, Q.D], [Q.D, Q.D1, Q.A, Q.C], [Q.C, Q.C1, Q.B1, Q.D], [Q.A, Q.A1, Q.B1, Q.D1]][p.k];
            S.line(pr[0], pr[1], { c: 'blue', w: 2.6, ext: 0.35 }); S.line(pr[2], pr[3], { c: 'green', w: 2.6, ext: 0.35 });
            const sk = V.skew(...pr);
            S.seg(sk.P, sk.Q, { c: 'acc', w: 3 }); S.pt(sk.P, 'P', { c: 'acc' }); S.pt(sk.Q, 'Q', { c: 'acc' });
            S.right(sk.P, sk.Q, V.add(sk.P, V.sub(pr[1], pr[0])), { s: 0.18 }); S.right(sk.Q, sk.P, V.add(sk.Q, V.sub(pr[3], pr[2])), { s: 0.18 });
            return [P('Прямые', ['CC₁ и AD', 'DD₁ и AC', 'CC₁ и B₁D', 'AA₁ и B₁D₁'][p.k]), P('PQ = d', fmt(sk.d, 3), 'hi'), P('≈', ['2', '√2', '√2', '√2'][p.k])];
          },
          check: { q: 'Куб с ребром 2: расстояние между DD₁ и AC (можно ввести √2).', a: s2 }
        },
        {
          t: '3 способа', h: 'Три способа найти расстояние',
          text: `<ol><li>Через <code>b</code> провести плоскость β ∥ a: <code>d(a, b) = d(a, β)</code>.</li><li>Через a и b провести параллельные плоскости: <code>d = d(α, β)</code>.</li><li><b>Проекция</b> на плоскость α ⊥ a: a превращается в точку A, b — в прямую b₁: <code>d = d(A, b₁)</code>.</li></ol><p>Анимация показывает способ 3 для <code>AA₁</code> и <code>B₁D₁</code>: проектируем на основание.</p>`,
          params: [{ id: 't', label: 'Проектирование вниз', min: 0, max: 1, step: 0.01, v: 0 }],
          anim: { id: 't', from: 0, to: 1, ms: 2400 },
          scene(S, p) {
            const Q = cube(S, 3, { fill: 'violet', op: 0.18 });
            const dn = v => [v[0], v[1], v[2] * (1 - p.t)];
            S.seg(dn(Q.A1), Q.A, { c: 'blue', w: 3 }); S.seg(dn(Q.B1), dn(Q.D1), { c: 'green', w: 3 });
            S.seg(Q.A1, Q.A, { c: 'blue', w: 1.2, dash: true }); S.seg(Q.B1, Q.D1, { c: 'green', w: 1.2, dash: true });
            if (p.t > 0.98) { const H = V.footLine(Q.A, Q.B, Q.D); S.seg(Q.A, H, { c: 'acc', w: 3 }); S.right(H, Q.A, Q.B, { s: 0.35 }); S.pt(H, 'H', { c: 'acc' }); }
            return [P('a = AA₁ →', p.t > 0.98 ? 'точка A' : 'отрезок'), P('b = B₁D₁ →', 'BD'), P('d = AH', '3√2/2 ≈ ' + fmt(3 / s2), 'hi')];
          }
        },
        {
          t: 'Тетраэдр 7.96', h: 'Расстояние между противоположными рёбрами',
          text: `<p>В правильном тетраэдре с ребром 1 общий перпендикуляр рёбер <code>AD</code> и <code>BC</code> — отрезок <code>EF</code> между их серединами (он ⊥ обоим как медиана равнобедренных △BEC и △AFD).</p><p><code>AF = √3/2</code>, <code>EF = √(AF² − AE²) = √(3/4 − 1/4) = √2/2</code>.</p>`,
          scene(S) {
            const T = Geo.tetra(4); S.solid(T, Geo.tetraFaces, { fill: 'violet', op: 0.3 });
            const E = V.mid(T.A, T.D), F = V.mid(T.B, T.C);
            S.seg(T.A, T.D, { c: 'blue', w: 3 }); S.seg(T.B, T.C, { c: 'green', w: 3 });
            S.seg(E, F, { c: 'acc', w: 3 }); S.seg(T.A, F, { c: 'mut', dash: true, w: 1.2 }); S.seg(T.D, F, { c: 'mut', dash: true, w: 1.2 });
            S.right(F, E, T.C, { s: 0.35 }); S.right(E, F, T.D, { s: 0.35 });
            S.pt(E, 'E', { c: 'acc' }); S.pt(F, 'F', { c: 'acc' });
            return [P('ребро', '1'), P('EF', '√2/2 ≈ 0,707', 'hi')];
          },
          check: { q: 'Найди расстояние между AD и BC в правильном тетраэдре с ребром 1 (можно √2/2).', a: s2 / 2 }
        }
      ]
    },
    /* ===================== 10 ===================== */
    {
      id: 'l10', title: 'Прямоугольный параллелепипед', sub: 'Кирпич LEGO, аквариум, коробка — и формула d² = a² + b² + c².',
      goals: ['10.3.1.4'], min: 12, level: 'Базовый', tb: '§ 7.12–7.13',
      steps: [
        {
          t: 'Свойства', h: 'Свойства прямоугольного параллелепипеда',
          text: `<p>Прямоугольный параллелепипед: боковые рёбра ⊥ основанию, основания — прямоугольники. Длины трёх рёбер из одной вершины — его <b>измерения</b> <code>a, b, c</code>.</p><ul><li>Все 6 граней — прямоугольники.</li><li>Все двугранные углы — прямые.</li><li>Противоположные грани равны (три пары).</li></ul>`,
          params: [{ id: 'a', label: 'a', min: 1, max: 6, step: 0.5, v: 4, refit: 1 }, { id: 'b', label: 'b', min: 1, max: 6, step: 0.5, v: 3, refit: 1 }, { id: 'c', label: 'c', min: 1, max: 6, step: 0.5, v: 2.5, refit: 1 }],
          scene(S, p) {
            const Bx = S.solid(Geo.box(p.a, p.b, p.c), Geo.boxFaces, { fill: 'peach', op: 0.5 });
            S.right(Bx.A, Bx.B, Bx.D, { s: 0.35 }); S.right(Bx.A, Bx.B, Bx.A1, { s: 0.35 });
            return [P('V = abc', fmt(p.a * p.b * p.c)), P('S полн', fmt(2 * (p.a * p.b + p.b * p.c + p.a * p.c))), P('S бок = 2(a+b)c', fmt(2 * (p.a + p.b) * p.c))];
          },
          check: { q: '№ 7.101: «Треугольник может быть гранью прямоугольного параллелепипеда». Верно?', options: ['Да', 'Нет'], a: 1 }
        },
        {
          t: 'Диагональ', h: 'Квадрат диагонали',
          text: `<div class="rule">d² = a² + b² + c²</div><p>Вывод (№ 7.100): в основании <code>AC² = a² + b²</code>. Ребро <code>CC₁ ⊥ (ABC)</code>, значит <code>CC₁ ⊥ AC</code>, и в прямоугольном △<code>ACC₁</code>: <code>AC₁² = AC² + c²</code>.</p><p>Следствие: все четыре диагонали равны.</p>`,
          params: [{ id: 'a', label: 'a', min: 1, max: 6, step: 0.5, v: 4, refit: 1 }, { id: 'b', label: 'b', min: 1, max: 6, step: 0.5, v: 3, refit: 1 }, { id: 'c', label: 'c', min: 1, max: 6, step: 0.5, v: 3, refit: 1 }],
          scene(S, p) {
            const Bx = S.solid(Geo.box(p.a, p.b, p.c), Geo.boxFaces, { fill: 'violet', op: 0.25 });
            S.poly([Bx.A, Bx.C, Bx.C1], { fill: 'peach', op: 0.6 });
            S.seg(Bx.A, Bx.C, { c: 'green', w: 2.6 }); S.seg(Bx.A, Bx.C1, { c: 'acc', w: 3 }); S.seg(Bx.C, Bx.C1, { c: 'blue', w: 2.6 });
            S.right(Bx.C, Bx.A, Bx.C1, { s: 0.35 });
            const d = Math.hypot(p.a, p.b, p.c);
            return [P('AC = √(a²+b²)', fmt(Math.hypot(p.a, p.b))), P('AC₁ = d', fmt(d), 'hi'), P('d²', fmt(d * d, 2))];
          },
          check: { q: '№ 7.102(3): измерения 9, 12, 8. Найди диагональ.', a: 17 }
        },
        {
          t: 'Углы диагонали', h: 'Углы диагонали с рёбрами и гранями',
          text: `<p>Если диагональ образует с рёбрами углы α, β, γ, то <code>cos α = a/d</code>, <code>cos β = b/d</code>, <code>cos γ = c/d</code>, и</p><div class="rule">cos²α + cos²β + cos²γ = 1</div><p>Угол диагонали с основанием: <code>sin ψ = c / d</code>.</p>`,
          params: [{ id: 'a', label: 'a', min: 1, max: 6, step: 0.5, v: 5, refit: 1 }, { id: 'b', label: 'b', min: 1, max: 6, step: 0.5, v: 4, refit: 1 }, { id: 'c', label: 'c', min: 1, max: 6, step: 0.5, v: 3, refit: 1 }],
          scene(S, p) {
            const Bx = S.solid(Geo.box(p.a, p.b, p.c), Geo.boxFaces, { fill: 'violet', op: 0.25 });
            S.seg(Bx.A, Bx.C1, { c: 'acc', w: 3 }); S.seg(Bx.A, Bx.C, { c: 'green', w: 2, dash: true });
            S.arc(Bx.A, Bx.C, Bx.C1, { r: 1, label: 'ψ' });
            const d = Math.hypot(p.a, p.b, p.c), ca = p.a / d, cb = p.b / d, cc = p.c / d;
            return [P('cos α', fmt(ca, 3)), P('cos β', fmt(cb, 3)), P('cos γ', fmt(cc, 3)), P('Σ cos²', fmt(ca * ca + cb * cb + cc * cc, 3), 'ok'), P('ψ (с основанием)', fdeg(Math.asin(cc)), 'hi')];
          },
          check: { q: '№ 7.104: AB = 5, AD = 4, AA₁ = 3. Найди угол ABD₁ (градусы).', a: 45 }
        },
        {
          t: 'Задача 7.112', h: 'Восстанавливаем измерения',
          text: `<p>Даны диагонали трёх граней: <code>AB₁ = √13</code>, <code>AD₁ = 5</code>, <code>AC = 2√5</code>.</p><p><code>a² + c² = 13</code>, <code>b² + c² = 25</code>, <code>a² + b² = 20</code>. Складываем: <code>a² + b² + c² = 29</code> ⇒ <code>c = 3, a = 2, b = 4</code>.</p><p>Сумма всех 12 рёбер: <code>4(a + b + c) = 36</code>.</p>`,
          scene(S) {
            const Bx = S.solid(Geo.box(2, 4, 3), Geo.boxFaces, { fill: 'peach', op: 0.4 });
            S.seg(Bx.A, Bx.B1, { c: 'blue', w: 2.6 }); S.seg(Bx.A, Bx.D1, { c: 'green', w: 2.6 }); S.seg(Bx.A, Bx.C, { c: 'acc', w: 2.6 });
            return [P('a, b, c', '2, 4, 3'), P('Σ рёбер', '36', 'hi')];
          },
          check: { q: 'Найди сумму всех рёбер параллелепипеда.', a: 36 }
        }
      ]
    },
    /* ===================== 11 ===================== */
    {
      id: 'l11', title: 'Параллельное и ортогональное проектирование', sub: 'Тень от солнца и технический чертёж.',
      goals: ['10.3.2.7'], min: 12, level: 'Средний', tb: '§ 7.17–7.18',
      steps: [
        {
          t: 'Тень', h: 'Параллельное проектирование = тень от солнца',
          text: `<p>Задаём плоскость проекций α и направление <code>l</code>. Через каждую точку фигуры проводим прямую ∥ <code>l</code> до пересечения с α.</p><p>Двигай «солнце»: длины и углы искажаются, а <b>параллельность и отношения</b> на прямой сохраняются.</p>`,
          params: [{ id: 'el', label: 'Высота солнца', min: 25, max: 90, step: 1, v: 55, unit: '°' }, { id: 'az', label: 'Азимут', min: 0, max: 360, step: 1, v: 210, unit: '°' }],
          anim: { id: 'az', from: 0, to: 360, ms: 4500 },
          scene(S, p) {
            S.grid(0, 6, 1); S.hplane([0, 0, 0], 4.2, 4.2, { label: 'α', fill: 'peach' });
            const dir = [Math.cos(r(p.el)) * Math.cos(r(p.az)), Math.cos(r(p.el)) * Math.sin(r(p.az)), -Math.sin(r(p.el))];
            const pr = X => V.add(X, V.mul(dir, -X[2] / dir[2]));
            const A = [-1, -0.5, 2.2], B = [1.3, -0.8, 2.6], C = [0.2, 1.2, 3.2], Ap = pr(A), Bp = pr(B), Cp = pr(C);
            S.poly([A, B, C], { fill: 'violet', op: 0.75 }); S.poly([Ap, Bp, Cp], { fill: 'acc', op: 0.35, c: 'acc' });
            [[A, Ap], [B, Bp], [C, Cp]].forEach(([X, Y]) => S.seg(X, Y, { c: 'amber', dash: true, w: 1.2 }));
            S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C'); S.pt(Ap, "A'", { c: 'acc' }); S.pt(Bp, "B'", { c: 'acc' }); S.pt(Cp, "C'", { c: 'acc' });
            const ang = (X, Y, Z) => Iso.deg(V.ang(V.sub(Y, X), V.sub(Z, X)));
            return [P('AB', fmt(V.dist(A, B))), P("A'B'", fmt(V.dist(Ap, Bp)), 'hi'), P('∠A', fmt(ang(A, B, C), 0) + '°'), P("∠A'", fmt(ang(Ap, Bp, Cp), 0) + '°', 'hi')];
          }
        },
        {
          t: 'Свойства', h: 'Что сохраняется, а что нет',
          text: `<ul><li>Отрезок → отрезок, прямая → прямая.</li><li>Параллельные отрезки → параллельные отрезки.</li><li>Середина отрезка → середина проекции.</li><li>Отношение отрезков на одной прямой сохраняется.</li></ul><div class="rule">НЕ сохраняются: длины и углы. Поэтому квадрат может стать параллелограммом, а окружность — эллипсом.</div>`,
          params: [{ id: 'az', label: 'Направление проектирования', min: 0, max: 360, step: 1, v: 140, unit: '°' }],
          anim: { id: 'az', from: 0, to: 360, ms: 4500 },
          scene(S, p) {
            S.grid(0, 6, 1); S.hplane([0, 0, 0], 4.2, 4.2, { label: 'α', fill: 'peach' });
            const dir = V.norm([Math.cos(r(p.az)) * 0.7, Math.sin(r(p.az)) * 0.7, -1]); const pr = X => V.add(X, V.mul(dir, -X[2] / dir[2]));
            const A = [-1.5, -1, 1.5], B = [-1.5, 1.5, 3], Cc = [1.5, -1, 1.5], D = [1.5, 1.5, 3], M = V.mid(A, B), T = V.lerp(Cc, D, 1 / 3);
            const sq = [A, B, D, Cc]; S.poly(sq, { fill: 'violet', op: 0.6 }); S.poly(sq.map(pr), { fill: 'acc', op: 0.3, c: 'acc' });
            S.pt(M, 'M'); S.pt(pr(M), "M'", { c: 'acc' }); S.pt(T, 'T'); S.pt(pr(T), "T'", { c: 'acc' });
            [M, T].forEach(X => S.seg(X, pr(X), { c: 'amber', dash: true, w: 1.2 }));
            return [P('AM : MB', '1 : 1'), P("A'M' : M'B'", fmt(V.dist(pr(A), pr(M)) / V.dist(pr(M), pr(B)), 2) + ' : 1', 'ok'), P('CT : TD', '1 : 2'), P("C'T' : T'D'", '1 : ' + fmt(V.dist(pr(T), pr(D)) / V.dist(pr(Cc), pr(T)), 2), 'ok')];
          },
          check: { q: '№ 7.163: «При параллельном проектировании сохраняются величины углов». Верно?', options: ['Верно', 'Неверно'], a: 1 }
        },
        {
          t: 'Ортогональное', h: 'Ортогональное проектирование и виды',
          text: `<p>Если направление проектирования ⊥ плоскости проекций, проектирование <b>ортогональное</b>. Так строятся виды технического чертежа: спереди, сверху, сбоку.</p><p>Поворачивай деталь и нажимай кнопки «Сверху/Спереди/Сбоку» внизу сцены — увидишь её ортогональные проекции.</p>`,
          params: [{ id: 'rot', label: 'Поворот куба', min: 0, max: 90, step: 1, v: 25, unit: '°' }],
          views: true,
          scene(S, p) {
            const c = [0, 0, 2.2], R = (X) => V.rot(X, c, [0, 0, 1], r(p.rot));
            const B0 = Geo.box(2, 2, 2, [-1, -1, 1.2]); const Bm = {}; Object.entries(B0).forEach(([k, v]) => { Bm[k] = R(v); });
            S.solid(Bm, Geo.boxFaces, { fill: 'violet', op: 0.55, labels: false });
            const fl = ['A', 'B', 'C', 'D'].map(k => [Bm[k][0], Bm[k][1], 0]);
            S.poly(fl, { fill: 'acc', op: 0.35, c: 'acc' }); S.grid(0, 4, 1);
            ['A', 'B', 'C', 'D'].forEach((k, i) => S.seg(Bm[k], fl[i], { c: 'amber', dash: true, w: 1 }));
            const w = 2 * (Math.abs(Math.cos(r(p.rot))) + Math.abs(Math.sin(r(p.rot))));
            return [P('Проекция на пол', 'квадрат 2×2'), P('Ширина вида спереди', fmt(w, 2), 'hi')];
          }
        }
      ]
    },
    /* ===================== 12 ===================== */
    {
      id: 'l12', title: 'Площадь ортогональной проекции', sub: 'S пр = S · cos φ — и обратно, чтобы найти угол.',
      goals: ['10.3.3.5'], min: 12, level: 'Продвинутый', tb: '§ 7.19–7.20',
      steps: [
        {
          t: 'Формула', h: 'Наклоняем треугольник',
          text: `<div class="rule">Площадь ортогональной проекции многоугольника равна его площади, умноженной на косинус угла между плоскостями: S<sub>пр</sub> = S · cos φ.</div><p>Наклоняй треугольник и сравнивай площади. При φ = 90° проекция вырождается в отрезок, площадь 0.</p>`,
          params: [{ id: 'f', label: 'Угол φ', min: 0, max: 90, step: 1, v: 45, unit: '°' }],
          anim: { id: 'f', from: 0, to: 85, ms: 3000 },
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 1.5, 0], 3.4, 2.6, { label: 'α' });
            const M = [-2.4, 0, 0], N = [2.4, 0, 0], h = 3.2, K = [0.6, h * Math.cos(r(p.f)), h * Math.sin(r(p.f))], K1 = [K[0], K[1], 0];
            S.poly([M, N, K1], { fill: 'acc', op: 0.35, c: 'acc' }); S.poly([M, N, K], { fill: 'violet', op: 0.65 });
            S.seg(K, K1, { c: 'amber', dash: true, w: 1.3 });
            S.pt(M, 'M'); S.pt(N, 'N'); S.pt(K, 'K'); S.pt(K1, 'K₁', { c: 'acc' });
            const Sm = 0.5 * 4.8 * h;
            return [P('S △MNK', fmt(Sm)), P('cos φ', fmt(Math.cos(r(p.f)), 3)), P('S пр', fmt(Sm * Math.cos(r(p.f))), 'hi')];
          }
        },
        {
          t: 'Доказательство', h: 'Почему именно косинус',
          text: `<ol><li>Пусть сторона <code>MN</code> лежит в α. Высота <code>KL</code> треугольника.</li><li>По ТТП <code>K₁L ⊥ MN</code> — это высота проекции.</li><li><code>∠KLK₁ = φ</code> (линейный угол), <code>K₁L = KL · cos φ</code>.</li><li><code>S<sub>пр</sub> = ½·MN·K₁L = ½·MN·KL·cos φ = S·cos φ</code>.</li></ol><p>Любой многоугольник режется на треугольники, а параллельный перенос плоскости площадь не меняет.</p>`,
          params: [{ id: 'f', label: 'Угол φ', min: 5, max: 85, step: 1, v: 50, unit: '°' }],
          scene(S, p) {
            S.grid(0, 5, 1); S.hplane([0, 1.5, 0], 3.4, 2.6, { label: 'α' });
            const M = [-2.4, 0, 0], N = [2.4, 0, 0], h = 3.2, L = [0.6, 0, 0], K = [0.6, h * Math.cos(r(p.f)), h * Math.sin(r(p.f))], K1 = [K[0], K[1], 0];
            S.poly([M, N, K1], { fill: 'acc', op: 0.3, c: 'acc' }); S.poly([M, N, K], { fill: 'violet', op: 0.55 });
            S.seg(K, L, { c: 'blue', w: 2.6 }); S.seg(K1, L, { c: 'green', w: 2.6 }); S.seg(K, K1, { c: 'amber', dash: true });
            S.right(L, N, K1, { s: 0.3, c: 'green' }); S.right(K1, K, L, { s: 0.3 }); S.arc(L, K1, K, { r: 0.8, label: 'φ' });
            [[M, 'M'], [N, 'N'], [K, 'K'], [K1, 'K₁'], [L, 'L']].forEach(([X, l]) => S.pt(X, l));
            return [P('KL', fmt(h)), P('K₁L = KL·cos φ', fmt(h * Math.cos(r(p.f))), 'hi')];
          }
        },
        {
          t: 'Угол из площадей', h: '№ 7.181: угол между гранью и сечением куба',
          text: `<p>Ребро куба 2. Найти угол между гранью <code>ABB₁A₁</code> и плоскостью <code>BC₁D</code>.</p><ol><li>Проекция △<code>BC₁D</code> на грань — △<code>BB₁A</code>, площадь 2.</li><li>△<code>BC₁D</code> правильный со стороной <code>2√2</code>: <code>S = 2√3</code>.</li><li><code>cos φ = 2 / 2√3 = 1/√3</code>, <code>φ ≈ 54,7°</code>.</li></ol>`,
          scene(S) {
            const Q = cube(S, 2, { fill: 'violet', op: 0.15 });
            S.poly([Q.B, Q.C1, Q.D], { fill: 'violet', op: 0.7 }); S.poly([Q.B, Q.B1, Q.A], { fill: 'acc', op: 0.4, c: 'acc' });
            S.seg(Q.C1, Q.B1, { c: 'amber', dash: true }); S.seg(Q.D, Q.A, { c: 'amber', dash: true });
            return [P('S пр', '2'), P('S △BC₁D', '2√3'), P('cos φ', '1/√3'), P('φ', '≈ 54,7°', 'hi')];
          },
          check: { q: 'Найди угол φ в градусах (до десятых).', a: Iso.deg(Math.acos(1 / s3)) }
        },
        {
          t: 'Задача 7.172', h: 'Проекция правильного треугольника',
          text: `<p>Сторона правильного треугольника 15 дм, <code>S = 225√3/4 ≈ 97,43</code> дм². Найти площадь проекции при разных углах.</p>`,
          params: [{ id: 'f', label: 'Угол между плоскостями', min: 0, max: 90, step: 15, v: 60, unit: '°' }],
          scene(S, p) {
            S.grid(0, 6, 2); const a = 15 * 0.3, hh = a * s3 / 2;
            S.hplane([0, 1.5, 0], 3.4, 2.6, { label: 'α' });
            const A = [-a / 2, 0, 0], B = [a / 2, 0, 0], C = [0, hh * Math.cos(r(p.f)), hh * Math.sin(r(p.f))];
            S.poly([A, B, [C[0], C[1], 0]], { fill: 'acc', op: 0.35, c: 'acc' }); S.poly([A, B, C], { fill: 'violet', op: 0.6 });
            const s = 225 * s3 / 4;
            return [P('φ', p.f + '°'), P('S пр, дм²', fmt(s * Math.cos(r(p.f))), 'hi')];
          },
          check: { q: 'Площадь проекции при φ = 60° (дм², до сотых).', a: 225 * s3 / 8 }
        }
      ]
    },
    /* ===================== 13 ===================== */
    {
      id: 'l13', title: 'Геометрическое место точек в пространстве', sub: 'Плоскость, прямая, сфера, цилиндр — фигуры, заданные расстоянием.',
      goals: ['10.3.3.6'], min: 12, level: 'Средний', tb: '§ 7.21–7.22',
      steps: [
        {
          t: 'Две точки', h: 'ГМТ, равноудалённых от двух точек',
          text: `<div class="rule">ГМТ, равноудалённых от точек A и B, — плоскость, проходящая через середину AB перпендикулярно AB.</div><p>Двигай точку <code>S</code> по плоскости — <code>SA = SB</code>. Выведи её из плоскости — равенство ломается.</p>`,
          params: [{ id: 'u', label: 'S: по плоскости ↔', min: -2.5, max: 2.5, step: 0.05, v: 1.2 }, { id: 'v', label: 'S: по плоскости ↕', min: 0, max: 3, step: 0.05, v: 2 }, { id: 'o', label: 'S: от плоскости', min: -1.5, max: 1.5, step: 0.05, v: 0 }],
          scene(S, p) {
            S.grid(0, 5, 1);
            const A = [-2.2, 0, 1], B = [2.2, 0, 1], C = V.mid(A, B);
            S.poly([[0, -2.8, -0.2], [0, 2.8, -0.2], [0, 2.8, 3.4], [0, -2.8, 3.4]], { fill: 'green', op: 0.4 }); lab(S, [0, 2.6, 3.2], 'α', 'green');
            const Sx = [p.o, p.u, p.v];
            S.seg(A, B, { c: 'ink', w: 2 }); S.seg(Sx, A, { c: 'blue', w: 2.4 }); S.seg(Sx, B, { c: 'acc', w: 2.4 });
            S.right(C, B, [0, 1, 1], { s: 0.3 }); S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C'); S.pt(Sx, 'S');
            const a = V.dist(Sx, A), b = V.dist(Sx, B), ok = Math.abs(a - b) < 0.01;
            return [P('SA', fmt(a)), P('SB', fmt(b)), P('SA = SB', yes(ok), ok ? 'ok' : 'bad')];
          }
        },
        {
          t: 'Три точки', h: 'ГМТ, равноудалённых от трёх точек',
          text: `<div class="rule">ГМТ, равноудалённых от трёх точек (не на одной прямой), — прямая, перпендикулярная их плоскости и проходящая через центр описанной окружности.</div><p>Если <code>KA = KB = KC</code>, то равны и проекции <code>OA = OB = OC</code> (№ 7.203). На этой прямой лежат центры всех сфер, проходящих через A, B, C.</p>`,
          params: [{ id: 'h', label: 'Высота точки K', min: -3, max: 4, step: 0.05, v: 2.5 }],
          anim: { id: 'h', from: -3, to: 4, ms: 3000 },
          scene(S, p) {
            const A = [-2, -1.2, 0], B = [2.4, -0.8, 0], C = [-0.2, 2.2, 0];
            const ab = V.sub(B, A), ac = V.sub(C, A), n = V.cross(ab, ac);
            const O = V.add(A, V.mul(V.add(V.mul(V.cross(n, ab), V.dot(ac, ac)), V.mul(V.cross(ac, n), V.dot(ab, ab))), 1 / (2 * V.dot(n, n))));
            S.hplane([0, 0.2, 0], 3.4, 3.2, { label: 'α' }); S.poly([A, B, C], { fill: 'violet', op: 0.5 });
            S.circle(O, [0, 0, 1], V.dist(O, A), { c: 'violet', dash: true, w: 1.2 });
            S.seg(V.add(O, [0, 0, -3.2]), V.add(O, [0, 0, 4.2]), { c: 'acc', w: 2.6 });
            const K = V.add(O, [0, 0, p.h]);[A, B, C].forEach(X => S.seg(K, X, { c: 'blue', w: 1.8 }));
            S.pt(A, 'A'); S.pt(B, 'B'); S.pt(C, 'C'); S.pt(O, 'O', { c: 'acc' }); S.pt(K, 'K');
            const d = V.dist(K, A);
            return [P('KA', fmt(d)), P('KB', fmt(V.dist(K, B))), P('KC', fmt(V.dist(K, C))), P('равны', 'да', 'ok')];
          },
          check: { q: '№ 7.140: M удалена на 6 см от вершин △ со сторонами 3, 4, 5. Найди расстояние от M до плоскости (до сотых).', a: Math.sqrt(36 - 6.25) }
        },
        {
          t: 'Расстояние d', h: 'Все точки на расстоянии d',
          text: `<ul><li>от <b>точки</b> — сфера радиуса d;</li><li>от <b>плоскости</b> — две параллельные плоскости на расстоянии d по разные стороны;</li><li>от <b>прямой</b> — цилиндрическая поверхность радиуса d.</li></ul><p>Переключай фигуру ползунком.</p>`,
          params: [{ id: 'm', label: 'От чего', min: 0, max: 2, step: 1, v: 0, names: ['точки', 'плоскости', 'прямой'], refit: 1 }, { id: 'd', label: 'd', min: 0.5, max: 2.5, step: 0.1, v: 1.6 }],
          scene(S, p) {
            const d = p.d, FIT = [[2.8, 0, 0], [-2.8, 0, 0], [0, 2.8, 0], [0, -2.8, 0], [0, 0, 2.8], [0, 0, -2.8]];
            if (p.m === 0) { S.sphere([0, 0, 0], d); S.circle([0, 0, 0], [1, 0, 0], d, { c: 'violet', w: 1, dash: true }); S.pt([0, 0, 0], 'O'); S.seg([0, 0, 0], [d, 0, 0], { c: 'acc', w: 2.4 }); S.fitTo(FIT); }
            if (p.m === 1) { S.hplane([0, 0, 0], 2.2, 2.2, { label: 'α' }); S.hplane([0, 0, d], 2.2, 2.2, { label: '+d', fill: 'violet' }); S.hplane([0, 0, -d], 2.2, 2.2, { label: '−d', fill: 'violet' }); S.seg([0, 0, -d], [0, 0, d], { c: 'acc', w: 2.4 }); S.fitTo(FIT); }
            if (p.m === 2) { S.seg([0, 0, -2.9], [0, 0, 2.9], { c: 'ink', w: 3 }); for (let z = -2.4; z <= 2.41; z += 1.2) S.circle([0, 0, z], [0, 0, 1], d, { c: 'violet', w: 1.6 }); for (let i = 0; i < 8; i++) { const t = i / 8 * 2 * Math.PI; S.seg([d * Math.cos(t), d * Math.sin(t), -2.4], [d * Math.cos(t), d * Math.sin(t), 2.4], { c: 'violet', w: 1, op: 0.6 }); } S.seg([0, 0, 0], [d, 0, 0], { c: 'acc', w: 2.4 }); S.fitTo(FIT); }
            return [P('ГМТ', ['сфера', 'две плоскости', 'цилиндр'][p.m], 'hi'), P('d', fmt(d, 1))];
          },
          check: { q: '№ 7.197: ГМТ, удалённых от данной плоскости на расстояние d, — это…', options: ['одна плоскость', 'две параллельные плоскости', 'сфера', 'прямая'], a: 1 }
        },
        {
          t: 'Двугранный', h: 'Равноудалённые от граней двугранного угла',
          text: `<div class="rule">ГМТ внутри двугранного угла, равноудалённых от его граней, — биссекторная плоскость (№ 7.206).</div><p>Двигай точку по биссекторной плоскости — перпендикуляры к граням остаются равными.</p>`,
          params: [{ id: 'f', label: 'Двугранный угол', min: 30, max: 150, step: 1, v: 80, unit: '°' }, { id: 't', label: 'Точка: от ребра', min: 0.5, max: 3, step: 0.05, v: 2 }],
          scene(S, p) {
            const u = [Math.cos(r(p.f)), 0, Math.sin(r(p.f))], b = [Math.cos(r(p.f / 2)), 0, Math.sin(r(p.f / 2))];
            S.poly([[0, 0, 0], [0, 4, 0], [3.4, 4, 0], [3.4, 0, 0]], { fill: 'green', op: 0.4 });
            S.poly([[0, 0, 0], [0, 4, 0], V.add([0, 4, 0], V.mul(u, 3.4)), V.mul(u, 3.4)], { fill: 'violet', op: 0.4 });
            S.poly([[0, 0, 0], [0, 4, 0], V.add([0, 4, 0], V.mul(b, 3.4)), V.mul(b, 3.4)], { fill: 'acc', op: 0.25, dash: true, c: 'acc' });
            S.seg([0, -0.3, 0], [0, 4.3, 0], { c: 'ink', w: 3 });
            const M = V.add([0, 2, 0], V.mul(b, p.t)), H1 = [M[0], M[1], 0], H2 = V.mul(u, V.dot(M, u)); H2[1] = 2;
            S.seg(M, H1, { c: 'blue', w: 2.4 }); S.seg(M, H2, { c: 'blue', w: 2.4 }); S.right(H1, M, [0, 2, 0], { s: 0.25 }); S.right(H2, M, [0, 2, 0], { s: 0.25 });
            S.pt(M, 'M');
            return [P('d(M, грань 1)', fmt(V.dist(M, H1))), P('d(M, грань 2)', fmt(V.dist(M, H2))), P('равны', 'да', 'ok')];
          }
        }
      ]
    },
    /* ===================== 14 ===================== */
    {
      id: 'l14', title: 'Задачи из жизни', sub: 'Палатка в Бурабае, мачта, стремянка, пирамида Хеопса, Дворец мира и согласия.',
      goals: ['10.5.3.1'], min: 20, level: 'Практика', tb: '§ 7.14–7.16',
      steps: [
        {
          t: 'Палатка', h: '№ 7.19: двускатная палатка в Бурабае',
          text: `<p>Площадка 5×4 м, половина крыши 5×3 м, высота стены 1 м.</p><ol><li>Половина ширины: 2 м. Скат крыши 3 м — гипотенуза.</li><li>Подъём крыши: <code>√(9 − 4) = √5 ≈ 2,24</code> м.</li><li>Высота: <code>1 + √5 ≈ 3,24</code> м.</li><li>Наклон крыши: <code>cos φ = 2/3</code> ⇒ <code>φ ≈ 48°</code>.</li></ol>`,
          scene(S) {
            S.grid(0, 4, 1, [2.5, 2]); const h = 1 + Math.sqrt(5);
            S.poly([[0, 0, 0], [5, 0, 0], [5, 4, 0], [0, 4, 0]], { fill: 'peach', op: 0.35 });
            const W = [[0, 0, 0], [5, 0, 0], [5, 0, 1], [0, 0, 1]], W2 = [[0, 4, 0], [5, 4, 0], [5, 4, 1], [0, 4, 1]];
            S.poly(W, { fill: 'green', op: 0.6 }); S.poly(W2, { fill: 'green', op: 0.6 });
            S.poly([[0, 0, 1], [5, 0, 1], [5, 2, h], [0, 2, h]], { fill: 'acc', op: 0.55 }); S.poly([[0, 4, 1], [5, 4, 1], [5, 2, h], [0, 2, h]], { fill: 'acc', op: 0.45 });
            S.poly([[0, 0, 0], [0, 0, 1], [0, 2, h], [0, 4, 1], [0, 4, 0]], { fill: 'violet', op: 0.4 });
            S.seg([0, 2, 0], [0, 2, h], { c: 'blue', w: 2, dash: true }); S.label([0, 2, h / 2], '3,24 м', { dx: -40 });
            S.arc([0, 0, 1], [0, 1, 1], [0, 2, h], { r: 0.6, label: '48°' });
            return [P('подъём крыши', '√5 ≈ 2,24 м'), P('высота', '≈ 3,24 м', 'hi'), P('наклон крыши', '≈ 48°', 'hi')];
          },
          check: { q: 'Высота палатки в метрах (до сотых).', a: 1 + Math.sqrt(5) }
        },
        {
          t: 'Мачта', h: '№ 7.18: три троса мачты',
          text: `<p>Три троса крепятся к мачте в одной точке, точки на палубе попарно удалены на 3 м, а угол между любыми двумя тросами 60°.</p><ol><li>Треугольники «трос–трос–палуба» равносторонние ⇒ трос = 3 м.</li><li>Получается правильный тетраэдр с ребром 3.</li><li>Высота: <code>3·√(2/3) = √6 ≈ 2,45</code> м.</li></ol>`,
          scene(S) {
            const T = Geo.tetra(3); S.grid(0, 4, 1, [1.5, 0.9]);
            S.poly([T.A, T.B, T.C], { fill: 'peach', op: 0.45 });
            const O = [T.D[0], T.D[1], 0];
            S.seg(O, V.add(T.D, [0, 0, 1.2]), { c: 'ink', w: 5 });
            [T.A, T.B, T.C].forEach(X => S.seg(T.D, X, { c: 'blue', w: 2 }));
            S.seg(O, T.A, { c: 'green', dash: true }); S.right(O, T.A, T.D, { s: 0.25 });
            S.pt(T.D, 'M'); S.pt(O, 'O'); S.pt(T.A, 'A'); S.pt(T.B, 'B'); S.pt(T.C, 'C');
            return [P('трос', '3 м'), P('OA = R', '√3 м'), P('высота крепления', '√6 ≈ 2,45 м', 'hi')];
          },
          check: { q: 'На какой высоте закреплены тросы (м, до сотых)?', a: Math.sqrt(6) }
        },
        {
          t: 'Стремянка', h: '№ 7.128: маляр на стремянке',
          text: `<p>Боковые рамки 3 м, расстояние между ножками 1,6 м. Сечение стремянки — равнобедренный треугольник.</p><p>Подвигай расстояние между ножками: как меняется высота и углы?</p>`,
          params: [{ id: 's', label: 'Расстояние между ножками, м', min: 0.6, max: 3, step: 0.1, v: 1.6 }],
          scene(S, p) {
            S.grid(0, 4, 1); const L = 3, h = Math.sqrt(L * L - (p.s / 2) ** 2);
            S.hplane([0, 0, 0], 2.4, 1.6, { fill: 'peach' });
            const A = [-p.s / 2, -0.4, 0], B = [p.s / 2, -0.4, 0], A2 = [-p.s / 2, 0.4, 0], B2 = [p.s / 2, 0.4, 0], T = [0, -0.4, h], T2 = [0, 0.4, h];
            S.poly([A, T, T2, A2], { fill: 'violet', op: 0.6 }); S.poly([B, T, T2, B2], { fill: 'violet', op: 0.5 });
            S.seg([0, 0, 0], [0, 0, h], { c: 'acc', dash: true, w: 1.6 });
            S.arc(A, B, T, { r: 0.6, label: fmt(Iso.deg(Math.acos(p.s / 2 / L)), 0) + '°' });
            return [P('высота', fmt(h) + ' м', 'hi'), P('угол с землёй', fmt(Iso.deg(Math.acos(p.s / 2 / L)), 1) + '°'), P('угол между рамками', fmt(2 * Iso.deg(Math.asin(p.s / 2 / L)), 1) + '°')];
          },
          check: { q: 'При 1,6 м: на какую высоту можно подняться (м, до сотых)?', a: Math.sqrt(9 - 0.64) }
        },
        {
          t: 'Хеопс', h: '№ 7.34: пирамида Хеопса',
          text: `<p>Правильная четырёхугольная пирамида: диагональ основания <code>230√2</code> м ⇒ сторона 230 м; высота ≈ 137 м.</p><p>Расстояние от вершины до стороны основания — апофема. Её проекция — 115 м (половина стороны), по ТТП она ⊥ стороне:</p><p><code>√(137² + 115²) = √31994 ≈ 179</code> м.</p>`,
          scene(S) {
            const k = 0.02, a = 230 * k, h = 137 * k; const Pm = Geo.pyr4(a, h);
            S.solid(Pm, Geo.pyr4Faces, { fill: 'peach', op: 0.6 });
            const O = [a / 2, a / 2, 0], M = [a / 2, 0, 0];
            S.seg(Pm.S, O, { c: 'acc', dash: true }); S.seg(O, M, { c: 'green', w: 2.4 }); S.seg(Pm.S, M, { c: 'blue', w: 3 });
            S.right(O, Pm.S, M, { s: 0.3 }); S.right(M, Pm.B, Pm.S, { s: 0.3, c: 'blue' }); S.pt(O, 'O'); S.pt(M, 'M');
            return [P('OM', '115 м'), P('SO', '137 м'), P('SM', '≈ 179 м', 'hi')];
          },
          check: { q: 'Расстояние от вершины до стороны основания (м, до целых).', a: 179, tol: 0.6 }
        },
        {
          t: 'Дворец мира', h: '№ 7.72: Дворец мира и согласия, Астана',
          text: `<p>Пирамида: основание — квадрат 62 м, боковые рёбра <code>31√6</code> м. Найти угол между боковой гранью и основанием.</p><ol><li>Половина диагонали <code>31√2</code>, высота <code>√(31²·6 − 31²·2) = 62</code>.</li><li>Линейный угол — между апофемой и её проекцией 31 м.</li><li><code>tg φ = 62/31 = 2</code> ⇒ <code>φ ≈ 63°</code>.</li></ol>`,
          scene(S) {
            const k = 0.07, a = 62 * k, h = 62 * k; const Pm = Geo.pyr4(a, h);
            S.solid(Pm, Geo.pyr4Faces, { fill: 'blue', op: 0.45 });
            const O = [a / 2, a / 2, 0], M = [a / 2, 0, 0];
            S.seg(Pm.S, O, { c: 'acc', dash: true }); S.seg(O, M, { c: 'green', w: 2.4 }); S.seg(Pm.S, M, { c: 'acc', w: 3 });
            S.arc(M, O, Pm.S, { r: 0.8, label: '63°' }); S.pt(O, 'O'); S.pt(M, 'M');
            return [P('SO', '62 м'), P('OM', '31 м'), P('tg φ', '2'), P('φ', '≈ 63°', 'hi')];
          },
          check: { q: 'Угол между боковой гранью и основанием (градусы, до целых).', a: Iso.deg(Math.atan(2)), tol: 0.6 }
        }
      ]
    }
  ];
  window.lessonById = id => window.LESSONS.find(l => l.id === id);
})();
