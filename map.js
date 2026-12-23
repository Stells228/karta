// Холст: рисует элементы, двигает камеру, показывает панель. Правка живёт в edit.js
const $=i=>document.getElementById(i),W=220,H=92;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=o=>(PEOPLE[o]||PEOPLE.none).c;
// Виды элементов: z рамка, n блок, t текст или заметка, i картинка, e связь
const BASE={};
{const Z={};
 for(const [id,t,o,x,y,cols] of ZONES)Z[id]={k:'z',t,o,x,y,cols,c:0};
 for(const [id,z,o,main,t,cap,file,what,say] of NODES){const q=Z[z],i=q.c++;BASE[id]={k:'n',o,main:!!main,t,cap,file,what,say,x:q.x+24+i%q.cols*244,y:q.y+66+Math.floor(i/q.cols)*114}}
 for(const [id,z] of Object.entries(Z))BASE['z_'+id]={k:'z',t:z.t,o:z.o,x:z.x,y:z.y,w:z.cols*244+24,h:66+Math.ceil(z.c/z.cols)*114+4};
 for(const [a,b,t] of EDGES)BASE[`e_${a}_${b}`]={k:'e',a,b,t}}
store.isBase=id=>Object.hasOwn(BASE,id);

// Правки приходят извне, поэтому каждую проверяем, прежде чем рисовать
const num=(v,a,b,d)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d,str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
function safe(e){if(!e||typeof e!=='object')return null;const o=Object.hasOwn(PEOPLE,e.o)?e.o:'none',p={x:num(e.x,-2e4,2e4,0),y:num(e.y,-2e4,2e4,0)};
 switch(e.k){
  case'n':return{k:'n',o,main:!!e.main,t:str(e.t,80),cap:str(e.cap,120),file:str(e.file,200),what:str(e.what,3000),say:str(e.say,1500),...p};
  case'z':return{k:'z',o,t:str(e.t,80),...p,w:num(e.w,120,6e3,520),h:num(e.h,90,6e3,320)};
  case't':return{k:'t',o,plain:!!e.plain,t:str(e.t,3000),...p,w:num(e.w,80,2e3,240),h:num(e.h,40,2e3,150)};
  case'i':return/^[\w-]+(\/[\w.-]+)+\.(png|jpe?g|svg|webp|gif)$/i.test(e.src)&&!e.src.includes('..')?{k:'i',o,src:e.src,t:str(e.t,80),...p,w:num(e.w,40,2e3,160),h:num(e.h,40,2e3,170)}:null;
  case'e':return typeof e.a==='string'&&typeof e.b==='string'?{k:'e',a:e.a,b:e.b,t:str(e.t,80)}:null}
 return null}

let EL={},EDGE=[];
const st={role:'all',node:null,path:-1,step:0,q:'',edit:false,link:null};
const world=$('world'),board=$('board'),side=$('side');
const size=e=>e.k==='n'?[W,H]:[e.w,e.h],isEdge=e=>e.k==='e';
function setItems(items){const m={...BASE,...items};EL={};for(const id of Object.keys(m)){if(!/^[\w-]{1,80}$/.test(id))continue;const e=safe(m[id]);if(e)EL[id]=e}index()}
function index(){EDGE=Object.entries(EL).filter(([,e])=>isEdge(e)&&EL[e.a]&&EL[e.b]&&EL[e.a].k!=='e'&&EL[e.b].k!=='e').map(([id,e])=>({id,...e}))}
const inside=(z,e)=>{const[w,h]=size(e),x=e.x+w/2,y=e.y+h/2;return x>z.x&&x<z.x+z.w&&y>z.y&&y<z.y+z.h};
const soft=t=>esc(t).replace(/([a-z])([A-Z])/g,'$1<wbr>$2').replace(/_(?=.)/g,(m,i)=>i?'_<wbr>':'_');
const isCode=t=>/^[a-z_][A-Za-z_]*\w*$|^[A-Z]+_|^nonR/.test(t);
const name=e=>e.t||(e.k==='i'?'Картинка':e.k==='t'?'Заметка':'Без названия');

