'use strict';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#map');
const ctx = canvas.getContext('2d');
const markers = $('#markers');
const panel = $('#panel');
const lesson = $('#lesson');
const directory = $('#directory');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const symbols = {wave:'∿', triangle:'△', orbit:'◉', vectors:'➚', steps:'≋', sets:'∩', dice:'◇'};
const worldWidth = 980;
const worldHeight = 610;
let viewport = {width:1, height:1, dpr:1};
let camera = {x:490, y:308, scale:1};
let target = {...camera};
let frame = 0;
let region;
let topic;
let preview;
let previewTopic;
let pointer;
let lessonTrigger;

function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function pointInPolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a,b] = polygon[i];
    const [c,d] = polygon[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}

function roughCoast(points, random) {
  const path = new Path2D();
  path.moveTo(...points[0]);
  points.forEach(([x,y], i) => {
    const [nextX,nextY] = points[(i + 1) % points.length];
    const length = Math.hypot(nextX - x, nextY - y);
    const steps = Math.ceil(length / 5);
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const offset = (random() - .5) * 5.8;
      path.lineTo(x + (nextX - x) * t - (nextY - y) / length * offset,
        y + (nextY - y) * t + (nextX - x) / length * offset);
    }
    path.lineTo(nextX,nextY);
  });
  path.closePath();
  return path;
}

function placeTopics(item) {
  const {left,right,top,bottom} = item.bounds;
  const count = item.topics.length;
  const candidates = [];
  for (let y = top + 24; y < bottom - 16; y += 8) {
    for (let x = left + 24; x < right - 16; x += 8) {
      if ([[0,0],[-16,0],[16,0],[0,-16],[0,17]].every(([dx,dy]) => pointInPolygon(x+dx,y+dy,item.coast))) {
        candidates.push([x,y]);
      }
    }
  }
  const points = [item.center];
  const spacing = ([x,y],[px,py]) => Math.hypot((x-px)*.75,y-py);
  while (points.length < count && candidates.length) {
    candidates.sort((a,b) => Math.min(...points.map(p => spacing(b,p))) - Math.min(...points.map(p => spacing(a,p))));
    points.push(candidates.shift());
  }
  return points.sort((a,b) => a[1] - b[1]);
}

function paintTerrain(item, index, layer) {
  const random = randomGenerator(247 + index * 857);
  const path = roughCoast(item.coast, random);
  item.path = path;
  const {left,right,top,bottom} = item.bounds;
  const [cx,cy] = item.center;
  layer.save();
  layer.shadowColor = '#000b';
  layer.shadowBlur = 16;
  layer.shadowOffsetY = 5;
  layer.fillStyle = '#212925';
  layer.fill(path);
  layer.restore();

  layer.save();
  layer.clip(path);
  const gradient = layer.createRadialGradient(cx - 25,cy - 30,10,cx,cy,190);
  gradient.addColorStop(0,item.color + '75');
  gradient.addColorStop(.7,item.color + '39');
  gradient.addColorStop(1,item.color + '18');
  layer.fillStyle = gradient;
  layer.fillRect(left,top,right-left,bottom-top);
  layer.strokeStyle = '#b6a77b35';
  layer.lineWidth = .6;
  for (let k = 0; k < 19; k++) {
    const x = left + random() * (right - left);
    const y = top + random() * (bottom - top);
    const tilt = random() * Math.PI;
    const shape = Array.from({length:18}, () => .83 + random() * .32);
    for (let r = 5; r < 76; r += 4.4) {
      layer.beginPath();
      for (let step = 0; step <= 54; step++) {
        const angle = step / 54 * Math.PI * 2;
        const segment = step / 3;
        const base = shape[Math.floor(segment)%18];
        const next = shape[(Math.floor(segment)+1)%18];
        const radius = r * (base + (next-base) * (segment%1));
        const dx = Math.cos(angle) * radius;
        const dy = Math.sin(angle) * radius * .5;
        const px = x + dx*Math.cos(tilt) - dy*Math.sin(tilt);
        const py = y + dx*Math.sin(tilt) + dy*Math.cos(tilt);
        if (step === 0) layer.moveTo(px,py);
        else layer.lineTo(px,py);
      }
      layer.stroke();
    }
  }
  for (let i = 0; i < 3200; i++) {
    const x = left + random() * (right-left);
    const y = top + random() * (bottom-top);
    layer.fillStyle = i % 2 ? '#e7d6a128' : '#080e0c48';
    layer.fillRect(x,y,random()*1.7+.3,.7);
  }
  layer.lineWidth = 5;
  layer.strokeStyle = '#171a1570';
  layer.stroke(path);
  layer.restore();
  layer.lineWidth = .85;
  layer.strokeStyle = item.color + '9b';
  layer.stroke(path);
}

