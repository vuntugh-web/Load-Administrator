const STICKERS=['soft-smile','happy','delighted','shy','blushing','flustered','smug','teasing','scheming','angry','frustrated','pouting','sulking','withdrawn','crying','sleepy','drowsy','cozy','quiet','confused','surprised','hiding','menacing','drinking'];
const MOOD_STICKER={calm:'soft-smile',happy:'happy',shy:'shy',angry:'angry',jealous:'menacing',sad:'crying',sleepy:'sleepy',smug:'smug',curious:'scheming',withdrawn:'withdrawn',confused:'confused',delighted:'delighted',pouting:'pouting',cozy:'cozy',flustered:'flustered'};
const KEY='load-administrator-companion-position-v1';
export function mountLoadCompanion({storage,world,onOpenChat}){
 document.getElementById('load-companion-launcher')?.remove();document.getElementById('load-companion-panel')?.remove();
 const launcher=document.createElement('button');launcher.id='load-companion-launcher';launcher.type='button';launcher.setAttribute('aria-label','Открыть личное пространство Load');
 const panel=document.createElement('section');panel.id='load-companion-panel';panel.hidden=true;
 // Inline critical styles: the companion must remain visible even if the extension CSS is delayed or fails.
 launcher.style.cssText='position:fixed!important;right:16px;bottom:92px;left:auto;top:auto;z-index:2147483000;width:78px;height:78px;padding:0;border:0;background:transparent;display:grid;place-items:center;touch-action:none;cursor:grab;filter:drop-shadow(0 3px 8px #0009)';
 panel.style.cssText='position:fixed;right:16px;bottom:180px;z-index:2147483001;width:min(390px,calc(100vw - 24px));max-height:72vh;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid #9876c9;border-radius:15px;background:#211a2b;color:#f3edf8;box-shadow:0 10px 34px #000b';
 panel.hidden=true;
 panel.innerHTML='<header><b>LOAD · PRIVATE SPACE</b><button type="button" data-close aria-label="Закрыть">×</button></header><nav class="lac-tabs"></nav><main class="lac-content"></main><footer><button type="button" data-chat>Открыть чат Load</button></footer>';
 document.body.append(launcher,panel);
 const ENABLE_KEY='load-administrator-companion-enabled-v1';
 const isEnabled=()=>localStorage.getItem(ENABLE_KEY)!=='false';
 const applyEnabled=()=>{const on=isEnabled();launcher.style.display=on?'grid':'none';if(!on)panel.hidden=true;};
 const control=e=>{const action=e.detail?.action;if(action==='toggle')localStorage.setItem(ENABLE_KEY,isEnabled()?'false':'true');else if(action==='show')localStorage.setItem(ENABLE_KEY,'true');else if(action==='hide')localStorage.setItem(ENABLE_KEY,'false');applyEnabled();document.dispatchEvent(new CustomEvent('load-admin-companion-state',{detail:{enabled:isEnabled()}}));};
 document.addEventListener('load-admin-companion-control',control);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const tabs=[['home','Главная'],['letters','Письма'],['diary','Дневник'],['secrets','Секреты'],['calendar','Календарь'],['relations','Отношения'],['gallery','Стикеры'],['appearance','Внешность'],['lore','История'],['inbox','Входящие']];
 let active='home';
 const spriteUrl=new URL('../assets/load-stickers.svg',import.meta.url).href;
 const sticker=(name,cls='')=>'<span class="lac-sticker '+cls+'" data-sticker="'+esc(name)+'" role="img" aria-label="'+esc(name)+'"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="'+spriteUrl+'#'+esc(name)+'"></use></svg></span>';
 function setImage(){const d=world.get(),mood=d.mood||'calm',name=d.appearance?.customSticker?d.appearance.sticker:(MOOD_STICKER[mood]||d.appearance?.sticker||'soft-smile');launcher.dataset.mood=mood;document.documentElement.style.setProperty('--load-accent',d.appearance?.accent||'#9876c9');launcher.innerHTML=sticker(name,'lac-face')+'<i class="lac-dot"></i>';launcher.title='Load · '+mood+' · нажми, чтобы открыть';}
 function row(title,text,date,extra=''){return '<article class="lac-entry"><small>'+esc(date?new Date(date).toLocaleString('ru-RU'):'')+'</small><b>'+esc(title)+'</b><p>'+esc(text)+'</p>'+extra+'</article>';}
 function render(){
  const d=world.get(),content=panel.querySelector('.lac-content');
  launcher.classList.toggle('has-new',(storage.get().companionInbox||[]).some(x=>x.status==='new')||(d.letters||[]).some(x=>!x.read));
  panel.querySelector('.lac-tabs').innerHTML=tabs.map(([id,label])=>'<button type="button" data-tab="'+id+'" class="'+(active===id?'active':'')+'">'+label+'</button>').join('');
  const list=(items)=>items?.length?items.map(x=>row(x.title,x.text||x.reason,x.createdAt||x.at)).join(''):'<p class="lac-empty">Здесь пока пусто.</p>';
  if(active==='home')content.innerHTML='<div class="lac-profile">'+sticker(d.appearance?.customSticker?d.appearance.sticker:(MOOD_STICKER[d.mood]||'soft-smile'))+'<div><b>Load</b><small>'+esc(d.mood||'calm')+' · '+esc(d.moodReason||'Наблюдает.')+'</small><small>Характер: привязанность '+d.traits.attached+' · любопытство '+d.traits.curious+' · ревность '+d.traits.jealous+'</small></div></div><div class="lac-quick"><button data-tab="letters">Письма ('+(d.letters||[]).length+')</button><button data-tab="diary">Записи ('+(d.diary||[]).length+')</button><button data-tab="secrets">Секреты ('+(d.secrets||[]).length+')</button></div>'+list((d.events||[]).filter(x=>x.at>=Date.now()).slice(0,3))+'<p class="lac-muted">Он может оставлять здесь сообщения, события и предложения. Часть записей создаётся только после обращения к его инструментам.</p><label class="lac-initiative"><input type="checkbox" data-initiative '+(d.initiative?.enabled?'checked':'')+'> Разрешить Load проявлять инициативу</label>';
  if(active==='letters')content.innerHTML=list(d.letters)+ (d.letters?.some(x=>!x.read)?'<button data-read-all>Отметить письма прочитанными</button>':'');
  if(active==='diary')content.innerHTML=list(d.diary);
  if(active==='secrets')content.innerHTML=((d.secrets||[]).map(x=>row(x.title,x.revealed?x.text:'Содержимое скрыто. Нажми, чтобы открыть.',x.createdAt,'<button data-reveal="'+esc(x.id)+'">'+(x.revealed?'Скрыть':'Открыть')+'</button>')).join('')||'<p class="lac-empty">Секретов пока нет.</p>')+(d.puzzles||[]).map(x=>'<article class="lac-entry"><b>'+esc(x.title)+'</b><p>'+esc(x.text)+'</p><input data-answer="'+esc(x.id)+'" placeholder="Твой ответ"><button data-solve="'+esc(x.id)+'">Ответить</button>'+(x.solved?'<small>Разгадано.</small>':'')+'</article>').join('');
  if(active==='calendar')content.innerHTML=list([...(d.events||[]),...(d.calendar||[])].sort((a,b)=>(a.at||0)-(b.at||0)));
  if(active==='relations')content.innerHTML='<div class="lac-graph">'+Object.entries(d.relations||{}).map(([name,r])=>'<div class="lac-node"><b>'+esc(name)+'</b><small>'+esc(r.chatCount||r.interactionCount||0)+' чатов · '+esc(r.messageCount||0)+' сообщений</small></div>').join('')+'</div><p class="lac-muted">Граф строится по проиндексированным чатам, не по догадкам.</p>';
  if(active==='gallery')content.innerHTML='<div class="lac-gallery">'+STICKERS.map(s=>'<button data-sticker-choice="'+s+'" title="'+s+'">'+sticker(s)+'</button>').join('')+'</div>';
  if(active==='appearance')content.innerHTML='<p>Выражение лица</p><div class="lac-gallery">'+STICKERS.map(s=>'<button data-sticker-choice="'+s+'">'+sticker(s)+'</button>').join('')+'</div><label>Цвет акцента <input type="color" id="lac-accent" value="'+esc(d.appearance?.accent||'#9876c9')+'"></label><button data-auto-sticker>Автоматически менять по настроению</button><button data-save-appearance>Сохранить оформление</button>';
  if(active==='lore')content.innerHTML=list(d.lore)+'<h4>Метаосознание</h4><p class="lac-muted">Load знает, что живёт в SillyTavern как карточка и расширение. Его память ограничена локальными данными, архивами и доступными инструментами.</p>';
  if(active==='inbox'){const inbox=storage.get().companionInbox||[];content.innerHTML=inbox.length?inbox.map(x=>'<article class="lac-entry"><small>'+esc(new Date(x.createdAt).toLocaleString('ru-RU'))+' · '+esc(x.status)+'</small><b>'+esc(x.title||'Записка Load')+'</b><p>'+esc(x.text||'')+'</p>'+(Array.isArray(x.options)?x.options.map(option=>'<button data-inbox-choice="'+esc(x.id)+'" data-choice="'+esc(option)+'">'+esc(option)+'</button>').join(' '):'')+' <button data-inbox-read="'+esc(x.id)+'">Отметить прочитанным</button></article>').join(''):'<p class="lac-empty">Новых записок и предложений пока нет.</p>';}
 }
 const restore=()=>{try{const p=JSON.parse(localStorage.getItem(KEY)||'null');if(p){launcher.style.left=p.left;launcher.style.top=p.top;launcher.style.right='auto';launcher.style.bottom='auto';}}catch{}};
 let dragging=null,moved=false;
 launcher.addEventListener('pointerdown',e=>{dragging={x:e.clientX,y:e.clientY,left:launcher.getBoundingClientRect().left,top:launcher.getBoundingClientRect().top};moved=false;launcher.setPointerCapture(e.pointerId);});
 launcher.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;if(Math.abs(dx)+Math.abs(dy)>7)moved=true;if(moved){const left=Math.max(0,Math.min(innerWidth-62,dragging.left+dx)),top=Math.max(0,Math.min(innerHeight-62,dragging.top+dy));launcher.style.left=left+'px';launcher.style.top=top+'px';launcher.style.right='auto';launcher.style.bottom='auto';}});
 launcher.addEventListener('pointerup',()=>{if(moved)localStorage.setItem(KEY,JSON.stringify({left:launcher.style.left,top:launcher.style.top}));else{panel.hidden=!panel.hidden;render();}dragging=null;});
 launcher.addEventListener('pointercancel',()=>{dragging=null;});
 panel.addEventListener('click',async e=>{
  const tab=e.target.closest('[data-tab]');if(tab){active=tab.dataset.tab;render();return;}
  if(e.target.closest('[data-close]')){panel.hidden=true;return;}
  if(e.target.matches('[data-initiative]')){world.setInitiative({enabled:e.target.checked});return;}
  if(e.target.closest('[data-chat]')){try{await onOpenChat?.();}catch(err){if(globalThis.toastr)toastr.error(err.message);}return;}
  const pick=e.target.closest('[data-sticker-choice]');if(pick){world.setAppearance({sticker:pick.dataset.stickerChoice,customSticker:true});setImage();render();return;}
  const reveal=e.target.closest('[data-reveal]');if(reveal){const item=world.get().secrets.find(x=>x.id===reveal.dataset.reveal);if(item){const data=world.get();item.revealed=!item.revealed;localStorage.setItem('load-administrator-world-v1',JSON.stringify(data));render();}return;}
  if(e.target.closest('[data-read-all]')){world.get().letters.forEach(x=>world.markLetterRead(x.id));render();return;}
  const inboxRead=e.target.closest('[data-inbox-read]');if(inboxRead){storage.updateCompanionItem(inboxRead.dataset.inboxRead,{status:'read'});render();return;}
  const inboxChoice=e.target.closest('[data-inbox-choice]');if(inboxChoice){const item=(storage.get().companionInbox||[]).find(x=>x.id===inboxChoice.dataset.inboxChoice);if(item){storage.updateCompanionItem(item.id,{status:'chosen',chosen:inboxChoice.dataset.choice});document.dispatchEvent(new CustomEvent('load-admin-companion-choice',{detail:{text:item.title+': '+inboxChoice.dataset.choice}}));if(globalThis.toastr)toastr.info('Load получил твой выбор.');}render();return;}
  const solve=e.target.closest('[data-solve]');if(solve){const id=solve.dataset.solve,answer=panel.querySelector('[data-answer="'+id+'"]')?.value;const ok=world.choosePuzzle(id,answer);if(globalThis.toastr)(ok?toastr.success:toastr.info)(ok?'Верно. Load узнает, что ты разгадала загадку.':'Пока неверно.');render();return;}
  if(e.target.closest('[data-auto-sticker]')){world.setAppearance({customSticker:false});setImage();render();return;}
  if(e.target.closest('[data-save-appearance]')){const accent=panel.querySelector('#lac-accent').value;world.setAppearance({accent});document.documentElement.style.setProperty('--load-accent',accent);render();}
 });
 const syncWorldMood=()=>{setImage();if(!panel.hidden)render();};\n document.addEventListener('load-admin-world-mood',syncWorldMood);\n restore();setImage();render();applyEnabled();
 // Keep the launcher attached to the top-level document even when Tavern rerenders its panels.
 const keepAlive=new MutationObserver(()=>{if(!launcher.isConnected&&document.body)document.body.append(launcher);if(!panel.isConnected&&document.body)document.body.append(panel);});
 keepAlive.observe(document.documentElement,{childList:true,subtree:true});
 // Inline sticker sizing and visibility are independent from style.css loading.
 launcher.style.visibility='visible';launcher.style.opacity='1';launcher.style.pointerEvents='auto';

 const boundChat=ctx=>{try{const bound=JSON.parse(localStorage.getItem('load-administrator-binding-v1')||'null'),ch=ctx?.characters?.[ctx?.characterId];return Boolean(bound?.avatar&&ch?.avatar===bound.avatar);}catch{return false;}};
 const updateMood=()=>{const context=globalThis.SillyTavern?.getContext?.();if(!boundChat(context))return;const chat=context?.chat||[],last=[...chat].reverse().find(m=>m&&!m.is_user&&!m.is_system);if(last){const mood=world.inferMood(last.mes);if(mood&&world.get().mood!==mood){world.setMood(mood,'Тон последнего сообщения в чате Load');setImage();}}};
 const observer=new MutationObserver(updateMood);
 const chatRoot=document.querySelector('#chat');if(chatRoot)observer.observe(chatRoot,{childList:true,subtree:true});
 const timer=setInterval(()=>{updateMood();world.maybeInitiate?.();const d=world.get();launcher.classList.toggle('has-new',(storage.get().companionInbox||[]).some(x=>x.status==='new')||(d.letters||[]).some(x=>!x.read));if(!panel.hidden)render();},45000);
 return()=>{observer.disconnect();keepAlive.disconnect();clearInterval(timer);document.removeEventListener('load-admin-companion-control',control);document.removeEventListener('load-admin-world-mood',syncWorldMood);launcher.remove();panel.remove();};
}
