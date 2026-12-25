/* Главная: изометрическая карта островов-уроков, ранг, значки целей. */
window.Views = window.Views || {};
(function () {
  const SHORT = ['⊥ прямые', 'Прямая ⊥ α', 'Наклонная', '3 перпендикуляра', 'Точка → прямая', 'Угол с плоскостью', 'Двугранный угол', '⊥ плоскости', 'Расстояния', 'Параллелепипед', 'Проекции', 'S проекции', 'ГМТ', 'Из жизни'];

  function mapSVG() {
    const narrow = innerWidth < 640, tw = 104, th = 60, cw = narrow ? 170 : 150, ch = narrow ? 128 : 118, cols = narrow ? 2 : 4, fs = narrow ? 17 : 12.5;
    const pos = LESSONS.map((_, k) => { const r = Math.floor(k / cols), c0 = k % cols, c = r % 2 ? cols - 1 - c0 : c0; return [c * cw + (r % 2 ? cw / 2 : 0), r * ch]; });
    const nextIdx = LESSONS.findIndex(l => Store.lessonPct(l.id) < 1);
    let s = '';
    for (let k = 1; k < pos.length; k++) s += `<line x1="${pos[k - 1][0]}" y1="${pos[k - 1][1] + (k % cols ? 0 : th / 2 + 20 + fs)}" x2="${pos[k][0]}" y2="${pos[k][1]}" class="s-mut" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round"/>`;
    const order = LESSONS.map((l, k) => k).sort((a, b) => pos[a][1] - pos[b][1]);
    order.forEach(k => {
      const L = LESSONS[k], [x, y] = pos[k], pc = Store.lessonPct(L.id), dz = pc >= 1 ? 26 : pc > 0 ? 18 : 12;
      const top = pc >= 1 ? 'ff-green' : pc > 0 ? 'ff-peach' : 'ff-paper';
      const yy = y - dz;
      const T = `${x},${yy - th / 2} ${x + tw / 2},${yy} ${x},${yy + th / 2} ${x - tw / 2},${yy}`;
      const Lf = `${x - tw / 2},${yy} ${x},${yy + th / 2} ${x},${y + th / 2} ${x - tw / 2},${y}`;
      const Rf = `${x + tw / 2},${yy} ${x},${yy + th / 2} ${x},${y + th / 2} ${x + tw / 2},${y}`;
      const cur = k === nextIdx;
      s += `<g class="tile" tabindex="0" role="link" data-id="${L.id}" aria-label="Урок ${k + 1}: ${Iso.esc(L.title)}"><g class="tt">
        <polygon points="${Lf}" class="ff-violet s-ink" stroke-width="1.2"/><polygon points="${Rf}" class="ff-blue s-ink" stroke-width="1.2"/>
        <polygon points="${T}" class="${top} ${cur ? 's-acc' : 's-ink'}" stroke-width="${cur ? 3 : 1.4}"/>
        <text x="${x}" y="${yy + 6}" text-anchor="middle" font-size="20" font-weight="800" class="f-ink">${k + 1}</text>
        ${pc >= 1 ? `<text x="${x + 26}" y="${yy - 6}" font-size="15" class="f-green">✓</text>` : ''}
        ${cur ? `<circle cx="${x}" cy="${yy - th / 2 - 12}" r="6" class="f-acc"><animate attributeName="r" values="5;8;5" dur="1.6s" repeatCount="indefinite"/></circle>` : ''}
        <text x="${x}" y="${y + th / 2 + 14 + fs / 2}" text-anchor="middle" font-size="${fs}" class="f-ink">${Iso.esc(SHORT[k])}</text></g></g>`;
    });
    const xs = pos.map(p => p[0]), ys = pos.map(p => p[1]);
    const vb = [Math.min(...xs) - 80, Math.min(...ys) - 80, Math.max(...xs) - Math.min(...xs) + 160, Math.max(...ys) - Math.min(...ys) + 140];
    return `<svg viewBox="${vb.join(' ')}" role="img" aria-label="Карта уроков">${s}</svg>`;
  }

  Views.map = function (main) {
    const st = Store.get(), r = Store.rank();
    const lessonsDone = LESSONS.filter(l => Store.lessonPct(l.id) >= 1).length;
    const solved = Object.keys(st.solved).length, refl = Object.values(st.refl).filter(x => x.text && x.text.length > 40).length;
    const next = LESSONS.find(l => Store.lessonPct(l.id) < 1) || LESSONS[0];
    main.innerHTML = `
      <section class="hero">
        <div class="intro">
          <div class="kicker standalone-title">${SECTION.code} · ${SECTION.quarter} · ${SECTION.hours} ч · ${SECTION.lessons}</div>
          <h1 class="standalone-title">Перпендикулярность прямых и плоскостей</h1>
          <p>Изометрический тренажёр-справочник: 14 островов с интерактивными 3D-сценами, ${PROBLEMS.length} задач из учебника и сборника, шпаргалки, песочница-конструктор и рефлексия по методу Фейнмана. Все 13 целей обучения — на карте ниже.</p>
          <div class="row" style="margin-top:14px">
            <a class="btn pri" href="#lesson-${next.id}">${lessonsDone ? 'Продолжить' : 'Начать'}: урок ${LESSONS.indexOf(next) + 1}</a>
            <a class="btn" href="#sandbox">Песочница</a>
          </div>
          <div class="stats">
            <div class="card stat"><b>${st.xp}</b><span>XP · ${Iso.esc(r.name)}</span></div>
            <div class="card stat"><b>${lessonsDone}/${LESSONS.length}</b><span>островов пройдено</span></div>
            <div class="card stat"><b>${solved}</b><span>задач решено</span></div>
            <div class="card stat"><b>${refl}/13</b><span>рефлексий</span></div>
          </div>
        </div>
        <div class="card mapwrap" id="mapw">${mapSVG()}</div>
      </section>
      <section style="margin-top:22px">
        <div class="row"><h2>Цели обучения</h2><span class="sp"></span><a class="btn sm ghost" href="#goals">Подробно →</a></div>
        <div class="badges">${GOALS.map(g => { const p = Store.goalProgress(g.code); return `<a class="badge ${p.mastered ? 'on' : ''}" href="#goals" title="${Iso.esc(g.text)}">
          <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true"><path d="M15 2 28 9.5v15L15 32 2 24.5v-15Z" class="${p.mastered ? 'ff-green s-green' : 'ff-paper s-mut'}" stroke-width="1.6"/>
          <path d="M15 32V${32 - 30 * p.pct}" class="s-acc" stroke-width="4" opacity="${p.pct ? 1 : 0}"/></svg>
          <span><b>${g.code}</b><br>${Iso.esc(g.short)}</span></a>`; }).join('')}</div>
      </section>`;
    main.querySelectorAll('.tile').forEach(t => {
      const go = () => App.go('lesson-' + t.dataset.id);
      t.addEventListener('click', go); t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  };
})();
