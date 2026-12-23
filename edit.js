// Правка: палитра, формы, связи, отмена, вход по ключу
{
const FIELDS={n:[['t','Название'],['cap','Подпись под названием'],['o','Чья часть'],['main','Главный блок, выделять цветом'],['what','Что это, простыми словами'],['say','Как сказать на защите'],['file','Файл в репозитории']],
 t:[['t','Текст'],['o','Цвет'],['plain','Без фона, крупным шрифтом']],i:[['t','Подпись'],['o','Чья часть']],z:[['t','Название рамки'],['o','Чья часть']],e:[['t','Что происходит']]};
const BIG={what:4,say:3},KIND={n:'Блок',t:'Текст',i:'Картинка',z:'Рамка',e:'Связь'};
const newId=k=>k+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const copy=o=>o?{...o}:null;
let undo=[],redo=[];
const hint=t=>{$('hint').textContent=t||'';$('hint').hidden=!t};
const status=(t,bad)=>{$('status').textContent=t;$('status').className=bad||''};
store.onStatus=status;

// все изменения идут через change: он запоминает, как было, и отдаёт правку хранилищу
function apply(patch){for(const[id,e]of Object.entries(patch))e?EL[id]=e:delete EL[id];index()}
function change(patch,tag,before){const old=before||Object.fromEntries(Object.keys(patch).map(i=>[i,copy(EL[i])]));apply(patch);
 const last=undo.at(-1);if(tag&&last?.tag===tag)last.after={...last.after,...patch};else undo.push({tag,before:old,after:patch});
 if(undo.length>100)undo.shift();redo=[];store.set(clone(patch));buttons()}
const clone=p=>JSON.parse(JSON.stringify(p));
function travel(from,to,key){const s=from.pop();if(!s)return;s.tag=null;to.push(s);const p=clone(s[key]);apply(p);store.set(p);if(st.node&&!EL[st.node])st.node=null;all();buttons()}
const doUndo=()=>travel(undo,redo,'before'),doRedo=()=>travel(redo,undo,'after');
function remove(id){const p={[id]:null};for(const[i,e]of Object.entries(EL))if(isEdge(e)&&(e.a===id||e.b===id))p[i]=null;change(p);st.node=null;all()}

// палитра
const PAL={...Object.fromEntries(['lapa','shoko','zhezha','stef','none'].map(o=>['n:'+o,()=>({k:'n',o,main:false,t:'Новый блок',cap:'',file:'',what:'',say:''})])),
 note:()=>({k:'t',o:'shoko',plain:false,t:'',w:240,h:150}),text:()=>({k:'t',o:'none',plain:true,t:'',w:320,h:50}),zone:()=>({k:'z',o:'none',t:'Новая рамка',w:536,h:300})};
const pic=(g,i)=>{const[src,t]=ASSETS[g][1][i],wide=src.endsWith('.jpg');return{k:'i',o:'none',src,t,w:wide?420:src.startsWith('icons')?90:170,h:wide?300:src.startsWith('icons')?120:200}};
const make=k=>k.startsWith('i:')?pic(...k.slice(2).split('.').map(Number)):PAL[k]();
$('pal').innerHTML=`<div class="nav" style="margin:0"><button id="undo">Отменить</button><button id="redo">Вернуть</button></div><h3>Связь</h3><div class="list"><button id="lk" class="tog" aria-pressed="false">Провести стрелку</button></div><h3>Блоки</h3><div class="list">${['lapa','shoko','zhezha','stef','none'].map(o=>`<button data-new="n:${o}" style="--c:${css(o)}">${o==='none'?'Общий блок':'Блок: '+PEOPLE[o].n}</button>`).join('')}</div><h3>Текст</h3><div class="list"><button data-new="note">Заметка</button><button data-new="text">Надпись</button><button data-new="zone">Рамка для группы</button></div>${ASSETS.map(([t,l],g)=>`<h3>${esc(t)}</h3><div class="pics">${l.map(([s,n],i)=>`<button data-new="i:${g}.${i}" title="${esc(n)}" aria-label="${esc(n)}"><img src="assets/${esc(s)}" alt="" loading="lazy" draggable="false"></button>`).join('')}</div>`).join('')}`;
const buttons=()=>{$('undo').disabled=!undo.length;$('redo').disabled=!redo.length};buttons();
let shift=0;
function add(kind,pt){const e=make(kind),[w,h]=size(e);let[x,y]=pt||toWorld([palW()+(board.clientWidth-palW())/2+shift,board.clientHeight/2+shift]);if(!pt)shift=(shift+26)%130;
 const id=newId(e.k);e.x=Math.round(x-w/2);e.y=Math.round(y-h/2);setLink(null);change({[id]:e});setNode(id);if(cam.z<.4&&!pt){fit([id],.7)}
 const f=side.querySelector('[data-f=t]');if(f&&e.k!=='i'){f.focus({preventScroll:true});f.select()}}
let pg=null;
$('pal').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-new]');if(b&&!e.button){pg={k:b.dataset.new,x:e.clientX,y:e.clientY,t:b.title||b.textContent};b.setPointerCapture(e.pointerId)}});
$('pal').addEventListener('pointermove',e=>{if(!pg)return;if(!pg.el&&Math.hypot(e.clientX-pg.x,e.clientY-pg.y)>8){pg.el=document.createElement('div');pg.el.id='ghost';pg.el.textContent=pg.t;document.body.append(pg.el)}
 if(pg.el)pg.el.style.transform=`translate(${e.clientX+8}px,${e.clientY+8}px)`,pg.el.style.left=pg.el.style.top=0});
