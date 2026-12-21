/* Все 13 целей обучения раздела 10.3С с прогрессом: уроки, задачи, рефлексия. */
window.Views = window.Views || {};
(function () {
  const esc = Iso.esc;
  Views.goals = function (main) {
    const ps = GOALS.map(g => Store.goalProgress(g.code));
    const tot = ps.reduce((s, p) => s + p.pct, 0) / GOALS.length, mastered = ps.filter(p => p.mastered).length;
    const R = 50, C = 2 * Math.PI * R;
    main.innerHTML = `
      <div class="kicker">${SECTION.code} · ${SECTION.quarter} · ${SECTION.hours} часов · ${SECTION.lessons} · ${SECTION.assess}</div>
      <div class="row" style="align-items:center;gap:20px;margin-top:6px">
        <div style="flex:1;min-width:260px"><h1>Цели обучения</h1><p class="muted" style="margin:8px 0 0;max-width:70ch">Цель засчитана, когда пройден её урок, решены 3 задачи и написана рефлексия по Фейнману. Источник: календарно-тематический план, математика 10 класс, 2026–2027.</p></div>
        <svg class="ring" viewBox="0 0 120 120" role="img" aria-label="Общий прогресс ${Math.round(tot * 100)}%"><circle cx="60" cy="60" r="${R}" class="s-mut ff-none" stroke-width="10" opacity=".25"/>
          <circle cx="60" cy="60" r="${R}" class="s-green ff-none" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * tot} ${C}" transform="rotate(-90 60 60)"/>
          <text x="60" y="58" text-anchor="middle" font-family="var(--mono)" font-size="22" font-weight="800" class="f-ink">${Math.round(tot * 100)}%</text>
          <text x="60" y="78" text-anchor="middle" font-size="11" class="f-mut">${mastered}/13 целей</text></svg>
      </div>
      <div class="ggrid">${GOALS.map((g, i) => {
      const p = ps[i];
      return `<div class="card goal ${p.mastered ? 'done' : ''}">
          <div class="code">${g.code}<small>${esc(g.short)}</small></div>
          <div><div style="font-weight:600">${esc(g.text[0].toUpperCase() + g.text.slice(1))}</div>
            <div class="row" style="margin-top:8px">${g.lessons.map(l => `<a class="chip v wrap" href="#lesson-${l}">Урок ${LESSONS.findIndex(x => x.id === l) + 1}: ${esc(lessonById(l).title)}</a>`).join('')}
              <button class="chip b" data-p="${g.code}" style="cursor:pointer">Задачи (${p.total})</button><button class="chip a" data-f="${g.code}" style="cursor:pointer">Рефлексия</button></div></div>
          <div class="ck"><div><span>Шаги уроков</span><b>${p.done}/${p.steps}</b></div><div><span>Задачи (нужно 3)</span><b>${p.solved}/${p.total}</b></div>
            <div><span>Рефлексия</span><b>${p.refl ? '✓ ' + esc(FEYNMAN_LEVELS[p.level ?? 0]) : '—'}</b></div><div class="bar"><i style="width:${Math.round(p.pct * 100)}%"></i></div></div></div>`;
    }).join('')}</div>
      <section class="card" style="padding:18px;margin-top:18px"><h2>Распределение по урокам (КТП)</h2>
        <table class="ktp stack"><thead><tr><th>Уроки</th><th>Тема</th><th>Часы</th><th>Цели</th></tr></thead><tbody>
        ${SECTION.topics.map(t => `<tr><td class="mono">${t.n}</td><td>${esc(t.t)}</td><td class="mono">${t.h}</td><td>${t.g.map(c => `<span class="chip g">${c}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></section>
      <section class="row" style="align-items:stretch;margin-top:16px">
        <div class="card" style="padding:18px;flex:1;min-width:280px"><h3>Ты узнаешь</h3><ul class="small">${SECTION.know.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="card" style="padding:18px;flex:1;min-width:280px"><h3>Ты научишься</h3><ul class="small">${SECTION.can.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </section>
      <section class="card" style="padding:18px;margin-top:16px"><h3>Прогресс</h3><p class="small muted" style="margin:4px 0 10px">Хранится только в этом браузере. Можно перенести на другое устройство через код.</p>
        <div class="row"><button class="btn sm" id="ex">Копировать код прогресса</button><button class="btn sm ghost" id="im">Вставить код</button><button class="btn sm ghost" id="rs">Сбросить прогресс</button></div>
        <div id="imbox" hidden style="margin-top:10px"><textarea id="imt" placeholder="Вставь код прогресса"></textarea><div class="row" style="margin-top:6px"><button class="btn sm" id="imgo">Загрузить</button><span class="small" id="imm"></span></div></div>
        <div id="rsbox" hidden class="row" style="margin-top:10px"><span class="small">Точно стереть весь прогресс?</span><button class="btn sm" id="rsy">Да, стереть</button><button class="btn sm ghost" id="rsn">Отмена</button></div></section>`;
    main.querySelectorAll('[data-p]').forEach(b => b.onclick = () => App.go('practice', { goal: b.dataset.p }));
    main.querySelectorAll('[data-f]').forEach(b => b.onclick = () => App.go('feynman', { goal: b.dataset.f }));
    main.querySelector('#ex').onclick = async () => { try { await navigator.clipboard.writeText(Store.exportJSON()); Store.toast('Код скопирован'); } catch (e) { Store.toast('Буфер обмена недоступен'); } };
    main.querySelector('#im').onclick = () => { main.querySelector('#imbox').hidden = false; };
    main.querySelector('#imgo').onclick = () => { try { Store.importJSON(main.querySelector('#imt').value); Views.goals(main); Store.toast('Прогресс загружен'); } catch (e) { main.querySelector('#imm').textContent = 'Код не распознан.'; } };
    main.querySelector('#rs').onclick = () => { main.querySelector('#rsbox').hidden = false; };
    main.querySelector('#rsn').onclick = () => { main.querySelector('#rsbox').hidden = true; };
    main.querySelector('#rsy').onclick = () => { Store.reset(); Views.goals(main); Store.toast('Прогресс сброшен'); };
  };
})();
