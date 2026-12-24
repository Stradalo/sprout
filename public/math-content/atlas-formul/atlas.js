'use strict';

// Interface of the atlas: a map of sections, cards of topics and a topic page.
// Routes: #/ — everything, #/trig — a section, #/trig/unit — a topic.

const $ = selector => document.querySelector(selector);
const SVG = 'http://www.w3.org/2000/svg';
const WORLD = {x:30, y:36, w:930, h:558};
const LEARNED_KEY = 'atlas-formul-learned-v1';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Line drawings on the islands, in a box from -30 to 30.
const motifs = {
  wave: 'M-30 0H30M-30 0C-20 -30 -10 -30 0 0S20 30 30 0',
  triangle: 'M-28 21H25L9 -28ZM9 -28V21M9 13H1V21',
  orbit: 'M27 0A27 27 0 1 1 -27 0A27 27 0 1 1 27 0M-23 14H22L2 -27Z',
  vectors: 'M-24 23L22 -24M10 -21L22 -24L19 -12M-24 23L30 12M20 7L30 12L22 20',
  steps: 'M-30 23H-16V10H-2V-3H12V-16H27',
  sets: 'M9 0A20 20 0 1 1 -31 0A20 20 0 1 1 9 0M31 0A20 20 0 1 1 -9 0A20 20 0 1 1 31 0',
  dice: 'M0 -30L26 -15V15L0 30L-26 15V-15ZM-26 -15L0 0L26 -15M0 0V30',
};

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
let view;
let animation = 0;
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

function shape(tag, attributes, parent) {
  const node = document.createElementNS(SVG,tag);
  for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
  parent.append(node);
  return node;
}

const send = message => { if (embedded) window.parent.postMessage(message,location.origin); };
const hrefOf = (section,item) => '#/' + section.id + (item ? '/' + item[0] : '');
const keyOf = (section,item) => section.id + '/' + item[0];
const learnedIn = section => section.topics.filter(item => learned.has(keyOf(section,item))).length;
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

// A closed curve through every point of the coast (Catmull–Rom as Béziers).
function coastPath(points) {
  const at = index => points[(index + points.length) % points.length];
  return points.reduce((path,[x,y],i) => {
    const [beforeX,beforeY] = at(i - 1);
    const [nextX,nextY] = at(i + 1);
    const [afterX,afterY] = at(i + 2);
    return path + `C${x + (nextX - beforeX) / 6} ${y + (nextY - beforeY) / 6} ${nextX - (afterX - x) / 6} ${nextY - (afterY - y) / 6} ${nextX} ${nextY}`;
  },'M' + points[0].join(' ')) + 'Z';
}

function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a,b] = polygon[i];
    const [c,d] = polygon[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}

// Spreads the topics over the island as far from each other as they can be.
function placeTopics(section) {
  const {x,y,w,h} = section.bounds;
  const candidates = [];
  for (let py = y + 20; py < y + h - 16; py += 8) {
    for (let px = x + 24; px < x + w - 16; px += 8) {
      if ([[0,0],[-14,0],[14,0],[0,-14],[0,17]].every(([dx,dy]) => insidePolygon(px + dx,py + dy,section.coast))) candidates.push([px,py]);
    }
  }
  const points = [section.center];
  const distance = point => Math.min(...points.map(([x,y]) => Math.hypot((point[0] - x) * .6,point[1] - y)));
  while (points.length < section.topics.length && candidates.length) {
    points.push(candidates.reduce((best,point) => distance(point) > distance(best) ? point : best));
  }
  return points.sort((a,b) => a[1] - b[1]);
}

function drawMap() {
  const chart = $('#chart');
  const defs = shape('defs',{},chart);
  const pattern = shape('pattern',{id:'grid',width:20,height:20,patternUnits:'userSpaceOnUse'},defs);
  shape('path',{d:'M20 0H0V20',class:'grid-line'},pattern);
  shape('rect',{x:-2000,y:-2000,width:5000,height:5000,fill:'url(#grid)'},chart);

  for (const section of regions) {
    const xs = section.coast.map(point => point[0]);
    const ys = section.coast.map(point => point[1]);
    section.bounds = {x:Math.min(...xs), y:Math.min(...ys), w:Math.max(...xs) - Math.min(...xs), h:Math.max(...ys) - Math.min(...ys)};
    section.points = placeTopics(section);
    section.path = coastPath(section.coast);
    section.group = shape('g',{class:'island','data-region':section.id},chart);
    for (const className of ['shelf far','shelf','land']) shape('path',{d:section.path,class:className},section.group);
    shape('path',{
      d:motifs[section.icon], class:'motif',
      transform:`translate(${section.center.join(' ')}) scale(${Math.min(section.bounds.w,section.bounds.h) / 74})`,
    },section.group);
    shape('polyline',{points:section.points.join(' '),class:'trail'},section.group);
    section.group.addEventListener('click',() => {
      if (section !== region) location.hash = hrefOf(section);
    });
  }
}

