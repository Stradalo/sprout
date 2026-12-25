'use strict';

// Interface of the atlas: a map of sections, cards of topics and a topic page.
// Routes: #/ — everything, #/trig — a section, #/trig/unit — a topic.

const $ = selector => document.querySelector(selector);
const LEARNED_KEY = 'atlas-formul-learned-v1';

// Interactive lessons of Sprout that continue a section or a single topic.
const lessonTitles = {
  'functions-atlas':'Функции и их свойства', trigonometry:'Тригонометрия', 'race-limits':'Пределы и непрерывность',
  'vectors-3d':'Векторы в пространстве', kombinatorika:'Комбинаторика', probability:'Вероятность',
};
const related = {
  trig:['trigonometry'], graphs:['trigonometry','functions-atlas'], transforms:['functions-atlas','trigonometry'],
  vectors:['vectors-3d'], 'infinite-geometric':['race-limits'],
  count:['kombinatorika'], combinatorics:['kombinatorika'], binomial:['kombinatorika'],
  outcomes:['probability'], conditional:['probability'], union:['probability'],
};

const embedded = window.parent !== window;
const learned = new Set();
let region;
let topic;
let routed = false;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function link(href, className, text) {
  const node = element('a',className,text);
  node.href = href;
  return node;
}

const send = message => { if (embedded) window.parent.postMessage(message,location.origin); };
const hrefOf = (section,item) => '#/' + section.id + (item ? '/' + item[0] : '');
const keyOf = (section,item) => section.id + '/' + item[0];
const query = () => normalize($('#search').value);

function normalize(value) {
  return value.toLowerCase().replaceAll('ё','е').trim();
}

function plural(count, one, few, many) {
  const tens = count % 100;
  const units = count % 10;
  if (tens > 10 && tens < 20 || units === 0 || units > 4) return many;
  return units === 1 ? one : few;
}

/* Map */

const map = createAtlasMap($('#map'),regions,{hrefOf, select:section => location.hash = hrefOf(section)});

// Moving is for a new place. Marks and progress change where the reader is.
function showMap(found, move) {
  map.show({
    region:query() ? undefined : region,
    found:query() ? found : undefined,
    isLearned:(section,item) => learned.has(keyOf(section,item)),
  },{move});
  $('#map-back').hidden = !region || Boolean(query());
}

/* Cards */

function matchingTopics() {
  const words = query().split(/\s+/).filter(Boolean);
  const found = new Map();
  for (const section of regions) {
    if (!words.length && region && section !== region) continue;
    const topics = section.topics.filter(item => {
      const text = normalize([section.name,...item.slice(1,4)].join(' '));
      return words.every(word => text.includes(word));
    });
    if (topics.length) found.set(section,topics);
  }
  return found;
}

function topicCard(section, item) {
  const card = link(hrefOf(section,item),'topic-card');
  const done = learned.has(keyOf(section,item));
  const heading = element('h3','',item[1]);
  const number = element('span',done ? 'number learned' : 'number',done ? '✓' : section.topics.indexOf(item) + 1);
  if (done) number.setAttribute('aria-label','Изучено');
  const top = element('div','card-top');
  top.append(number,heading);
  const formula = element('div','card-formula');
  formula.innerHTML = topicMath[item[0]][0];
  card.append(top,formula,element('p','',item[2]));
  return card;
}

// Shrinks a long formula to its card. One that would become unreadable fades out.
function fitFormulas() {
  const boxes = [...document.querySelectorAll('.card-formula')];
  boxes.forEach(box => {
    box.style.fontSize = '';
    box.classList.remove('cut');
  });
  const scales = boxes.map(box => {
    const {paddingLeft,paddingRight} = getComputedStyle(box);
    const space = Number.parseFloat(paddingLeft) + Number.parseFloat(paddingRight);
    return (box.clientWidth - space) / (box.scrollWidth - space);
  });
  boxes.forEach((box,index) => {
    if (scales[index] >= 1) return;
    box.style.fontSize = Math.max(.68,scales[index] * .97) + 'em';
    box.classList.toggle('cut',scales[index] < .68);
  });
}

function showBrowse(move) {
  const found = matchingTopics();
  const count = [...found.values()].reduce((sum,topics) => sum + topics.length,0);

  const chips = $('#chips');
  chips.replaceChildren(link('#/','chip','Все'),...regions.map(section => {
    const chip = link(hrefOf(section),'chip',section.name);
    chip.dataset.region = section.id;
    return chip;
  }));
  if (!query()) chips.children[region ? regions.indexOf(region) + 1 : 0].setAttribute('aria-current','true');

  $('#found').textContent = !query() ? '' : count
    ? 'Найдено: ' + count + ' ' + plural(count,'тема','темы','тем')
    : 'По этому запросу тем нет. Попробуйте другое слово.';

  $('#sections').replaceChildren(...[...found].map(([section,topics]) => {
    const block = element('section','section');
    block.dataset.region = section.id;
    const heading = element('header','section-heading');
    heading.append(element('h2','',section.name),element('p','',section.intro));
    const cards = element('div','cards');
    cards.append(...topics.map(item => topicCard(section,item)));
    block.append(heading,cards);
    return block;
  }));

  fitFormulas();
  showMap(found,move);
}