$('pal').addEventListener('pointerup',e=>{const p=pg;pg=null;if(!p?.el)return;p.el.remove();skip=true;setTimeout(()=>skip=false,0);const over=document.elementFromPoint(e.clientX,e.clientY);if(over?.closest('#board')&&!over.closest('#pal'))add(p.k,toWorld(at(e)))});
$('pal').addEventListener('pointercancel',()=>{pg?.el?.remove();pg=null});
let skip=false;
$('pal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||skip)return;if(b.id==='undo')doUndo();else if(b.id==='redo')doRedo();else if(b.id==='lk')setLink(st.link?null:{});else if(b.dataset.new)add(b.dataset.new)});

// связи: нажать на первый блок, потом на второй
function setLink(v){st.link=v;board.classList.toggle('linking',!!v);$('lk').setAttribute('aria-pressed',String(!!v));hint(v?(v.a?`Теперь нажми, куда ведёт стрелка от «${name(EL[v.a])}»`:'Нажми на блок, откуда идёт стрелка'):'')}
hooks.link=id=>{const e=EL[id];if(!e||isEdge(e)||e.k==='z')return;
 if(!st.link.a){st.node=id;all();return setLink({a:id})}
 const a=st.link.a;if(a===id)return;const same=EDGE.find(x=>x.a===a&&x.b===id);setLink(null);if(same)return setNode(same.id);
 const n=newId('e');change({[n]:{k:'e',a,b:id,t:''}});setNode(n);side.querySelector('[data-f=t]')?.focus()};

// перетаскивание и размер
hooks.grab=g=>{if(g.rs){g.id=st.node;g.set=[g.id]}else{const e=EL[g.id];g.set=e.k==='z'?[g.id,...ids(n=>inside(e,n))]:[g.id];if(st.node!==g.id){st.node=null}}
 g.from=Object.fromEntries(g.set.map(i=>[i,copy(EL[i])]))};
hooks.move=(g,dx,dy)=>{for(const i of g.set){const o=g.from[i];if(!EL[i])continue;EL[i]=g.rs?{...o,w:Math.max(o.k==='z'?120:o.k==='i'?40:80,Math.round(o.w+dx)),h:Math.max(o.k==='z'?90:40,Math.round(o.h+dy))}:{...o,x:Math.round(o.x+dx),y:Math.round(o.y+dy)}}index();draw()};
hooks.drop=g=>{const p=Object.fromEntries(g.set.filter(i=>EL[i]).map(i=>[i,copy(EL[i])]));if(Object.keys(p).length)change(p,null,g.from);all()};

// форма выбранного элемента
editPanel=(id,e)=>{const opt=['lapa','shoko','zhezha','stef','none'].map(o=>`<option value="${o}"${o===e.o?' selected':''}>${PEOPLE[o].n}</option>`).join('');
 let h=`<h2>${KIND[e.k]}</h2>`;if(e.k==='e')h+=`<p>${esc(name(EL[e.a]||{}))} → ${esc(name(EL[e.b]||{}))}</p>`;
 for(const[k,l]of FIELDS[e.k])h+=k==='main'||k==='plain'?`<label class="ck"><input type="checkbox" data-f="${k}"${e[k]?' checked':''}> ${l}</label>`:`<label for="f-${k}">${l}</label>`+(k==='o'?`<select id="f-o" data-f="o">${opt}</select>`:BIG[k]||(k==='t'&&e.k==='t')?`<textarea id="f-${k}" data-f="${k}" rows="${BIG[k]||5}">${esc(e[k])}</textarea>`:`<input id="f-${k}" data-f="${k}" value="${esc(e[k])}">`);
 if(e.k!=='e'&&e.k!=='z'){const l=EDGE.filter(x=>x.a===id||x.b===id);h+=`<h3>Связи</h3><ul class="links">${l.map(x=>`<li><button data-go1="${x.id}" style="--c:${css(EL[x.a===id?x.b:x.a].o)}">${x.a===id?'→ ':'← '}${esc(name(EL[x.a===id?x.b:x.a]))}<small>${esc(x.t)||'без подписи'}</small></button></li>`).join('')}</ul><div class="nav"><button data-from>Провести стрелку отсюда</button></div>`}
 return h+`<div class="nav">${e.k==='e'?'<button data-flip>Развернуть</button>':'<button data-dup>Копия</button>'}<button data-del>Удалить</button><button data-x>Готово</button></div>`};
side.addEventListener('input',e=>{const k=e.target.dataset.f,id=st.node;if(!k||!st.edit||!EL[id])return;change({[id]:{...EL[id],[k]:e.target.type==='checkbox'?e.target.checked:e.target.value}},id+k);if(k==='o')side.style.setProperty('--c',css(EL[id].o));draw()});
side.addEventListener('focusout',()=>{const u=undo.at(-1);if(u)u.tag=null});
side.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,id=st.node,x=EL[id];
 if(d.go1)setNode(d.go1);else if('from'in d){setLink({a:id})}else if('del'in d)remove(id);
 else if('dup'in d){const n=newId(x.k);change({[n]:{...x,x:x.x+40,y:x.y+40}});setNode(n)}
 else if('flip'in d){change({[id]:{...x,a:x.b,b:x.a}});all()}
 else if('rights'in d)$('rights').showModal();else if('logout'in d){if(store.dirty())status('Подожди, правки ещё сохраняются');else store.logout()}
 else if('cleardemo'in d){if(b.dataset.sure){undo=[];redo=[];buttons();store.clearDemo()}else{b.dataset.sure=1;b.textContent='Точно стереть?'}}});