// линия от края к краю
function line(a,b){const[aw,ah]=size(a),[bw,bh]=size(b);const gapR=b.x-(a.x+aw),gapL=a.x-(b.x+bw),dy=b.y+bh/2-a.y-ah/2;let p,q,c;
 if(gapR>=0||gapL>=0){const s=gapR>=0?1:-1;p=[a.x+(s>0?aw:0),a.y+ah/2];q=[b.x+(s>0?0:bw),b.y+bh/2];const k=Math.max(30,Math.abs(q[0]-p[0])*.45)*s;c=[p[0]+k,p[1],q[0]-k,q[1]]}
 else{const s=Math.sign(dy)||1,far=Math.abs(dy)>(ah+bh)/2+110;
  if(far){p=[a.x,a.y+ah/2];q=[b.x,b.y+bh/2];const o=Math.min(a.x,b.x)-46;c=[o,p[1],o,q[1]]}
  else{p=[a.x+aw/2,a.y+(s>0?ah:0)];q=[b.x+bw/2,b.y+(s>0?0:bh)];const k=Math.abs(q[1]-p[1])*.5*s;c=[p[0],p[1]+k,q[0],q[1]-k]}}
 return{gap:Math.abs(q[0]-p[0]),d:`M${p} C${c[0]},${c[1]} ${c[2]},${c[3]} ${q}`,m:[(p[0]+3*c[0]+3*c[2]+q[0])/8,(p[1]+3*c[1]+3*c[3]+q[1])/8]}}
const defs='<defs>'+Object.keys(PEOPLE).map(k=>`<marker id="m-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:${css(k)}"/></marker>`).join('')+'</defs>';
const ids=f=>Object.keys(EL).filter(id=>!isEdge(EL[id])&&EL[id].k!=='z'&&f(EL[id]));
const steps=()=>PATHS[st.path][1];

function focusSet(){ // какие элементы и связи сейчас важны
 if(st.path>=0){const s=new Set(steps()[st.step][0].filter(i=>EL[i]));return{ids:s,edge:e=>s.has(e.a)&&s.has(e.b),lab:1}}
 if(st.q){const q=st.q.toLowerCase(),s=new Set(ids(n=>[n.t,n.cap,n.what,n.file].join(' ').toLowerCase().includes(q)));return{ids:s,edge:()=>false}}
 const n=st.node&&EL[st.node];
 if(n&&n.k!=='z'&&!(st.edit&&n.k!=='e'&&!EDGE.some(e=>e.a===st.node||e.b===st.node))){
  if(isEdge(n))return{ids:new Set([n.a,n.b]),edge:e=>e.id===st.node,lab:1};
  const s=new Set([st.node]);for(const e of EDGE){if(e.a===st.node)s.add(e.b);if(e.b===st.node)s.add(e.a)}return{ids:s,edge:e=>e.a===st.node||e.b===st.node,lab:1}}
 if(st.role!=='all'){const s=new Set(ids(e=>e.o===st.role));return{ids:s,edge:e=>s.has(e.a)||s.has(e.b)}}
 return null}

