export function createVersionedChange(storage,{limit=40}={}){
 function save(kind,target,before,after,apply){
  const item={id:crypto.randomUUID(),kind:String(kind),target:String(target),before:structuredClone(before),after:structuredClone(after),createdAt:Date.now(),status:'applied'};
  storage.update(d=>{d.changeHistory=Array.isArray(d.changeHistory)?d.changeHistory:[];d.changeHistory.unshift(item);d.changeHistory=d.changeHistory.slice(0,limit);});
  return item;
 }
 async function rollback(id,apply){
  const item=(storage.get().changeHistory||[]).find(x=>x.id===id);
  if(!item)throw new Error('Изменение не найдено.');
  if(typeof apply!=='function')throw new Error('Не передан безопасный обработчик отката.');
  await apply(item.kind,item.target,structuredClone(item.before));
  storage.update(d=>{const current=(d.changeHistory||[]).find(x=>x.id===id);if(current){current.status='rolled_back';current.rolledBackAt=Date.now();}});
  return item;
 }
 return {save,rollback,list:()=>storage.get().changeHistory||[]};
}
