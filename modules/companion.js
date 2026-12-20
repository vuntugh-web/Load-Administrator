export function mountLoadCompanion({storage,onOpenChat}) {
 const old=document.getElementById('load-companion-launcher'); if(old)old.remove();
 const launcher=document.createElement('button');
 launcher.id='load-companion-launcher'; launcher.type='button'; launcher.title='Открыть личные записки Load';
 launcher.innerHTML='<span class="lac-face">◕‿◕</span><i class="lac-dot"></i>';
 const panel=document.createElement('section'); panel.id='load-companion-panel'; panel.hidden=true;
 panel.innerHTML='<header><b>Load</b><button type="button" data-lac-close>×</button></header><p class="lac-sub">Он кое-что оставил.</p><div class="lac-items"></div><button type="button" class="lac-chat">Открыть чат Load</button>';
 document.body.append(launcher,panel);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const render=()=>{
  const items=storage.get().companionInbox||[];
  panel.querySelector('.lac-items').innerHTML=items.length?items.slice(0,30).map(item=>{
   const opts=item.kind==='choice'?(item.options||[]).map((x,i)=>'<button type="button" data-lac-choice="'+esc(item.id)+'" data-lac-index="'+i+'" '+(item.status==='chosen'?'disabled':'')+'>'+esc(x)+'</button>').join(''):'';
   return '<article class="lac-item"><small>'+new Date(item.createdAt).toLocaleString('ru-RU')+'</small><b>'+esc(item.title)+'</b><p>'+esc(item.text)+'</p>'+opts+(item.status==='chosen'?'<em>Выбрано: '+esc(item.chosenOption)+'</em>':'')+'</article>';
  }).join(''):'<p class="lac-empty">Пока тихо. Load ещё ничего не оставил.</p>';
  launcher.classList.toggle('has-new',items.some(x=>x.status==='new'));
 };
 launcher.addEventListener('click',()=>{panel.hidden=!panel.hidden;render();});
 panel.addEventListener('click',async e=>{
  if(e.target.closest('[data-lac-close]')){panel.hidden=true;return;}
  const choice=e.target.closest('[data-lac-choice]');
  if(choice){const item=(storage.get().companionInbox||[]).find(x=>x.id===choice.dataset.lacChoice);const selected=item?.options?.[Number(choice.dataset.lacIndex)];if(item&&selected){storage.updateCompanionItem(item.id,{status:'chosen',chosenOption:selected});render();if(typeof toastr!=='undefined')toastr.info('Load узнает о твоём выборе при следующем обращении к его чату.');}return;}
  if(e.target.closest('.lac-chat')){try{const result=await onOpenChat?.();if(typeof toastr!=='undefined')toastr.success(result?.message||'');}catch(err){if(typeof toastr!=='undefined')toastr.error(err.message||'Не удалось открыть чат Load.');}}
 });
 render(); return ()=>{launcher.remove();panel.remove();};
}