const terrain = document.createElement('canvas');
terrain.width = worldWidth * 2;
terrain.height = worldHeight * 2;
const terrainCtx = terrain.getContext('2d');
terrainCtx.scale(2,2);
for (const [index,item] of regions.entries()) {
  const x = item.coast.map(([px]) => px);
  const y = item.coast.map(([,py]) => py);
  item.bounds = {left:Math.min(...x), right:Math.max(...x), top:Math.min(...y), bottom:Math.max(...y)};
  item.points = placeTopics(item);
  paintTerrain(item,index,terrainCtx);
}

function traceLinks(points, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1 / camera.scale;
  ctx.setLineDash([4 / camera.scale,6 / camera.scale]);
  ctx.beginPath();
  for (const [a,b] of points) {
    ctx.moveTo(...a);
    ctx.quadraticCurveTo((a[0]+b[0])/2 + 13,(a[1]+b[1])/2 - 12,...b);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

const sea = document.createElement('canvas');
sea.width = worldWidth;
sea.height = worldHeight;
const seaCtx = sea.getContext('2d');
const seaRandom = randomGenerator(325);
for (let i = 0; i < 9400; i++) {
  seaCtx.fillStyle = i % 2 ? '#bbb09717' : '#05090825';
  seaCtx.fillRect(seaRandom()*worldWidth,seaRandom()*worldHeight,1+seaRandom()*2,.65);
}

function draw() {
  const {width,height,dpr} = viewport;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const water = ctx.createRadialGradient(width*.49,height*.47,10,width*.5,height*.47,Math.max(width,height)*.7);
  water.addColorStop(0,'#2b3533');
  water.addColorStop(1,'#12191b');
  ctx.fillStyle = water;
  ctx.fillRect(0,0,width,height);
  ctx.drawImage(sea,0,0,width,height);
  ctx.save();
  ctx.translate(width/2,height/2);
  ctx.scale(camera.scale,camera.scale);
  ctx.translate(-camera.x,-camera.y);
  const minX = camera.x - width/2/camera.scale;
  const minY = camera.y - height/2/camera.scale;
  const maxX = minX + width/camera.scale;
  const maxY = minY + height/camera.scale;
  ctx.lineWidth = .7/camera.scale;
  ctx.strokeStyle = '#c0ac7440';
  ctx.beginPath();
  for (let x = Math.ceil(minX/50)*50; x < maxX; x += 50) {
    ctx.moveTo(x,minY);
    ctx.lineTo(x,maxY);
  }
  for (let y = Math.ceil(minY/50)*50; y < maxY; y += 50) {
    ctx.moveTo(minX,y);
    ctx.lineTo(maxX,y);
  }
  ctx.stroke();
  ctx.drawImage(terrain,0,0,worldWidth,worldHeight);
  if (region) {
    ctx.strokeStyle = region.color;
    ctx.lineWidth = 1.5/camera.scale;
    ctx.stroke(region.path);
    ctx.fillStyle = region.color + '18';
    ctx.fill(region.path);
    const connections = region.points.slice(1).map((p,i) => {
      const closest = region.points.slice(0,i+1).reduce((best,q) =>
        Math.hypot(q[0]-p[0],q[1]-p[1]) < Math.hypot(best[0]-p[0],best[1]-p[1]) ? q : best);
      return [p,closest];
    });
    traceLinks(connections,region.color+'ab');
  } else {
    traceLinks([[0,1],[0,3],[1,2],[1,4],[2,5],[2,6],[3,4],[4,5],[4,6],[5,6]].map(([a,b]) =>
      [regions[a].center,regions[b].center]),'#c1ae7672');
    if (preview) {
      ctx.strokeStyle = preview.color;
      ctx.lineWidth = 1.6 / camera.scale;
      ctx.stroke(preview.path);
      ctx.fillStyle = preview.color + '19';
      ctx.fill(preview.path);
    }
  }
  ctx.restore();
  for (const marker of markers.children) {
    const x = (+marker.dataset.x-camera.x)*camera.scale + width/2;
    const y = (+marker.dataset.y-camera.y)*camera.scale + height/2;
    marker.style.left = x+'px';
    marker.style.top = y+'px';
    marker.hidden = x < -55 || x > width+55 || y < -40 || y > height+40;
  }
}

function animate() {
  frame = 0;
  const factor = motion.matches ? 1 : .18;
  let moving = false;
  for (const key of ['x','y','scale']) {
    const delta = target[key] - camera[key];
    const threshold = key === 'scale' ? .0005 : .08;
    camera[key] = Math.abs(delta) <= threshold ? target[key] : camera[key] + delta*factor;
    moving ||= camera[key] !== target[key];
  }
  draw();
  if (moving) requestDraw();
}

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(animate);
}

function baseScale() {
  return Math.max(.01,Math.min((viewport.width-8)/worldWidth,(viewport.height-15)/worldHeight));
}

function fitCamera() {
  if (region) {
    const {left,right,top,bottom} = region.bounds;
    const scale = Math.max(baseScale(),Math.min((viewport.width-40)/(right-left),(viewport.height-65)/(bottom-top)));
    target = {x:(left+right)/2, y:(top+bottom)/2, scale};
  } else {
    target = {x:490, y:305, scale:baseScale()};
  }
  updateControls();
  requestDraw();
}

function zoom(amount) {
  const scale = Math.min(baseScale()*10,Math.max(baseScale(),target.scale*amount));
  target = {...target,scale};
  if (scale === baseScale() && !region) target = {x:490,y:305,scale};
  updateControls();
  requestDraw();
}

function updateControls() {
  $('#zoom-in').disabled = target.scale >= baseScale()*10;
  $('#zoom-out').disabled = target.scale <= baseScale();
}

new ResizeObserver(([entry]) => {
  const {width,height} = entry.contentRect;
  if (width < 60 || height < 70) return;
  viewport = {width,height,dpr:Math.min(devicePixelRatio,2)};
  canvas.width = Math.round(width*viewport.dpr);
  canvas.height = Math.round(height*viewport.dpr);
  fitCamera();
}).observe(canvas);

function navigate(item, selectedTopic) {
  location.hash = '#/' + (item ? item.id : '') + (selectedTopic ? '/' + selectedTopic[0] : '');
}

function route() {
  const [,id,topicId] = location.hash.slice(1).split('/');
  const nextRegion = regions.find(item => item.id === id);
  const nextTopic = nextRegion?.topics.find(item => item[0] === topicId);
  const changedRegion = nextRegion !== region;
  region = nextRegion;
  topic = nextTopic;
  preview = region;
  previewTopic = topic;
  showPanel();
  showBreadcrumbs();
  if (changedRegion || !markers.children.length) {
    showMarkers();
    fitCamera();
  } else {
    markSelection();
    requestDraw();
  }
  $('#chart-label').textContent = region ? region.name.toUpperCase() : 'ОБЩАЯ КАРТА';
  if (topic) openLesson();
  else if (lesson.open) lesson.close();
}

function showBreadcrumbs() {
  const crumbs = $('#breadcrumbs');
  const root = document.createElement('a');
  root.href = '#/';
  root.textContent = 'Общая карта';
  crumbs.replaceChildren(root);
  if (region) {
    const regionLink = document.createElement('a');
    regionLink.href = '#/' + region.id;
    regionLink.textContent = region.name;
    crumbs.append(' / ',regionLink);
  }
  if (topic) {
    const label = document.createElement('span');
    label.textContent = topic[1];
    crumbs.append(' / ',label);
  }
  crumbs.lastElementChild.setAttribute('aria-current','page');
}

function showMarkers() {
  markers.replaceChildren();
  const addMarker = (point,label,key,color,symbol,activate,inspect) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = region ? 'marker pin' : 'marker';
    [button.dataset.x,button.dataset.y] = point;
    button.dataset.key = key;
    button.style.setProperty('--accent',color);
    button.innerHTML = '<span class="marker-dot" aria-hidden="true"><b>'+symbol+'</b></span><span class="marker-label">'+label+'</span>';
    button.addEventListener('click',() => { lessonTrigger = button; activate(); });
    button.addEventListener('pointerenter',event => { if (event.pointerType !== 'touch') inspect(); });
    button.addEventListener('focus',inspect);
    markers.append(button);
  };
  if (region) {
    region.topics.forEach((item,index) => addMarker(region.points[index],item[1],item[0],region.color,'',
      () => navigate(region,item),() => inspect(region,item)));
  } else {
    regions.forEach(item => addMarker(item.center,item.name,item.id,item.color,symbols[item.icon],
      () => navigate(item),() => inspect(item)));
  }
  markSelection();
}

