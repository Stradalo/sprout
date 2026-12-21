/* Задачник: фильтры по цели, источнику, сложности; проверка ответа, подсказка, решение, XP. */
window.Views = window.Views || {};
(function () {
  const esc = Iso.esc;
  let F = { goal: '', src: '', d: '', status: '', q: '' };

  function card(P, i) {
    const st = Store.get(), solved = !!st.solved[P.id], h = st.hints[P.id];
    const ansUI = P.opts
      ? `<div class="opts row">${P.opts.map((o, j) => `<button class="btn sm ghost" data-o="${j}">${esc(o)}</button>`).join('')}</div>`
      : (P.parts || [{ l: 'Ответ', a: P.a }]).map((pt, j) => `<div class="ansrow"><label for="a-${i}-${j}">${esc(pt.l)}:</label><input type="text" inputmode="decimal" id="a-${i}-${j}" data-j="${j}" placeholder="напр. 4√5 или 8,94"></div>`).join('') + `<div class="row"><button class="btn sm" data-go>Проверить</button></div>`;
    const exact = P.opts ? P.opts[P.ai] : P.parts ? P.parts.map(x => `${x.l}: ${x.ex}`).join('; ') : P.ex;
    return `<article class="card prob ${solved ? 'solved' : ''}" data-id="${P.id}">
      <div class="meta"><span class="chip ${P.src === 'tb' ? 'b' : 'v'}">${P.src === 'tb' ? 'Учебник' : 'Рустюмова'} · ${esc(P.ref)}</span>
        ${P.g.map(c => `<span class="chip g" title="${esc(goalByCode(c).text)}">${c}</span>`).join('')}
        <span class="diff" title="Сложность">${'★'.repeat(P.d)}${'☆'.repeat(3 - P.d)}</span><span class="sp"></span>${solved ? '<span class="chip g">✓ решено</span>' : ''}</div>
      <p class="stmt">${esc(P.q)}</p>
      ${P.fig ? `<div class="fig" data-fig="${i}"></div>` : ''}
      ${ansUI}
      <div class="fb"></div>
      <div class="row" style="margin-top:8px"><button class="btn sm ghost" data-hint>💡 Подсказка</button><button class="btn sm ghost" data-sol>Решение</button></div>
      <div class="sol" hidden></div>
      ${solved || h === 'sol' ? `<p class="small muted" style="margin:8px 0 0">Ответ: <b class="mono">${esc(exact)}</b></p>` : ''}
    </article>`;
  }

  function wire(el, P) {
    const st = Store.get(), fb = el.querySelector('.fb'), sol = el.querySelector('.sol');
    const win = () => {
      fb.className = 'fb ok'; fb.textContent = '✓ Верно!' + (P.why ? ' ' + P.why : '');
      if (!st.solved[P.id]) {
        st.solved[P.id] = true; Store.save();
        const xp = st.hints[P.id] === 'sol' ? 5 : 10 + 5 * P.d - (st.hints[P.id] ? 5 : 0);
        Store.addXP(xp, 'задача ' + P.ref);
        el.classList.add('solved');
      }
    };
    const fail = m => { st.tried[P.id] = (st.tried[P.id] || 0) + 1; Store.save(); fb.className = 'fb bad'; fb.textContent = m + (st.tried[P.id] >= 2 ? ' Загляни в подсказку.' : ''); };
    if (P.opts) el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => (+b.dataset.o === P.ai ? win() : fail('Неверно.' + (P.why ? '' : ''))));
    else {
      const go = () => {
        const parts = P.parts || [{ a: P.a }]; let all = true, unk = false;
        parts.forEach((pt, j) => { const inp = el.querySelector(`input[data-j="${j}"]`); const r = checkNum(inp.value, pt.a, P.tol); inp.style.borderColor = r ? 'var(--green)' : r === null ? '' : 'var(--red)'; if (r === null) unk = true; if (!r) all = false; });
        all ? win() : fail(unk ? 'Заполни все поля числом, дробью или корнем (2√5, 3/4, 7,8).' : 'Есть неверные ответы (подсвечены).');
      };
      el.querySelector('[data-go]').onclick = go;
      el.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }));
    }
    el.querySelector('[data-hint]').onclick = () => {
      if (!st.hints[P.id]) { st.hints[P.id] = 1; Store.save(); }
      sol.hidden = false; sol.innerHTML = `<b>Подсказка.</b> ${esc(P.hint || 'Сделай чертёж и найди прямоугольный треугольник.')}`;
    };
    el.querySelector('[data-sol]').onclick = () => {
      if (!st.solved[P.id]) { st.hints[P.id] = 'sol'; Store.save(); }
      const exact = P.opts ? P.opts[P.ai] : P.parts ? P.parts.map(x => `${x.l}: ${x.ex}`).join('; ') : P.ex;
      sol.hidden = false; sol.innerHTML = `<b>Решение.</b>${P.sol ? `<ol>${P.sol.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ` ${esc(P.why || '')}`}<div>Ответ: <b class="mono">${esc(exact)}</b></div>`;
    };
  }

  Views.practice = function (main, _, pend) {
    if (pend.goal !== undefined) F = { goal: pend.goal, src: '', d: '', status: '', q: '' };
    const st = Store.get();
    main.innerHTML = `<div class="kicker">${PROBLEMS.length} задач · учебник (раздел 7) + Рустюмова (гл. IX, перевод)</div>
      <h1 style="margin-top:6px">Задачи</h1>
      <div class="filters">
        <select id="fg" aria-label="Цель"><option value="">Все цели</option>${GOALS.map(g => `<option value="${g.code}">${g.code} — ${esc(g.short)}</option>`).join('')}</select>
        <select id="fs" aria-label="Источник"><option value="">Все источники</option><option value="tb">Учебник 10 кл.</option><option value="rus">Рустюмова</option></select>
        <select id="fd" aria-label="Сложность"><option value="">Любая сложность</option><option value="1">★ базовая</option><option value="2">★★ средняя</option><option value="3">★★★ трудная</option></select>
        <select id="ft" aria-label="Статус"><option value="">Все</option><option value="todo">Нерешённые</option><option value="done">Решённые</option></select>
        <input type="search" id="fq" placeholder="Поиск: куб, тетраэдр, ромб…" style="max-width:260px" aria-label="Поиск">
      </div>
      <div class="row small muted" id="cnt"></div>
      <div class="plist" id="plist"></div>`;
    const set = (id, k) => { const e = main.querySelector(id); e.value = F[k]; e.addEventListener('input', () => { F[k] = e.value; draw(); }); };
    set('#fg', 'goal'); set('#fs', 'src'); set('#fd', 'd'); set('#ft', 'status'); set('#fq', 'q');
    let io;
    function draw() {
      const list = PROBLEMS.filter(P => (!F.goal || P.g.includes(F.goal)) && (!F.src || P.src === F.src) && (!F.d || P.d === +F.d) &&
        (!F.status || (F.status === 'done') === !!st.solved[P.id]) && (!F.q || P.q.toLowerCase().includes(F.q.toLowerCase())));
      const solvedN = list.filter(P => st.solved[P.id]).length;
      main.querySelector('#cnt').innerHTML = `Найдено: <b>${list.length}</b> · решено ${solvedN}${F.goal ? ` · цель <b>${F.goal}</b>: ${esc(goalByCode(F.goal).text)}` : ''}`;
      const box = main.querySelector('#plist');
      box.innerHTML = list.length ? list.map((P, i) => card(P, i)).join('') : '<div class="empty card">Нет задач под эти фильтры.</div>';
      box.querySelectorAll('.prob').forEach((el, i) => wire(el, list[i]));
      if (io) io.disconnect();
      io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting || e.target.dataset.done) return; e.target.dataset.done = 1;
        const P = list[+e.target.dataset.fig]; App.iso(e.target, { hint: false }).set(P.fig);
      }), { rootMargin: '200px' });
      box.querySelectorAll('[data-fig]').forEach(f => io.observe(f));
    }
    draw();
  };
})();
