(async () => {
  await SproutProgress.ready;
  const courses = [
    { id:'branch', name:'Главная ветвь', short:'Главная ветвь', file:'inverse.html', anchor:'inverse', goal:'Объяснять, зачем ограничивать синус и косинус перед обращением.', hint:'Выбери ветвь синуса и посмотри, сколько точек пересечения с горизонталью остаётся.', prompt:'Зачем выбирать главную ветвь, если синус уже задан на всей прямой?', options:['Чтобы каждому допустимому значению соответствовал ровно один угол','Чтобы синус перестал принимать отрицательные значения','Чтобы период стал равен π'], why:'Обратная функция должна возвращать единственный результат.' },
    { id:'arcs', name:'Обратные значения', short:'Обратные функции', file:'inverse.html', anchor:'triangle', goal:'Вычислять обратные тригонометрические значения с учётом области определения и главных значений.', hint:'Отрази выбранную ветвь относительно y = x. Сравни координаты на двух графиках.', prompt:'Каково значение arccos(cos(4π/3))?', options:['2π/3','4π/3','−2π/3'], why:'Косинус равен −1/2, а главные значения arccos лежат в [0; π].' },
    { id:'roots', name:'Корни на окружности', short:'Простые уравнения', file:'equations.html', anchor:'equations', goal:'Решать простейшие тригонометрические уравнения и записывать серии корней.', hint:'Передвинь уровень a и проследи, как меняются корни на окружности. Затем смени номер периода.', prompt:'С каким шагом повторяются решения tg x = 1?', options:['π','π/2','Только 2π'], why:'Через π обе координаты на окружности меняют знак. Их отношение сохраняется.' },
    { id:'methods', name:'Методы решения', short:'Методы решения', file:'equations.html', anchor:'equation-methods', goal:'Сводить уравнения к простейшим заменой, разложением или делением после проверки.', hint:'Разбери пример с множителями и по очереди проверь серии корней.', prompt:'Что нужно проверить перед делением на cos² x?', options:['Случай cos x = 0','Случай sin x = 0','Только x = π'], why:'Деление на ноль исключило бы возможные решения исходного уравнения.' },
    { id:'intervals', name:'Интервалы и границы', short:'Неравенства', file:'inequalities.html', anchor:'inequalities', goal:'Находить интервалы решений и правильно включать или исключать их границы.', hint:'Поменяй знак ≥ на > и сравни точки на концах интервала.', prompt:'Входит ли точка равенства в решение sin x > 1/2?', options:['Нет, знак строгий','Да, всегда','Да, если это первый период'], why:'Строгое неравенство исключает точки равенства.' },
    { id:'periods', name:'Периоды и разрывы', short:'Разрывы и периоды', file:'inequalities.html', anchor:'ineq-controls', goal:'Повторять интервалы с правильным периодом и исключать точки разрыва тангенса и котангенса.', hint:'Выбери tg и знак ≥. Посмотри, почему правая граница ветви остаётся пустой.', prompt:'Почему x = π/2 не входит в решение tg x ≥ 1?', options:['Тангенс не определён','Это точка равенства','Тангенс равен нулю'], why:'В этой точке cos x = 0, а tg x = sin x / cos x.' }
  ];
  const byId = id => document.getElementById(id);
  const one = (id) => courses.find(topic => topic.id === id);
  const goalByCode = code => trigGoals.find(goal => goal.code === code);
  const lessonGoals = {
    branch:['10.2.4.3'], arcs:['10.2.4.1','10.2.4.2'], roots:['10.2.4.4','10.5.1.4'],
    methods:['10.2.4.5','10.2.4.6'], intervals:['10.2.4.7'], periods:['10.5.1.4','10.2.4.7']
  };
  const key = 'trigonometry-progress-v1';
  let progress = { lessons:{}, tasks:{}, reflections:{}, missions:{} };
  try { progress = { ...progress, ...JSON.parse(SproutProgress.getItem(key) || '{}') }; } catch {}
  const points = records => Object.values(records).filter(Boolean).length;
  const solved = () => points(progress.tasks);
  const studied = () => points(progress.lessons);
  const xp = () => studied()*20 + solved()*15 + trigGoals.filter(goal=>reflectionFor(goal)?.saved).length*25 + points(progress.missions)*10;
  function save(group, id) {
    try {
      const stored = JSON.parse(SproutProgress.getItem(key) || '{}');
      progress = {...progress,...stored,[group]:{...stored[group],[id]:progress[group][id]}};
      SproutProgress.setItem(key, JSON.stringify(progress));
    } catch {}
    const score = byId('course-xp');
    if (score) score.textContent = xp() + ' XP';
  }
  const svgLogo = '<svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true"><circle class="logo-tile" cx="18" cy="18" r="15"/><path class="logo-axes" d="M4 18h28M18 4v28"/><path class="logo-wave" d="M18 18 27 7m-2 0h2v3M24 18a6 6 0 0 0-2-5"/></svg>';
  const sections = [
    ['map','θ','Карта','index.html'],['learn','sin','Уроки','index.html#learn'],['practice','=','Задачи','practice.html'],
    ['sandbox','cos','Песочница','sandbox.html'],['sheet','π','Шпаргалки','sheet.html'],['feynman','?','Фейнман','feynman.html'],
    ['goals','✓','Цели','goals.html']
  ];
  const icons = ['θ','arcsin','sin θ = a','sin 2θ','≤','2π'];
  const orderOptions = (options, correctIndex) => options.map((_, i) => {
    const original = (i - correctIndex + options.length) % options.length;
    return [options[original], original === 0];
  });
  const lessonLink = t => t.file + '?' + new URLSearchParams({lesson:t.id});
  const href = window.location.pathname.split('/').pop() || 'index.html';
  const selectedLesson = one(new URLSearchParams(location.search).get('lesson'));
  const currentLesson = selectedLesson?.file === href ? selectedLesson : courses.find(topic => topic.file === href);
  function mountHeader() {
    const header = document.querySelector('header');
    if (!header) return;
    const section = href === 'index.html' ? location.hash === '#learn' ? 'learn' : 'map'
      : currentLesson ? 'learn' : href.replace('.html','');
    header.className = 'course-top';
    header.innerHTML = '<a class="course-logo standalone-title" href="index.html">'+svgLogo+'<span><b>Тригонометрия</b><small>10.2А · 10 класс</small></span></a><nav class="course-tabs" aria-label="Разделы">'+
      sections.map(([id, icon, label, url]) => '<a '+(section===id?'aria-current="page" ':'')+'href="'+url+'" aria-label="'+label+'"><i aria-hidden="true">'+icon+'</i><span>'+label+'</span></a>').join('')+
      '</nav><a class="course-score" id="course-xp" href="goals.html">'+xp()+' XP</a>';
  }

  function drawMap() {
    const map = byId('course-map');
    if (!map) return;
    const compact = innerWidth < 520;
    const coords = compact ? [[94,48],[260,48],[260,164],[94,164],[94,280],[260,280]]
      : [[110,73],[289,73],[468,73],[468,217],[289,217],[110,217]];
    const paths = coords.slice(1).map(([x,y],i) => '<line x1="'+coords[i][0]+'" y1="'+(coords[i][1]+(x===coords[i][0]?84:0))+'" x2="'+x+'" y2="'+y+'" class="island-trail"/>').join('');
    map.innerHTML = '<svg viewBox="'+(compact?'0 0 354 366':'0 0 578 304')+'" aria-label="Острова тригонометрии" role="group">'+ paths + courses.map((t,i) => {
      const [x,y] = coords[i];
      return '<a class="course-island '+(progress.lessons[t.id]?'done':'')+'" href="'+lessonLink(t)+'" data-island="'+t.id+'" aria-label="'+t.name+'"><g transform="translate('+x+' '+y+')"><g class="island-float">'+
        '<path class="island-left" d="M-65 0 0 34v15L-65 15Z"/><path class="island-right" d="M65 0 0 34v15L65 15Z"/>'+
        '<path class="island-face tone-'+i+'" d="M0-34 65 0 0 34-65 0Z"/><text class="island-symbol" x="0" y="4" text-anchor="middle">'+icons[i]+'</text>'+
        '<text class="island-num" x="0" y="5" text-anchor="middle">'+(progress.lessons[t.id]?'✓':i+1)+'</text>'+
        '<text class="island-title" x="0" y="74" text-anchor="middle">'+t.short+'</text></g></g></a>';
    }).join('')+'</svg>';
    const next = courses.find(t=>!progress.lessons[t.id]) || courses[0];
    const start = byId('course-start');
    start.href = lessonLink(next);
    start.textContent = studied() ? (studied()===courses.length?'Повторить урок':'Продолжить') : 'Начать урок';
    byId('course-summary').textContent = studied() + ' из ' + courses.length + ' островов · ' + solved() + ' задач решено';
    const preview = byId('course-map-preview');
    const show = id => {
      const t = one(id);
      preview.replaceChildren();
      const heading = document.createElement('strong');
      heading.textContent = t.name;
      const text = document.createElement('p');
      text.textContent = t.goal;
      const codes = document.createElement('small');
      codes.className = 'muted';
      codes.textContent = lessonGoals[id].join(' · ');
      preview.append(heading, text, codes);
    };
    show(next.id);
    map.querySelectorAll('[data-island]').forEach(link => {
      link.addEventListener('pointerenter',()=>show(link.dataset.island));
      link.addEventListener('focus',()=>show(link.dataset.island));
    });
    byId('lesson-list').innerHTML = courses.map((t,i)=>'<article class="card lesson-card"><span class="course-chip">Урок '+(i+1)+(progress.lessons[t.id]?' · Пройден':'')+'</span><h3>'+t.name+'</h3><p>'+t.goal+'</p><a class="course-btn" href="'+lessonLink(t)+'">Открыть урок</a></article>').join('');
  }

  function checkQuestion(place, topic, index) {
    const form = document.createElement('form');
    form.innerHTML = '<fieldset><legend>'+topic.prompt+'</legend>'+orderOptions(topic.options,index%topic.options.length).map(([value,correct])=>
      '<label class="course-option"><input type="radio" name="answer" value="'+Number(correct)+'" required> '+value+'</label>').join('')+
      '</fieldset><button class="course-btn primary">Проверить ответ</button><p class="course-feedback" role="status"></p>';
    place.append(form);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const correct = new FormData(form).get('answer') === '1';
      const feedback = form.querySelector('[role=status]');
      feedback.textContent = (correct?'Верно. ':'Попробуй ещё. ') + topic.why;
      feedback.dataset.result = correct ? 'ok' : 'retry';
      if (correct) { progress.lessons[topic.id]=true; save('lessons',topic.id); }
    });
  }
  function mountLesson() {
    if (!currentLesson) return;
    const main = document.querySelector('main');
    const topic = currentLesson, index = courses.indexOf(topic);
    const steps = document.createElement('nav');
    steps.className = 'course-steps';
    steps.setAttribute('aria-label','Маршрут уроков');
    steps.innerHTML = courses.map((item,i)=>'<a class="course-chip" '+(item===topic?'aria-current="step" ':'')+'href="'+lessonLink(item)+'">'+(i+1)+' · '+item.short+'</a>').join('');
    const intro = document.createElement('div');
    intro.className = 'card lesson-overview';
    const codes = lessonGoals[topic.id];
    intro.innerHTML = '<span class="course-chip">Остров '+(index+1)+' / '+courses.length+'</span><h1>'+topic.name+'</h1><p>'+topic.goal+'</p>'+
      '<div class="course-actions">'+codes.map(code=>'<a class="course-chip" href="goals.html#goal-'+code+'">'+code+'</a>').join('')+'</div>';
    const guide = document.createElement('section');
    guide.className = 'card lesson-guide';
    guide.innerHTML = '<nav aria-label="На этой странице" class="course-actions"><a class="course-btn" href="#'+topic.anchor+'">К материалу урока</a>'+
      (topic.file==='inverse.html'?'<a class="course-btn" href="#unit-circle-explained">Единичная окружность</a><a class="course-btn" href="#triangle">Угол по сторонам</a>':'')+
      '<a class="course-btn" href="#lesson-standards">К эталонным задачам</a></nav>';
    main.prepend(steps,intro,guide);
    const check = document.createElement('section');
    check.className = 'card lesson-check';
    check.innerHTML = '<h2>Проверь себя</h2>';
    checkQuestion(check,topic,index);
    check.insertAdjacentHTML('beforeend','<div class="course-actions"><a class="course-btn" href="feynman.html?goal='+codes[0]+'">Объяснить по Фейнману</a>'+
      (courses[index+1]?'<a class="course-btn" href="'+lessonLink(courses[index+1])+'">Следующий остров</a>':'<a class="course-btn" href="goals.html">К целям</a>')+'</div>');
    const standards = document.createElement('section');
    standards.id = 'lesson-standards';
    standards.className = 'lesson-standards';
    standards.innerHTML = '<h2>Эталонные задачи</h2>' + standardsHTML(codes);
    main.append(standards,check);
  }

  const toGoal = value => goalByCode(value) || goalByCode(lessonGoals[value]?.[0]);
  const goalOptions = () => trigGoals.map(g=>'<option value="'+g.code+'">'+g.code+' — '+g.name+'</option>').join('');
  const stepsHTML = steps => '<ol class="solution-steps">'+steps.map(step=>'<li>'+step+'</li>').join('')+'</ol>';
  function standardsHTML(codes) {
    return workedTrig.filter(([code])=>codes.includes(code)).map(([code,name,question,steps,answer])=>
      '<article class="card worked-trig"><span class="course-chip">'+code+'</span><h3>'+name+'</h3><p>'+question+'</p>'+
      '<details><summary>Разобрать решение</summary>'+stepsHTML(steps)+'<p class="result"><strong>Ответ</strong> '+answer+'</p>'+
      '</details></article>').join('');
  }
  function mountPractice() {
    const list = byId('tasks');
    if (!list) return;
    const filters = document.createElement('div');
    filters.className = 'course-filters';
    filters.innerHTML = '<label>Цель <select id="task-topic"><option value="">Все цели КТП</option>'+
      goalOptions()+'</select></label>'+
      '<label>Источник <select id="task-source"><option value="">Все источники</option><option value="sh">Шаметов</option><option value="own">Дополнительные</option></select></label><p role="status"></p>';
    list.before(filters);
    const standards = byId('practice-standards');
    let standardsTopic;
    const allCodes = trigGoals.map(goal=>goal.code);
    const cards = trigPractice.map((task, i) => {
      const card = document.createElement('article');
      card.className = 'card';
      const title = document.createElement('span');
      title.className = 'course-chip';
      title.textContent = progress.tasks[task.id] ? '✓ Решено · '+task.goal : task.goal;
      card.append(title);
      const question = document.createElement('h3');
      question.textContent = task.question;
      card.append(question);
      if(task.source){
        const origin = document.createElement('p');
        origin.className = 'muted';
        origin.textContent = task.source;
        card.append(origin);
      }
      const form = document.createElement('form');
      form.innerHTML = '<label>Выбери ответ<select required><option value="">Выбери вариант</option>'+
        orderOptions(task.answers,i%3).map(([value,correct])=>'<option value="'+Number(correct)+'">'+value+'</option>').join('')+
        '</select></label><button class="course-btn">Проверить</button><p class="course-feedback" role="status"></p>';
      card.append(form);
      card.insertAdjacentHTML('beforeend','<details><summary>Решение по шагам</summary>'+stepsHTML(task.steps)+'<p><strong>Ответ</strong> '+task.answers[0]+'</p></details>');
      form.addEventListener('submit',event=>{
        event.preventDefault();
        const correct = form.querySelector('select').value==='1';
        form.querySelector('p').textContent = correct?'Верно.':'Пока неверно. Проверь период, область значений или границы. Можно раскрыть решение.';
        form.querySelector('p').dataset.result = correct?'ok':'retry';
        if(correct){progress.tasks[task.id]=true;title.textContent='✓ Решено · '+task.goal;save('tasks',task.id);}
      });
      list.append(card);
      return card;
    });
    const apply = () => {
      const topic = byId('task-topic').value, source = byId('task-source').value;
      if(topic!==standardsTopic){
        standards.innerHTML=standardsHTML(topic?[topic]:allCodes);
        standardsTopic=topic;
      }
      let count=0;
      cards.forEach((card,i)=>{
        const task = trigPractice[i];
        const origin = task.source ? 'sh' : 'own';
        card.hidden=!!((topic&&topic!==task.goal)||(source&&source!==origin));
        if(!card.hidden)count++;
      });
      filters.querySelector('p').textContent='Найдено задач: '+count;
    };
    const from = new URLSearchParams(location.search).get('goal');
    const filter = toGoal(from);
    if(filter) byId('task-topic').value=filter.code;
    filters.addEventListener('change',apply);
    apply();
  }

  function reflectionFor(goal) {
    const isPrimary = lessonGoals[goal.lesson][0] === goal.code;
    return progress.reflections[goal.code] || (isPrimary ? progress.reflections[goal.lesson] : null);
  }
  function mountFeynman() {
    const form = byId('feynman-form');
    if (!form) return;
    const select = byId('reflection-goal');
    select.innerHTML = goalOptions();
    const start = new URLSearchParams(location.search).get('goal');
    const goal = toGoal(start);
    if(goal) select.value=goal.code;
    const fields = ['explain','gap','example','level'];
    function load() {
      const t = goalByCode(select.value), record = reflectionFor(t) || {};
      fields.forEach(field=>{form.elements[field].value=record[field] || '';});
      byId('reflection-question').textContent=t.prompt;
      byId('reflection-status').textContent=record.saved?'Рефлексия сохранена.':'';
    }
    function collect(submit) {
      const id=select.value;
      const entry=Object.fromEntries(fields.map(field=>[field,form.elements[field].value]));
      const saved = submit || !!reflectionFor(goalByCode(id))?.saved;
      progress.reflections[id]={...entry,saved};
      save('reflections',id);
    }
    form.addEventListener('input',event=>{
      if(event.target!==select){
        collect(false);
        byId('reflection-status').textContent='Черновик сохранён.';
      }
    });
    select.addEventListener('change',load);
    form.addEventListener('submit',event=>{
      event.preventDefault();collect(true);byId('reflection-status').textContent='Рефлексия сохранена.';
    });
    load();
  }
  function mountGoals() {
    const target = byId('learning-goals');
    if (!target) return;
    target.innerHTML = trigGoals.map(goal=>{
      const lesson = !!progress.lessons[goal.lesson], reflection = !!reflectionFor(goal)?.saved;
      const tasks = trigPractice.filter(task=>task.goal===goal.code).map(task=>task.id);
      const solvedForGoal = tasks.filter(j=>progress.tasks[j]).length;
      const milestones=[lesson,reflection,solvedForGoal===tasks.length].filter(Boolean).length;
      return '<article class="card lesson-card" id="goal-'+goal.code+'"><span class="course-chip">'+goal.code+'</span><h2>'+goal.name+'</h2><p>'+goal.text+'</p>'+
        '<progress max="3" value="'+milestones+'" aria-label="Выполнено этапов: '+milestones+' из 3"></progress>'+
        '<p class="muted">'+(lesson?'Урок пройден':'Урок открыт')+' · задачи '+solvedForGoal+'/'+tasks.length+' · '+(reflection?'рефлексия сохранена':'рефлексия ожидает')+'</p>'+
        '<div class="course-actions"><a class="course-btn" href="'+lessonLink(one(goal.lesson))+'">Урок</a><a class="course-btn" href="practice.html?goal='+goal.code+'#practice">Задачи</a><a class="course-btn" href="feynman.html?goal='+goal.code+'">Рефлексия</a></div></article>';
    }).join('');
  }

  function mountMission() {
    const panel = byId('sandbox-panel');
    if (!panel) return;
    const mission = document.createElement('div');
    mission.className = 'card mission';
    mission.innerHTML = '<h2>Миссия · два корня за оборот</h2><p>Выставь уравнение sin x = 1/2. Проверь оба угла из [0; 2π) и отметь каждый подходящий.</p><button class="course-btn" id="check-mission">Отметить угол</button><p role="status"></p>';
    panel.before(mission);
    const found = new Set();
    const feedback = mission.querySelector('p[role=status]');
    const report = () => feedback.textContent = progress.missions.roots ? '✓ Миссия выполнена' : 'Подходящих углов отмечено: '+found.size+' из 2';
    byId('check-mission').addEventListener('click',()=>{
      if (progress.missions.roots) return;
      const x=readMath(byId('sandbox-angle').value);
      const a=readMath(byId('sandbox-value').value);
      if(byId('sandbox-mode').value!=='eq'||byId('eq-kind').value!=='sin'||Math.abs(a-.5)>1e-8||!Number.isFinite(a)){
        feedback.textContent='Сначала выставь уравнение sin x = 1/2.';return;
      }
      const mark = [Math.PI/6,5*Math.PI/6].findIndex(root=>Math.abs(x-root)<1e-4);
      if(mark<0){feedback.textContent='Этот угол не подходит. Сверь его с окружностью.';return;}
      found.add(mark);
      if(found.size===2){progress.missions.roots=true;save('missions','roots');}
      report();
    });
    report();
  }

  if(href==='index.html' && location.hash==='#inverse') location.replace('inverse.html#inverse');
  mountHeader();
  drawMap();
  mountLesson();
  mountPractice();
  mountFeynman();
  mountGoals();
  mountMission();
  addEventListener('hashchange',mountHeader);
  matchMedia('(max-width: 519px)').addEventListener('change',drawMap);
})();