function markSelection() {
  const active = region ? previewTopic?.[0] : preview?.id;
  for (const button of markers.children) button.setAttribute('aria-pressed',button.dataset.key === active);
  for (const button of panel.querySelectorAll('[data-key]')) button.setAttribute('aria-pressed',button.dataset.key === active);
}

function inspect(item, selectedTopic) {
  if (preview === item && previewTopic === selectedTopic) return;
  preview = item;
  previewTopic = selectedTopic;
  showPanel();
  markSelection();
  requestDraw();
}

function drawEmblem(element,kind,color) {
  const pen = element.getContext('2d');
  pen.scale(2,2);
  pen.translate(42,42);
  pen.strokeStyle = color;
  pen.fillStyle = color;
  pen.lineWidth = 1.25;
  const curve = (points,close=false) => {
    pen.beginPath();
    pen.moveTo(...points[0]);
    for (const point of points.slice(1)) pen.lineTo(...point);
    if (close) pen.closePath();
    pen.stroke();
  };
  const circle = (x,y,r,fill=false) => {
    pen.beginPath();
    pen.arc(x,y,r,0,Math.PI*2);
    if (fill) pen.fill();
    else pen.stroke();
  };
  switch (kind) {
    case 'wave':
      curve([[-31,0],[31,0]]);
      curve(Array.from({length:61},(_,i) => [i-30,-23*Math.sin((i-30)/30*Math.PI)]));
      for (const x of [-15,0,15]) circle(x,-23*Math.sin(x/30*Math.PI),2.4,true);
      break;
    case 'triangle':
      curve([[-28,21],[25,21],[9,-28]],true);
      curve([[9,-28],[9,21],[1,21],[1,13],[9,13]]);
      circle(9,-28,2,true);
      break;
    case 'orbit':
      circle(0,0,27);
      curve([[-23,14],[22,14],[2,-27]],true);
      circle(0,0,2,true);
      break;
    case 'vectors':
      curve([[-24,23],[22,-24],[10,-21]]);
      curve([[22,-24],[19,-12]]);
      curve([[-24,23],[30,12],[20,7]]);
      curve([[30,12],[22,20]]);
      circle(-24,23,3,true);
      break;
    case 'steps':
      curve([[-30,23],[-16,23],[-16,10],[-2,10],[-2,-3],[12,-3],[12,-16],[27,-16]]);
      curve([[-25,13],[23,-26]]);
      for (const [x,y] of [[-25,13],[-9,0],[7,-13],[23,-26]]) circle(x,y,2.5,true);
      break;
    case 'sets':
      circle(-11,0,20);
      circle(11,0,20);
      circle(0,0,3,true);
      break;
    case 'dice':
      curve([[0,-31],[26,-15],[26,15],[0,31],[-26,15],[-26,-15],[0,-31],[0,0],[26,15]]);
      curve([[-26,15],[0,0],[26,-15]]);
      for (const [x,y] of [[-15,1],[15,1],[0,12],[0,22],[0,-19]]) circle(x,y,2,true);
      break;
    default:
      circle(0,0,27);
      curve([[0,-34],[7,-7],[34,0],[7,7],[0,34],[-7,7],[-34,0],[-7,-7]],true);
      curve([[0,-34],[0,34]]);
      curve([[-34,0],[34,0]]);
      circle(0,0,3,true);
  }
}

