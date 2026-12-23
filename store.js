// Хранилище правок. На GitHub Pages это файл board.json в отдельном репозитории,
// в остальных местах пробный режим: правки остаются в этом браузере.
const store=(()=>{
 const host=location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
 const owner=CONFIG.owner||(host?host[1]:''),demo=!owner;
 const base=`https://api.github.com/repos/${owner}/${CONFIG.repo}`,url=`${base}/contents/${CONFIG.file}`;
 const KEY='karta-key',DRAFT='karta-draft',DEMO='karta-demo';
 const read=(s,k)=>{try{return JSON.parse(s.getItem(k))}catch{return null}},write=(s,k,v)=>{try{v===null?s.removeItem(k):s.setItem(k,JSON.stringify(v))}catch{}};
 let auth=demo?null:read(localStorage,KEY)||read(sessionStorage,KEY);
 let items={},pending=demo?{}:read(localStorage,DRAFT)||{},timer,busy=null,lastLoad=0;
 const api={demo,owner,repo:CONFIG.repo,onItems(){},onStatus(){},onLogout(){}};
 const head=()=>({Accept:'application/vnd.github+json',...(auth?{Authorization:'Bearer '+auth.key}:{})});
 const enc=o=>{const b=new TextEncoder().encode(JSON.stringify(o,null,1));let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
 const dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0))));
 const clean=o=>o&&typeof o.items==='object'&&o.items&&!Array.isArray(o.items)?o.items:{};
 // null у своего блока означает «удалён из исходной карты», у добавленного просто убирает запись
 const merge=(a,p)=>{const r={...a};for(const k in p)if(p[k]===null&&!api.isBase(k))delete r[k];else r[k]=p[k];return r};
 api.isBase=()=>false;
 api.name=()=>auth?.name||'';
 api.canEdit=()=>demo||!!auth;
 api.dirty=()=>!demo&&(Object.keys(pending).length>0||!!busy);

 async function fetchRemote(){
  const r=await fetch(url,{headers:head(),cache:'no-store'});
  if(r.status===404)return{items:{},sha:undefined};
  if(!r.ok)throw Object.assign(new Error('read'),{status:r.status});
  const j=await r.json();return{items:clean(dec(j.content)),sha:j.sha}}

 api.load=async()=>{
  if(demo){items=clean(read(localStorage,DEMO));api.onItems(items);return}
  lastLoad=Date.now();
  try{items=(await fetchRemote()).items}
  catch(e){
   if(e.status===401){drop();return api.load()}
   try{ // у гостей GitHub ограничивает число запросов, тогда берём запасной адрес
    const r=await fetch(`https://raw.githubusercontent.com/${owner}/${CONFIG.repo}/HEAD/${CONFIG.file}`,{cache:'no-store'});
    if(r.ok)items=clean(await r.json());else if(r.status!==404)throw 0}
   catch{api.onStatus('Не удалось загрузить свежие правки','bad')}}
  api.onItems(merge(items,pending));if(auth&&Object.keys(pending).length)plan(500)};

 function drop(){auth=null;write(localStorage,KEY,null);write(sessionStorage,KEY,null);clearTimeout(timer);api.onLogout()}
 api.logout=()=>{drop();api.onStatus('')};

 // Ключ проверяем делом: пробуем создать пустую заготовку в репозитории. Карту это не меняет.
 api.login=async(name,key,remember)=>{
  let r;const h={Accept:'application/vnd.github+json',Authorization:'Bearer '+key};
  try{r=await fetch(base+'/git/blobs',{method:'POST',headers:h,body:JSON.stringify({content:'karta',encoding:'utf-8'})})}
  catch{return'Не получилось связаться с GitHub. Проверь интернет.'}
  if(r.status===401)return'Ключ неверный, просрочен или отозван.';
  if(r.status===409)return`Репозиторий ${CONFIG.repo} пустой. Добавь в него любой файл, например README.`;
  if(!r.ok)return`Этот ключ не даёт права менять ${owner}/${CONFIG.repo}. Проверь, что репозиторий есть, выбран в ключе и у Contents стоит Read and write.`;
  auth={name,key};write(remember?localStorage:sessionStorage,KEY,auth);await api.load();return''};

 function plan(ms=2500){clearTimeout(timer);timer=setTimeout(flush,ms)}
 api.set=patch=>{
  if(demo){items=merge(items,patch);write(localStorage,DEMO,{items});return}
  Object.assign(pending,patch);write(localStorage,DRAFT,{...busy,...pending});api.onStatus('Сохраняю…');plan()};
 async function flush(){
  if(busy||!auth||!Object.keys(pending).length)return;
  const sent=pending;pending={};busy=sent;let ok=false,err;
  for(let i=0;i<5&&!ok;i++){
   try{const cur=await fetchRemote(),next=merge(cur.items,sent);
    const r=await fetch(url,{method:'PUT',headers:head(),body:JSON.stringify({message:`${auth.name}: правки карты (${Object.keys(sent).length})`,content:enc({v:1,items:next}),...(cur.sha?{sha:cur.sha}:{})})});
    if(r.ok){items=next;ok=true}
    else if(r.status===409||r.status===422){err=r.status;await new Promise(f=>setTimeout(f,400*(i+1)))} // кто-то сохранил раньше: читаем заново и накладываем своё
    else{err=r.status;break}}
   catch(e){err=e.status||0;break}}
  busy=null;
  if(ok){write(localStorage,DRAFT,Object.keys(pending).length?pending:null);api.onItems(merge(items,pending));api.onStatus(Object.keys(pending).length?'Сохраняю…':'Сохранено');if(Object.keys(pending).length)plan();return}
  pending={...sent,...pending};write(localStorage,DRAFT,pending);
  if(err===401){drop();api.onStatus('Ключ больше не действует. Правки не сохранены.','bad')}
  else if(err===403||err===404)api.onStatus('GitHub не разрешил сохранить. Проверь права ключа.','bad');
  else{api.onStatus('Нет связи, попробую ещё раз','bad');plan(10000)}}
 api.refresh=age=>{if(!demo&&!busy&&!Object.keys(pending).length&&Date.now()-lastLoad>age)return api.load()};
 api.clearDemo=()=>{items={};write(localStorage,DEMO,null);api.onItems(items)};
 return api})();
