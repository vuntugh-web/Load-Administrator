const KEY='load-administrator-reminders-v1';
export function createReminderManager({storage,context,openOwnChat,capabilities}){
 const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]');}catch{return [];}};
 const write=list=>localStorage.setItem(KEY,JSON.stringify(list.slice(0,50)));
 const notify=item=>{
  if(typeof toastr==='undefined')return;
  toastr.info(String(item.message||'Я здесь. Загляни, когда будет время.'), 'Load', {
   timeOut:12000, extendedTimeOut:4000,
   onclick:()=>openOwnChat?.().catch(error=>toastr.error(error.message||'Не удалось открыть чат Load.'))
  });
  storage.addEvent?.({type:'LOAD_REMINDER_FIRED',timestamp:Date.now(),summary:String(item.message||'Напоминание Load').slice(0,180)});
 };
 const tick=()=>{
  if(!capabilities?.allows?.('reminders')||document.visibilityState!=='visible')return;
  const now=Date.now(),list=read();let changed=false;
  for(const item of list){
   if(!item.firedAt&&item.dueAt<=now){item.firedAt=now;notify(item);changed=true;}
  }
  if(changed)write(list);
 };
 const interval=setInterval(tick,30000);
 document.addEventListener('visibilitychange',tick);
 function schedule(minutes,message='Я хотел напомнить о себе.'){
  if(!capabilities?.allows?.('reminders'))throw new Error('Напоминания отключены в полномочиях Load.');
  const delay=Number(minutes);
  if(!Number.isFinite(delay)||delay<1||delay>10080)throw new Error('Укажи срок от 1 минуты до 7 дней.');
  const item={id:crypto.randomUUID(),createdAt:Date.now(),dueAt:Date.now()+delay*60000,message:String(message||'Я хотел напомнить о себе.').slice(0,500),firedAt:null};
  const list=read();list.unshift(item);write(list);
  storage.addEvent?.({type:'LOAD_REMINDER_SCHEDULED',timestamp:Date.now(),summary:'Напоминание через '+delay+' мин.'});
  return item;
 }
 function list(){return read();}
 function cancel(id){const next=read().filter(x=>x.id!==id);write(next);return next.length;}
 function clear(){write([]);}
 function onReturn(absenceMs){
  if(!capabilities?.allows?.('reminders'))return false;
  if(!Number.isFinite(absenceMs)||absenceMs<3*60*60*1000)return false;
  const list=read();
  if(list.some(x=>x.kind==='return'&&Date.now()-x.createdAt<12*60*60*1000))return false;
  const item={id:crypto.randomUUID(),kind:'return',createdAt:Date.now(),dueAt:Date.now(),message:'Давно тебя не было. Я заметил твоё возвращение.',firedAt:Date.now()};
  list.unshift(item);write(list);notify(item);return true;
 }
 function destroy(){clearInterval(interval);document.removeEventListener('visibilitychange',tick);}
 tick();
 return {schedule,list,cancel,clear,onReturn,destroy};
}
