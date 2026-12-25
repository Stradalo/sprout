'use strict';

// The map of the atlas. Every section is an island and every topic is a summit
// on it: the relief is computed from the topics, so its contour lines close
// around them. The canvas holds the land, the links above it are real HTML.

const mapMotifs = {
  wave: 'M-30 0C-20 -30 -10 -30 0 0S20 30 30 0',
  triangle: 'M-28 21H25L9 -28Z',
  orbit: 'M27 0A27 27 0 1 1 -27 0A27 27 0 1 1 27 0M0 0L19 -19',
  vectors: 'M-24 23L22 -24M4 -24H22V-6',
  steps: 'M-30 23H-14V8H2V-7H18V-22H30',
  sets: 'M9 0A19 19 0 1 1 -29 0A19 19 0 1 1 9 0M29 0A19 19 0 1 1 -9 0A19 19 0 1 1 29 0',
  dice: 'M0 -30L26 -15V15L0 30L-26 15V-15ZM-26 -15L0 0L26 -15M0 0V30',
};

function createAtlasMap(frame, sections, {hrefOf, select}) {
  const SVG = 'http://www.w3.org/2000/svg';
  const WORLD = {x:30, y:36, w:930, h:558};
  const ROUTES = [[0,1],[0,3],[1,2],[1,4],[2,5],[2,6],[3,4],[4,5],[4,6],[5,6]];
  const GRID = 50;
  const LAND_STEP = 1.5;
  const SEA_STEP = 3;
  // How far from the water the land keeps rising.
  const SLOPE = 30;
  const LEVELS = 18;
  // From this zoom on the map names topics instead of sections.
  const NEAR = 1.55;
  const MAX_ZOOM = 6;

  const canvas = frame.querySelector('canvas');
  const context = canvas.getContext('2d');
  const markers = frame.querySelector('.markers');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const islands = new Map();
  const pointers = new Map();
  let size = {width:1, height:1, ratio:1};
  let camera;
  let flight;
  let requested = 0;
  let free = false;
  let hovered;
  let dragged = false;
  let state = {region:undefined, found:undefined, isLearned:() => false};

  /* Relief */

  const clamp = (value, low, high) => Math.min(high,Math.max(low,value));
  const smooth = value => {
    const t = clamp(value,0,1);
    return t * t * (3 - 2 * t);
  };

  // The same numbers on every visit, so the map never changes its shape.
  function randomGenerator(seed) {
    return () => {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function hash(x, y) {
    let value = Math.imul(x,374761393) + Math.imul(y,668265263);
    value = Math.imul(value ^ (value >>> 13),1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
  }

  function noise(x, y) {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const u = smooth(x - left);
    const v = smooth(y - top);
    const upper = hash(left,top) * (1 - u) + hash(left + 1,top) * u;
    const lower = hash(left,top + 1) * (1 - u) + hash(left + 1,top + 1) * u;
    return upper * (1 - v) + lower * v;
  }

  const roughness = (x, y) => (noise(x,y) * 8 + noise(x * 2.1,y * 2.1) * 4 + noise(x * 4.3,y * 4.3) * 2 + noise(x * 8.7,y * 8.7)) / 15;

  // Breaks every side of the coast in two, again and again.
  function erode(points, random) {
    let coast = points;
    for (let pass = 0; pass < 3; pass++) {
      coast = coast.flatMap(([x,y],i) => {
        const [nextX,nextY] = coast[(i + 1) % coast.length];
        const shift = (random() - .5) * .42;
        return [[x,y],[(x + nextX) / 2 - (nextY - y) * shift,(y + nextY) / 2 + (nextX - x) * shift]];
      });
    }
    return coast;
  }

  function outline(points) {
    const path = new Path2D();
    points.forEach(([x,y],i) => i ? path.lineTo(x,y) : path.moveTo(x,y));
    path.closePath();
    return path;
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

  function createField(x, y, w, h, step, value) {
    const columns = Math.ceil(w / step) + 1;
    const rows = Math.ceil(h / step) + 1;
    return {x, y, step, columns, rows, values:new Float32Array(columns * rows).fill(value)};
  }

  // Lowers every cell to its distance from the coast. Each side of the coast
  // visits only the cells within reach, which keeps the whole map quick.
  function measureCoast({x,y,step,columns,rows,values}, coast, reach) {
    for (let i = 0, j = coast.length - 1; i < coast.length; j = i++) {
      const [ax,ay] = coast[j];
      const [bx,by] = coast[i];
      const [dx,dy] = [bx - ax,by - ay];
      const length = dx * dx + dy * dy;
      const firstRow = Math.max(0,Math.ceil((Math.min(ay,by) - reach - y) / step));
      const lastRow = Math.min(rows - 1,Math.floor((Math.max(ay,by) + reach - y) / step));
      const firstColumn = Math.max(0,Math.ceil((Math.min(ax,bx) - reach - x) / step));
      const lastColumn = Math.min(columns - 1,Math.floor((Math.max(ax,bx) + reach - x) / step));
      for (let row = firstRow; row <= lastRow; row++) {
        for (let column = firstColumn; column <= lastColumn; column++) {
          const px = x + column * step - ax;
          const py = y + row * step - ay;
          const t = clamp((px * dx + py * dy) / length,0,1);
          const distance = Math.hypot(px - dx * t,py - dy * t);
          const cell = row * columns + column;
          if (distance < values[cell]) values[cell] = distance;
        }
      }
    }
  }

  // Calls back for every cell of the field that lies on the land.
  function eachInside({x,y,step,columns,rows}, coast, visit) {
    for (let row = 0; row < rows; row++) {
      const py = y + row * step;
      const crossings = [];
      for (let i = 0, j = coast.length - 1; i < coast.length; j = i++) {
        const [ax,ay] = coast[j];
        const [bx,by] = coast[i];
        if ((ay > py) !== (by > py)) crossings.push(ax + (bx - ax) * (py - ay) / (by - ay));
      }
      crossings.sort((a,b) => a - b);
      for (let i = 0; i < crossings.length; i += 2) {
        const last = Math.min(columns - 1,Math.floor((crossings[i + 1] - x) / step));
        for (let column = Math.max(0,Math.ceil((crossings[i] - x) / step)); column <= last; column++) visit(row * columns + column,x + column * step,py);
      }
    }
  }

  // Spreads the topics over the island as far from each other as they can be.
  function placeTopics({coast,center,topics}, {x,y,w,h}) {
    const candidates = [];
    for (let py = y + 20; py < y + h - 16; py += 8) {
      for (let px = x + 24; px < x + w - 16; px += 8) {
        if ([[0,0],[-14,0],[14,0],[0,-14],[0,17]].every(([dx,dy]) => insidePolygon(px + dx,py + dy,coast))) candidates.push([px,py]);
      }
    }
    const points = [center];
    const distance = point => Math.min(...points.map(([x,y]) => Math.hypot((point[0] - x) * .6,point[1] - y)));
    while (points.length < topics.length && candidates.length) {
      points.push(candidates.reduce((best,point) => distance(point) > distance(best) ? point : best));
    }
    return points.sort((a,b) => a[1] - b[1]);
  }

  function heightField({coast,points,bounds}, seed) {
    const margin = 2 * LAND_STEP;
    const area = [bounds.x - margin,bounds.y - margin,bounds.w + 2 * margin,bounds.h + 2 * margin,LAND_STEP];
    const shore = createField(...area,SLOPE);
    measureCoast(shore,coast,SLOPE);
    const field = createField(...area,0);
    const spread = Math.sqrt(bounds.w * bounds.h / points.length) * .3;
    const warpX = (x, y) => (noise(x / 26 + seed,y / 26) - .5) * 38;
    const warpY = (x, y) => (noise(x / 26,y / 26 + seed) - .5) * 38;
    // The warp is measured from the summit, so a topic stays on its top.
    const summits = points.map(([x,y],i) => ({x:x + warpX(x,y), y:y + warpY(x,y), height:.75 + hash(i,seed) * .25}));
    let highest = 0;
    eachInside(field,coast,(cell, x, y) => {
      const px = x + warpX(x,y);
      const py = y + warpY(x,y);
      let height = 0;
      let nearest = Infinity;
      for (const summit of summits) {
        const away = Math.hypot(px - summit.x,py - summit.y) / spread;
        nearest = Math.min(nearest,away);
        // A cone with a round top: its contour lines are evenly spaced.
        height = Math.max(height,summit.height * (1.12 - Math.sqrt(away * away * .3 + .0144)));
      }
      const rise = shore.values[cell] / SLOPE;
      // Rough ground fades towards a summit, or it would raise a higher one beside it.
      const rough = (roughness(x / 44 + seed,y / 44) - .5) * .34 * smooth(nearest);
      field.values[cell] = smooth(rise * 2) * .1 + Math.sqrt(Math.min(1,rise * 2)) * Math.max(0,height * .86 + .08 + rough);
      highest = Math.max(highest,field.values[cell]);
    });
    for (let i = 0; i < field.values.length; i++) field.values[i] /= highest;
    return field;
  }

  // Marching squares: the lines along which the field equals the level. A line
  // enters and leaves a cell through its sides, so the sides link its pieces.
  function contour({x,y,step,columns,rows,values}, level, path) {
    const sides = new Map();
    const connect = (from, to) => {
      for (const [side,other] of [[from,to],[to,from]]) {
        if (!sides.has(side.id)) sides.set(side.id,{...side, next:[]});
        sides.get(side.id).next.push(other.id);
      }
    };
    for (let row = 0; row < rows - 1; row++) {
      for (let column = 0; column < columns - 1; column++) {
        const index = row * columns + column;
        const a = values[index] - level;
        const b = values[index + 1] - level;
        const c = values[index + columns + 1] - level;
        const d = values[index + columns] - level;
        const above = (a > 0) + (b > 0) + (c > 0) + (d > 0);
        if (above === 0 || above === 4) continue;
        const left = x + column * step;
        const top = y + row * step;
        const crossings = [];
        if (a > 0 !== b > 0) crossings.push({id:index * 2, x:left + a / (a - b) * step, y:top});
        if (b > 0 !== c > 0) crossings.push({id:index * 2 + 3, x:left + step, y:top + b / (b - c) * step});
        if (c > 0 !== d > 0) crossings.push({id:(index + columns) * 2, x:left + d / (d - c) * step, y:top + step});
        if (d > 0 !== a > 0) crossings.push({id:index * 2 + 1, x:left, y:top + a / (a - d) * step});
        for (let i = 0; i < crossings.length; i += 2) connect(crossings[i],crossings[i + 1]);
      }
    }
    const trace = start => {
      path.moveTo(start.x,start.y);
      let side = start;
      while (side) {
        side.drawn = true;
        const next = side.next.map(id => sides.get(id)).find(other => !other.drawn);
        if (next) path.lineTo(next.x,next.y);
        else if (side.next.includes(start.id)) path.closePath();
        side = next;
      }
    };
    // Lines cut off by the edge of the field first, closed ones after them.
    for (const side of sides.values()) if (!side.drawn && side.next.length === 1) trace(side);
    for (const side of sides.values()) if (!side.drawn) trace(side);
  }

  function paintRelief({columns,rows,values}, color) {
    const image = document.createElement('canvas');
    image.width = columns;
    image.height = rows;
    const layer = image.getContext('2d');
    const pixels = layer.createImageData(columns,rows);
    const low = color.map((part,i) => part * .25 + [24,33,30][i] * .75);
    const high = color.map((part,i) => part * .56 + [150,132,92][i] * .2);
    const at = (column, row) => values[clamp(row,0,rows - 1) * columns + clamp(column,0,columns - 1)];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const slopeX = (at(column + 1,row) - at(column - 1,row)) * 11;
        const slopeY = (at(column,row + 1) - at(column,row - 1)) * 11;
        // Light from the north-west, as on printed maps.
        const light = (.62 * slopeX + .62 * slopeY + .78) / Math.sqrt(slopeX * slopeX + slopeY * slopeY + 1);
        const bright = clamp(.42 + light * .72,.35,1.5);
        const height = at(column,row);
        const offset = (row * columns + column) * 4;
        for (let i = 0; i < 3; i++) pixels.data[offset + i] = (low[i] + (high[i] - low[i]) * height) * bright;
        pixels.data[offset + 3] = 255;
      }
    }
    layer.putImageData(pixels,0,0);
    return image;
  }

  // A smooth way through the topics in their order.
  function trailThrough(points) {
    const path = new Path2D();
    path.moveTo(...points[0]);
    for (let i = 0; i < points.length - 1; i++) {
      const before = points[Math.max(0,i - 1)];
      const [from,to] = [points[i],points[i + 1]];
      const after = points[Math.min(points.length - 1,i + 2)];
      path.bezierCurveTo(from[0] + (to[0] - before[0]) / 6,from[1] + (to[1] - before[1]) / 6,
        to[0] - (after[0] - from[0]) / 6,to[1] - (after[1] - from[1]) / 6,...to);
    }
    return path;
  }

  function sectionColor(section) {
    const probe = document.createElement('span');
    probe.dataset.region = section.id;
    probe.style.color = 'var(--hue)';
    markers.append(probe);
    // Any CSS color comes out of a canvas as plain red, green and blue.
    const dot = document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    dot.fillStyle = getComputedStyle(probe).color;
    dot.fillRect(0,0,1,1);
    probe.remove();
    return [...dot.getImageData(0,0,1,1).data].slice(0,3);
  }

  function buildIsland(section, index) {
    const coast = erode(section.coast,randomGenerator(247 + index * 857));
    const xs = coast.map(point => point[0]);
    const ys = coast.map(point => point[1]);
    const bounds = {x:Math.min(...xs), y:Math.min(...ys), w:Math.max(...xs) - Math.min(...xs), h:Math.max(...ys) - Math.min(...ys)};
    const points = placeTopics(section,bounds);
    const field = heightField({coast,points,bounds},index * 17 + 3);
    const lines = new Path2D();
    const mainLines = new Path2D();
    for (let level = 1; level < LEVELS; level++) contour(field,level / LEVELS,level % 4 ? lines : mainLines);
    const color = sectionColor(section);
    islands.set(section,{
      section, coast, bounds, points, field, lines, mainLines, color,
      path:outline(coast), trail:trailThrough(points), relief:paintRelief(field,color), shade:0,
    });
  }

  // Lines of equal distance to land. Neighbouring islands share them.
  function buildSea() {
    const reach = 44;
    const field = createField(WORLD.x - reach,WORLD.y - reach,WORLD.w + 2 * reach,WORLD.h + 2 * reach,SEA_STEP,reach);
    for (const {coast} of islands.values()) {
      measureCoast(field,coast,reach);
      eachInside(field,coast,cell => { field.values[cell] = 0; });
    }
    return [6,13,22,33].map(depth => {
      const path = new Path2D();
      contour(field,depth,path);
      return path;
    });
  }

  function buildShadow() {
    const image = document.createElement('canvas');
    image.width = WORLD.x * 2 + WORLD.w;
    image.height = WORLD.y * 2 + WORLD.h;
    const layer = image.getContext('2d');
    layer.shadowColor = '#000c';
    layer.shadowBlur = 16;
    layer.shadowOffsetX = 3;
    layer.shadowOffsetY = 6;
    for (const {path} of islands.values()) layer.fill(path);
    return image;
  }

  /* Drawing */

  const baseScale = () => Math.min(size.width / WORLD.w,size.height / WORLD.h);
  const toScreen = ([x,y]) => [(x - camera.x) * camera.scale + size.width / 2,(y - camera.y) * camera.scale + size.height / 2];
  const toWorld = (x, y) => [(x - size.width / 2) / camera.scale + camera.x,(y - size.height / 2) / camera.scale + camera.y];
  const rgba = (color, alpha) => `rgba(${color.join(',')},${alpha})`;

  function drawGrid(left, top, right, bottom) {
    context.beginPath();
    for (let x = Math.ceil(left / GRID) * GRID; x < right; x += GRID) {
      context.moveTo(x,top);
      context.lineTo(x,bottom);
    }
    for (let y = Math.ceil(top / GRID) * GRID; y < bottom; y += GRID) {
      context.moveTo(left,y);
      context.lineTo(right,y);
    }
    context.lineWidth = 1 / camera.scale;
    context.strokeStyle = '#cbb67a24';
    context.stroke();
  }

  // The grid is a coordinate plane, numbered along the bottom and the left edge.
  function drawCoordinates(left, top, right, bottom) {
    if (size.width < 560) return;
    const label = value => String(value).replace('-','−');
    context.font = '11px ' + getComputedStyle(frame).fontFamily;
    context.fillStyle = '#d9c894a0';
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    for (let x = Math.ceil(left / GRID) * GRID; x < right; x += GRID) {
      const [px] = toScreen([x,0]);
      if (px > 30 && px < size.width - 150) context.fillText(label(x / GRID - 10),px,size.height - 8);
    }
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    for (let y = Math.ceil(top / GRID) * GRID; y < bottom; y += GRID) {
      const [,py] = toScreen([0,y]);
      if (py > 60 && py < size.height - 26) context.fillText(label(6 - y / GRID),8,py);
    }
  }

  function drawIsland(island) {
    const {section,path,relief,field,lines,mainLines,color,trail,points} = island;
    const pixel = 1 / camera.scale;
    const zoom = camera.scale / baseScale();
    const lit = section === hovered || section === state.region;

    context.save();
    context.clip(path);
    context.drawImage(relief,field.x - field.step / 2,field.y - field.step / 2,field.columns * field.step,field.rows * field.step);
    context.strokeStyle = '#f3e2b0';
    context.lineJoin = 'round';
    // On a small map the lines in between would merge into a blur.
    context.globalAlpha = .32 * smooth((camera.scale - .5) / .5);
    context.lineWidth = .8 * pixel;
    if (context.globalAlpha) context.stroke(lines);
    context.globalAlpha = .55;
    context.lineWidth = pixel;
    context.stroke(mainLines);
    context.globalAlpha = 1;
    // A dark rim makes the edge of the land read as a drop to the water.
    context.lineWidth = 9 * pixel;
    context.strokeStyle = '#0d151238';
    context.stroke(path);
    context.lineWidth = 4 * pixel;
    context.stroke(path);
    if (section === hovered && section !== state.region) {
      context.fillStyle = rgba(color,.16);
      context.fill(path);
    }
    context.restore();

    context.lineWidth = (lit ? 2 : 1.1) * pixel;
    context.strokeStyle = lit ? '#f2d289' : rgba(color,.75);
    context.stroke(path);

    if (section === state.region) {
      context.setLineDash([5 * pixel,6 * pixel]);
      context.lineWidth = 1.5 * pixel;
      context.strokeStyle = '#fff0c4b8';
      context.stroke(trail);
      context.setLineDash([]);
    }
    if (zoom < NEAR) section.topics.forEach((item,i) => drawSummit(points[i],item,island));

    if (island.shade > 0) {
      context.fillStyle = `rgba(18,27,26,${island.shade * .72})`;
      context.fill(path);
      context.lineWidth = 1.5 * pixel;
      context.strokeStyle = `rgba(18,27,26,${island.shade * .5})`;
      context.stroke(path);
    }
  }

  // The survey mark of a topic: filled once the topic is learned.
  function drawSummit([x,y], item, {section,points}) {
    // The mark of the section already stands on this summit.
    if (points.some(point => point === section.center && point[0] === x && point[1] === y)) return;
    const radius = (size.width < 560 ? 2.6 : 3.8) / camera.scale;
    context.beginPath();
    context.moveTo(x,y - radius * 1.15);
    context.lineTo(x + radius,y + radius * .75);
    context.lineTo(x - radius,y + radius * .75);
    context.closePath();
    const learned = state.isLearned(section,item);
    context.fillStyle = learned ? '#ffdf94' : '#141d1ad0';
    context.fill();
    context.lineWidth = 1 / camera.scale;
    context.strokeStyle = learned ? '#141d1a' : '#f0dfb0c0';
    context.stroke();
  }

  function placeMarkers() {
    const near = camera.scale / baseScale() >= NEAR;
    frame.classList.toggle('near',near);
    for (const marker of markers.children) {
      const [x,y] = toScreen(marker.point);
      marker.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      // A link outside the frame must not be reachable with the keyboard.
      marker.classList.toggle('outside',x < -10 || y < -10 || x > size.width + 10 || y > size.height + 10);
    }
  }

  function draw() {
    const {width,height,ratio} = size;
    context.setTransform(ratio,0,0,ratio,0,0);
    const water = context.createRadialGradient(width / 2,height * .45,0,width / 2,height * .45,Math.max(width,height) * .7);
    water.addColorStop(0,'#2a3936');
    water.addColorStop(1,'#111a1b');
    context.fillStyle = water;
    context.fillRect(0,0,width,height);

    const [left,top] = toWorld(0,0);
    const [right,bottom] = toWorld(width,height);
    context.translate(width / 2,height / 2);
    context.scale(camera.scale,camera.scale);
    context.translate(-camera.x,-camera.y);
    drawGrid(left,top,right,bottom);
    depths.forEach((path,i) => {
      context.lineWidth = 1 / camera.scale;
      context.strokeStyle = `rgba(150,196,186,${.3 - i * .065})`;
      context.stroke(path);
    });
    context.drawImage(shadow,0,0);
    for (const island of islands.values()) {
      const {x,y,w,h} = island.bounds;
      if (x < right && x + w > left && y < bottom && y + h > top) drawIsland(island);
    }
    if (!state.region && camera.scale / baseScale() < NEAR) {
      context.beginPath();
      for (const [from,to] of ROUTES) {
        const [a,b] = [sections[from].center,sections[to].center];
        context.moveTo(...a);
        context.quadraticCurveTo((a[0] + b[0]) / 2 + 13,(a[1] + b[1]) / 2 - 12,...b);
      }
      context.setLineDash([4 / camera.scale,6 / camera.scale]);
      context.lineWidth = 1.1 / camera.scale;
      context.strokeStyle = '#f7e6b490';
      context.stroke();
      context.setLineDash([]);
    }
    context.setTransform(ratio,0,0,ratio,0,0);
    drawCoordinates(left,top,right,bottom);
    placeMarkers();
  }

  function tick(now) {
    requested = 0;
    let moving = false;
    if (flight) {
      const time = clamp((now - flight.started) / flight.duration,0,1);
      const eased = 1 - (1 - time) ** 3;
      const {from,to} = flight;
      camera = {
        x:from.x + (to.x - from.x) * eased,
        y:from.y + (to.y - from.y) * eased,
        scale:from.scale * (to.scale / from.scale) ** eased,
      };
      if (time === 1) flight = undefined;
      else moving = true;
    }
    for (const island of islands.values()) {
      const goal = state.region ? Number(island.section !== state.region) : Number(Boolean(state.found) && !state.found.has(island.section));
      const step = reducedMotion.matches ? 1 : .09;
      island.shade = goal > island.shade ? Math.min(goal,island.shade + step) : Math.max(goal,island.shade - step);
      moving ||= island.shade !== goal;
    }
    draw();
    if (moving) redraw();
  }

  function redraw() {
    if (camera && !requested) requested = requestAnimationFrame(tick);
  }

  /* Camera */

  function home() {
    const {x,y,w,h} = state.region ? islands.get(state.region).bounds : WORLD;
    if (!state.region) return {x:x + w / 2, y:y + h / 2, scale:baseScale()};
    // Leaves a strip above the island for the way back to the whole map.
    const strip = size.width < 560 ? 44 : 0;
    const scale = Math.min(size.width / (w + 52),(size.height - strip) / (h + (strip ? 30 : 66)));
    return {x:x + w / 2, y:y + h / 2 + (strip ? -strip / 2 / scale : 4), scale};
  }

  function limit({x,y,scale}) {
    const base = baseScale();
    const zoomed = clamp(scale,base,base * MAX_ZOOM);
    // The closer the view, the further it may go: from twice the size on, every
    // point of the map can stand in the middle, as the sections do.
    const room = Math.min(1,zoomed / base - 1) / 2;
    const [roomX,roomY] = [WORLD.w * room,WORLD.h * room];
    const [middleX,middleY] = [WORLD.x + WORLD.w / 2,WORLD.y + WORLD.h / 2];
    return {x:clamp(x,middleX - roomX,middleX + roomX), y:clamp(y,middleY - roomY,middleY + roomY), scale:zoomed};
  }

  function flyTo(next, duration) {
    if (!camera || reducedMotion.matches) {
      flight = undefined;
      camera = next;
    } else flight = {from:camera, to:next, started:performance.now(), duration};
    redraw();
  }

  function setFree(value) {
    free = value;
    frame.classList.toggle('free',value);
    showButtons();
  }

  function showButtons() {
    const scale = (flight?.to ?? camera)?.scale ?? 1;
    const base = baseScale();
    zoomIn.disabled = scale >= base * MAX_ZOOM * .999;
    zoomOut.disabled = scale <= base * 1.001;
    reset.disabled = !free;
  }

  // Keeps the point under the cursor in place.
  function zoomAt(factor, x, y, duration) {
    const from = flight?.to ?? camera;
    const scale = clamp(from.scale * factor,baseScale(),baseScale() * MAX_ZOOM);
    const [offX,offY] = [x - size.width / 2,y - size.height / 2];
    const next = limit({x:from.x + offX / from.scale - offX / scale, y:from.y + offY / from.scale - offY / scale, scale});
    if (duration) flyTo(next,duration);
    else {
      flight = undefined;
      camera = next;
      redraw();
    }
    setFree(true);
  }

  /* Links over the canvas */

  function icon(name) {
    const drawing = document.createElementNS(SVG,'svg');
    drawing.setAttribute('viewBox','-34 -34 68 68');
    drawing.setAttribute('aria-hidden','true');
    const path = document.createElementNS(SVG,'path');
    path.setAttribute('d',mapMotifs[name]);
    drawing.append(path);
    return drawing;
  }

  function addMarker(className, href, section, point, sign, name, note) {
    const marker = document.createElement('a');
    marker.className = className;
    marker.href = href;
    marker.dataset.region = section.id;
    marker.point = point;
    const mark = document.createElement('b');
    const face = document.createElement('i');
    face.append(sign);
    mark.append(face);
    const label = document.createElement('span');
    label.append(name);
    if (note) {
      const small = document.createElement('small');
      small.textContent = note;
      label.append(' ',small);
    }
    marker.append(mark,label);
    markers.append(marker);
    return marker;
  }

  function showMarkers() {
    const {region,found,isLearned} = state;
    markers.replaceChildren();
    for (const section of sections) {
      const {points} = islands.get(section);
      const learned = section.topics.filter(item => isLearned(section,item)).length;
      const hits = found?.get(section) ?? [];
      const aside = region ? section !== region : found && !hits.length;
      const marker = addMarker('marker',hrefOf(section),section,section.center,icon(section.icon),section.name,
        found ? String(hits.length) : learned + '/' + section.topics.length);
      marker.setAttribute('aria-label',section.name + (found ? ', найдено тем: ' + hits.length : ', изучено ' + learned + ' из ' + section.topics.length));
      marker.classList.toggle('learned',learned === section.topics.length);
      marker.classList.toggle('dimmed',Boolean(aside));
      marker.addEventListener('pointerenter',() => setHovered(section));
      marker.addEventListener('pointerleave',() => setHovered(undefined));
      marker.addEventListener('focus',() => setHovered(section));
      marker.addEventListener('blur',() => setHovered(undefined));
      section.topics.forEach((item,i) => {
        const pin = addMarker('pin',hrefOf(section,item),section,points[i],String(i + 1),item[1]);
        pin.classList.toggle('learned',isLearned(section,item));
        pin.classList.toggle('dimmed',region ? section !== region : Boolean(found) && !hits.includes(item));
      });
    }
  }

  function setHovered(section) {
    if (section === hovered) return;
    hovered = section;
    canvas.style.cursor = section && section !== state.region ? 'pointer' : '';
    redraw();
  }

  /* Pointer */

  function sectionAt(event) {
    const box = canvas.getBoundingClientRect();
    const [x,y] = toWorld(event.clientX - box.left,event.clientY - box.top);
    return sections.find(section => insidePolygon(x,y,islands.get(section).coast));
  }

  canvas.addEventListener('pointerdown',event => {
    if (event.button) return;
    if (!pointers.size) dragged = false;
    pointers.set(event.pointerId,{x:event.clientX, y:event.clientY, startX:event.clientX, startY:event.clientY});
  });
  canvas.addEventListener('pointermove',event => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) {
      if (event.pointerType === 'mouse') setHovered(sectionAt(event));
      return;
    }
    if (!dragged && Math.hypot(event.clientX - pointer.startX,event.clientY - pointer.startY) < 5) return;
    if (!dragged) {
      dragged = true;
      canvas.setPointerCapture(event.pointerId);
      frame.classList.add('dragging');
    }
    const before = [...pointers.values()].map(({x,y}) => ({x,y}));
    const [dx,dy] = [event.clientX - pointer.x,event.clientY - pointer.y];
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (pointers.size === 2) {
      const after = [...pointers.values()];
      const apart = ([a,b]) => Math.hypot(a.x - b.x,a.y - b.y) || 1;
      const box = canvas.getBoundingClientRect();
      zoomAt(apart(after) / apart(before),(after[0].x + after[1].x) / 2 - box.left,(after[0].y + after[1].y) / 2 - box.top);
    }
    flight = undefined;
    camera = limit({x:camera.x - dx / camera.scale / pointers.size, y:camera.y - dy / camera.scale / pointers.size, scale:camera.scale});
    setFree(true);
    redraw();
  });
  for (const type of ['pointerup','pointercancel']) canvas.addEventListener(type,event => {
    pointers.delete(event.pointerId);
    if (!pointers.size) frame.classList.remove('dragging');
  });
  canvas.addEventListener('pointerleave',event => {
    if (!dragged) pointers.delete(event.pointerId);
    setHovered(undefined);
  });
  canvas.addEventListener('click',event => {
    if (dragged) return;
    const section = sectionAt(event);
    if (section && section !== state.region) select(section);
  });
  // A plain wheel keeps scrolling the page, with Ctrl it zooms the map.
  frame.addEventListener('wheel',event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const box = canvas.getBoundingClientRect();
    zoomAt(Math.exp(-clamp(event.deltaY,-60,60) * .006),event.clientX - box.left,event.clientY - box.top);
  },{passive:false});

  const [zoomIn,zoomOut,reset] = frame.querySelectorAll('.zoom button');
  zoomIn.addEventListener('click',() => zoomAt(1.5,size.width / 2,size.height / 2,260));
  zoomOut.addEventListener('click',() => zoomAt(1 / 1.5,size.width / 2,size.height / 2,260));
  reset.addEventListener('click',() => {
    flyTo(home(),480);
    setFree(false);
  });

  sections.forEach(buildIsland);
  const depths = buildSea();
  const shadow = buildShadow();

  function resize() {
    const {clientWidth:width,clientHeight:height} = frame;
    if (!width || !height) return;
    const before = baseScale();
    size = {width, height, ratio:Math.min(2,devicePixelRatio || 1)};
    canvas.width = Math.round(width * size.ratio);
    canvas.height = Math.round(height * size.ratio);
    flight = undefined;
    camera = free && camera ? limit({...camera, scale:camera.scale / before * baseScale()}) : home();
    showButtons();
    // At once: a resized canvas is empty until it is drawn again.
    draw();
  }
  new ResizeObserver(resize).observe(frame);

  return {
    // `found` holds the topics that match a search, by section.
    show(next, {move}) {
      state = next;
      frame.classList.toggle('inside',Boolean(state.region));
      showMarkers();
      if (move && camera && frame.clientWidth) {
        flyTo(home(),620);
        setFree(false);
      } else if (move) free = false;
      redraw();
    },
  };
}