addEventListener('keydown',e=>{if(!st.edit||document.querySelector('dialog[open]'))return;const f=/INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
 if(e.key==='Escape'&&st.link)return setLink(null);if(f)return;
 if((e.key==='Delete'||e.key==='Backspace')&&st.node&&EL[st.node]){e.preventDefault();remove(st.node)}
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?doRedo():doUndo()}if((e.ctrlKey||e.metaKey)&&e.code==='KeyY'){e.preventDefault();doRedo()}});

// режим правки и вход
function setEdit(on){st.edit=on;if(!on)setLink(null);document.body.classList.toggle('editing',on);$('pal').hidden=!on;const b=$('edit');b.textContent=on?'Готово':'Править';b.className=on?'pri':'';all()}
$('edit').onclick=()=>{if(st.edit)return setEdit(false);if(store.canEdit())return setEdit(true);$('lerr').textContent='';$('login').showModal()};
$('lgo').onclick=async()=>{const n=$('lname').value.trim(),k=$('lkey').value.trim();if(!n||!k){$('lerr').textContent='Заполни имя и ключ.';return}
 $('lgo').disabled=true;$('lerr').textContent='';const err=await store.login(n,k,$('lrem').checked);$('lgo').disabled=false;if(err){$('lerr').textContent=err;return}
 $('lkey').value='';$('login').close();setEdit(true);status('Вошли: '+n)};
$('login').querySelector('form').onsubmit=e=>{e.preventDefault();$('lgo').click()};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
{const o=encodeURIComponent(store.owner),url=(n,t)=>`https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('karta-'+n)}&description=${encodeURIComponent('Правка карты: '+t)}&target_name=${o}&expires_in=90&contents=write`;
 for(const el of document.querySelectorAll('.howkey'))el.innerHTML=`<p>Право на правку это ключ GitHub. Он открывает только репозиторий <code>${esc(store.repo)}</code>, и делает его владелец карты. Каждому человеку нужен свой ключ, тогда его можно отобрать отдельно.</p><h3>Выдать</h3><ol><li>Нажми, для кого ключ: ${[['stef','Стефа'],['lapa','Лапа'],['shoko','Шоко'],['zhezha','Жежа']].map(([n,t])=>`<a href="${url(n,t)}" target="_blank" rel="noopener">${t}</a>`).join(', ')}.</li><li>В Repository access выбери Only select repositories и отметь <code>${esc(store.repo)}</code>.</li><li>Проверь, что в Permissions у Contents стоит Read and write. Нажми Generate token.</li><li>Скопируй ключ и отправь человеку в личные сообщения. Второй раз GitHub его не покажет.</li></ol><h3>Отобрать</h3><p><a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">Открой список ключей</a> и нажми Delete рядом с ключом этого человека. Сохранять правки он больше не сможет.</p><p class="meta">Ключ действует 90 дней. Не выкладывай его в общий чат и в репозиторий.</p>`}

store.onItems=items=>{const typing=side.contains(document.activeElement)&&document.activeElement.dataset.f;if(g?.drag)return;setItems(items);if(st.node&&!EL[st.node]){st.node=null;all()}else if(typing)draw();else{const t=side.scrollTop;all();side.scrollTop=t}};
store.onLogout=()=>setEdit(false);
addEventListener('beforeunload',e=>{if(store.dirty())e.preventDefault()});
addEventListener('visibilitychange',()=>{if(!document.hidden)store.refresh(120000)});
setInterval(()=>{if(!document.hidden&&st.edit)store.refresh(40000)},45000);
setEdit(false);store.load().then?.(()=>{if(st.path<0&&!st.node&&!st.q)fit(st.role==='all'?null:ids(e=>e.o===st.role))});
}