// The part of the map to show, widened to the proportions of the frame.
function fit({x,y,w,h}) {
  const frame = $('#map');
  const ratio = (frame.clientWidth || 1) / (frame.clientHeight || 1);
  const width = Math.max(w,h * ratio);
  const height = Math.max(h,w / ratio);
  return {x:x + (w - width) / 2, y:y + (h - height) / 2, w:width, h:height};
}

function applyView(next) {
  view = next;
  $('#chart').setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));
  for (const marker of $('#markers').children) {
    marker.style.left = (marker.dataset.x - view.x) / view.w * 100 + '%';
    marker.style.top = (marker.dataset.y - view.y) / view.h * 100 + '%';
  }
}

function moveTo(next) {
  cancelAnimationFrame(animation);
  if (!view || reducedMotion.matches) return applyView(next);
  const from = view;
  const started = performance.now();
  const step = now => {
    const time = Math.min(1,Math.max(0,(now - started) / 480));
    const eased = 1 - (1 - time) ** 3;
    applyView(Object.fromEntries(['x','y','w','h'].map(key => [key,from[key] + (next[key] - from[key]) * eased])));
    if (time < 1) animation = requestAnimationFrame(step);
  };
  animation = requestAnimationFrame(step);
}

function targetView() {
  if (!region || query()) return fit(WORLD);
  const {x,y,w,h} = region.bounds;
  return fit({x:x - 24, y:y - 30, w:w + 48, h:h + 56});
}

function showMarkers(found) {
  const markers = $('#markers');
  const zoomed = region && !query();
  markers.replaceChildren();
  $('#map').classList.toggle('zoomed',Boolean(zoomed));
  $('#map-back').hidden = !zoomed;

  const add = (section,[x,y],marker) => {
    [marker.dataset.x,marker.dataset.y] = [x,y];
    marker.dataset.region = section.id;
    markers.append(marker);
  };

  for (const section of regions) {
    const hits = found.get(section)?.length ?? 0;
    section.group.classList.toggle('active',section === region && Boolean(zoomed));
    section.group.classList.toggle('dimmed',zoomed ? section !== region : !hits);
    if (zoomed) continue;
    const marker = link(hrefOf(section),hits ? 'marker' : 'marker dimmed');
    marker.append(element('strong','',section.name),element('small','',query()
      ? hits + ' ' + plural(hits,'тема','темы','тем')
      : learnedIn(section) + ' из ' + section.topics.length));
    add(section,section.center,marker);
  }

  if (zoomed) region.topics.forEach((item,index) => {
    const pin = link(hrefOf(region,item),'pin');
    if (learned.has(keyOf(region,item))) pin.classList.add('learned');
    pin.append(element('b','',index + 1),element('span','',item[1]));
    add(region,region.points[index],pin);
  });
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

function showBrowse() {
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
  showMarkers(found);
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
    showBrowse();
    if (wasTopic) applyView(targetView());
    else moveTo(targetView());
  }

  send({type:'sprout-math:route',hash:topic ? hrefOf(region,topic) : region ? hrefOf(region) : '#/'});
  const hiddenTop = Number.parseFloat(document.documentElement.style.getPropertyValue('--sprout-visible-top'));
  if (routed && (topic || wasTopic)) {
    if (!embedded) scrollTo(0,0);
    else if (hiddenTop > 0) window.SproutMathScroll();
  }
  routed = true;
}

$('#search').addEventListener('input',() => {
  showBrowse();
  moveTo(targetView());
});
addEventListener('hashchange',route);
new ResizeObserver(() => {
  if ($('#browse').hidden) return;
  cancelAnimationFrame(animation);
  applyView(targetView());
  fitFormulas();
}).observe($('#map'));

drawMap();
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
  else {
    showBrowse();
    applyView(targetView());
  }
});
