/* Шпаргалки с мини-чертежами, поиском и печатью. */
window.Views = window.Views || {};
(function () {
  const esc = Iso.esc;
  let cat = '';
  Views.cheats = function (main) {
    main.innerHTML = `<div class="kicker">${CHEATS.length} карточек · каждую можно вращать</div>
      <div class="row"><h1 style="margin-top:6px">Шпаргалки</h1><span class="sp"></span>
        <input type="search" id="cq" placeholder="Поиск: ТТП, двугранный, cos…" style="max-width:260px" aria-label="Поиск">
        <button class="btn sm ghost" id="pr">⎙ Печать</button></div>
      <div class="ctabs" id="ct"><button data-c="">Все</button>${Object.entries(CHEAT_CATS).map(([k, v]) => `<button data-c="${k}">${v}</button>`).join('')}</div>
      <div class="cgrid" id="cg"></div>`;
    const q = main.querySelector('#cq');
    function draw() {
      main.querySelectorAll('#ct button').forEach(b => b.classList.toggle('on', b.dataset.c === cat));
      const s = q.value.toLowerCase();
      const list = CHEATS.filter(c => (!cat || c.cat === cat) && (!s || (c.t + c.b + c.f).toLowerCase().includes(s)));
      const g = main.querySelector('#cg');
      g.innerHTML = list.map((c, i) => `<article class="card cc"><div class="row"><span class="chip ${c.cat === 'err' ? 'a' : 'v'}">${CHEAT_CATS[c.cat]}</span><span class="sp"></span><span class="chip g" title="${esc(goalByCode(c.g).text)}">${c.g}</span></div>
        <h3>${esc(c.t)}</h3><div class="mini" data-i="${i}"></div><div class="f">${esc(c.f).replace(/\n/g, '<br>')}</div><p class="small" style="margin:0">${esc(c.b).replace(/\n/g, '<br>')}</p>
        <a class="small" href="#lesson-${goalByCode(c.g).lessons[0]}">→ к уроку</a></article>`).join('') || '<div class="empty card">Ничего не найдено.</div>';
      g.querySelectorAll('.mini').forEach(el => App.iso(el, { noctl: true, hint: false }).set(list[+el.dataset.i].m));
    }
    main.querySelector('#ct').onclick = e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.c; draw(); } };
    q.oninput = draw;
    main.querySelector('#pr').onclick = () => { try { window.print(); } catch (e) { Store.toast('Печать недоступна в этом окне'); } };
    draw();
  };
})();
