'use strict';
const $=id=>document.getElementById(id),home=$('home'),arena=$('arena'),modal=$('modal'),hud=$('hud'),board=$('board'),ctx=board.getContext('2d');
const key='territoryWars-v1',range=n=>Array.from({length:n},(_,i)=>i),clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const fresh=()=>({version:1,lang:0,coins:0,cleared:0,won:0,lost:0,captured:0,seconds:0,record:0,up:[0,0,0,0],owned:[[0],[0],[0],[0]],wear:[0,0,0,0],
 music:30,sfx:50,quality:1,fps:60,light:0,vibe:1,mute:0});
function validate(v){
 if(!v||v.version!==1)throw Error();
 const val=(x,max=1e9)=>{if(!Number.isInteger(x)||x<0||x>max)throw Error();return x};
 let p=fresh(),max={lang:1,cleared:300,music:100,sfx:100,quality:1,light:1,vibe:1,mute:1};
 for(let k in p)if(typeof p[k]==='number')p[k]=val(v[k],max[k]);
 if(![30,60].includes(p.fps))throw Error();
 for(let [i,num] of [30,20,15,6].entries()){
   p.up[i]=val(v.up[i],10);p.wear[i]=val(v.wear[i],num-1);
   if(!Array.isArray(v.owned[i])||v.owned[i].length>num)throw Error();
   p.owned[i]=v.owned[i].map(n=>val(n,num-1));if(!p.owned[i].includes(p.wear[i]))throw Error();
 }
 return p;
}
let P=fresh(),timer;
try{if(localStorage.getItem(key))P=validate(JSON.parse(localStorage.getItem(key)))}catch{}
const L=(ru,en)=>P.lang?en:ru;
function toast(msg){$('toast').textContent=msg;$('toast').className='visible';clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',2150)}
function save(){try{localStorage.setItem(key,JSON.stringify(P))}catch{toast(L('Сохранение недоступно','Storage unavailable'))}}
const worlds=()=>L(['Зелёные равнины','Пустыня','Снежные земли','Тропические острова','Вулканические земли','Древние королевства','Киберпанк','Космические колонии','Неоновый мир','Империя завоевателей'],['Green Plains','Desert','Snow Lands','Tropical Islands','Volcanic Isles','Ancient Kingdoms','Cyberpunk','Space Colonies','Neon World','Empire of Conquerors']);
const colors=['#2674ff','#db4051','#13ac70','#9751e3','#ed8b2e','#da399a','#08b8c5','#dec12e','#1438b2','#1b91ba','#8b2538','#ff7b82','#8f52fc','#3dba94','#90ba22','#8e542d','#ff914e','#fdc78b','#ff6fbe','#ad306e','#823ba3','#75adef','#ffa409','#00c698','#7f8741','#463cec','#7fce59','#05a4ed','#53b2b4','#aabbcc'];
const symbols=['●','◆','▲','★','✦','▰','■','✚','✧','⬟','✿','◈','✶','✖','✪','❖','✸','◉','❂','✷'];
const cost=[35,55,60,90];
let g=null,mode,paused=false,started=false,sel=[],drag=null,frac=.75,speed=1,panel='',page=0,storeCat=0,quick={world:0,bots:2,d:1},cacheReady=false,round=1;
const level=()=>Math.min(P.cleared+1,300),levelName=i=>L('Уровень ','Level ')+i;
const btn=(a,t,c='',extra='')=>'<button data-a="'+a+'" class="'+c+'" '+extra+'>'+t+'</button>';
const circle=(a,i,t)=>btn(a,icon(i,22),'round','aria-label="'+t+'" title="'+t+'"');
const balance=()=>'<span class="wallet">'+icon('coin',30)+P.coins+'</span>';
const locked=flag=>flag?'disabled':'';
const duration=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
let music=new Audio('./sea.mp3'),ac,gain,buffer;
music.loop=true;
function audioStart(){
 try{
   if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.connect(ac.destination);
     if(location.protocol!=='file:'||music.src.startsWith('data:')){let source=ac.createMediaElementSource(music);source.connect(gain)}else music.volume=P.music/100}
   if(ac.state==='suspended')ac.resume();
   gain.gain.value=P.music/100*(P.mute?0:.65);
   if(P.music&&!P.mute&&music.paused&&!document.hidden)music.play().catch(()=>{});
   if(!P.music||P.mute||document.hidden)music.pause();
 }catch{}
}
function sfx(kind){
 if(!ac||P.mute||!P.sfx)return;
 const notes={click:[510],sail:[280,430],hit:[105],fight:[146,97],take:[478,685,830],win:[330,495,660,825,990],loss:[365,310,215,155]};
 (notes[kind]||notes.click).forEach((freq,i)=>{
   let a=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+i*(kind==='win'||kind==='loss'?.15:.07),long=kind==='click'?.098:.24;
   a.type=freq<150?'sawtooth':'sine';a.frequency.setValueAtTime(freq,t);a.frequency.exponentialRampToValueAtTime(freq*(freq<150?.3:1.04),t+long);
   v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(P.sfx*.0016,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+long);
   a.connect(v);v.connect(ac.destination);a.start(t);a.stop(t+long+.02);
 });
}
function theme(){document.body.classList.toggle('day',!!P.light);$('sky').className=P.light?'':'night';document.documentElement.lang=P.lang?'en':'ru'}
function menu(){
 theme();home.inert=arena.inert=false;home.hidden=false;arena.hidden=true;modal.hidden=true;panel='';g=null;paused=false;
 home.innerHTML='<div class="top">'+balance()+'<div class="util">'+circle('help','help',L('Как играть','How to play'))+circle('sound',P.mute?'mute':'sound',L('Звук','Sound'))+circle('settings','settings',L('Настройки','Settings'))+'</div></div>'+
 '<div class="main">'+logo+btn('play',icon('play')+'<span><b>'+L('ИГРАТЬ','PLAY')+'</b><small>'+levelName(level())+'</small></span>','play gold')+
 '<div class="pair">'+btn('levels',icon('map')+L('Уровни','Levels'))+btn('quick',icon('bolt')+L('Быстрый бой','Quick match'))+'</div></div>'+
 '<div class="dock">'+['up','shield','trophy','stats'].map((m,i)=>btn(m,icon(m,30)+L(['Улучшения','Облики','Награды','Статистика'],['Upgrades','Skins','Awards','Stats'])[i])).join('')+'</div>';
}
function box(name,title,inside,close=true){
 panel=name;home.inert=arena.inert=true;modal.hidden=false;
 modal.innerHTML='<div class="panel" role="dialog" aria-modal="true"><header class="spread"><h2>'+title+'</h2>'+(close?circle('close','close',L('Закрыть','Close')):'')+'</header>'+inside+'</div>';
}
const row=(a,b)=>'<div class="row"><span>'+a+'</span>'+b+'</div>';
const options=(id,names,v)=>'<select aria-label="'+id+'" data-k="'+id+'">'+names.map((n,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+n+'</option>').join('')+'</select>';
function badges(){return [
 [P.won,1,L('Первая победа','First victory')],[P.captured,50,L('Взять 50 крепостей','Take 50 forts')],[P.won,20,L('Выиграть 20 боёв','Win 20 battles')],
 [P.cleared,30,L('Покорить первый мир','Conquer the first world')],[P.owned.flat().length-4,5,L('Собрать 5 обликов','Collect 5 skins')],
 [P.up.reduce((a,b)=>a+b),40,L('Улучшить всё до предела','Max out all upgrades')],[P.cleared,300,L('Властелин морей','Master of the seas')]]}
function open(k){
 if(g){paused=true;drag=null}
 switch(k){
 case 'levels':box(k,L('Кампания','Campaign'),'<div class="spread">'+btn('back',icon('prev',20),'round',locked(page===0))+'<div><strong>'+L('Мир ','World ')+(page+1)+'/10</strong><h3>'+worlds()[page]+'</h3></div>'+btn('forward',icon('next',20),'round',locked(page===9))+'</div><div class="levels">'+range(30).map(i=>{
   let n=page*30+i+1;return btn('map:'+n,n,n<=P.cleared?'done':n===level()?'gold':'',locked(n>level()))
 }).join('')+'</div><p>'+L('Золотая рамка — сложный бой','Gold border means a hard battle')+'</p>'+btn('endless',icon(P.cleared===300?'infinity':'lock')+L('Бесконечный режим','Endless mode'))+'<div class="small" style="margin-top:10px">'+L('После 300 уровней','After 300 levels')+'</div>');break;
 case 'quick':box(k,L('Быстрый бой','Quick match'),row(L('Мир','World'),options('world',worlds(),quick.world))+row(L('Соперники','Opponents'),options('bots',range(7).map(n=>n+1),quick.bots-1))+row(L('Сложность','Difficulty'),options('d',L(['Легко','Обычно','Сложно'],['Easy','Normal','Hard']),quick.d))+'<div class="stack">'+btn('battle',icon('play')+L('В бой','Fight'),'gold')+'</div>');break;
 case 'up':box(k,L('Улучшения','Upgrades'),balance()+range(4).map(i=>{
 let n=P.up[i],price=(n+1)*25;
 return row(L(['Стартовые войска','Производство','Скорость флота','Вместимость'],['Initial troops','Production','Fleet speed','Capacity'])[i]+' <strong>'+n+'/10</strong><br><small>'+L(['+3 в начале боя','+6% к приросту','+0,055 участка/с','+8 в гарнизоне'],['+3 at the start','+6% per tier','+0.055 units/s','+8 per fort'])[i]+'</small>',btn('buy:'+i,n===10?'MAX':price+icon('coin',20),'buy '+(n<10&&P.coins>=price?'gold':''),locked(n===10)))
 }).join('')+'<p>'+L('Побеждай в боях, чтобы заработать монеты.','Win battles to earn coins.')+'</p>');break;
 case 'shield':{
 let c=storeCat;box(k,L('Облики','Skins'),balance()+'<div class="tabs">'+L(['Цвет','Флот','Захват','Замки'],['Color','Fleet','Capture','Forts']).map((t,i)=>btn('cat:'+i,t,c===i?'active':'')).join('')+'</div><div class="swatches">'+range([30,20,15,6][c]).map(i=>{
 let own=P.owned[c].includes(i),color=c===0?colors[i]:c===3?['#6a96d7','#ddab3c','#9577de','#31c999','#fa808e','#cddbee'][i]:colors[P.wear[0]];
 return btn('skin:'+i,'<i style="background:'+color+'">'+(c===1?symbols[i]:c===2?symbols[(i+3)%20]:c===3?'♜':'')+'</i>'+(own?icon('check',14):'<span>'+cost[c]+' '+icon('coin',13)+'</span>'),P.wear[c]===i?'chosen':'')
 }).join('')+'</div><small>'+L('Нажми на облик, чтобы купить или надеть его.','Tap a style to buy or equip it.')+'</small>');break}
 case 'trophy':box(k,L('Достижения','Achievements'),badges().map(([v,n,t])=>row(icon(v>=n?'trophy':'lock',21)+' '+t,'<strong>'+Math.min(v,n)+'/'+n+'</strong>')).join(''));break;
 case 'stats':box(k,L('Статистика','Stats'),[P.cleared+' / 300',P.won,P.lost,P.captured,duration(P.seconds),P.record].map((v,i)=>row(L(['Пройдено','Победы','Поражения','Захвачено крепостей','Время в боях','Рекорд в бесконечном режиме'],['Completed','Wins','Losses','Forts taken','Battle time','Endless record'])[i],'<strong>'+v+'</strong>')).join(''));break;
 case 'settings':box(k,L('Настройки','Settings'),
 row(L('Язык','Language'),options('lang',['Русский','English'],P.lang))+
 ['music','sfx'].map((s,i)=>row(L(['Музыка','Эффекты'][i],['Music','Effects'][i])+' <strong id="'+s+'num">'+P[s]+'%</strong>','<input type="range" aria-label="'+s+'" data-k="'+s+'" value="'+P[s]+'">')).join('')+
 row(L('Графика','Graphics'),options('quality',L(['Экономная','Высокая'],['Low','High']),P.quality))+
 row('FPS',options('fps',[30,60],P.fps===60?1:0))+row(L('Тема','Theme'),options('light',L(['Тёмная','Светлая'],['Dark','Light']),P.light))+
 row(L('Вибрация','Vibration'),'<input type="checkbox" aria-label="Vibration" data-k="vibe" '+(P.vibe?'checked':'')+('vibrate' in navigator?'':' disabled')+'>')+
 '<p id="cache">'+cacheText()+'</p>'+(g?'':'<div class="tabs">'+btn('export',L('Экспорт','Export'))+btn('import',L('Импорт','Import'))+'</div>'+btn('reset',L('Сбросить прогресс','Reset progress'),'danger')));break;
 case 'help':box(k,L('Как играть','How to play'),'<div style="text-align:left">'+L([
 'Проведи от своего замка с короной к соседнему по пунктирному пути. Бой начнётся с первого приказа.',
 'Число под замком — его гарнизон. Отправь больше войск, чем у защитника. Серые замки нейтральны и не растут.',
 'Касайся своих замков по очереди или нажми корону, чтобы выбрать все. Затем коснись цели. Перетащи отряд на свой остров для подкрепления.',
 'По своим островам можно пройти дальше. Встречные отряды сражаются в море. Кнопки процентов задают долю отправляемых войск.',
 'Захвати все острова и разбей оставшийся вражеский флот. Масштаб меняется кнопками + и −. Перемещай карту за воду.'
 ],['Drag from your crowned castle to a connected island. The battle begins on your first order.','Numbers show garrisons. Send more than the defenders. Neutral gray forts do not grow.','Tap your forts in sequence or use the crown to select all, then tap a target. Drag to a friendly fort to reinforce it.','Travel through friendly islands. Opposing fleets clash at sea. Choose a percentage of the garrison to send.','Take all islands and defeat all enemy fleets. Use + or − to zoom. Drag water to pan.']).map((t,i)=>'<p><strong>'+(i+1)+'.</strong> '+t+'</p>').join('')+'</div>'+btn('close',L('Понятно','Got it'),'gold'));break;
 case 'pause':box(k,L('Пауза','Paused'),'<h3>'+worlds()[g.cfg.world]+'</h3><div class="stack">'+btn('resume',icon('play')+L('Продолжить','Resume'),'gold')+btn('retry',icon('reset')+L('Заново','Restart'))+btn('help',icon('help')+L('Как играть','How to play'))+btn('settings',icon('settings')+L('Настройки','Settings'))+btn('home',icon('home')+L('Главное меню','Main menu'))+'</div>');break;
 case 'reset':box(k,L('Сбросить прогресс?','Reset progress?'),'<p>'+L('Удалятся все монеты, победы и улучшения на этом устройстве.','Coins, wins and upgrades will be deleted from this device.')+'</p><div class="tabs">'+btn('settings',L('Отмена','Cancel'))+btn('erase',L('Удалить','Delete'),'danger')+'</div>');break;
 }
}
function closePanel(){
 if(panel==='result')return;
 if(g&&panel!=='pause')return open('pause');
 if(!g)return menu();
 paused=false;panel='';arena.inert=false;modal.hidden=true;buildHUD();resize();
}
function run(cfg,m){
 mode=m;g=War.create(cfg,P.up);sel=[];drag=null;started=paused=false;lag=0;speed=1;frac=.75;panel='';
 modal.hidden=home.hidden=true;arena.hidden=false;arena.inert=false;
 setupArt();buildHUD();resize();resetView();particles=[];
}
function randomCfg(endless){
 const d=endless?Math.min(1,.55+round*.045):[0,.43,1][quick.d];
 const bots=endless?Math.min(7,2+Math.floor(round/2)):quick.bots;
 return {level:0,boss:false,seed:Math.floor(Math.random()*2**31),bots,difficulty:d,world:endless?(round-1)%10:quick.world,cols:bots>4?7:5,rows:bots>4?4:3};
}
function finish(){
 paused=true;
 let win=g.result==='win',k=g.cfg.level,newWin=win&&k===P.cleared+1;
 let gold=win?(newWin?45+(g.cfg.boss?45:0):15+g.cfg.bots*2):0;
 P.coins+=gold;P.captured+=g.captures;P.seconds+=Math.round(g.time);
 if(win){P.won++;if(newWin)P.cleared=k;if(mode==='endless')P.record=Math.max(round,P.record)}else P.lost++;
 save();sfx(g.result);vibrate(win?80:150);
 box('result',k?levelName(k):worlds()[g.cfg.world],icon(win?'trophy':'shield',66)+'<h1 class="win">'+(win?L('Победа!','Victory!'):L('Поражение','Defeat'))+'</h1><p>'+duration(g.time)+' · '+L('Захвачено островов — ','Islands captured — ')+g.captures+'</p>'+
 (win?'<div class="center">'+icon('coin',30)+' +'+gold+'</div>':'')+'<div class="stack">'+
 btn(win?'next':'retry',win?(k===300?L('Бесконечный режим','Endless mode'):k?L('Следующий уровень','Next level'):L('Следующий бой','Next battle')):L('Повторить','Try again'),'gold')+
 btn('home',L('Главное меню','Main menu'))+'</div>',false);
 modal.firstElementChild.classList.add(win?'celebrate':'fallen');
}
function vibrate(n){if(P.vibe&&navigator.vibrate)navigator.vibrate(n)}
function poor(){toast(L('Не хватает монет. Выиграй ещё один бой!','Need more coins. Win another battle!'))}
let pending;
$('file').onchange=async e=>{
 try{
  let f=e.target.files[0];if(!f)return;if(f.size>32000)throw Error();
  pending=validate(JSON.parse(await f.text()));
  box('confirm',L('Заменить прогресс?','Replace progress?'),'<p>'+levelName(Math.min(300,pending.cleared+1))+' · '+pending.coins+' '+icon('coin',18)+'</p>'+btn('replace',L('Восстановить','Restore'),'gold'));
 }catch{toast(L('Не удалось прочитать сохранение','Invalid save'))}finally{e.target.value=''}
};
modal.oninput=e=>{
 let t=e.target,k=t.dataset.k;if(!k)return;
 let v=Number(t.value);
 if(panel==='quick'){quick[k]=k==='bots'?v+1:v;return}
 P[k]=k==='vibe'?+t.checked:k==='fps'?[30,60][v]:v;
 if(k==='music'||k==='sfx'){$(k+'num').textContent=v+'%';P.mute=0;audioStart()}
 save();theme();
 if(k==='lang')open('settings');
 if(g)resize();
};
document.addEventListener('click',e=>{
 let button=e.target.closest('button[data-a]');if(!button)return;
 let [a,id]=button.dataset.a.split(':'),i=+id;
 audioStart();sfx('click');
 switch(a){
 case 'close':case 'resume':closePanel();break;
 case 'home':menu();break;
 case 'play':run(War.scenario(level()),'campaign');break;
 case 'map':if(i<=level())run(War.scenario(i),'campaign');break;
 case 'levels':page=Math.floor((level()-1)/30);open(a);break;
 case 'back':case 'forward':page=clamp(page+(a==='back'?-1:1),0,9);open('levels');break;
 case 'battle':run(randomCfg(false),'quick');break;
 case 'endless':if(P.cleared===300){round=1;run(randomCfg(true),'endless')}else toast(L('Сначала пройди кампанию','Finish the campaign first'));break;
 case 'retry':run(g.cfg,mode);break;
 case 'next':
   if(mode==='quick')run(randomCfg(false),'quick');
   else if(mode==='endless'||g.cfg.level===300){round=mode==='endless'?round+1:1;run(randomCfg(true),'endless')}
   else run(War.scenario(g.cfg.level+1),mode);break;
 case 'buy':{
   let price=25*(1+P.up[i]);if(P.coins<price)return poor();P.up[i]++;P.coins-=price;save();open('up');break}
 case 'cat':storeCat=i;open('shield');break;
 case 'skin':{
   let c=storeCat;if(!P.owned[c].includes(i)){if(P.coins<cost[c])return poor();P.coins-=cost[c];P.owned[c].push(i)}
   P.wear[c]=i;save();open('shield');break}
 case 'sound':P.mute=1-P.mute;save();audioStart();menu();break;
 case 'export':{
   let link=document.createElement('a');link.download='TerritoryWars.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(P)],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);break}
 case 'import':$('file').click();break;
 case 'replace':P=pending;save();audioStart();menu();break;
 case 'erase':P=fresh();save();audioStart();menu();break;
 case 'frac':frac=i/100;buildHUD();break;
 case 'all':{
   let own=g.nodes.filter(n=>!n.owner).map(n=>n.id);sel=sel.length===own.length?[]:own;refreshHint();break}
 case 'speed':speed=speed===1?2:1;button.textContent=speed+'×';break;
 case 'zoom':zoomBy(i);break;
 default:open(a);
 }
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&g&&!paused)open('pause');if(ac)audioStart()
});
window.onkeydown=e=>{
 if(e.key==='Escape'){if(panel)closePanel();else if(g)open('pause')}
 if(g&&!paused&&e.key.toLowerCase()==='a')$('hud').querySelector('[data-a="all"]').click();
};
function buildHUD(){
 hud.innerHTML='<div class="top"><div class="util">'+circle('pause','pause',L('Пауза','Pause'))+'<div class="badge">'+(g.cfg.boss?icon('trophy',18):'')+(g.cfg.level?levelName(g.cfg.level):mode==='endless'?'∞ '+round:L('Быстрый бой','Quick match'))+'</div></div><div id="meter"></div><div class="util"><span class="badge" id="clock"></span>'+btn('speed',speed+'×','round')+'</div></div>'+
 '<div class="bottom">'+circle('all','all',L('Выбрать все','Select all'))+'<div class="tabs">'+[25,50,75,100].map(n=>btn('frac:'+n,n+'%',n/100===frac?'active':'')).join('')+'</div>'+circle('zoom:-1','minus',L('Отдалить','Zoom out'))+circle('zoom:1','plus',L('Приблизить','Zoom in'))+'</div><div id="hint" class="hint"></div>';
 updateHUD();refreshHint();
}
function updateHUD(){
 $('clock').textContent=duration(g.time);
 let data=team.map((c,i)=>g.nodes.filter(n=>n.owner===i).length);
 $('meter').innerHTML=data.map((n,i)=>n?'<div style="background:'+team[i]+';width:'+n/g.nodes.length*100+'%"></div>':'').join('');
}
function refreshHint(){
 let h=$('hint');h.hidden=started&&!sel.length;
 h.textContent=sel.length?L('Выбрано — ','Selected — ')+sel.length+L('. Укажи цель','. Choose a target'):L('Проведи от замка с короной к соседнему острову','Drag from your crowned castle to a nearby island');
}
const cacheText=()=>cacheReady?L('Игра сохранена для офлайн-запуска','Ready to play offline'):location.protocol==='file:'?L('Локальная версия','Local edition'):L('Офлайн-копия ещё не готова','Offline cache not ready');
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(async reg=>{
   cacheReady=!!reg.active&&reg.scope===new URL('./',location.href).href&&await caches.has('tw-v2-'+reg.scope);
   if($('cache'))$('cache').textContent=cacheText()
 }).catch(()=>{});
}
// Render a cached ocean, then dynamic sea lanes, fleets, and heraldry.
let team=[],sprites=[],points=[],W=0,H=0,dpr=1,R=0,zoom=1,zGoal=1,pan={x:0,y:0},sea,particles=[],glints=[],ready=false;
const castle=new Image();
castle.onload=()=>{ready=true;if(g)setupArt()};
castle.src='./castle.webp';
const palettes=[
 ['#096ba4','#1cc4ca','#75edce'],['#176f92','#38c1b6','#fbcd78'],['#376eb2','#72bce7','#deffff'],
 ['#007f97','#07d3b1','#b2f498'],['#361d42','#99403d','#ffae47'],['#213c71','#46849b','#fbc978'],
 ['#211946','#483492','#10efec'],['#060d29','#252356','#9397f5'],['#270b57','#743093','#ff56d7'],['#0d2642','#326e85','#ffd460']
];
function rgb(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
function setupArt(){
 const own=colors[P.wear[0]];team=[own];
 for(let c of colors){
   if(team.every(v=>Math.hypot(...rgb(v).map((a,i)=>a-rgb(c)[i]))>92))team.push(c);
   if(team.length>g.cfg.bots)break
 }
 while(team.length<=g.cfg.bots){
   const score=c=>Math.min(...team.map(v=>Math.hypot(...rgb(v).map((a,i)=>a-rgb(c)[i]))));
   team.push(colors.slice().sort((a,b)=>score(b)-score(a))[0]);
 }
 if(!ready)return;
 sprites=[];
 for(let i=-1;i<team.length;i++){
   let c=document.createElement('canvas'),s=244;c.width=c.height=s;
   let a=c.getContext('2d');a.drawImage(castle,0,0,s,s);
   let im;
   try{im=a.getImageData(0,0,s,s)}catch{sprites[i]=c;continue}
   let b=im.data,t=rgb(team[i]||'#818d9c'),world=g.cfg.world;
   for(let p=0;p<b.length;p+=4){
     let r=b[p],green=b[p+1],blue=b[p+2];
     if(!b[p+3])continue;
     if(blue>r*1.16&&blue>green*1.09){
       let light=Math.min(1,blue/240),white=Math.max(0,(green-86)/180);
       for(let j=0;j<3;j++)b[p+j]=light*t[j]+(255-t[j])*white;
     }else if(green>blue*1.5&&green>r*1.035&&world){
       let leaf=rgb(['#75ab23','#edb856','#d4f8ff','#23c778','#cc602b','#b6a135','#28efcd','#8e7ae6','#ff55ce','#f7c144'][world]);
       for(let j=0;j<3;j++)b[p+j]=leaf[j]*green/184;
     }else if(i===0&&P.wear[3]&&r>green&&green>blue&&blue>80){
       let wall=rgb(['#ffead5','#ffd04e','#bda2ff','#71eac4','#ff817d','#c8ebff'][P.wear[3]]);
       for(let j=0;j<3;j++)b[p+j]=wall[j]*r/240;
     }
   }
   a.putImageData(im,0,0);sprites[i]=c;
 }
}
function resize(){
 if(!g)return;
 W=arena.clientWidth;H=arena.clientHeight;dpr=Math.min(devicePixelRatio,P.quality?2:1.1);
 board.width=W*dpr;board.height=H*dpr;
 let p=W<H,short=H<510&&!p,top=hud.querySelector('.top').getBoundingClientRect().bottom+(W<=670?28:10);
 let bottom=hud.querySelector('.bottom').getBoundingClientRect().top-(short?31:55);
 if(bottom-top<120){top=46;bottom=H-62}
 let raw=g.nodes.map(n=>p?{x:n.y,y:-n.x}:{x:n.x,y:n.y});
 let xs=raw.map(n=>n.x),ys=raw.map(n=>n.y),left=Math.min(...xs),right=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys);
 let maxW=Math.min(W,(bottom-top)*(p?1.35:2.52));
 let dx=maxW/(right-left+1.32),dy=(bottom-top)/(hi-lo+1.46);
 let min=Infinity;
 for(let a of raw)for(let b of raw)if(a!==b)min=Math.min(min,Math.hypot((a.x-b.x)*dx,(a.y-b.y)*dy));
 R=Math.min(94,min*.388,dy*.54,dx*.54);
 points=raw.map(n=>({x:W/2+(n.x-(left+right)*.5)*dx,y:(top+bottom)/2+R*.08+(n.y-(hi+lo)*.5)*dy}));
 makeSea();
}
function makeSea(){
 let r=War.rand(g.cfg.seed),w=g.cfg.world,p=palettes[w],dark=w>=6&&w<9;
 sea=document.createElement('canvas');sea.width=board.width;sea.height=board.height;
 let c=sea.getContext('2d');c.scale(dpr,dpr);
 let fade=c.createLinearGradient(0,0,W*.28,H);
 fade.addColorStop(0,p[0]);fade.addColorStop(.52,p[1]);fade.addColorStop(1,p[0]);
 c.fillStyle=fade;c.fillRect(0,0,W,H);
 for(let i=0;i<80;i++){
   let x=W*r(),y=H*r(),s=r()*W*.2;
   let f=c.createRadialGradient(x,y,0,x,y,s);f.addColorStop(0,p[2]+'29');f.addColorStop(1,p[2]+'00');
   c.fillStyle=f;c.fillRect(x-s,y-s,2*s,2*s)
 }
 c.lineCap='round';
 for(let i=0;i<W*H/470;i++){
   let x=r()*W,y=r()*H,s=r()*15+2;
   c.strokeStyle=r()<.5?'#ffffff20':'#082b5114';c.lineWidth=1+r()*1.7;c.beginPath();c.moveTo(x,y);
   if(dark&&w!==6)c.lineTo(x+1.2,y+1);
   else c.quadraticCurveTo(x+s*.5,y+2,x+s,y);c.stroke()
 }
 glints=range(Math.floor(W*H/5300)).map(()=>[r()*W,r()*H,r()*7]);
 if(w===6||w===8){c.strokeStyle=p[2]+'29';c.lineWidth=1;for(let x=0;x<W+H;x+=45){c.beginPath();c.moveTo(x,0);c.lineTo(x-H,H);c.stroke()}}
 // Small rock clusters and foamy shoals, clear of navigable islands.
 for(let i=0;i<34;i++){
   let x=r()*W,y=r()*H,s=r()*13+4;
   if(points.some(v=>Math.hypot(x-v.x,y-v.y)<R*1.85+24))continue;
   c.fillStyle=p[2]+'39';c.beginPath();c.ellipse(x,y,s*2,s*.85,0,0,7);c.fill();
   for(let j=0;j<3;j++){
     let u=x+s*(j-1)*.86,v=y+r()*5,z=(j===1?1:.5)*s;
     c.fillStyle='#efffff8c';c.beginPath();c.ellipse(u,v,z*.91,z*.44,0,0,7);c.fill();
     c.fillStyle=dark?'#352458':w===2?'#dadff5':'#40657a';
     c.beginPath();c.moveTo(u-z*.8,v);c.lineTo(u-z*.3,v-z*.82);c.lineTo(u+z*.31,v-z);c.lineTo(u+z*.74,v);c.fill();
     c.fillStyle='#fff7';c.lineTo(u-z*.3,v-z*.82);c.lineTo(u+z*.31,v-z);c.fill();
   }
 }
}
function resetView(){zoom=zGoal=1;pan={x:0,y:0}}
function zoomBy(dir){zGoal=clamp(zGoal+.4*dir,1,2.6);if(zGoal===1)pan={x:0,y:0}}
function toScreen(v){return {x:W*.5+(v.x-W*.5)*zoom+pan.x,y:H*.5+(v.y-H*.5)*zoom+pan.y}}
function pt(id){return toScreen(points[id])}
const tau=2*Math.PI;
function oval(x,y,w,h,fill,line,width=1){
 ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke()}
}
function path(a,b,color,width,dots=[]){
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dots);ctx.stroke();ctx.setLineDash([])
}
function label(t,x,y,size,fill='#fff',stroke='#092952',weight=3){
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+size+'px Royal,Arial,sans-serif';
 if(stroke){ctx.lineWidth=weight;ctx.strokeStyle=stroke;ctx.strokeText(t,x,y)}
 ctx.fillStyle=fill;ctx.fillText(t,x,y)
}
function position(s){
 let a=pt(s.from),b=pt(s.to);return {x:a.x+(b.x-a.x)*s.t,y:a.y+(b.y-a.y)*s.t}
}
function effect(name,n){
 let take=name==='take',p=name==='fight'?position(n):pt(n.id),color=team[n.owner]||'#fff';
 if(name!=='take'||!n.owner)sfx(name);
 if(take&&!n.owner)vibrate(23);
 let num=(take?28:13)*(P.quality?1:.4);
 for(let i=0;i<num;i++){
   let t=i/num*tau,d=(30+Math.random()*110)*(take?1:.6);
   particles.push({x:p.x,y:p.y,vx:Math.cos(t)*d,vy:Math.sin(t)*d-50,age:0,color:i%2?color:'#fff4a4',symbol:take&&n.owner===0?symbols[P.wear[2]+3]:'✦'});
 }
}
function draw(time,delta){
 zoom+=(zGoal-zoom)*Math.min(1,delta*11);
 let r=R*zoom;
 pan.x=clamp(pan.x,-W*(zoom-1)/2,W*(zoom-1)/2);pan.y=clamp(pan.y,-H*(zoom-1)/2,H*(zoom-1)/2);
 ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(sea,0,0);ctx.scale(dpr,dpr);ctx.lineJoin=ctx.lineCap='round';
 if(P.quality)for(let [x,y,t] of glints){
   let a=Math.sin(time*1.8+t);if(a<.68)continue;
   ctx.globalAlpha=(a-.68)*2.1;oval(x,y+(a-.6)*3,3,1,'#fff');oval(x,y+(a-.6)*3,1,3,'#fff')
 }
 ctx.globalAlpha=1;
 for(let [i,j] of g.edges){
   let a=pt(i),b=pt(j),used=sel.includes(i)||sel.includes(j);
   path(a,b,'#04356040',Math.max(3,r*.088));
   path(a,b,used?'#fff189':'#f1ffffeb',used?4:clamp(r*.073,2.1,4.2),[2,clamp(r*.18,6,13)]);
 }
 let show=drag&&!drag.pan&&drag.moved;
 if(show)for(let i of sel){
   let p=pt(i);path(p,drag,'#123c62b0',8);path(p,drag,'#ffec70',4);
 }
 let tip=!started&&!sel.length,from=pt(0),to=pt(g.nodes[0].near[0]);
 if(tip){
   let f=(time*.7)%1;
   path(from,to,'#ffe97d',4,[6,9]);oval(from.x+(to.x-from.x)*f,from.y+(to.y-from.y)*f,9,9,'#fffbd9','#ffb627',3)
 }
 for(let n of g.nodes){
   let {x,y}=pt(n.id),id=n.id,c=team[n.owner]||'#687e94',a=r*(n.home?1:.82),picked=sel.includes(id),focus=show&&hit(drag)===id;
   if(x<-2*r||x>W+2*r||y<-2*r||y>H+2*r)continue;
   let base=y+a*.45;
   oval(x,base,a*1.18,a*.54,'#77f8ee35','#ddffff6b',1.5);
   oval(x,base+3,a*1.03,a*.47,'#062b5a65','#ffffffbb',1.4);
   oval(x,base,a*.99,a*.45,c,c,3);
   if(picked||focus||tip&&id===0){
     let k=a*(1.15+.05*Math.sin(time*5));oval(x,base,k,k*.49,null,'#fff289',3.6)
   }
   if(P.quality){
     const shade=ctx.createRadialGradient(x+5,base+5,0,x+5,base+5,a*.8);
     shade.addColorStop(0,'#05132792');shade.addColorStop(1,'#05132700');
     oval(x+Math.sin(time*.6)*a*.18,base+3,a*.9,a*.4,shade);
   }
   if(sprites[n.owner])ctx.drawImage(sprites[n.owner],x-a,y-1.11*a,2*a,1.9*a);
   else oval(x,y,a*.7,a*.7,c,'#fff',3);
   let size=clamp(a*.43,12,28)*(1+.09*n.flash/.22),yy=y+a*.69,ww=size*(n.troops>=100?1.42:1.2);
   ctx.fillStyle='#0a2445';ctx.beginPath();ctx.roundRect(x-ww-1,yy-size*.67,2*ww+2,size*1.53,size*.55);ctx.fill();
   ctx.fillStyle=c;ctx.strokeStyle=picked?'#ffe765':'#f5faff';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x-ww,yy-size*.71,2*ww,size*1.38,size*.55);ctx.fill();ctx.stroke();
   label(Math.floor(n.troops),x,yy+.7,size,'white','#13234499',2.4);
   if(n.owner===0){
    let u=clamp(a*.28,8,21);ctx.save();ctx.translate(x-a*.62,y-a*.54);ctx.scale(u/10,u/10);
    ctx.beginPath();ctx.moveTo(-10,-5);ctx.lineTo(-4,0);ctx.lineTo(0,-9);ctx.lineTo(4,0);ctx.lineTo(10,-5);ctx.lineTo(8,7);ctx.lineTo(-8,7);ctx.closePath();
    ctx.fillStyle='#ffda44';ctx.strokeStyle='#864300';ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore()
   }
 }
 for(let s of g.ships){
   let p=position(s),a=pt(s.from),b=pt(s.to),c=team[s.owner],ang=Math.atan2(b.y-a.y,b.x-a.x),v=clamp(r*.19,6,12);
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(ang);
   for(let i=0;i<Math.min(7,Math.ceil(s.qty/3));i++){
     let x=-(i+1)*v*.91,y=(i%2?1:-1)*v*.52;
     oval(x-2,y,v*.78,v*.42,'#fafdfeb0');oval(x,y,v*.58,v*.46,c,'white',1)
   }
   ctx.restore();oval(p.x,p.y,v*1.43,v*1.43,c,'#fff',2);
   label(s.qty,p.x,p.y+1,v*1.57,'#fff','#15275199',2);
   if(!s.owner)label(symbols[P.wear[1]],p.x,p.y-v*1.96,v*1.5,c,'#fff',2);
 }
 if(particles.length){
   for(let p of particles){p.x+=p.vx*delta;p.y+=p.vy*delta;p.vy+=235*delta;p.age+=delta;
    ctx.globalAlpha=Math.max(0,1-p.age/.82);label(p.symbol,p.x,p.y,14,p.color,null)}
   particles=particles.filter(p=>p.age<.82);ctx.globalAlpha=1;
 }
}
function hit(p){
 let match=-1,best=Infinity;
 for(let n of g.nodes){
   let a=pt(n.id),d=Math.hypot(p.x-a.x,p.y-a.y);
   if(d<best&&d<Math.max(23,R*zoom*1.12)){match=n.id;best=d}
 }
 return match;
}
function send(i){
 let sent=War.order(g,sel,i,frac);
 if(sent){
   started=true;sel=[];sfx('sail');vibrate(10);
 }else toast(L('Нужны войска и путь через свои острова','Need troops and a route through your islands'));
 refreshHint()
}
const coords=e=>({x:e.clientX,y:e.clientY});
board.onpointerdown=e=>{
 if(!g||paused||drag||e.button!==0)return;
 board.setPointerCapture(e.pointerId);audioStart();
 let p=coords(e),i=hit(p);
 drag={...p,id:e.pointerId,start:p,source:i,old:sel.slice(),pan:i<0,initial:{...pan},moved:false};
 if(i>=0&&g.nodes[i].owner===0&&!sel.includes(i))sel.push(i);
 refreshHint()
};
board.onpointermove=e=>{
 if(!drag||paused||drag.id!==e.pointerId)return;
 let p=coords(e);Object.assign(drag,p);
 if(War.distance(p,drag.start)>7)drag.moved=true;
 if(drag.pan){pan.x=drag.initial.x+p.x-drag.start.x;pan.y=drag.initial.y+p.y-drag.start.y}
};
board.onpointerup=e=>{
 if(!drag||paused||drag.id!==e.pointerId)return;
 let i=hit(coords(e)),d=drag;drag=null;
 if(d.pan){if(!d.moved)sel=[]}
 else if(i>=0&&d.moved&&i!==d.source&&sel.length)send(i);
 else if(i>=0&&g.nodes[i].owner===0){
   if(d.old.includes(i))sel=sel.filter(j=>j!==i);
 }else if(i>=0&&sel.length)send(i);
 else if(i<0)sel=[];
 refreshHint()
};
board.onpointercancel=()=>{drag=null};
board.onwheel=e=>{e.preventDefault();zoomBy(e.deltaY<0?1:-1)};
let previous=0,lag=0,frames=0;
function frame(now){
 requestAnimationFrame(frame);
 let dt=Math.min(.15,(now-previous)/1000);
 if(dt<.98/P.fps)return;
 previous=now;
 if(!g||paused)return;
 if(started){
   lag+=dt*speed;
   while(lag>=1/30&&!g.result){War.step(g,1/30,effect);lag-=1/30}
   let count=sel.length;sel=sel.filter(i=>g.nodes[i].owner===0);
   if(sel.length!==count)refreshHint();
 }
 if(++frames%6===0)updateHUD();
 draw(now*.001,dt);
 if(g.result){updateHUD();finish()}
}
window.onresize=resize;menu();requestAnimationFrame(frame);
