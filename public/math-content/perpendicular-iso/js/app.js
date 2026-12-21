SproutProgress.ready.then(() => {
/* Маршрутизация по hash (#map, #learn, #lesson-l4, #practice, #sandbox, #cheats, #feynman, #goals). */
(function () {
  const main = document.getElementById('view');
  let views3d = [];
  const App = {
    pending: {},
    iso(host, o) { const v = new Iso.IsoView(host, o); views3d.push(v); return v; },
    go(hash, pending) { if (pending) App.pending = pending; if (location.hash === '#' + hash) route(); else location.hash = hash; },
    goalChips(codes) { return codes.map(c => `<a class="chip g" href="#goals" title="${Iso.esc(goalByCode(c).text)}">${c}</a>`).join(' '); }
  };
  window.App = App;
  function route() {
    views3d.forEach(v => v.destroy()); views3d = [];
    const h = (location.hash || '#map').slice(1);
    let name = h, arg = null;
    if (h.startsWith('lesson-')) { name = 'lesson'; arg = h.slice(7); }
    if (!Views[name]) name = 'map';
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === (name === 'lesson' ? 'learn' : name)));
    main.innerHTML = '';
    try { Views[name](main, arg, App.pending || {}); } catch (e) { console.error(e); main.innerHTML = '<div class="empty">Что-то пошло не так. Обнови страницу.</div>'; }
    App.pending = {};
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  Store.renderXP();
  route();
})();

});
