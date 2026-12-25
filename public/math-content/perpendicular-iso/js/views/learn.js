/* Список уроков и экран урока: сцена + текст + живые показатели + степпер. */
window.Views = window.Views || {};
(function () {
  const esc = Iso.esc;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.checkNum = function (val, a, tol) {
    const x = Iso.parseNum(val); if (!isFinite(x)) return null;
    const t = tol ?? Math.max(Math.abs(a) * 0.011, 0.006);
    return Math.abs(x - a) <= t;
  };

  Views.learn = function (main) {
    main.innerHTML = `<div class="kicker">${SECTION.code} · ${LESSONS.length} уроков · ${LESSONS.reduce((s, l) => s + l.steps.length, 0)} интерактивных шагов</div>
      <h1 style="margin-top:6px">Уроки</h1>
      <p class="muted" style="max-width:70ch">Каждый урок — набор шагов: сцену можно вращать пальцем или мышью, ползунки меняют фигуру, показатели сверху пересчитываются вживую.</p>
      <div class="lgrid">${LESSONS.map((L, i) => {
      const pc = Store.lessonPct(L.id);
      return `<a class="card lcard" href="#lesson-${L.id}"><div class="row"><span class="num">Урок ${i + 1} · ${esc(L.tb)}</span><span class="sp"></span>${pc >= 1 ? '<span class="chip g">✓ пройден</span>' : pc > 0 ? `<span class="chip p">${Math.round(pc * 100)}%</span>` : ''}</div>
        <div class="mini" data-i="${i}"></div><h3>${esc(L.title)}</h3><p class="muted small" style="margin:0">${esc(L.sub)}</p>
        <div class="row">${L.goals.map(g => `<span class="chip g">${g}</span>`).join('')}<span class="chip">${L.steps.length} шагов</span></div></a>`;
    }).join('')}</div>`;
    main.querySelectorAll('.mini').forEach(el => {
      const L = LESSONS[+el.dataset.i], st = L.steps[0], p = {};
      (st.params || []).forEach(d => { p[d.id] = d.v; });
      App.iso(el, { noctl: true, rotate: false, hint: false }).set(S => st.scene(S, p));
    });
  };

  Views.lesson = function (main, id) {
    const L = lessonById(id) || LESSONS[0], li = LESSONS.indexOf(L), st = Store.get();
    st.last = L.id; Store.save();
    let k = 0; const firstUndone = L.steps.findIndex((_, i) => !st.steps[L.id + ':' + i]); if (firstUndone > 0) k = firstUndone;
    main.innerHTML = `
      <div class="crumb"><a href="#learn">Уроки</a> / ${SECTION.code} · Урок ${li + 1} из ${LESSONS.length} · учебник ${esc(L.tb)}</div>
      <div class="lhead"><div><h1>${esc(L.title)}</h1><p class="sub">${esc(L.sub)}</p></div><span class="sp"></span>
        <div class="row"><span class="chip">◷ ${L.min} мин</span><span class="chip b">${esc(L.level)}</span><span class="chip v">${L.steps.length} шагов</span></div></div>
      <div class="row" style="margin-top:8px"><span class="kicker">Цели:</span>${L.goals.map(c => `<span class="chip g wrap" title="${esc(goalByCode(c).text)}">${c} — ${esc(goalByCode(c).text)}</span>`).join('')}</div>
      <div class="row"><div class="pills" id="pills"></div><span class="sp"></span><div class="row" id="animbtns"></div></div>
      <div class="stage">
        <div class="card scene" id="scene"></div>
        <div class="card side" id="side"></div>
      </div>
      <div class="legend"><span style="--c:var(--acc)">перпендикуляр / главное</span><span style="--c:var(--blue)">наклонная</span><span style="--c:var(--green)">проекция</span><span style="--c:var(--violet)">прямая в плоскости</span><span style="--c:var(--ink2)">невидимое ребро</span></div>
      <div class="card stepper"><div class="lab"><span>В этом уроке</span><span id="stepn"></span></div><div class="steps" id="steps"></div>
        <div class="row" style="margin-top:8px"><button class="btn ghost sm" id="prev">← Назад</button><span class="sp"></span><button class="btn pri sm" id="next">Далее →</button></div></div>`;
    const view = App.iso(main.querySelector('#scene'), { views: true, aria: L.title });
    const pills = main.querySelector('#pills'), side = main.querySelector('#side');
    let p = {}, raf = 0, playing = false;
    view.onRender = ret => {
      pills.innerHTML = (ret || []).map(x => `<div class="pill ${x.s || ''}"><small>${esc(x.k)}</small><b>${esc(x.v)}</b></div>`).join('');
    };
    function markDone(i) {
      const key = L.id + ':' + i; if (st.steps[key]) return;
      st.steps[key] = true; Store.save(); Store.addXP(10, 'шаг урока');
      if (Store.lessonPct(L.id) >= 1) setTimeout(() => Store.toast('Остров «' + L.title + '» пройден!'), 900);
    }
    function stopAnim() { cancelAnimationFrame(raf); playing = false; renderAnimBtns(); }
    function play() {
      const S = L.steps[k]; if (!S.anim || !main.querySelector('#animbtns')) return; stopAnim(); playing = true; renderAnimBtns();
      const a = S.anim, d = (S.params || []).find(x => x.id === a.id), t0 = performance.now();
      const tick = t => {
        const u = Math.min(1, (t - t0) / a.ms), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
        let v = a.from + (a.to - a.from) * e; if (d && d.step >= 1) v = Math.round(v / d.step) * d.step;
        p[a.id] = v; const inp = side.querySelector(`input[data-id="${a.id}"]`); if (inp) { inp.value = v; updLabel(inp); }
        if (!view.host.isConnected) { playing = false; return; } view.render(); if (u < 1 && playing) raf = requestAnimationFrame(tick); else { playing = false; renderAnimBtns(); }
      };
      raf = requestAnimationFrame(tick);
    }
    function renderAnimBtns() {
      const b = main.querySelector('#animbtns'); if (!b) return; const S = L.steps[k];
      b.innerHTML = S.anim ? `<button class="btn sm ghost" id="replay">⟲ Повтор</button><button class="btn sm ghost" id="pause">${playing ? '❚❚ Пауза' : '▶ Пуск'}</button>` : '';
      if (S.anim) { b.querySelector('#replay').onclick = play; b.querySelector('#pause').onclick = () => (playing ? stopAnim() : play()); }
    }
    function updLabel(inp) {
      const d = L.steps[k].params.find(x => x.id === inp.dataset.id); const v = +inp.value;
      inp.closest('.param').querySelector('output').textContent = d.names ? d.names[v] : (Iso.fmt(v, 2) + (d.unit || ''));
    }
    function showStep(i) {
      stopAnim(); k = i; const S = L.steps[k];
      p = {}; (S.params || []).forEach(d => { p[d.id] = d.v; });
      side.innerHTML = `<div class="kicker">Шаг ${k + 1} из ${L.steps.length}</div><h2>${esc(S.h)}</h2><div class="txt">${S.text}</div>
        ${S.params ? `<div class="params">${S.params.map(d => `<div class="param"><label for="pr-${d.id}"><span>${esc(d.label)}</span><output></output></label>
          <input type="range" id="pr-${d.id}" data-id="${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.v}"></div>`).join('')}</div>` : ''}
        ${S.check ? `<div class="qcheck"><div class="kicker">✎ Проверь себя (+15 XP)</div><p style="margin:6px 0 0">${esc(S.check.q)}</p>
          ${S.check.options ? `<div class="opts">${S.check.options.map((o, j) => `<button class="btn sm ghost" data-o="${j}">${esc(o)}</button>`).join('')}</div>`
            : `<div class="ansrow"><input type="text" inputmode="decimal" id="qans" placeholder="ответ, напр. 2√5" aria-label="Ответ"><button class="btn sm" id="qgo">Проверить</button></div>`}
          <div class="fb" id="qfb"></div></div>` : ''}`;
      side.querySelectorAll('input[type=range]').forEach(inp => {
        updLabel(inp);
        inp.addEventListener('input', () => { stopAnim(); p[inp.dataset.id] = +inp.value; updLabel(inp); const d = S.params.find(x => x.id === inp.dataset.id); if (d.refit) view.fit(); view.render(); });
      });
      const ck = S.check, ckKey = L.id + ':' + k, fb = side.querySelector('#qfb');
      const ok = msg => { fb.className = 'fb ok'; fb.textContent = '✓ Верно! ' + (msg || ''); if (!st.checks[ckKey]) { st.checks[ckKey] = true; Store.save(); Store.addXP(15, 'проверка'); } markDone(k); renderSteps(); };
      const bad = msg => { fb.className = 'fb bad'; fb.textContent = msg; };
      if (ck && ck.options) side.querySelectorAll('[data-o]').forEach(b => b.onclick = () => (+b.dataset.o === ck.a ? ok(ck.why) : bad('Не совсем. ' + (ck.why ? 'Подумай: ' + ck.why.split('.')[0] + '.' : 'Попробуй ещё.'))));
      if (ck && !ck.options) {
        const go = () => { const r = checkNum(side.querySelector('#qans').value, ck.a, ck.tol); r === null ? bad('Не понимаю ответ: введи число, дробь или корень (2√5, 3/4, 1,5).') : r ? ok() : bad('Пока неверно — посмотри на показатели сцены.'); };
        side.querySelector('#qgo').onclick = go; side.querySelector('#qans').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      }
      if (st.checks[ckKey] && fb) { fb.className = 'fb ok'; fb.textContent = '✓ Уже решено'; }
      view.set(Sc => S.scene(Sc, p));
      renderSteps(); renderAnimBtns();
      main.querySelector('#prev').disabled = k === 0;
      main.querySelector('#next').textContent = k === L.steps.length - 1 ? (li < LESSONS.length - 1 ? 'Следующий остров →' : 'Завершить ✓') : 'Далее →';
      if (S.anim && !reduce) setTimeout(play, 350);
    }
    function renderSteps() {
      main.querySelector('#stepn').textContent = `Шаг ${k + 1} из ${L.steps.length}`;
      const box = main.querySelector('#steps');
      box.innerHTML = L.steps.map((S, i) => `<button class="${i === k ? 'on' : ''} ${st.steps[L.id + ':' + i] ? 'done' : ''}" data-i="${i}" aria-label="Шаг ${i + 1}: ${esc(S.t)}"><i>${st.steps[L.id + ':' + i] && i !== k ? '✓' : i + 1}</i>${esc(S.t)}</button>`).join('');
      box.querySelectorAll('button').forEach(b => b.onclick = () => { markDone(k); showStep(+b.dataset.i); });
      const on = box.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    main.querySelector('#prev').onclick = () => { if (k > 0) showStep(k - 1); };
    main.querySelector('#next').onclick = () => {
      markDone(k);
      if (k < L.steps.length - 1) showStep(k + 1);
      else if (li < LESSONS.length - 1) App.go('lesson-' + LESSONS[li + 1].id);
      else App.go('goals');
    };
    const keyh = e => { if (/input|textarea|select/i.test(document.activeElement.tagName)) return; if (e.key === 'ArrowRight') main.querySelector('#next').click(); if (e.key === 'ArrowLeft') main.querySelector('#prev').click(); };
    document.addEventListener('keydown', keyh);
    window.addEventListener('hashchange', () => { document.removeEventListener('keydown', keyh); stopAnim(); }, { once: true });
    showStep(k);
  };
})();
