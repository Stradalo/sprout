const $ = id => document.getElementById(id);
const P = Math.PI;
let blue, gold;
function readColors() { blue = plotColor("blue"); gold = plotColor("gold"); }
readColors();
addEventListener("resize", readColors);
const specs = {
  sin: {inv:"arcsin", f:Math.sin, g:Math.asin, limits:[-P/2,P/2], range:"[−π/2; π/2]", period:2*P},
  cos: {inv:"arccos", f:Math.cos, g:Math.acos, limits:[0,P], range:"[0; π]", period:2*P},
  tg: {inv:"arctg", f:Math.tan, g:Math.atan, limits:[-P/2,P/2], range:"(−π/2; π/2)", period:P, pole:P/2},
  ctg: {inv:"arcctg", f:x=>1/Math.tan(x), g:x=>P/2-Math.atan(x), limits:[0,P], range:"(0; π)", period:P,pole:0}
};
const bounded = s => s.period === 2*P;
const near = (a,b) => Math.abs(a-b)<1e-8;
const num = x => (near(x,0)?0:x).toLocaleString("ru",{maximumFractionDigits:3});
function angle(x) {
  if (near(x,0)) return "0";
  const n = Math.round(x/P*12);
  if (!near(x,n*P/12)) return "≈ "+num(x);
  let d = 12, m = Math.abs(n);
  for (const k of [12,6,4,3,2]) if (m%k===0) {m/=k; d/=k; break;}
  return (n<0?"−":"")+(m===1?"":m)+"π"+(d===1?"":"/"+d);
}
function chart(id, lo, hi, bottom, top, square=false, axis=["x","y"]) {
  const c=$(id), w=c.clientWidth, h=c.clientHeight, d=devicePixelRatio||1;
  c.width=w*d; c.height=h*d;
  const ctx=c.getContext("2d"); ctx.scale(d,d);
  const scale=Math.min((w-54)/(hi-lo),(h-48)/(top-bottom));
  const sx=square?scale:(w-54)/(hi-lo), sy=square?scale:(h-48)/(top-bottom);
  const X=x=>w/2+(x-(hi+lo)/2)*sx, Y=y=>h/2-(y-(top+bottom)/2)*sy;
  const line=(points,color,width=2,dash=[])=>{
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
    points.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)));
    ctx.stroke();ctx.setLineDash([]);
  };
  const dot=(x,y,color,filled=true)=>{
    ctx.beginPath();ctx.arc(X(x),Y(y),5,0,2*P);ctx.fillStyle=filled?color:plotColor("bg");ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
  };
  const label=(x,y,t,dx=0,dy=0)=>{ctx.fillStyle=plotColor("text");ctx.font=plotFont(12);ctx.fillText(t,X(x)+dx,Y(y)+dy);};
  const curve=(fn,a,b,color,width=2)=>{
    if(b<=a)return;
    let pts=[];
    for(let i=0;i<=500;i++){
      const x=a+(b-a)*i/500,y=fn(x);
      if(Number.isFinite(y)&&y>=bottom&&y<=top) pts.push([x,y]);
      else {line(pts,color,width);pts=[];}
    }
    line(pts,color,width);
  };
  line([[lo,0],[hi,0]],plotColor("axis"),1);line([[0,bottom],[0,top]],plotColor("axis"),1);
  label(hi,0,axis[0],4,-6);label(0,top,axis[1],5,0);
  return {line,dot,curve,label};
}
function poles(s,lo,hi) {
  return s.pole===undefined?[]:Array.from({length:Math.ceil((hi-lo)/P)+2},(_,i)=>s.pole+(Math.ceil((lo-s.pole)/P)+i)*P).filter(x=>x>=lo&&x<=hi);
}
function direct(c,s,lo,hi,color) {
  const cuts=[lo,...poles(s,lo,hi).filter(x=>x>lo&&x<hi),hi];
  cuts.slice(1).forEach((b,i)=>c.curve(s.f,cuts[i]+1e-6,b-1e-6,color));
}
const options=Object.keys(specs).map(k=>'<option>'+k+'</option>').join("");
if ($("inverse-kind")) $("inverse-kind").innerHTML=options;
let stage = 0;
function inverse(){
  const kind=$("inverse-kind").value, s=specs[kind], a=+$("inverse-input").value;
  const valid=!bounded(s)||Math.abs(a)<=1;
  const [lo,hi]=s.limits;
  const inverseAngle=s.g;
  const range=s.range;
  drawInverseCircle(kind,valid?a:null);
  $("inverse-a").textContent=num(a);
  $("inverse-range").textContent="Допустимый вход a: "+(bounded(s)?"[−1; 1]":"ℝ")+(stage?" · Углы выбранной ветви: "+range:"");
  const notes=[
    "Двигайте горизонтальный уровень y = a. Каждая точка пересечения даёт угол. Если точек несколько, угол по одному значению определить однозначно нельзя.",
    "Оставьте одну монотонную ветвь. На ней горизонтальная линия пересекает график ровно один раз при каждом допустимом a. На окружности выделена дуга, которую используют в школе.",
    "Меняем координаты местами: (угол, значение) превращается в (значение, угол). Это отражение относительно y = x."
  ];
  $("stage-note").textContent=notes[stage];
  $("inverse-legend").textContent=["Синий — исходный график · золотой — уровень a","Синий — выбранная ветвь · золотой — уровень a","Синий — выбранная ветвь · золотой — обратный график · пунктир — y = x"][stage];
  const extent=stage===0?2*P:4;
  const c=chart("inverse-graph",-extent,extent,stage===2?-extent:-2.5,stage===2?extent:2.5,stage===2);
  if(stage===0) direct(c,s,-extent,extent,blue);
  else c.curve(s.f,lo+(bounded(s)?0:1e-7),hi-(bounded(s)?0:1e-7),blue,3);
  if(stage===2){
    c.line([[-extent,-extent],[extent,extent]],plotColor("axis"),1,[5,5]);
    c.curve(inverseAngle,bounded(s)?-1:-extent,bounded(s)?1:extent,gold,3);
  } else c.line([[-extent,a],[extent,a]],gold,1.5,[5,4]);
  if(!valid) {
    $("inverse-result").textContent="Пересечений нет: "+kind+" принимает значения только от −1 до 1.";
    return;
  }
  if(stage===0){
    const points=[];
    for(const x of roots(kind,a))for(let k=-4;k<=4;k++){
      const t=x+k*s.period;
      if(t>=-extent&&t<=extent&&!points.some(p=>near(p,t)))points.push(t);
    }
    points.forEach(x=>c.dot(x,a,gold));
    $("inverse-result").textContent="Пересечений на рисунке: "+points.length+". Углы: "+points.sort((a,b)=>a-b).map(angle).join(", ")+".";
  }else{
    const b=inverseAngle(a);
    c.dot(b,a,blue);
    if(stage===2){c.line([[a,b],[b,a]],plotColor("axis"),1,[4,4]);c.dot(a,b,gold);}
    const value=angle(b);
    $("inverse-result").textContent=stage===1?"На выбранной ветви угол один: "+value+".":s.inv+" при a = "+num(a)+": "+value+" рад.";
  }
}
const inverseFacts={
  sin:["Возрастает","Нечётная","arcsin 0 = 0; arcsin 1 = π/2","На правой полуокружности высота sin x проходит все значения от −1 до 1 по одному разу. Вторая половина окружности дала бы ещё один угол для той же высоты."],
  cos:["Убывает","Ни чётная, ни нечётная","arccos 0 = π/2; arccos 1 = 0","На верхней полуокружности горизонтальная координата cos x убывает от 1 до −1. На этой дуге каждой горизонтальной координате соответствует один угол."],
  tg:["Возрастает","Нечётная","arctg 0 = 0; arctg 1 = π/4","На правой полуокружности отношение sin x / cos x пробегает все действительные числа. Концы исключаем: на них cos x = 0."],
  ctg:["Убывает","Ни чётная, ни нечётная","arcctg 0 = π/2; arcctg 1 = π/4","На верхней полуокружности отношение cos x / sin x пробегает все действительные числа. Концы исключаем: на них sin x = 0."]
};
function drawInverseCircle(kind,a){
  const s=specs[kind];
  const angles=a===null?[]:stage?[s.g(a)]:circleAngles(kind,a);
  drawUnitCircle("inverse-circle",kind,a,angles,{branch:stage?s.limits:null});
  const branchNote=stage?"Синяя дуга — главная ветвь. ":"Золотые точки дают выбранное значение. ";
  $("circle-note").textContent=a===null?"На окружности нет точки с такой координатой.":branchNote+circleRule(kind,a)
    +(stage?" На выбранной дуге остаётся угол "+angle(angles[0])+".":"");
  const [mono,parity,example,reason]=inverseFacts[kind];
  $("inverse-properties").innerHTML=[["Допустимые входы",bounded(s)?"[−1; 1]":"ℝ"],["Углы на выходе",s.range],["Монотонность",mono],["Чётность",parity],["Примеры",example]].map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join("");
  $("branch-reason").textContent=reason;
}