function showPanel() {
  const selectedRegion = preview;
  const selected = previewTopic;
  panel.style.setProperty('--accent',selectedRegion?.color ?? 'var(--gold)');
  const title = selected?.[1] ?? selectedRegion?.name ?? 'Карта математики';
  const subtitle = selected ? selectedRegion.name : selectedRegion ? 'Раздел' : 'Атлас для 9–10 классов';
  const detail = selected?.[2] ?? selectedRegion?.intro ?? 'Выберите раздел на карте. Приблизьте его, чтобы найти отдельные темы, формулы и примеры.';
  const entries = region ? region.topics : regions;
  panel.innerHTML = '<div class="emblem"><canvas width="168" height="168" aria-hidden="true"></canvas></div>'
    + '<p class="eyebrow">'+subtitle+'</p><h1>'+title+'</h1><p class="intro">'+detail+'</p>'
    + (selected ? '<div class="formula"></div><button class="primary" id="read-topic">Открыть теорию</button>'
      : selectedRegion && !region ? '<button class="primary" id="enter-region">Приблизить раздел</button>' : '')
    + '<div class="panel-list"'+(selected || selectedRegion && !region ? ' style="margin-top:16px"' : '')+'></div>';
  const motif = {unit:'orbit', radians:'orbit', lines:'vectors', segments:'triangle', polygon:'triangle', count:'steps', binomial:'steps', conditional:'sets', union:'sets'};
  drawEmblem(panel.querySelector('canvas'),motif[selected?.[0]] ?? selectedRegion?.icon,selectedRegion?.color ?? '#d9ba83');
  if (selected) {
    panel.querySelector('.formula').append(renderFormula(selected, true));
    $('#read-topic').onclick = () => {
      lessonTrigger = [...markers.children].find(marker => marker.dataset.key === selected[0]);
      navigate(region,selected);
    };
  }
  if ($('#enter-region')) $('#enter-region').onclick = () => navigate(selectedRegion);
  for (const entry of entries) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.key = region ? entry[0] : entry.id;
    const badge = document.createElement('span');
    badge.setAttribute('aria-hidden','true');
    badge.textContent = region ? '◇' : symbols[entry.icon];
    badge.style.setProperty('--item-color',entry.color ?? 'var(--accent)');
    button.append(badge,region ? entry[1] : entry.name);
    button.onclick = () => {
      lessonTrigger = region ? [...markers.children].find(marker => marker.dataset.key === entry[0]) : null;
      if (region && topic === entry) openLesson();
      else if (region) navigate(region,entry);
      else navigate(entry);
    };
    panel.querySelector('.panel-list').append(button);
  }
  markSelection();
}

