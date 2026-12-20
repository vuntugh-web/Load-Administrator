const KEY='load-administrator-api-v1';
const cleanBase=v=>String(v||'https://api.openai.com/v1').trim().replace(/\/+$/,'');
export function createApiNotes(storage,archiveDb,world){
 const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
 const save=v=>{const cfg={baseUrl:cleanBase(v.baseUrl),model:String(v.model||'').trim(),apiKey:v.apiKey===undefined?String(read().apiKey||''):String(v.apiKey||''),provider:String(v.provider||read().provider||'OpenAI-compatible')};localStorage.setItem(KEY,JSON.stringify(cfg));return {...cfg,apiKey:cfg.apiKey?'••••••••'+cfg.apiKey.slice(-4):''};};
 const config=()=>({...read(),apiKey:read().apiKey?'••••••••'+read().apiKey.slice(-4):''});
 async function request(messages){
  const c=read();if(!c.apiKey||!c.model)throw new Error('Сначала укажи API-ключ и модель.');
  const response=await fetch(cleanBase(c.baseUrl)+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+c.apiKey},body:JSON.stringify({model:c.model,messages,temperature:0.35,max_tokens:1400})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error?.message||('API вернул HTTP '+response.status));
  const result=String(data.choices?.[0]?.message?.content||'').trim();if(!result)throw new Error('API вернул пустой ответ.');return result;
 }
 return {
  config,
  save,
  async test(){return await request([{role:'system',content:'Ответь одним словом: подключение работает.'},{role:'user',content:'Проверка связи.'}]);},
  async createNote(limit=10){
   const all=await archiveDb.all();const chats=(Array.isArray(all)?all:[]).sort((a,b)=>(b.lastMessageAt||b.indexedAt||0)-(a.lastMessageAt||a.indexedAt||0)).slice(0,Math.max(1,Math.min(30,Number(limit)||10)));
   if(!chats.length)throw new Error('Сначала проиндексируй хотя бы один чат.');
   const excerpt=chats.map(c=>'ЧАТ: '+(c.characterName||c.fileName||'Без названия')+'\n'+(c.messages||[]).slice(-80).map(m=>(m.name|| (m.is_user?'Пользователь':'Персонаж'))+': '+String(m.mes||m.text||'').slice(0,1800)).join('\n')).join('\n\n').slice(0,45000);
   const note=await request([{role:'system',content:'Ты — Load. Создай компактные личные заметки на русском для собственной долговременной памяти. Не выдумывай. Отделяй подтверждённые факты от гипотез. Сохраняй предпочтения, границы, важные события, незавершённые сюжеты и устойчивые особенности персонажей. Не делай диагнозов. Не копируй длинные реплики. Максимум 1200 слов.'},{role:'user',content:'Проанализируй выбранные последние чаты и составь заметку.\n\n'+excerpt}]);
   storage.addMemory({text:note.slice(0,8000),category:'Личные заметки Load · подключённый API',source:'external-api-analysis',confidence:'inferred'});\n   world?.diary('Заметки по архивам',note.slice(0,5000));
   storage.addEvent({type:'API_NOTE_CREATED',timestamp:Date.now(),summary:'Load создал заметку по '+chats.length+' чатам через подключённый API.'});
   return {note,chats:chats.length};
  }
 };
}