document.querySelectorAll("[data-stage]").forEach(button=>button.addEventListener("click",()=>{
  stage=Number(button.dataset.stage);
  document.querySelectorAll("[data-stage]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
  inverse();
}));
function roots(kind,a){
  const s=specs[kind];
  if(bounded(s)&&Math.abs(a)>1)return [];
  const b=s.g(a);
  if(kind==="sin")return Math.abs(a)===1?[b]:[b,P-b];
  if(kind==="cos")return Math.abs(a)===1?[b]:[b,-b];
  return [b];
}
function generalAngle(base, period) {
  const shift = period === P ? '\\pi k' : '2\\pi k';
  if (near(base,0)) return shift;
  const label = angle(base).replace(/^≈ /, '').replace('−','-').replace('π','\\pi ').replace(',', '{,}');
  const [numerator, denominator] = label.split('/');
  const exactAngle = denominator ? '\\frac{'+numerator+'}{'+denominator+'}' : numerator;
  return exactAngle+'+'+shift;
}
function mathText(latex) { return '\\('+latex+'\\)'; }
function controls(prefix,inequality){
  $(prefix+"-controls").innerHTML='<label>Функция <select id="'+prefix+'-kind">'+options+'</select></label>'
    +(inequality?'<label>Знак <select id="ineq-sign"><option>&gt;</option><option>≥</option><option>&lt;</option><option>≤</option></select></label>':'')
    +'<label class="slider">Уровень a <output id="'+prefix+'-value"></output><input id="'+prefix+'-a" type="range" min="-2" max="2" step=".01" value=".5"></label>'
    +'<label class="slider">Сдвиг k <output id="'+prefix+'-shift"></output><input id="'+prefix+'-k" type="range" min="-2" max="2" step="1" value="0"></label>';
}
if ($("eq-controls")) controls("eq",false);
if ($("ineq-controls")) controls("ineq",true);
function intervals(kind,a,sign){
  const s=specs[kind], closed=sign==="≥"||sign==="≤", greater=sign===">"||sign==="≥";
  const ok=y=>greater?(closed?y>=a:y>a):(closed?y<=a:y<a);
  const start=s.pole??-P/2,end=start+s.period;
  const points=[start,end,...roots(kind,a).map(x=>start+((x-start)%s.period+s.period)%s.period)].sort((a,b)=>a-b)
    .filter((x,i,list)=>i===0||!near(x,list[i-1]));
  const include=x=>!poles(s,x-1e-7,x+1e-7).length&&(roots(kind,a).some(r=>near((x-r)/s.period,Math.round((x-r)/s.period)))?closed:ok(s.f(x)));
  const pieces=[];
  points.slice(1).forEach((b,i)=>{
    const a0=points[i];
    if(ok(s.f((a0+b)/2))) {
      const last=pieces.at(-1);
      if(last&&near(last[1],a0)&&include(a0)) {last[1]=b;last[3]=include(b);}
      else pieces.push([a0,b,include(a0),include(b)]);
    }
  });
  for(const x of points.slice(0,-1)) if(include(x)&&!pieces.some(([a,b,l,r])=>(x>a&&x<b)||(near(a,x)&&l)||(near(b,x)&&r))) pieces.push([x,x,true,true]);
  return pieces.sort((a,b)=>a[0]-b[0]);
}
const circlePoint = t => [Math.cos(t),Math.sin(t)];
const oneTurn = t => (t% (2*P)+2*P)%(2*P);
const arcPoints = (lo,hi) => Array.from({length:97},(_,i)=>circlePoint(lo+(hi-lo)*i/96));
function circleAngles(kind,a) {
  const values=roots(kind,a);
  return (bounded(specs[kind])?values:[values[0],values[0]+P]).map(oneTurn).sort((x,y)=>x-y);
}
function circleRule(kind,a) {
  if(bounded(specs[kind])&&Math.abs(a)>1)return "Уровень "+num(a)+" лежит за пределами окружности. Координаты её точек принадлежат [−1; 1].";
  if(kind==="sin")return "На окружности sin θ — высота. Золотая горизонталь отмечает высоту "+num(a)+".";
  if(kind==="cos")return "На окружности cos θ — координата по горизонтали. Золотая вертикаль отмечает "+num(a)+".";
  return kind==="tg"
    ?"У точки P(u; v) тангенс равен v/u. Золотая прямая v = "+num(a)+"·u проходит через точки с таким отношением."
    :"У точки P(u; v) котангенс равен u/v. Золотая прямая u = "+num(a)+"·v проходит через точки с таким отношением.";
}
function drawUnitCircle(id,kind,a,angles,{branch=null,pieces=null}={}) {
  if(!$(id))return;
  const c=chart(id,-1.27,1.27,-1.24,1.24,true,["u","v"]);
  const s=specs[kind], levelColor=plotColor("gold");
  c.line(arcPoints(0,2*P),plotColor("axis"),1.5);
  [[1,0,"1",3,15],[-1,0,"−1",-12,15],[0,1,"1",5,-4],[0,-1,"−1",5,14]].forEach(mark=>c.label(...mark));
  if(branch) {
    c.line(arcPoints(...branch),blue,4);
    for(const t of branch)c.dot(...circlePoint(t),blue,bounded(s));
  }
  if(a!==null){
    if(kind==="sin"&&Math.abs(a)<=1)c.line([[-1.15,a],[1.15,a]],levelColor,1.5,[5,4]);
    if(kind==="cos"&&Math.abs(a)<=1)c.line([[a,-1.15],[a,1.15]],levelColor,1.5,[5,4]);
    if(!bounded(s)){
      const [x,y]=circlePoint(s.g(a));
      c.line([[-1.1*x,-1.1*y],[1.1*x,1.1*y]],levelColor,1.5,[5,4]);
    }
  }
  if(pieces){
    const shifts=bounded(s)?[0]:[0,P];
    for(const shift of shifts)for(const [left,right] of pieces){
      c.line(arcPoints(left+shift,right+shift),blue,5);
    }
    const boundaries=roots(kind,a);
    const actualBoundary=t=>boundaries.some(root=>near((t-root)/s.period,Math.round((t-root)/s.period)))
      || (s.pole!==undefined&&near((t-s.pole)/P,Math.round((t-s.pole)/P)));
    for(const shift of shifts)for(const [left,right,closedLeft,closedRight] of pieces){
      const full=near(right-left,s.period)&&closedLeft&&closedRight;
      if(full)continue;
      if(actualBoundary(left))c.dot(...circlePoint(left+shift),blue,closedLeft);
      if(actualBoundary(right))c.dot(...circlePoint(right+shift),blue,closedRight);
    }
  }else{
    angles.forEach((t,i)=>{
      const [x,y]=circlePoint(t);
      c.line([[0,0],[x,y]],levelColor,2);
      c.line([[x,0],[x,y],[0,y]],plotColor("axis"),1,[3,3]);
      c.dot(x,y,levelColor);
      c.label(x,y,"P"+(i+1),x>=0?6:-21,y>=0?-7:15);
    });
  }
}
function plot(prefix,inequality) {
  const kind=$(prefix+"-kind").value,s=specs[kind],a=$("sandbox-value")?readMath($("sandbox-value").value):+$(prefix+"-a").value,k=+$(prefix+"-k").value;
  if (!Number.isFinite(a)) return;
  $(prefix+"-value").textContent=num(a);$(prefix+"-shift").textContent=k;
  const lo=-6*P,hi=6*P,c=chart(prefix+"-graph",lo,hi,Math.min(-3.65,a-.2),Math.max(3.2,a+.2));
  for(let n=-6;n<=6;n+=($(prefix+"-graph").clientWidth<460?3:2)){c.line([[n*P,-.12],[n*P,.12]],plotColor("axis"),1);c.label(n*P,0,angle(n*P),-11,17);}
  poles(s,lo,hi).forEach(x=>c.line([[x,-3.65],[x,3.2]],plotColor("axis"),1,[3,4]));
  direct(c,s,lo,hi,blue);
  c.line([[lo,a],[hi,a]],gold,1.5,[5,4]);
  if(!inequality) {
    const values=roots(kind,a);
    for(let j=-12;j<=12;j++)for(const x of values){
      const shifted=x+j*s.period;
      if(shifted>=lo&&shifted<=hi)c.dot(shifted,a,j===k?gold:blue,j===k);
    }
    const circleRoots=circleAngles(kind,a);
    drawUnitCircle("unit-circle",kind,a,circleRoots);
    const note=$("unit-circle-note");
    if(note)note.textContent=circleRoots.length?circleRule(kind,a)
      +" За оборот P₁"+(circleRoots.length===2?" и P₂ отмечают углы ":" отмечает угол ")+circleRoots.map(angle).join(" и ")+
      (bounded(s)?". Сдвиг на 2π возвращает точку на то же место.":". Противоположные точки отличаются на π и дают одну серию.")
      :"Координаты единичной окружности лежат в [−1; 1]. Этот уровень не пересекает окружность.";
    $(prefix+"-result").textContent=values.length
      ?"Общее решение: "+values.map(x=>mathText("x"+(angle(x).startsWith("≈")?"\\approx":"=")+generalAngle(x,s.period))).join(" или ")+", "+mathText("k\\in\\mathbb{Z}")+".\nПри "+mathText("k="+k)+": "+values.map(x=>angle(x+k*s.period)).join(" и ")+"."
      :"Действительных решений нет: уровень вне [−1; 1].";
    return;
  }
  const sign=$("ineq-sign").value, pieces=intervals(kind,a,sign), selected=k*s.period;
  drawUnitCircle("ineq-circle",kind,a,[],{pieces});
  const note=$("ineq-circle-note");
  if(note)note.textContent=circleRule(kind,a)+(pieces.length
    ?" Синяя дуга соответствует углам, которые подходят. Закрашенный конец входит, пустой — исключён."
    :" Подходящих точек на окружности нет.");
  const y=-2.85;
  c.line([[lo,y],[hi,y]],plotColor("axis"),1);
  for(let j=-12;j<=12;j++) for(const [l,r,lc,rc] of pieces){
    const a0=l+j*s.period,b0=r+j*s.period,color=j===k?blue:plotColor("faint");
    if(b0<lo||a0>hi)continue;
    c.line([[Math.max(a0,lo),y],[Math.min(b0,hi),y]],color,5);
    if(a0>=lo)c.dot(a0,y,color,lc);
    if(b0<=hi&&!near(a0,b0))c.dot(b0,y,color,rc);
  }
  const repr=([l,r,lc,rc])=>near(l,r)?"{"+angle(l+selected)+"}":(lc?"[":"(")+angle(l+selected)+"; "+angle(r+selected)+(rc?"]":")");
  const approximate = pieces.some(([l,r])=>[l,r].some(x=>angle(x).startsWith("≈")));
  const general = ([l,r,lc,rc])=>near(l,r) ? "\\{"+generalAngle(l,s.period)+"\\}" : (lc?"[":"(")+generalAngle(l,s.period)+";"+generalAngle(r,s.period)+(rc?"]":")");
  $("ineq-result").textContent=pieces.length
    ? (approximate?"Общий ответ с округлёнными границами: ":"Общий ответ: ")+mathText("x\\in "+pieces.map(general).join("\\cup "))+", "+mathText("k\\in\\mathbb{Z}")+".\nПри "+mathText("k="+k)+": "+pieces.map(repr).join(" ∪ ")+ "."
    :"Решений нет.";
}
function renderTriangle(){
  const canvas=$("triangle-diagram");
  const opposite=+$("triangle-opposite").value, adjacent=+$("triangle-adjacent").value;
  const kind=$("triangle-kind").value, out=$("triangle-result");
  const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio||1;
  canvas.width=w*d;canvas.height=h*d;
  const ctx=canvas.getContext("2d");
  ctx.scale(d,d);
  if(!Number.isFinite(opposite)||!Number.isFinite(adjacent)||opposite<=0||adjacent<=0){
    out.textContent="Введи два положительных катета.";return;
  }
  const hyp=Math.hypot(opposite,adjacent);
  if(!Number.isFinite(hyp)){out.textContent="Возьми меньшие длины, чтобы можно было вычислить гипотенузу.";return;}
  const theta=Math.atan2(opposite,adjacent);
  const maxSide=Math.max(opposite,adjacent);
  const base=adjacent/maxSide,height=opposite/maxSide;
  const scale=Math.min((w-64)/base,(h-58)/height);
  const dx=scale*base,dy=scale*height;
  const [left,right,bottom,top]=[(w-dx)/2,(w+dx)/2,(h+dy)/2,(h-dy)/2];
  const legs={
    sin:[["a",opposite],["c",hyp]],
    cos:[["b",adjacent],["c",hyp]],
    tg:[["a",opposite],["b",adjacent]],
    ctg:[["b",adjacent],["a",opposite]]
  }[kind];
  const used=new Map([[legs[0][0],blue],[legs[1][0],gold]]);
  function side(x1,y1,x2,y2,key){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
    ctx.lineWidth=used.has(key)?3:1.5;ctx.strokeStyle=used.get(key)||plotColor("axis");ctx.stroke();
  }
  ctx.beginPath();ctx.moveTo(left,bottom);ctx.lineTo(right,bottom);ctx.lineTo(right,top);ctx.closePath();
  ctx.fillStyle=plotColor("grid");ctx.fill();
  side(left,bottom,right,bottom,"b");
  side(right,bottom,right,top,"a");
  side(left,bottom,right,top,"c");
  const square=Math.min(12,dx/3,dy/3);
  side(right-square,bottom,right-square,bottom-square,"");
  side(right-square,bottom-square,right,bottom-square,"");
  const radius=Math.min(27,dx*.56);
  ctx.beginPath();ctx.arc(left,bottom,radius,-theta,0);ctx.strokeStyle=plotColor("red");ctx.stroke();
  ctx.font=plotFont(14, 600);ctx.fillStyle=plotColor("ink");
  ctx.fillText("θ",Math.min(right-4,left+radius+3),bottom-5);
  ctx.fillText("a",right+8,(bottom+top)/2+4);
  ctx.fillText("b",(left+right)/2-4,bottom+18);
  ctx.fillText("c",(left+right)/2-11,(bottom+top)/2-10);
  const [[n,nv],[div,dv]]=legs;
  const ratio=nv/dv;
  const labels={sin:"sin",cos:"cos",tg:"tg",ctg:"ctg"};
  out.textContent="a = "+num(opposite)+" · b = "+num(adjacent)+" · c ≈ "+num(hyp)+
    ". "+labels[kind]+" θ = "+n+"/"+div+" ≈ "+num(ratio)+". θ = "+specs[kind].inv+
    "("+n+"/"+div+") ≈ "+num(theta*180/P)+"°.";
}
function renderAngleCircle(){
  const degree=+$("angle-circle-slider").value;
  const theta=degree*P/180;
  const [u,v]=circlePoint(theta);
  const c=chart("angle-circle-diagram",-1.27,1.27,-1.24,1.24,true,["u","v"]);
  c.line(arcPoints(0,2*P),plotColor("axis"),1.5);
  c.line([[0,0],[u,0],[u,v]],plotColor("axis"),2,[4,3]);
  c.line([[0,0],[u,v]],blue,2.5);
  c.line(arcPoints(0,theta).map(([x,y])=>[.28*x,.28*y]),gold,2.5);
  c.dot(u,v,gold);
  c.label(u,v,"P",u>=0?7:-15,v>=0?-8:14);
  c.label(1,0,"1",4,15);
  c.label(0,1,"1",5,-5);
  $("angle-circle-value").textContent=degree+"°";
  $("angle-circle-result").textContent="θ = "+degree+"° · cos θ ≈ "+num(u)+" · sin θ ≈ "+num(v)+
    " · tg θ "+(near(u,0)?"не определён":"≈ "+num(v/u))+
    " · ctg θ "+(near(v,0)?"не определён":"≈ "+num(u/v))+".";
}
if($("triangle-diagram")){
  document.querySelectorAll("[data-triangle]").forEach(button=>button.addEventListener("click",()=>{
    const presets={classic:[3,4],thirty:[1,Math.sqrt(3)],fortyfive:[1,1]};
    const [a,b]=presets[button.dataset.triangle];
    $("triangle-opposite").value=a;
    $("triangle-adjacent").value=b;
    renderTriangle();
  }));
}
function render(){
  if ($("sandbox-mode")) { renderSandbox(); return; }
  if ($("inverse-graph")) inverse();
  if ($("angle-circle-diagram")) renderAngleCircle();
  if ($("triangle-diagram")) renderTriangle();
  if ($("eq-graph")) plot("eq",false);
  if ($("ineq-graph")) plot("ineq",true);
}
document.addEventListener("input",event=>{
  if ($("sandbox-mode")) { renderSandbox(); return; }
  if(event.target.id.startsWith("inverse-"))inverse();
  if(event.target.id==="angle-circle-slider")renderAngleCircle();
  if(event.target.id.startsWith("triangle-"))renderTriangle();
  if(event.target.id.startsWith("eq-"))plot("eq",false);
  if(event.target.id.startsWith("ineq-"))plot("ineq",true);
});
window.addEventListener("resize",render);
const angles=[
 ["0°","0","0","1","0","—"],["30°","π/6","1/2","√3/2","√3/3","√3"],["45°","π/4","√2/2","√2/2","1","1"],["60°","π/3","√3/2","1/2","√3","√3/3"],["90°","π/2","1","0","—","0"],["120°","2π/3","√3/2","−1/2","−√3","−√3/3"],["135°","3π/4","√2/2","−√2/2","−1","−1"],["150°","5π/6","1/2","−√3/2","−√3/3","−√3"],["180°","π","0","−1","0","—"],["210°","7π/6","−1/2","−√3/2","√3/3","√3"],["225°","5π/4","−√2/2","−√2/2","1","1"],["240°","4π/3","−√3/2","−1/2","√3","√3/3"],["270°","3π/2","−1","0","—","0"],["300°","5π/3","−√3/2","1/2","−√3","−√3/3"],["315°","7π/4","−√2/2","√2/2","−1","−1"],["330°","11π/6","−1/2","√3/2","−√3/3","−√3"],["360°","2π","0","1","0","—"]
];
if ($("angles")) $("angles").innerHTML='<table><caption>Табличные углы (— означает, что значение не определено)</caption><thead><tr>'+["Градусы","Радианы","sin","cos","tg","ctg"].map(x=>'<th scope="col">'+x+'</th>').join("")+'</tr></thead><tbody>'+angles.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join("")+'</tr>').join("")+'</tbody></table>';
function readMath(raw){
  const text=raw.trim().replace(/−/g,"-").replace(/,/g,".").replace(/\s+/g,"");
  const match=/^([+-]?)(?:(\d+(?:\.\d+)?|\.\d+)?(π|pi|√\d+(?:\.\d+)?)|(\d+(?:\.\d+)?|\.\d+))(?:\/(\d+(?:\.\d+)?))?$/i.exec(text);
  if(!match)return NaN;
  const [,sign,coefficient,symbol,decimal,denominator]=match;
  const value=symbol?(coefficient?+coefficient:1)*(symbol.startsWith("√")?Math.sqrt(+symbol.slice(1)):P):+decimal;
  return (sign==="-"?-1:1)*value/(denominator?+denominator:1);
}
function renderSandbox(){
  const prefix=$("sandbox-mode").value, inequality=prefix==="ineq", a=readMath($("sandbox-value").value);
  $("sandbox-eq").hidden=inequality;
  $("sandbox-ineq").hidden=!inequality;
  $("sandbox-error").textContent=Number.isFinite(a)?"":"Введите число, дробь, π или корень, например √2/2.";
  const area=$("sandbox-"+prefix);
  area.classList.toggle("invalid-sandbox",!Number.isFinite(a));
  if(!Number.isFinite(a)){$("sandbox-check").textContent="";return;}
  plot(prefix,inequality);
  const x=readMath($("sandbox-angle").value), kind=$(prefix+"-kind").value,s=specs[kind];
  if(!Number.isFinite(x)){$("sandbox-check").textContent="Введите угол в радианах, например π/6.";return;}
  if(s.pole!==undefined&&near((x-s.pole)/P,Math.round((x-s.pole)/P))){
    $("sandbox-check").textContent=kind+" x в этой точке не определён.";return;
  }
  const y=s.f(x), sign=inequality?$("ineq-sign").value:"=", equal=near(y,a);
  const valid={"=":equal,">":!equal&&y>a,"<":!equal&&y<a,"≥":equal||y>a,"≤":equal||y<a}[sign];
  $("sandbox-check").textContent=kind+"("+angle(x)+") ≈ "+num(y)+". Угол "+(valid?"подходит.":"не подходит.");
}
if($("sandbox-mode")){
  for(const prefix of ["eq","ineq"]) $(prefix+"-a").closest("label").hidden=true;
}
render();