function renderFormula(item, previewOnly = false) {
  const entries = topicMath[item[0]];
  const list = document.createDocumentFragment();
  for (const math of previewOnly ? entries.slice(0,1) : entries) {
    const line = document.createElement('div');
    line.className = 'formula-line';
    line.innerHTML = math;
    list.append(line);
  }
  return list;
}

function lessonSection(label, paragraphs, className = '') {
  const section = document.createElement('section');
  if (className) section.className = className;
  const h3 = document.createElement('h3');
  h3.textContent = label;
  section.append(h3);
  for (const fragment of paragraphs) {
    const p = document.createElement('p');
    p.innerHTML = fragment;
    section.append(p);
  }
  return section;
}

function openLesson() {
  if (!topic) return;
  const [id,title] = topic;
  const [theory,notation] = topicTheory[id];
  const content = $('#lesson-content');
  content.replaceChildren();
  const subtitle = document.createElement('p');
  subtitle.className = 'eyebrow';
  subtitle.textContent = region.name;
  const heading = document.createElement('div');
  heading.className = 'dialog-heading';
  const h2 = document.createElement('h2');
  h2.id = 'lesson-title';
  h2.textContent = title;
  const closeForm = document.createElement('form');
  closeForm.method = 'dialog';
  closeForm.innerHTML = '<button aria-label="Закрыть" autofocus>×</button>';
  heading.append(h2,closeForm);

  const body = document.createElement('div');
  body.className = 'lesson-body';
  const explanation = lessonSection('Как это работает',theory,'lesson-theory');
  explanation.append(lessonSection('Обозначения и условия',notation,'lesson-notation'));
  body.append(explanation,createDiagram(id));

  const formulas = document.createElement('section');
  const formulaTitle = document.createElement('h3');
  formulaTitle.textContent = 'Формулы';
  const formulaBox = document.createElement('div');
  formulaBox.className = 'formula formula-group';
  formulaBox.append(renderFormula(topic));
  formulas.append(formulaTitle,formulaBox);

  const [exampleText, exampleMath] = topicExamples[id];
  const example = lessonSection('Пример',exampleText);
  const calculation = document.createElement('div');
  calculation.className = 'formula formula-line';
  calculation.innerHTML = exampleMath;
  example.append(calculation);

  content.append(subtitle,heading,body,formulas,example);
  lesson.style.setProperty('--accent',region.color);
  lesson.scrollTop = 0;
  if (!lesson.open) lesson.showModal();
}

