const MAX=300;
export function createScheduler(storage,{onDue=()=>{}}={}){
 let timer=null,stopped=true;
 const read=()=>storage.get().scheduledTasks||[];
 const save=items=>storage.update(d=>{d.scheduledTasks=items.slice(0,MAX);});
 function schedule({title,at,kind='reminder',payload={}}={}){
  const due=Number(at);if(!Number.isFinite(due)||due<Date.now()-60000)throw new Error('Время задачи должно быть в будущем.');
  const task={id:crypto.randomUUID(),title:String(title||'Инициатива Load').slice(0,160),at:due,kind:String(kind).slice(0,40),payload:JSON.parse(JSON.stringify(payload)),status:'pending',createdAt:Date.now()};
  save([task,...read()]);arm();return task;
 }
 function cancel(id){const items=read().map(x=>x.id===id?{...x,status:'cancelled'}:x);save(items);arm();}
 function tick(){const now=Date.now(),items=read();for(const item of items){if(item.status==='pending'&&item.at<=now){item.status='delivered';item.deliveredAt=now;try{onDue(structuredClone(item));}catch{}}}save(items);}
 function arm(){if(timer)clearTimeout(timer);if(stopped)return;const next=read().filter(x=>x.status==='pending').sort((a,b)=>a.at-b.at)[0];if(next)timer=setTimeout(()=>{tick();arm();},Math.max(0,Math.min(2147483647,next.at-Date.now())));}
 function start(){stopped=false;tick();arm();}
 function stop(){stopped=true;if(timer)clearTimeout(timer);timer=null;}
 return {schedule,cancel,list:()=>read(),start,stop,tick};
}
