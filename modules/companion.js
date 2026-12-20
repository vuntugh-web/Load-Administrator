export function mountLoadCompanion({storage,onOpenChat}) {
 const old=document.getElementById('load-companion-launcher'); if(old)old.remove();
 const launcher=document.createElement('button');
 launcher.id='load-companion-launcher'; launcher.type='button'; launcher.title='Открыть личные записки Load';
 launcher.innerHTML='<span class="lac-avatar"><span class="lac-hair"></span><span class="lac-eyes">◕ ◕</span><span class="lac-mouth">⌣</span></span><i class="lac-dot"></i>';
 const panel=document.createElement('section'); panel.id='load-companion-panel'; panel.hidden=true;
 panel.innerHTML='<header><b>Load</b><button type="button" data-lac-close>×</button></header><p class="lac-sub">Он кое-что оставил.</p><div class="lac-items"></div><button type="button" class="lac-chat">Открыть чат Load</button>';
 document.body.append(launcher,panel);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const moods={
  calm:{eyes:'◕ ◕',mouth:'⌣',title:'Load спокоен'},
  happy:{eyes:'^ ^',mouth:'ᴗ',title:'Load доволен'},
  shy:{eyes:'˶ ˶',mouth:'ᴗ',title:'Load смущён'},
  angry:{eyes:'╬ ╬',mouth:'﹏',title:'Load раздражён'},
  jealous:{eyes:'◣ ◢',mouth:'⌁',title:'Load ревнует'},
  sad:{eyes:'╥ ╥',mouth:'︵',title:'Load расстроен'},
  sleepy:{eyes:'－ －',mouth:'ᴗ',title:'Load сонный'},
  smug:{eyes:'¬ ¬',mouth:'⌣',title:'Load самодоволен'},
  curious:{eyes:'◉ ◉',mouth:'o',title:'Load заинтересован'}
 };
 const detectMood=()=>{
  let text='';
  try{const chat=globalThis.SillyTavern?.getContext?.()?.chat||[];for(let i=chat.length-1;i>=0;i--){if(chat[i]&&!chat[i].is_user&&!chat[i].is_system){text=String(chat[i].mes||'').slice(-2400);break;}}}catch{}
  const t=text.toLowerCase();
  let mood='calm';
  if(/ревную|ревность|jealous|possessive|не отдам|только мой|моя/.test(t))mood='jealous';
  else if(/злюсь|раздраж|сердит|angry|furious|ненавиж/.test(t))mood='angry';
  else if(/скучал|рад тебя|счастлив|улыб|обнима|люблю|missed you|happy/.test(t))mood='happy';
  else if(/смущ|покрасн|неловко|blush|fluster/.test(t))mood='shy';
  else if(/груст|печал|одинок|sad|hurt/.test(t))mood='sad';
  else if(/спать|устал|сонн|sleepy|tired/.test(t))mood='sleepy';
  else if(/хм|доволен собой|самодовол|smirk|amused/.test(t))mood='smug';
  else if(/почему|интересно|любопыт|вопрос|curious/.test(t))mood='curious';
  else {const hour=new Date().getHours();mood=hour>=0&&hour<6?'sleepy':(Math.floor(Date.now()/1800000)%5===0?'smug':'calm');}
  return mood;
 };
 const applyMood=()=>{
  const mood=detectMood(), data=moods[mood]||moods.calm;
  launcher.dataset.mood=mood;launcher.title=data.title+' · открыть записки';
  launcher.querySelector('.lac-eyes').textContent=data.eyes;
  launcher.querySelector('.lac-mouth').textContent=data.mouth;
 };
 const render=()=>{
  const items=storage.get().companionInbox||[];
  panel.querySelector('.lac-items').innerHTML=items.length?items.slice(0,30).map(item=>{
   const opts=item.kind==='choice'?(item.options||[]).map((x,i)=>'<button type="button" data-lac-choice="'+esc(item.id)+'" data-lac-index="'+i+'" '+(item.status==='chosen'?'disabled':'')+'>'+esc(x)+'</button>').join(''):'';
   return '<article class="lac-item"><small>'+new Date(item.createdAt).toLocaleString('ru-RU')+'</small><b>'+esc(item.title)+'</b><p>'+esc(item.text)+'</p>'+opts+(item.status==='chosen'?'<em>Выбрано: '+esc(item.chosenOption)+'</em>':'')+'</article>';
  }).join(''):'<p class="lac-empty">Пока тихо. Load ещё ничего не оставил.</p>';
  launcher.classList.toggle('has-new',items.some(x=>x.status==='new'));
  applyMood();
 };
 launcher.addEventListener('click',()=>{panel.hidden=!panel.hidden;render();});
 panel.addEventListener('click',async e=>{
  if(e.target.closest('[data-lac-close]')){panel.hidden=true;return;}
  const choice=e.target.closest('[data-lac-choice]');
  if(choice){const item=(storage.get().companionInbox||[]).find(x=>x.id===choice.dataset.lacChoice);const selected=item?.options?.[Number(choice.dataset.lacIndex)];if(item&&selected){storage.updateCompanionItem(item.id,{status:'chosen',chosenOption:selected});render();if(typeof toastr!=='undefined')toastr.info('Load узнает о твоём выборе при следующем обращении к его чату.');}return;}
  if(e.target.closest('.lac-chat')){try{const result=await onOpenChat?.();if(typeof toastr!=='undefined')toastr.success(result?.message||'');}catch(err){if(typeof toastr!=='undefined')toastr.error(err.message||'Не удалось открыть чат Load.');}}
 });
 render();
 const moodTimer=setInterval(applyMood,60000);
 return ()=>{clearInterval(moodTimer);launcher.remove();panel.remove();};
}
