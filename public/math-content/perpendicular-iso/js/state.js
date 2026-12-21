/* Прогресс ученика: localStorage (с защитой — если хранилище недоступно, всё работает в памяти). */
(function () {
  const KEY = 'perp-iso-v1';
  const blank = () => ({ xp: 0, steps: {}, checks: {}, solved: {}, tried: {}, hints: {}, refl: {}, journal: [], last: null });
  let st = blank();
  SproutProgress.ready.then(() => {
    try { const raw = SproutProgress.getItem(KEY); if (raw) st = Object.assign(blank(), JSON.parse(raw)); } catch (e) { /* нет хранилища */ }
  });
  const save = () => { try { SproutProgress.setItem(KEY, JSON.stringify(st)); } catch (e) { } };

  const RANKS = [[0, 'Точка'], [80, 'Отрезок'], [200, 'Прямая'], [380, 'Плоскость'], [620, 'Двугранный угол'], [900, 'Параллелепипед'], [1300, 'Пространство'], [1800, 'Магистр ⊥']];
  function rank(xp = st.xp) {
    let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
    const cur = RANKS[i], nxt = RANKS[i + 1];
    return { name: cur[1], lvl: i + 1, from: cur[0], to: nxt ? nxt[0] : cur[0], next: nxt ? nxt[1] : null, pct: nxt ? (xp - cur[0]) / (nxt[0] - cur[0]) : 1 };
  }

  let toastT;
  function toast(msg) {
    const t = document.getElementById('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function addXP(n, why) {
    const before = rank().lvl; st.xp = Math.max(0, st.xp + n); save(); renderXP();
    const after = rank();
    if (after.lvl > before) toast(`Новый ранг: ${after.name}! (+${n} XP)`); else if (n) toast(`${n > 0 ? '+' : ''}${n} XP · ${why}`);
  }
  function renderXP() {
    const box = document.getElementById('xpbox'); if (!box) return;
    const r = rank();
    box.innerHTML = `<span>${Iso.esc(r.name)} · <b>${st.xp}</b> XP</span><span class="xpbar"><i style="width:${Math.round(r.pct * 100)}%"></i></span>`;
  }

  function stepsOf(lid) { const L = lessonById(lid); return L ? L.steps.map((_, i) => lid + ':' + i) : []; }
  function lessonPct(lid) { const s = stepsOf(lid); return s.length ? s.filter(k => st.steps[k]).length / s.length : 0; }
  function goalProgress(code) {
    const g = goalByCode(code);
    const steps = g.lessons.flatMap(stepsOf); const done = steps.filter(k => st.steps[k]).length;
    const probs = PROBLEMS.filter(p => p.g.includes(code)); const solved = probs.filter(p => st.solved[p.id]).length;
    const r = st.refl[code]; const refl = !!(r && r.text && r.text.trim().length > 40);
    const lp = steps.length ? done / steps.length : 0, pp = Math.min(1, solved / 3);
    const pct = 0.4 * lp + 0.35 * pp + 0.25 * (refl ? 1 : 0);
    return { done, steps: steps.length, solved, total: probs.length, refl, level: r ? r.level : null, pct, mastered: pct > 0.999 };
  }

  window.Store = {
    get: () => st, save, rank, addXP, toast, renderXP, lessonPct, goalProgress,
    reset() { st = blank(); save(); renderXP(); },
    exportJSON: () => JSON.stringify(st, null, 2),
    importJSON(txt) { const o = JSON.parse(txt); st = Object.assign(blank(), o); save(); renderXP(); }
  };
})();