/* Topic page */

function textSection(title, paragraphs) {
  const section = element('section');
  section.append(element('h3','',title));
  for (const html of paragraphs) {
    const paragraph = element('p');
    paragraph.innerHTML = html;
    section.append(paragraph);
  }
  return section;
}

function mathLine(html) {
  const line = element('div','formula-line');
  line.tabIndex = 0;
  line.innerHTML = html;
  return line;
}

function neighbour(section, item, label, className) {
  const node = link(hrefOf(section,item),'neighbour ' + className);
  node.dataset.region = section.id;
  node.append(element('small','',label),element('strong','',item[1]));
  return node;
}

function showTopic() {
  const [id,title,description] = topic;
  const [theory,notation] = topicTheory[id];
  const [exampleText,exampleMath] = topicExamples[id];
  const key = keyOf(region,topic);
  const page = $('#topic');
  page.dataset.region = region.id;

  const crumbs = element('nav','crumbs');
  crumbs.setAttribute('aria-label','Путь по атласу');
  crumbs.append(link('#/','','Атлас'),element('span','','/'),link(hrefOf(region),'',region.name));

  const heading = element('header','topic-heading');
  const words = element('div');
  words.append(element('h2','',title),element('p','',description));
  const mark = element('button','mark');
  mark.type = 'button';
  const showMark = () => {
    mark.textContent = learned.has(key) ? '✓ Изучено' : 'Отметить изученной';
    mark.setAttribute('aria-pressed',learned.has(key));
  };
  mark.onclick = () => {
    if (!learned.delete(key)) learned.add(key);
    window.SproutProgress.setItem(LEARNED_KEY,JSON.stringify([...learned]));
    showMark();
  };
  showMark();
  heading.append(words,mark);

  const formulas = element('section','formulas');
  formulas.append(element('h3','','Формулы'),...topicMath[id].map(mathLine));

  const example = textSection('Пример',exampleText);
  example.className = 'example';
  example.append(mathLine(exampleMath));

  const main = element('div','topic-text');
  main.append(formulas,textSection('Как это работает',theory),textSection('Обозначения и условия',notation));
  const side = element('div','topic-side');
  side.append(...[createDiagram(id),example].filter(Boolean));
  const columns = element('div','topic-columns');
  columns.append(main,side);

  const footer = element('footer');
  const lessons = related[id] ?? related[region.id];
  if (lessons) {
    const more = element('section','more');
    more.append(element('h3','','Разобрать на уроке'));
    for (const slug of lessons) {
      const lesson = link('/lessons/materials/' + slug,'lesson-link',lessonTitles[slug] + ' →');
      lesson.addEventListener('click',event => {
        if (!embedded || event.ctrlKey || event.metaKey || event.shiftKey) return;
        // The sandboxed frame may not navigate Sprout itself, so it asks.
        event.preventDefault();
        send({type:'sprout-math:open',slug});
      });
      more.append(lesson);
    }
    footer.append(more);
  }
  const all = regions.flatMap(section => section.topics.map(item => [section,item]));
  const position = all.findIndex(([,item]) => item === topic);
  const neighbours = element('nav','neighbours');
  neighbours.setAttribute('aria-label','Соседние темы');
  if (all[position - 1]) neighbours.append(neighbour(...all[position - 1],'← Предыдущая','previous'));
  if (all[position + 1]) neighbours.append(neighbour(...all[position + 1],'Следующая →','next'));
  footer.append(neighbours);

  page.replaceChildren(crumbs,heading,columns,footer);
}

/* Routing */

function route() {
  const [,regionId,topicId] = location.hash.split('/');
  const wasTopic = topic;
  region = regions.find(section => section.id === regionId);
  topic = region?.topics.find(item => item[0] === topicId);

  $('#browse').hidden = Boolean(topic);
  $('#topic').hidden = !topic;
  if (topic) showTopic();
  else {
    // Choosing a section replaces a search. Returning from a topic keeps it.
    if (routed && !wasTopic) $('#search').value = '';
    showBrowse(true);
  }

  send({type:'sprout-math:route',hash:topic ? hrefOf(region,topic) : region ? hrefOf(region) : '#/'});
  const hiddenTop = Number.parseFloat(document.documentElement.style.getPropertyValue('--sprout-visible-top'));
  if (routed && (topic || wasTopic)) {
    if (!embedded) scrollTo(0,0);
    else if (hiddenTop > 0) window.SproutMathScroll();
  }
  routed = true;
}

$('#search').addEventListener('input',() => showBrowse(true));
addEventListener('hashchange',route);
new ResizeObserver(() => {
  if (!$('#browse').hidden) fitFormulas();
}).observe($('#map'));

route();
window.SproutProgress.ready.then(() => {
  let saved;
  try {
    saved = JSON.parse(window.SproutProgress.getItem(LEARNED_KEY));
  } catch {
    // Unreadable progress is the same as none.
  }
  if (!Array.isArray(saved) || !saved.length) return;
  saved.forEach(key => learned.add(key));
  if (topic) showTopic();
  else showBrowse(false);
});