function renderDirectory() {
  const query = $('#search').value.toLowerCase().trim().replaceAll('ё','е');
  const list = $('#directory-list');
  list.replaceChildren();
  const matches = (text) => text.toLowerCase().replaceAll('ё','е').includes(query);
  for (const item of regions) {
    const topics = item.topics.filter(entry => matches(item.name) || matches(entry.slice(1,4).join(' ')));
    if (!topics.length) continue;
    const group = document.createElement('div');
    group.className = 'directory-region';
    const add = (text,selected) => {
      const button = document.createElement('button');
      button.textContent = text;
      if (selected) button.className = 'directory-topic';
      button.onclick = () => {
        directory.close();
        if (selected && selected === topic) openLesson();
        else navigate(item,selected);
      };
      group.append(button);
    };
    add(item.name);
    topics.forEach(entry => add(entry[1],entry));
    list.append(group);
  }
  if (!list.children.length) list.textContent = 'Темы по этому запросу не найдены.';
}

lesson.addEventListener('close',() => {
  if (topic && location.hash.endsWith('/'+topic[0])) {
    history.replaceState(null,'','#/'+region.id);
    topic = undefined;
    showBreadcrumbs();
  }
  if (lessonTrigger?.isConnected) lessonTrigger.focus();
  lessonTrigger = null;
});
$('#open-index').onclick = () => {
  $('#search').value = '';
  renderDirectory();
  directory.showModal();
};
$('#search').oninput = renderDirectory;
$('#zoom-in').onclick = () => zoom(1.25);
$('#zoom-out').onclick = () => zoom(.8);
$('#reset').onclick = () => {
  if (region) navigate();
  else {
    inspect(undefined);
    fitCamera();
  }
};
canvas.addEventListener('pointerdown',event => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = {id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  canvas.setPointerCapture(event.pointerId);
});
function regionAtPointer(event) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX-rect.left-viewport.width/2)/camera.scale+camera.x;
  const y = (event.clientY-rect.top-viewport.height/2)/camera.scale+camera.y;
  return regions.find(item => pointInPolygon(x,y,item.coast));
}

canvas.addEventListener('pointermove',event => {
  if (pointer?.id !== event.pointerId) {
    if (!region && event.pointerType === 'mouse') {
      const hit = regionAtPointer(event);
      if (hit) inspect(hit);
    }
    return;
  }
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  if (!pointer.moved && Math.hypot(dx,dy) < 5) return;
  pointer = {...pointer,x:event.clientX,y:event.clientY,moved:true};
  target.x = Math.max(0,Math.min(worldWidth,target.x - dx/camera.scale));
  target.y = Math.max(0,Math.min(worldHeight,target.y - dy/camera.scale));
  requestDraw();
});
canvas.addEventListener('pointerup',event => {
  if (pointer?.id !== event.pointerId) return;
  if (!pointer.moved && !region) {
    const hit = regionAtPointer(event);
    if (hit) navigate(hit);
  }
  pointer = null;
});
canvas.addEventListener('lostpointercapture',() => { pointer = null; });
window.addEventListener('hashchange',route);
route();
