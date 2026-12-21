/* Рефлексия по методу Фейнмана: объясни → найди пробелы → упрости → оцени себя. Отдельно по каждой из 13 целей. */
window.Views = window.Views || {};
(function () {
  const esc = Iso.esc;
  let cur = GOALS[0].code;
  function stats(t) {
    const words = (t.match(/[A-Za-zА-Яа-яЁё0-9√⊥°]+/g) || []);
    const sent = t.split(/[.!?…]+/).filter(s => s.trim().length > 2).length || (t.trim() ? 1 : 0);
    const long = words.filter(w => w.length >= 13).length;
    const avg = sent ? words.length / sent : 0;
    const simple = words.length >= 25 && avg <= 16 && long <= Math.max(3, words.length * 0.08);
    return { n: words.length, avg, long, simple };
  }
  function md() {
    const st = Store.get();
    let s = `# Рефлексия по методу Фейнмана\n## ${SECTION.code} ${SECTION.title}\n\n`;
    GOALS.forEach(g => {
      const r = st.refl[g.code]; if (!r || !r.text) return;
      s += `### ${g.code} — ${g.text}\n**Понятие:** ${FEYNMAN[g.code].concept}\n**Уровень:** ${r.level != null ? FEYNMAN_LEVELS[r.level] : '—'}\n\n**Объяснение простыми словами:**\n${r.text}\n\n`;
      if (r.gaps) s += `**Что осталось непонятным:**\n${r.gaps}\n\n`;
      if (r.analogy) s += `**Аналогия:**\n${r.analogy}\n\n`;
      if (r.own) s += `**Мой пример / задача:**\n${r.own}\n\n`;
    });
    return s;
  }

  Views.feynman = function (main, _, pend) {
    if (pend.goal) cur = pend.goal;
    const st = Store.get();
    main.innerHTML = `<div class="kicker">Отдельная рефлексия · 13 целей · сохраняется в браузере</div>
      <h1 style="margin-top:6px">Рефлексия по Фейнману</h1>
      <p class="muted" style="max-width:76ch;margin:6px 0 0">Ричард Фейнман проверял понимание так: если не можешь объяснить идею простыми словами, ты её ещё не понял. Четыре шага: <b>выбери понятие → объясни ребёнку → найди пробелы → упрости и придумай аналогию</b>.</p>
      <div class="fy"><div id="fl"></div><div id="fr"></div></div>`;
    const fl = main.querySelector('#fl'), fr = main.querySelector('#fr');

    function renderLeft() {
      const F = FEYNMAN[cur], g = goalByCode(cur), r = st.refl[cur] || {};
      let kidI = 0;
      fl.innerHTML = `
        <div class="card fstep"><h3><span class="n">1</span>Выбери понятие</h3>
          <select id="fg" aria-label="Цель">${GOALS.map(x => `<option value="${x.code}" ${x.code === cur ? 'selected' : ''}>${x.code} — ${esc(FEYNMAN[x.code].concept)}</option>`).join('')}</select>
          <p class="small muted" style="margin:8px 0 0">Цель: ${esc(g.text)}. <a href="#lesson-${g.lessons[0]}">Повторить урок →</a></p></div>
        <div class="card fstep"><h3><span class="n">2</span>Объясни шестикласснику</h3>
          <p class="small muted" style="margin:0 0 8px">Без формул и умных слов — так, будто объясняешь младшему брату. Можно опираться на предметы вокруг.</p>
          <textarea id="ft" placeholder="«${esc(F.concept)}» — это когда…">${esc(r.text || '')}</textarea>
          <div class="meter" id="fm"></div>
          <div class="kid"><div class="ava">6</div><div><b class="small">Вопрос от шестиклассника:</b><p style="margin:4px 0 6px" id="kq">${esc(F.kid[0])}</p><button class="btn sm ghost" id="kn">Ещё вопрос</button></div></div></div>
        <div class="card fstep"><h3><span class="n">3</span>Найди пробелы</h3>
          <p class="small muted" style="margin:0">Хорошее объяснение касается этих идей. Подсвечиваются те, что уже есть в твоём тексте:</p>
          <div class="ideas" id="fi"></div>
          <label class="small" for="fgp" style="display:block;margin-top:10px">Что я пока не могу объяснить / где запутался:</label>
          <textarea id="fgp" style="min-height:70px">${esc(r.gaps || '')}</textarea></div>
        <div class="card fstep"><h3><span class="n">4</span>Упрости и придумай аналогию</h3>
          <label class="small" for="fa">Аналогия из жизни:</label>
          <textarea id="fa" style="min-height:70px" placeholder="Это как…">${esc(r.analogy || '')}</textarea>
          <button class="btn sm ghost" id="fah" style="margin-top:6px">Подсказать идею</button>
          <label class="small" for="fo" style="display:block;margin-top:10px">Мой пример или своя мини-задача:</label>
          <textarea id="fo" style="min-height:70px">${esc(r.own || '')}</textarea>
          <p class="small" style="margin:12px 0 6px"><b>Насколько я понимаю тему?</b></p>
          <div class="levels" id="lv">${FEYNMAN_LEVELS.map((l, i) => `<button data-l="${i}" class="${r.level === i ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
          <div class="row" style="margin-top:14px"><button class="btn pri" id="fs">Сохранить рефлексию</button><span class="small muted" id="fsm"></span></div></div>`;
      const ta = fl.querySelector('#ft');
      const upd = () => {
        const t = ta.value, s = stats(t);
        fl.querySelector('#fm').innerHTML = `<div><b>${s.n}</b><span>слов</span></div><div><b>${s.avg ? Iso.fmt(s.avg, 1) : '—'}</b><span>слов в предложении</span></div><div><b>${s.long}</b><span>длинных слов</span></div>`;
        const hits = F.ideas.map(([l, re]) => [l, re.test(t)]);
        fl.querySelector('#fi').innerHTML = hits.map(([l, h]) => `<div class="idea ${h ? 'on' : ''}"><i>${h ? '✓' : '○'}</i>${esc(l)}</div>`).join('') +
          `<p class="small ${s.simple ? '' : 'muted'}" style="margin:6px 0 0">${s.n < 25 ? 'Напиши хотя бы 25 слов.' : s.simple ? '✓ Текст звучит просто — отлично.' : 'Попробуй короче предложения и меньше длинных терминов.'} Покрыто идей: ${hits.filter(h => h[1]).length}/${hits.length}.</p>`;
      };
      ta.addEventListener('input', () => { upd(); draft(); });
      ['#fgp', '#fa', '#fo'].forEach(id => fl.querySelector(id).addEventListener('input', draft));
      upd();
      fl.querySelector('#fg').onchange = e => { cur = e.target.value; renderLeft(); renderRight(); };
      fl.querySelector('#kn').onclick = () => { kidI = (kidI + 1) % F.kid.length; fl.querySelector('#kq').textContent = F.kid[kidI]; };
      fl.querySelector('#fah').onclick = () => { const a = fl.querySelector('#fa'); if (!a.value.trim()) a.value = F.analogy; else Store.toast('Идея: ' + F.analogy); draft(); };
      fl.querySelectorAll('#lv button').forEach(b => b.onclick = () => { fl.querySelectorAll('#lv button').forEach(x => x.classList.remove('on')); b.classList.add('on'); draft(); });
      fl.querySelector('#fs').onclick = () => {
        const d = collect();
        if (d.text.trim().length < 40) { fl.querySelector('#fsm').textContent = 'Объяснение слишком короткое (нужно от 40 символов).'; return; }
        const first = !(st.refl[cur] && st.refl[cur].saved);
        st.refl[cur] = Object.assign(d, { saved: Date.now() });
        st.journal.push({ g: cur, ts: Date.now(), level: d.level, ideas: F.ideas.filter(([, re]) => re.test(d.text)).length });
        Store.save(); if (first) Store.addXP(30, 'рефлексия ' + cur); else Store.toast('Рефлексия обновлена');
        fl.querySelector('#fsm').textContent = 'Сохранено ✓'; renderRight();
      };
    }
    function collect() {
      const lv = fl.querySelector('#lv .on');
      return { text: fl.querySelector('#ft').value, gaps: fl.querySelector('#fgp').value, analogy: fl.querySelector('#fa').value, own: fl.querySelector('#fo').value, level: lv ? +lv.dataset.l : null, saved: (st.refl[cur] || {}).saved };
    }
    let dt; function draft() { clearTimeout(dt); dt = setTimeout(() => { st.refl[cur] = collect(); Store.save(); }, 400); }

    function renderRight() {
      const done = GOALS.filter(g => st.refl[g.code] && st.refl[g.code].saved).length;
      fr.innerHTML = `<div class="card fstep"><h3>Журнал рефлексии · ${done}/13</h3><div class="bar" style="margin:4px 0 12px"><i style="width:${done / 13 * 100}%"></i></div>
        <div class="journal">${GOALS.map(g => { const r = st.refl[g.code]; return `<div class="je row"><a href="#feynman" data-g="${g.code}" class="mono">${g.code}</a><span class="small" style="flex:1">${esc(FEYNMAN[g.code].concept)}</span>${r && r.saved ? `<span class="chip g">${esc(FEYNMAN_LEVELS[r.level ?? 0])}</span>` : '<span class="chip">нет</span>'}</div>`; }).join('')}</div>
        <div class="row" style="margin-top:12px"><button class="btn sm" id="cp">Копировать (Markdown)</button><button class="btn sm ghost" id="dl">Скачать .md</button></div><p class="small muted" id="cpm" style="margin:6px 0 0"></p></div>
        <div class="card fstep"><h3>Как пройти рефлексию</h3><ol class="small" style="margin:0;padding-left:20px"><li>Сначала пройди урок и реши 2–3 задачи по цели.</li><li>Закрой учебник и объясни своими словами.</li><li>Пустые кружки в шаге 3 — это пробелы: вернись к уроку именно за ними.</li><li>Перепиши объяснение проще и с аналогией.</li><li>Через пару дней повтори — сравни уровень в журнале.</li></ol></div>
        <div class="card fstep"><h3>История</h3>${st.journal.length ? st.journal.slice(-8).reverse().map(j => `<div class="je small"><b class="mono">${j.g}</b> · ${new Date(j.ts).toLocaleDateString('ru-RU')} · ${esc(FEYNMAN_LEVELS[j.level ?? 0])} · идей ${j.ideas}</div>`).join('') : '<p class="small muted">Сохранённые рефлексии появятся здесь.</p>'}</div>`;
      fr.querySelectorAll('[data-g]').forEach(a => a.onclick = e => { e.preventDefault(); cur = a.dataset.g; renderLeft(); renderRight(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      fr.querySelector('#cp').onclick = async () => { try { await navigator.clipboard.writeText(md()); fr.querySelector('#cpm').textContent = 'Скопировано ✓'; } catch (e) { fr.querySelector('#cpm').textContent = 'Буфер обмена недоступен — используй «Скачать».'; } };
      fr.querySelector('#dl').onclick = () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md()], { type: 'text/markdown' })); a.download = 'feynman-reflection.md'; a.click(); } catch (e) { fr.querySelector('#cpm').textContent = 'Скачивание недоступно в этом окне.'; } };
    }
    renderLeft(); renderRight();
  };
})();
