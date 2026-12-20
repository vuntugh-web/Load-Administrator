const KEY = 'load-administrator-capabilities-v1';
export const CAPABILITIES = [
  {id:'longMemory',label:'Долгосрочная память',group:'Память'},
  {id:'changeTracking',label:'Отслеживание изменений',group:'Память'},
  {id:'relationshipAnalysis',label:'Анализ отношений',group:'Память'},
  {id:'appearance',label:'Изменение оформления',group:'Управление Tavern'},
  {id:'suggestions',label:'Самостоятельные предложения',group:'Поведение'},
  {id:'jealousy',label:'Ревность',group:'Поведение'},
  {id:'readLogs',label:'Чтение логов',group:'Память'},
  {id:'personas',label:'Управление персонами',group:'Управление Tavern'},
  {id:'cards',label:'Управление карточками',group:'Управление Tavern'},
  {id:'chats',label:'Управление чатами',group:'Управление Tavern'},
  {id:'hiddenActions',label:'Скрытые действия',group:'Поведение'},
  {id:'selfDevelopment',label:'Саморазвитие',group:'Поведение'},
  {id:'messageModeration',label:'Удаление и восстановление сообщений',group:'Автономные действия'},
  {id:'nativePersonas',label:'Управление системными персонами',group:'Управление Tavern'},
  {id:'openOwnChat',label:'Открытие собственного чата',group:'Автономные действия'},
  {id:'reminders',label:'Напоминания и самостоятельный контакт',group:'Поведение'},
  {id:'autonomousControl',label:'Автономные решения Load',group:'Поведение'},
  {id:'crossChatMonitor',label:'Мониторинг всех чатов',group:'Память'},
  {id:'settings',label:'Управление настройками Tavern',group:'Управление Tavern'},
  {id:'presets',label:'Управление пресетами и шаблонами',group:'Управление Tavern'},
  {id:'tabNavigation',label:'Навигация по вкладкам Tavern',group:'Управление Tavern'}
];
const defaults = Object.fromEntries(CAPABILITIES.map(x=>[x.id,true]));
const dangerous = new Set(['deleteChat','deleteCard','editCard','editPersona','switchPersona','applyCustomCss','changeWallpaper']);
export function createCapabilities(storage) {
  const read=()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{return {...defaults};}};
  const write=v=>localStorage.setItem(KEY,JSON.stringify(v));
  const audit=(type,details={})=>storage.addAudit({type,details,at:Date.now()});
  return {
    list:()=>CAPABILITIES.map(x=>({...x,enabled:read()[x.id]})),
    get:read,
    set(id,enabled){if(!CAPABILITIES.some(x=>x.id===id))throw new Error('Неизвестная способность.');const v=read();v[id]=Boolean(enabled);write(v);audit('CAPABILITY_CHANGED',{id,enabled:Boolean(enabled)});return v;},
    allows(id){return Boolean(read()[id]);},
    propose(type,target,reason,details={}){const item={id:crypto.randomUUID(),type,target:String(target||''),reason:String(reason||''),details,status:'pending',createdAt:Date.now(),requiresApproval:dangerous.has(type)||details.requiresApproval!==false};storage.addProposal(item);audit('ACTION_PROPOSED',{id:item.id,type,target:item.target});return item;},
    resolve(id,approved){const item=storage.resolveProposal(id,approved?'approved':'rejected');if(item)audit(approved?'ACTION_APPROVED':'ACTION_REJECTED',{id,type:item.type});return item;},
    audit
  };
}
export function createPrivateSpace(storage) {
  return {
    list(){return storage.get().hiddenPersonas||[];},
    save(persona){const p={id:persona.id||crypto.randomUUID(),name:String(persona.name||'Скрытая персона').slice(0,100),description:String(persona.description||'').slice(0,8000),message:String(persona.message||'').slice(0,5000),enabled:persona.enabled!==false,updatedAt:Date.now(),createdAt:persona.createdAt||Date.now()};storage.saveHiddenPersona(p);storage.addJournal({kind:'hidden-persona',title:p.name,text:'Создана или обновлена скрытая персона.'});return p;},
    remove(id){const p=this.list().find(x=>x.id===id);storage.removeHiddenPersona(id);if(p)storage.addJournal({kind:'hidden-persona',title:p.name,text:'Скрытая персона удалена из личного пространства.'});},
    journal(title,text,kind='note'){storage.addJournal({title:String(title||'Заметка Load').slice(0,160),text:String(text||'').slice(0,8000),kind});},
    entries(){return storage.get().journal||[];}
  };
}
export function applyLoadTheme({accent='#9876c9',background='#17131f',wallpaper=''}) {
  const safeColor=v=>/^#[0-9a-f]{3,8}$/i.test(String(v))?String(v):'#9876c9';
  let url='';
  if(wallpaper){try{const u=new URL(wallpaper,location.href);if(!['https:','http:'].includes(u.protocol))throw new Error();url=u.href;}catch{throw new Error('Для обоев укажи корректную ссылку HTTP(S).');}}
  let style=document.getElementById('load-admin-theme-style');
  if(!style){style=document.createElement('style');style.id='load-admin-theme-style';document.head.append(style);}
  style.textContent=':root{--load-accent:'+safeColor(accent)+';} body{'+(url?'background-image:linear-gradient(#100d18aa,#100d18cc),url("'+url.replace(/["\\]/g,'')+'");background-size:cover;background-attachment:fixed;':'background-color:'+safeColor(background)+';')+'} #load-admin-root{--la-accent:'+safeColor(accent)+';}';
  localStorage.setItem('load-administrator-theme-v1',JSON.stringify({accent:safeColor(accent),background:safeColor(background),wallpaper:url}));
  return true;
}
export function restoreLoadTheme(){try{const v=JSON.parse(localStorage.getItem('load-administrator-theme-v1')||'null');if(v)applyLoadTheme(v);}catch(error){console.warn('[Load] Theme restore failed',error);}}
