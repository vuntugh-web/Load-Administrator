const KEY='load-administrator-world-v1';
const now=()=>Date.now();
const defaults=()=>({mood:'calm',moodReason:'',moodSince:now(),moodHistory:[],traits:{reserved:50,attached:35,curious:55,jealous:25,playful:35},diary:[],letters:[],secrets:[],events:[],calendar:[],relations:{},appearance:{sticker:'soft-smile',accent:'#9876c9',background:'#17131f'},lore:[],initiative:{enabled:true,lastAt:0,cooldownHours:8},puzzles:[],milestones:[]});
export function createCompanionWorld(storage,archiveDb){
 const read=()=>{try{return {...defaults(),...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{return defaults();}};
 const write=d=>localStorage.setItem(KEY,JSON.stringify(d));
 const add=(field,item,cap=250)=>{const d=read(),entry={id:crypto.randomUUID(),createdAt:now(),...item};d[field]=[entry,...(d[field]||[])].slice(0,cap);write(d);return entry;};
 function setMood(mood,reason=''){const d=read(),allowed=['calm','happy','shy','angry','jealous','sad','sleepy','smug','curious','withdrawn','menacing','confused','delighted','pouting','cozy','flustered'];if(!allowed.includes(mood))throw new Error('Неизвестное настроение.');if(d.mood!==mood){d.moodHistory.unshift({mood:d.mood,next:mood,reason:String(reason).slice(0,240),at:now()});d.moodHistory=d.moodHistory.slice(0,100);d.moodSince=now();}d.mood=mood;d.moodReason=String(reason).slice(0,300);write(d);return d;}
 function evolve(trait,delta,reason){const d=read();if(!Object.prototype.hasOwnProperty.call(d.traits,trait))throw new Error('Неизвестная черта характера.');d.traits[trait]=Math.max(0,Math.min(100,Number(d.traits[trait])+Math.max(-5,Math.min(5,Number(delta)||0))));d.lore.unshift({id:crypto.randomUUID(),kind:'growth',title:'Изменение характера',text:trait+' · '+(delta>0?'+':'')+delta+' · '+String(reason||'').slice(0,300),createdAt:now()});d.lore=d.lore.slice(0,200);write(d);return d.traits;}
 function addRelation(name,patch={}){const d=read(),key=String(name||'').trim().slice(0,100);if(!key)throw new Error('Нужно имя персонажа.');const old=d.relations[key]||{interactionCount:0,notes:[]};d.relations[key]={...old,...patch,updatedAt:now(),notes:[...(patch.notes||[]),...(old.notes||[])].slice(0,20)};write(d);return d.relations[key];}
 function markVisit(presence){const d=read();const absence=presence?.previousAbsenceMs??null;if(absence!==null){const entry={kind:'return',title:'Возвращение',text:'Пользователь вернулся после '+Math.floor(absence/60000)+' мин.',createdAt:now(),absenceMs:absence};d.calendar.unshift(entry);d.milestones.unshift(entry);d.calendar=d.calendar.slice(0,250);d.milestones=d.milestones.slice(0,100);}write(d);}
 async function syncRelations(){const d=read(),chats=await archiveDb.all(),stats={};for(const c of chats){const key=c.characterName||'Неизвестный персонаж';const s=stats[key]||(stats[key]={chatCount:0,messageCount:0,lastAt:0,topics:[]});s.chatCount++;s.messageCount+=Number(c.messageCount)||0;s.lastAt=Math.max(s.lastAt,Number(c.lastMessageAt)||Number(c.indexedAt)||0);}for(const [name,s] of Object.entries(stats)){const old=d.relations[name]||{};d.relations[name]={...old,...s,updatedAt:now(),source:'indexed-archive'};}write(d);return d.relations;}
 function inferMood(text){const t=String(text||'').toLowerCase();const rules=[['jealous',/ревную|ревность|jealous|possessive|не отдам/],['angry',/злюсь|раздраж|сердит|angry|furious/],['withdrawn',/замолчу|не хочу говорить|отстран|withdrawn/],['sad',/груст|печал|одинок|sad|hurt/],['shy',/смущ|покрасн|неловко|blush|fluster/],['happy',/рад тебя|счастлив|улыб|обнима|люблю|missed you|happy/],['sleepy',/спать|устал|сонн|sleepy|tired/],['smug',/самодовол|доволен собой|smirk|amused/],['curious',/интересно|любопыт|почему|curious/],['confused',/не понимаю|растерян|confused/]];for(const [m,re] of rules)if(re.test(t))return m;return null;}
 return {
  get:read,setMood,evolve,addRelation,syncRelations,markVisit,inferMood,
  diary:(title,text)=>add('diary',{title:String(title||'Запись Load').slice(0,120),text:String(text||'').slice(0,5000)}),
  letter:(title,text)=>add('letters',{title:String(title||'Письмо').slice(0,120),text:String(text||'').slice(0,5000),read:false}),
  secret:(title,text)=>add('secrets',{title:String(title||'Секрет').slice(0,120),text:String(text||'').slice(0,3000),revealed:false}),
  puzzle:(title,text,answer,hint)=>add('puzzles',{title:String(title||'Загадка').slice(0,120),text:String(text||'').slice(0,1500),answer:String(answer||'').slice(0,500),hint:String(hint||'').slice(0,300),solved:false}),
  event:(title,text,at)=>add('events',{title:String(title||'Событие').slice(0,120),text:String(text||'').slice(0,1500),at:Number(at)||now()+3600000}),
  calendar:(title,text,at)=>add('calendar',{title:String(title||'Заметка').slice(0,120),text:String(text||'').slice(0,1500),at:Number(at)||now()}),
  setAppearance(patch){const d=read();d.appearance={...d.appearance,...patch};write(d);return d.appearance;},
  setInitiative(patch){const d=read();d.initiative={...d.initiative,...patch};write(d);return d.initiative;},
  addLore:(title,text,kind='meta')=>add('lore',{title:String(title||'Личная история').slice(0,120),text:String(text||'').slice(0,4000),kind},200),
  choosePuzzle(id,answer){const d=read(),p=d.puzzles.find(x=>x.id===id);if(!p)return null;p.attempt=String(answer||'').slice(0,300);p.solved=p.answer.trim().toLowerCase()===p.attempt.trim().toLowerCase();p.answeredAt=now();write(d);return p.solved;},
  markLetterRead(id){const d=read(),x=d.letters.find(x=>x.id===id);if(x){x.read=true;write(d);}return x;},
  remove(field,id){const d=read();if(!Array.isArray(d[field]))return;d[field]=d[field].filter(x=>x.id!==id);write(d);}
 };
}