function draw(){const f=focusSet();
 const near=new Set;if(f&&st.role!=='all'&&!st.node&&st.path<0&&!st.q)for(const e of EDGE){if(f.ids.has(e.a))near.add(e.b);if(f.ids.has(e.b))near.add(e.a)}
 let z='',c='',s=defs,l='';const put=[],fs=Math.min(14/cam.z,25),dim=f&&!(st.edit&&st.node);
 for(const [id,e] of Object.entries(EL)){const sel=st.node===id&&st.path<0?' sel':'';if(isEdge(e))continue;
  const pos=`--c:${css(e.o)};left:${e.x}px;top:${e.y}px`;
  if(e.k==='z'){const off=dim&&!ids(n=>inside(e,n)).some(i=>f.ids.has(i));z+=`<div class="zone${off?' off':''}${sel}" style="${pos};width:${e.w}px;height:${e.h}px"><b data-id="${id}">${esc(e.t)}</b></div>`;continue}
  const on=f&&f.ids.has(id),cls=(on?' mine':'')+(dim&&!on&&!near.has(id)?' off':'')+sel;
  if(e.k==='n')c+=`<button class="el card${isCode(e.t)?' code':''}${e.main?' main':''}${cls}" id="n-${id}" data-id="${id}" style="${pos}"><b>${soft(e.t)}</b><span>${esc(e.cap)}</span></button>`;
  if(e.k==='t')c+=`<button class="el note${e.plain?' plain':''}${cls}" id="n-${id}" data-id="${id}" style="${pos};width:${e.w}px;height:${e.h}px">${esc(e.t)||'Напиши текст'}</button>`;
  if(e.k==='i')c+=`<button class="el pic${cls}" id="n-${id}" data-id="${id}" style="${pos};width:${e.w}px;height:${e.h}px"><img src="assets/${esc(e.src)}" alt="${e.t?'':'Картинка'}" draggable="false">${e.t?`<span>${esc(e.t)}</span>`:''}</button>`}
 const r=EL[st.node];if(st.edit&&r&&'w'in r)c+=`<button class="rs" data-rs aria-label="Изменить размер" style="left:${r.x+r.w}px;top:${r.y+r.h}px;transform:scale(${Math.min(3,1/cam.z)})"></button>`;
 for(const e of EDGE){const g=line(EL[e.a],EL[e.b]),on=f&&f.edge(e),k=EL[e.a].o,off=dim&&!on;
  s+=`<path class="e${on?' lit':off?' off':''}${st.node===e.id?' pick':''}" style="--c:${css(k)}" d="${g.d}"${off?'':` marker-end="url(#m-${on?k:'none'})"`}/>`;
  if(st.edit)s+=`<path class="hit" data-id="${e.id}" d="${g.d}"/>`;
  if(on&&f.lab&&e.t&&(g.gap>60||isEdge(EL[st.node]||{}))){ // подпись рядом стоящих блоков есть в панели, на холсте ей нет места
   const w=e.t.length*fs*.6;let y=g.m[1],go=1;while(go){go=0;for(const q of put)if(Math.abs(q.x-g.m[0])<(q.w+w)/2&&Math.abs(q.y-y)<fs*1.25){y=q.y+fs*1.3;go=1}}
   put.push({x:g.m[0],y,w});l+=`<text x="${g.m[0]}" y="${y}" style="font-size:${fs}px;stroke-width:${fs*.36}px">${esc(e.t)}</text>`}}
 const act=document.activeElement,keep=act?.closest?.('#cards')&&act.id;
 $('zones').innerHTML=z;$('cards').innerHTML=c;$('edges').innerHTML=s;$('labels').innerHTML=l;
 if(keep)$(keep)?.focus({preventScroll:true})}

// камера
const cam={x:0,y:0,z:.4};
function show(fly){world.classList.toggle('fly',!!fly);world.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.z})`;world.style.setProperty('--z',cam.z);world.classList.toggle('far',cam.z<.62);
 const g=Math.max(14,40*cam.z*(cam.z<.5?2:1));board.style.backgroundSize=`${g}px ${g}px`;board.style.backgroundPosition=`${cam.x}px ${cam.y}px`}
const palW=()=>$('pal').hidden?0:$('pal').offsetWidth+14;
function fit(list,max=1.05){let a=1e9,b=1e9,c=-1e9,d=-1e9;const l=list?[...list].filter(i=>EL[i]):Object.keys(EL).filter(i=>!isEdge(EL[i]));if(!l.length)return;
 for(const i of l){const n=EL[i],[w,h]=size(n);a=Math.min(a,n.x);b=Math.min(b,n.y-(list?66:0));c=Math.max(c,n.x+w);d=Math.max(d,n.y+h)}
 const pw=palW(),w=board.clientWidth-pw,h=board.clientHeight-60,p=list?44:14;cam.z=Math.min(max,Math.max(.1,Math.min((w-2*p)/(c-a),(h-2*p)/(d-b))));
 cam.x=pw+(w-(c-a)*cam.z)/2-a*cam.z;cam.y=(h-(d-b)*cam.z)/2-b*cam.z;show(true);draw()}
let zt;
function zoom(k,x=board.clientWidth/2,y=board.clientHeight/2,fly){const z=Math.min(2,Math.max(.1,cam.z*k));cam.x=x-(x-cam.x)*z/cam.z;cam.y=y-(y-cam.y)*z/cam.z;cam.z=z;show(fly);clearTimeout(zt);zt=setTimeout(()=>{if(!g)draw()},120)}

// боковая панель
const link=(id,txt)=>`<li><button data-go="${id}" style="--c:${css(EL[id].o)}">${esc(name(EL[id]))}<small>${esc(txt)}</small></button></li>`;
let editPanel=null; // edit.js подставляет свою форму
function panel(){let h='';const n=st.node&&EL[st.node];
 if(st.path>=0){const t=PATHS[st.path][0],s=steps();side.style.setProperty('--c','var(--ink)');
  h=`<h2>${t}</h2><p class="meta">Шаг ${st.step+1} из ${s.length}</p><p class="say" aria-live="polite">${s[st.step][1]}</p><div class="nav"><button data-s="-1"${st.step?'':' disabled'}>Назад</button><button data-s="1"${st.step<s.length-1?'':' disabled'}>Дальше</button></div><ol class="steps">${s.map((x,i)=>`<li><button data-step="${i}"${i===st.step?' aria-current="step"':''}>${i+1}. ${x[1]}</button></li>`).join('')}</ol><div class="nav"><button data-x>Закрыть путь</button></div>`}
 else if(n&&st.edit&&editPanel){side.style.setProperty('--c',css(n.o));h=editPanel(st.node,n)}
 else if(n&&!isEdge(n)){const p=PEOPLE[n.o];side.style.setProperty('--c',p.c);
  const out=EDGE.filter(e=>e.a===st.node),inn=EDGE.filter(e=>e.b===st.node);
  h=(n.k==='t'?`<h2>Заметка</h2><p>${esc(n.t)}</p>`:`<h2${isCode(n.t)?' class="code"':''}>${esc(name(n))}</h2>`)+(n.k==='n'?`<p class="meta">${n.o==='none'?'Общий блок':'Часть: '+p.n}${n.file?`<br><code>${esc(n.file)}</code>`:''}</p><p>${esc(n.what||n.cap)}</p>${n.say?`<h3>Как сказать на защите</h3><p class="say">${esc(n.say)}</p>`:''}`:'')+
  (out.length?`<h3>Отсюда идёт к</h3><ul class="links">${out.map(e=>link(e.b,e.t)).join('')}</ul>`:'')+(inn.length?`<h3>Сюда приходят</h3><ul class="links">${inn.map(e=>link(e.a,e.t)).join('')}</ul>`:'')+`<div class="nav"><button data-x>Закрыть</button></div>`}
 else if(st.role!=='all'){const p=PEOPLE[st.role],by={};side.style.setProperty('--c',p.c);
  for(const e of EDGE){const a=EL[e.a].o,b=EL[e.b].o;if(a!==b&&a!=='none'&&b!=='none'&&(a===st.role||b===st.role))(by[a===st.role?b:a]??=[]).push(e)}
  h=`<h2>${p.n}</h2><p><strong>${p.t}</strong></p><p>${p.d}</p><h3>Главные блоки</h3><ul class="links">${ids(e=>e.k==='n'&&e.o===st.role&&e.main).map(i=>link(i,EL[i].cap)).join('')}</ul>`+
  Object.entries(by).map(([o,es])=>`<h3>Связи с частью: ${PEOPLE[o].n}</h3><ul class="links">${es.map(e=>`<li><button data-go="${EL[e.a].o===st.role?e.b:e.a}" style="--c:${css(o)}">${esc(name(EL[e.a]))} → ${esc(name(EL[e.b]))}<small>${esc(e.t)}</small></button></li>`).join('')}</ul>`).join('')}
 else{side.style.setProperty('--c','var(--ink)');
  h=(st.edit?`<h2>Правка карты</h2><p>Возьми блок, текст или картинку слева и поставь на холст. Блоки двигаются мышкой. Нажми на любой, чтобы изменить его здесь.</p><p class="meta">Delete удаляет выбранное, Ctrl+Z отменяет.${store.demo?' Это пробный режим: правки видны только в этом браузере.':' Правки сохраняются сами.'}</p><div class="nav">${store.demo?'<button data-cleardemo>Стереть пробные правки</button>':'<button data-rights>Права</button><button data-logout>Выйти</button>'}</div>${store.demo?'':`<p><a href="https://github.com/${esc(store.owner)}/${esc(store.repo)}/commits" target="_blank" rel="noopener">История правок на GitHub</a></p>`}`
   :`<h2>Скелет проекта</h2><p>Игрок нажимает кнопку на странице. Хук отправляет запрос через кошелёк. Контракт проверяет правила и меняет данные. Сайт слышит событие и обновляется.</p><p>На карте это движение слева направо.</p>`)+
  `<h3>Чья часть</h3><ul class="links">${['lapa','shoko','zhezha','stef'].map(k=>`<li><button data-role="${k}" style="--c:${css(k)}">${PEOPLE[k].n}<small>${PEOPLE[k].t}</small></button></li>`).join('')}</ul><h3>Пути по шагам</h3><ul class="links">${PATHS.map((x,i)=>`<li><button data-path="${i}" style="--c:var(--none)">${x[0]}<small>${x[1].length} ${x[1].length<5?'шага':'шагов'}</small></button></li>`).join('')}</ul><h3>Как двигать</h3><p class="meta">Тяни фон, чтобы двигаться. Колёсико или два пальца меняют масштаб.</p>`}
 side.innerHTML=h;side.scrollTop=0}
function all(){for(const b of $('roles').children)b.setAttribute('aria-pressed',String(b.dataset.r===st.role));$('scen').value=st.path;draw();panel()}
function setRole(r,push=1){Object.assign(st,{role:r,node:null,path:-1,q:''});$('q').value='';all();fit(r==='all'?null:ids(e=>e.o===r));if(push)try{history.replaceState(null,'',r==='all'?'#vse':'#'+r)}catch{}}
function setNode(id,fly){Object.assign(st,{node:id,path:-1,q:''});$('q').value='';all();if(fly){const f=focusSet();fit(f?f.ids:[id])}}
function setPath(i,s=0){Object.assign(st,{path:i,step:s,node:null,q:''});$('q').value='';all();fit(focusSet().ids)}
function closeSel(){const p=st.path>=0;Object.assign(st,{node:null,path:-1});if(p)setRole(st.role);else all()}

$('roles').innerHTML=[['all','Всё вместе','var(--ink)'],...['lapa','shoko','zhezha','stef'].map(k=>[k,PEOPLE[k].n,css(k)])].map(([k,t,c])=>`<button data-r="${k}" style="--c:${c}">${t}</button>`).join('');
$('scen').innerHTML='<option value="-1">Путь по шагам</option>'+PATHS.map((p,i)=>`<option value="${i}">${p[0]}</option>`).join('');
$('roles').onclick=e=>{const b=e.target.closest('button');if(b)setRole(b.dataset.r)};
$('scen').onchange=e=>+e.target.value<0?closeSel():setPath(+e.target.value);
$('q').oninput=e=>{Object.assign(st,{q:e.target.value.trim(),node:null,path:-1});all();const f=focusSet();if(st.q&&f.ids.size)fit(f.ids)};
$('q').onkeydown=e=>{if(e.key==='Enter'&&st.q){const s=st.q.toLowerCase(),l=[...focusSet().ids],id=l.find(i=>EL[i].t.toLowerCase().includes(s))??l[0];if(id)setNode(id,1)}};
side.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go)setNode(d.go,1);else if(d.role)setRole(d.role);else if(d.path)setPath(+d.path);else if(d.s)setPath(st.path,st.step+ +d.s);else if(d.step)setPath(st.path,+d.step);else if('x'in d)closeSel()});
$('zi').onclick=()=>zoom(1.3,undefined,undefined,1);$('zo').onclick=()=>zoom(1/1.3,undefined,undefined,1);$('fit').onclick=()=>fit();
const themeText=()=>$('theme').textContent=document.documentElement.dataset.theme==='light'?'Тёмная тема':'Светлая тема';themeText();
$('theme').onclick=()=>{const r=document.documentElement;r.dataset.theme=r.dataset.theme==='light'?'dark':'light';try{localStorage.setItem('karta-theme',r.dataset.theme)}catch{}themeText()};

// мышь и пальцы. hooks заполняет edit.js: что делать с элементом, который тянут
const pts=new Map,hooks={};let g=null;
const at=e=>{const r=board.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},toWorld=([x,y])=>[(x-cam.x)/cam.z,(y-cam.y)/cam.z];
board.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('#zoom,#pal'))return;const p=at(e);pts.set(e.pointerId,p);board.setPointerCapture(e.pointerId);
 if(pts.size===1)g={p,id:e.target.closest('[data-id]')?.dataset.id,rs:!!e.target.closest('[data-rs]'),moved:false};else{if(g?.drag)hooks.drop?.(g);g={pinch:1,moved:true}}});
board.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o||!g)return;const p=at(e);
 if(pts.size===2){const q=[...pts].find(([i])=>i!==e.pointerId)[1],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])||1;cam.x+=(p[0]-o[0])/2;cam.y+=(p[1]-o[1])/2;zoom(d(p,q)/d(o,q),(p[0]+q[0])/2,(p[1]+q[1])/2)}
 else if(!g.pinch){if(!g.moved&&Math.hypot(p[0]-g.p[0],p[1]-g.p[1])<6)return;
  if(!g.moved){g.moved=true;g.drag=st.edit&&(g.rs||(g.id&&!isEdge(EL[g.id]||{k:'e'})))&&!st.link;if(g.drag)hooks.grab(g)}
  const dx=p[0]-o[0],dy=p[1]-o[1];
  if(g.drag)hooks.move(g,(p[0]-g.p[0])/cam.z,(p[1]-g.p[1])/cam.z);else{board.classList.add('pan');cam.x+=dx;cam.y+=dy;show()}}
 pts.set(e.pointerId,p)});
const up=e=>{if(!pts.delete(e.pointerId)||pts.size)return;board.classList.remove('pan');const q=g;g=null;if(!q)return;
 if(q.drag)return hooks.drop(q);
 if(e.type==='pointerup'&&!q.moved&&!q.rs){if(st.link)hooks.link(q.id);else if(q.id)setNode(q.id);else if(st.node)closeSel()}};
board.addEventListener('pointerup',up);board.addEventListener('pointercancel',up);
board.addEventListener('wheel',e=>{if(e.target.closest('#pal'))return;e.preventDefault();zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode?30:1)))*(e.ctrlKey?.01:.0022)),...at(e))},{passive:false});
$('cards').addEventListener('click',e=>{if(e.detail===0){const c=e.target.closest('[data-id]');if(c)st.link?hooks.link(c.dataset.id):setNode(c.dataset.id)}});
$('cards').addEventListener('focusin',e=>{if(!e.target.matches(':focus-visible')||!e.target.dataset.id)return;const n=EL[e.target.dataset.id];if(!n)return;const[w,h]=size(n),x=n.x*cam.z+cam.x,y=n.y*cam.z+cam.y;if(x<0||y<0||x+w*cam.z>board.clientWidth||y+h*cam.z>board.clientHeight){cam.x+=board.clientWidth/2-x-w*cam.z/2;cam.y+=board.clientHeight/2-y-h*cam.z/2;show(1)}});
board.addEventListener('scroll',()=>{board.scrollTop=board.scrollLeft=0});
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'&&!st.link&&(st.node||st.path>=0))closeSel();
 if(st.path>=0){const m=steps().length-1;if(e.key==='ArrowRight'&&st.step<m)setPath(st.path,st.step+1);if(e.key==='ArrowLeft'&&st.step)setPath(st.path,st.step-1)}});
const byHash=()=>{const h=location.hash.slice(1);setRole(Object.hasOwn(PEOPLE,h)&&h!=='none'?h:'all',0)};
addEventListener('hashchange',byHash);
let bw=0;const ro=new ResizeObserver(()=>{if(bw&&Math.abs(bw-board.clientWidth)>2){const f=focusSet();fit(f?f.ids:null)}bw=board.clientWidth});ro.observe(board);
setItems({});byHash();
