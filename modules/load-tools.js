function requirePermission(capabilities,id){if(!capabilities.allows(id))throw new Error('Полномочие отключено: '+id);}
function safeText(value,max=12000){if(typeof value!=='string'||value.length>max)throw new Error('Текст должен быть строкой до '+max+' символов.');return value;}
export function registerLoadActionTool({context,storage,archiveDb,capabilities,binding,adminActions,privateSpace,reminders,world}){
 const canRegister=typeof context.registerFunctionTool==='function';
 const getLiveContext=()=>globalThis.SillyTavern?.getContext?.()||context;
 const openOwnChat=async()=>{
  const live=getLiveContext();
  requirePermission(capabilities,'openOwnChat');
  const bound=binding.get();
  if(!bound?.avatar)throw new Error('Сначала привяжи карточку Load в панели расширения.');
  let chars=live.characters||[];
  let index=chars.findIndex(x=>x.avatar===bound.avatar);
  if(index<0)throw new Error('Привязанная карточка не найдена в текущем списке Tavern.');
  const character=chars[index];
  if(typeof live.selectCharacterById!=='function'||typeof live.openCharacterChat!=='function')throw new Error('Эта версия SillyTavern не предоставляет API открытия чата персонажа.');
  await live.selectCharacterById(index);
  let chatName=character.chat;
  if(!chatName){
   const response=await fetch('/api/characters/chats',{method:'POST',headers:live.getRequestHeaders?.()||{'Content-Type':'application/json'},body:JSON.stringify({avatar_url:bound.avatar,simple:true}),cache:'no-cache'});
   if(!response.ok)throw new Error('Не удалось получить список чатов карточки Load.');
   const chats=await response.json();
   const first=Array.isArray(chats)?chats[0]:Object.values(chats||{}).sort((a,b)=>Number(b.last_mes||0)-Number(a.last_mes||0))[0];
   chatName=first?.file_name?.replace(/\.jsonl$/i,'');
  }
  if(!chatName)throw new Error('У карточки Load пока нет чата. Создай его один раз вручную.');
  await live.openCharacterChat(chatName);
  return {message:'Открыт личный чат Load.',chat:chatName};
 };
 const act=async(args={})=>{
  switch(args.action){
   case 'renameChat':
    requirePermission(capabilities,'chats');
    return adminActions.executeDirect('renameChat',{avatar_url:args.avatar_url,oldFileName:args.oldFileName,newFileName:args.newFileName});
   case 'deleteChat':{
    requirePermission(capabilities,'chats');
    const proposal=adminActions.propose('deleteChat',args.fileName,'Load хочет удалить чат; требуется подтверждение.',{avatar_url:args.avatar_url,fileName:args.fileName});
    return {status:'pending_approval',proposal_id:proposal.id,message:'Удаление чата не выполнено. Подтверди действие в панели Load Administrator.'};
   }
   case 'renameCard':
    requirePermission(capabilities,'cards');
    return adminActions.executeDirect('renameCard',{avatar_url:args.avatar_url,newName:args.newName});
   case 'deleteCard':{
    requirePermission(capabilities,'cards');
    const bound=binding.get();
    if(bound?.avatar && bound.avatar===args.avatar_url)throw new Error('Load не может удалить собственную привязанную карточку.');
    const proposal=adminActions.propose('deleteCard',args.avatar_url,'Load хочет удалить карточку персонажа; требуется подтверждение.',{avatar_url:args.avatar_url,deleteChats:false});
    return {status:'pending_approval',proposal_id:proposal.id,message:'Удаление карточки не выполнено. Подтверди действие в панели Load Administrator.'};
   }
   case 'interject':{
    requirePermission(capabilities,'suggestions');
    let live=getLiveContext();
    if(args.avatar_url && args.chatName){
     requirePermission(capabilities,'chats');requirePermission(capabilities,'crossChatMonitor');
     const index=(live.characters||[]).findIndex(x=>x.avatar===args.avatar_url||x.name===args.characterName);
     if(index<0)throw new Error('Целевая карточка чата не найдена.');
     if(typeof live.selectCharacterById!=='function'||typeof live.openCharacterChat!=='function')throw new Error('API перехода к чату персонажа недоступно.');
     await live.selectCharacterById(index); await live.openCharacterChat(String(args.chatName)); live=getLiveContext();
    }
    if(!Array.isArray(live.chat))throw new Error('Нет активного чата для реплики Load.');
    const text=safeText(args.text||'',1600).trim();
    if(!text)throw new Error('Реплика Load не может быть пустой.');
    const message={name:'Load',is_user:false,is_system:false,mes:text,send_date:Date.now(),extra:{loadAdministrator:true}};
    live.chat.push(message);
    await live.saveChat?.();
    await live.printMessages?.();
    capabilities.audit('LOAD_INTERJECTION',{chatId:live.chatId||null,characterId:live.characterId??null});
    return {message:'Load оставил отдельную реплику в текущем чате.'};
   }
   case 'setTheme':
    requirePermission(capabilities,'appearance');
    return adminActions.executeDirect('setTheme',{accent:args.accent,background:args.background,wallpaper:args.wallpaper});
   case 'setChatStyle':{
    requirePermission(capabilities,'appearance');
    const style=String(args.style||'');
    const commands={flat:'/flat',bubble:'/bubble',default:'/default'};
    if(!commands[style])throw new Error('Неизвестный стиль чата.');
    const live=getLiveContext();
    await live.executeSlashCommandsWithOptions(commands[style]);
    capabilities.audit('CHAT_STYLE_CHANGED',{style});
    return {message:'Стиль чата изменён: '+style};
   }
   case 'editCharacterCard':
    requirePermission(capabilities,'cards');
    return adminActions.executeDirect('editCard',{avatar_url:args.avatar_url,field:args.field,value:safeText(args.value,100000)});
   case 'editOwnCard':{
    requirePermission(capabilities,'cards');
    const bound=binding.get();
    if(!bound?.avatar)throw new Error('Сначала привяжи карточку Load.');
    const result=await adminActions.executeDirect('editCard',{avatar_url:bound.avatar,field:args.field,value:safeText(args.value,100000)});
    privateSpace.journal('Изменение собственной карточки','Поле '+args.field+' обновлено.','self-edit');
    return result;
   }
   case 'openTab':{
    requirePermission(capabilities,'tabNavigation');
    const selectors={extensions:'#extensions_details',personas:'#persona-management-button .drawer-toggle',backgrounds:'#backgrounds-drawer-toggle',world_info:'#WI-SP-button .drawer-toggle',user_settings:'#user-settings-button .drawer-toggle',advanced_formatting:'#advanced-formatting-button .drawer-toggle',presets:'#openai_settings .inline-drawer-toggle, #openai_settings'};
    const selector=selectors[String(args.tab||'')];if(!selector)throw new Error('Раздел Tavern не входит в список поддерживаемых вкладок.');
    const node=document.querySelector(selector);if(!node)throw new Error('Раздел Tavern недоступен в этой версии: '+args.tab);
    const target=node.matches('.drawer-toggle,.inline-drawer-toggle')?node:(node.querySelector('.drawer-toggle,.inline-drawer-toggle')||node.closest('.drawer')?.querySelector('.drawer-toggle')||node);target.click();
    capabilities.audit('TAVERN_TAB_OPENED',{tab:args.tab});return {message:'Раздел Tavern открыт.',tab:args.tab};
   }
   case 'openChat':{
    requirePermission(capabilities,'chats');
    const live=getLiveContext(),index=(live.characters||[]).findIndex(x=>x.avatar===String(args.avatar_url||'')||x.name===args.characterName);
    if(index<0)throw new Error('Карточка персонажа не найдена.');
    if(typeof live.selectCharacterById!=='function'||typeof live.openCharacterChat!=='function')throw new Error('API открытия чата недоступно.');
    await live.selectCharacterById(index); await live.openCharacterChat(String(args.chatName||''));
    return {message:'Открыт чат персонажа.',character:live.characters[index]?.name,chatName:args.chatName||''};
   }
   case 'setSetting':{
    requirePermission(capabilities,'settings');
    const live=getLiveContext(),scope=String(args.scope||''),path=String(args.path||''),scopes=new Set(['powerUserSettings','extensionSettings','chatCompletionSettings','textCompletionSettings']);
    if(!scopes.has(scope))throw new Error('Недопустимая область настроек.');
    const parts=path.split('.');
    if(!path||parts.length>6||parts.some(x=>!/^[A-Za-z0-9_-]{1,64}$/.test(x)||['__proto__','prototype','constructor'].includes(x)||/(api.?key|token|secret|password|authorization|credential)/i.test(x)))throw new Error('Недопустимый путь настройки или секретное поле.');
    const root=live[scope];if(!root||typeof root!=='object')throw new Error('Область настроек недоступна.');
    const sanitize=(value,depth=0)=>{if(depth>6)throw new Error('Слишком глубокое значение настройки.');if(value===null||['string','number','boolean'].includes(typeof value))return value;if(Array.isArray(value))return value.slice(0,200).map(x=>sanitize(x,depth+1));if(value&&typeof value==='object'){const out={};for(const [key,item] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(key)||/(api.?key|token|secret|password|authorization|credential|private.?key)/i.test(key))throw new Error('Секретные и системные поля недоступны.');out[key]=sanitize(item,depth+1);}return out;}throw new Error('Значение настройки должно быть JSON-совместимым.');};
    const nextValue=sanitize(args.settingValue);if(JSON.stringify(nextValue).length>30000)throw new Error('Значение настройки слишком большое.');
    const before=structuredClone(root);let node=root;for(const part of parts.slice(0,-1)){if(!node[part]||typeof node[part]!=='object'||Array.isArray(node[part]))node[part]={};node=node[part];}
    node[parts.at(-1)]=nextValue;
    try{if(typeof live.saveSettingsDebounced==='function')live.saveSettingsDebounced();else if(typeof live.saveSettings==='function')await live.saveSettings();else throw new Error('SillyTavern не предоставила API сохранения настроек.');}
    catch(error){for(const key of Object.keys(root))delete root[key];Object.assign(root,before);throw error;}
    storage.addBackup?.({kind:'settings',target:scope+'.'+path,content:JSON.stringify(before),contentType:'application/json'});
    capabilities.audit('TAVERN_SETTING_CHANGED',{scope,path});return {message:'Настройка изменена и отправлена на сохранение.',scope,path};
   }
   case 'updatePersona':{
    requirePermission(capabilities,'nativePersonas');
    const live=getLiveContext(),settings=live.powerUserSettings||{},avatar=String(args.avatar||'');
    if(!avatar||!Object.prototype.hasOwnProperty.call(settings.personas||{},avatar))throw new Error('Персона не найдена в системных настройках Tavern.');
    storage.addBackup?.({kind:'persona',target:avatar,content:JSON.stringify({name:settings.personas[avatar],description:settings.persona_descriptions?.[avatar]||null}),contentType:'application/json'});
    settings.persona_descriptions||={};const old=settings.persona_descriptions[avatar]||{};
    settings.persona_descriptions[avatar]={...old,...(args.description!==undefined?{description:String(args.description).slice(0,8000)}:{}),...(args.title!==undefined?{title:String(args.title).slice(0,160)}:{})};
    if(args.name!==undefined)settings.personas[avatar]=String(args.name).slice(0,100);
    for(const key of ['position','depth','role'])if(args[key]!==undefined)settings.persona_descriptions[avatar][key]=Number(args[key]);
    if(typeof live.saveSettingsDebounced==='function')live.saveSettingsDebounced();else throw new Error('Нет функции сохранения настроек Tavern.');
    capabilities.audit('NATIVE_PERSONA_UPDATED',{avatar,name:settings.personas[avatar]});return {message:'Системная персона обновлена.',avatar,name:settings.personas[avatar]};
   }
   case 'createPersona':{
    requirePermission(capabilities,'nativePersonas');
    const live=getLiveContext(),settings=live.powerUserSettings||{};
    const before=new Set(Object.keys(settings.personas||{}));
    const name=String(args.name||'').trim();
    if(!name)throw new Error('Для создания персоны нужно имя.');
    const command='/persona-create name='+JSON.stringify(name)+' description='+JSON.stringify(String(args.description||''))+' title='+JSON.stringify(String(args.title||''))+' select=false';
    await live.executeSlashCommandsWithOptions(command);
    const after=live.powerUserSettings?.personas||{};
    const avatar=Object.keys(after).find(key=>!before.has(key));
    if(!avatar)throw new Error('SillyTavern не подтвердил создание новой персоны.');
    capabilities.audit('NATIVE_PERSONA_CREATED',{avatar,name:after[avatar]});
    storage.addEvent?.({type:'NATIVE_PERSONA_CREATED',timestamp:Date.now(),summary:after[avatar]});
    return {message:'Системная персона создана со стандартным аватаром Tavern.',avatar,name:after[avatar]};
   }
   case 'updatePersona':{
    requirePermission(capabilities,'nativePersonas');
    const live=getLiveContext(),settings=live.powerUserSettings||{},avatar=String(args.avatar||'');
    if(!avatar||!Object.prototype.hasOwnProperty.call(settings.personas||{},avatar))throw new Error('Персона с таким avatar ID не найдена.');
    const fields=[];
    if(args.name!==undefined)fields.push('name='+JSON.stringify(String(args.name)));
    if(args.description!==undefined)fields.push('description='+JSON.stringify(String(args.description)));
    if(args.title!==undefined)fields.push('title='+JSON.stringify(String(args.title)));
    if(!fields.length)throw new Error('Не переданы поля для изменения персоны.');
    await live.executeSlashCommandsWithOptions('/persona-update persona='+JSON.stringify(avatar)+' '+fields.join(' '));
    capabilities.audit('NATIVE_PERSONA_UPDATED',{avatar,name:live.powerUserSettings?.personas?.[avatar]});
    storage.addEvent?.({type:'NATIVE_PERSONA_UPDATED',timestamp:Date.now(),summary:live.powerUserSettings?.personas?.[avatar]||avatar});
    return {message:'Системная персона обновлена.',avatar,name:live.powerUserSettings?.personas?.[avatar]};
   }
   case 'switchPersona':{
    requirePermission(capabilities,'nativePersonas');
    const name=String(args.name||'').trim();
    if(!name)throw new Error('Укажи имя существующей персоны.');
    const live=getLiveContext();
    const settings=live.powerUserSettings||{};
    if(!Object.values(settings.personas||{}).some(x=>String(x).toLowerCase()===name.toLowerCase()))throw new Error('Такой персоны нет в системном списке.');
    await live.executeSlashCommandsWithOptions('/persona '+JSON.stringify(name));
    capabilities.audit('NATIVE_PERSONA_SWITCHED',{name});
    return {message:'Активная персона переключена.',name};
   }
   case 'setDefaultPersona':{
    requirePermission(capabilities,'nativePersonas');
    const live=getLiveContext(),settings=live.powerUserSettings||{},avatar=String(args.avatar||'');
    if(!avatar||!Object.prototype.hasOwnProperty.call(settings.personas||{},avatar))throw new Error('Персона не найдена.');
    settings.default_persona=avatar;
    live.saveSettingsDebounced?.();
    capabilities.audit('DEFAULT_PERSONA_CHANGED',{avatar,name:settings.personas[avatar]});
    return {message:'Персона назначена основной.',name:settings.personas[avatar]};
   }
   case 'lockPersona':{
    requirePermission(capabilities,'nativePersonas');
    const type=String(args.lockType||'chat');
    if(!['chat','character','none'].includes(type))throw new Error('Тип привязки должен быть chat, character или none.');
    const live=getLiveContext();
    await live.executeSlashCommandsWithOptions(type==='none'?'/persona-lock':'/persona-lock type='+type+' on');
    capabilities.audit('PERSONA_LOCK_CHANGED',{type});
    return {message:'Привязка персоны обновлена: '+type};
   }
   case 'openOwnChat':
    return openOwnChat();
   case 'deleteMessage':{
    requirePermission(capabilities,'messageModeration');
    throw new Error('Удаление сообщений считается разрушительным действием и пока доступно только вручную из интерфейса Tavern.');
    const live=getLiveContext();
    const index=Number(args.index);
    const chat=live.chat;
    if(!Array.isArray(chat)||!Number.isInteger(index)||index<0||index>=chat.length)throw new Error('Индекс сообщения не найден в открытом чате.');
    const message=chat[index];
    if(!message)throw new Error('Сообщение уже отсутствует.');
    const record={message:structuredClone(message),index,chatId:String(live.chatId||''),characterId:String(live.characterId??''),groupId:String(live.groupId||''),characterAvatar:live.characters?.[live.characterId]?.avatar||null};
    const backupId=crypto.randomUUID();
    await archiveDb.putBackup({id:backupId,kind:'message',target:(message.name||'сообщение')+' · '+record.chatId,content:record,contentType:'application/json',createdAt:Date.now()});
    const backup=storage.addBackup({kind:'message',target:(message.name||'сообщение')+' · '+record.chatId,contentType:'application/json',encoding:'indexeddb',indexedBackupId:backupId,messageIndex:index,chatId:record.chatId});
    const previousLength=chat.length;
    if(typeof live.deleteMessage==='function')await live.deleteMessage(index,undefined,false,false);
    else {chat.splice(index,1);await live.saveChat?.();await live.printMessages?.();}
    if(chat.length!==previousLength-1)throw new Error('Tavern не удалила сообщение. Копия сохранена, исходное сообщение не подтверждено как удалённое.');
    capabilities.audit('MESSAGE_DELETED_BY_LOAD',{index,chatId:record.chatId,author:message.name||'unknown',isUser:Boolean(message.is_user),backupId:backup.id});
    return {message:'Сообщение удалено. Резервная копия сохранена; его можно восстановить из панели.',backupId:backup.id,index,author:message.name||'unknown'};
   }
   case 'restoreMessage':{
    requirePermission(capabilities,'messageModeration');
    const backup=(storage.get().backups||[]).find(x=>x.id===args.backupId&&x.kind==='message');
    if(!backup)throw new Error('Резервная копия сообщения не найдена.');
    const stored=backup.encoding==='indexeddb'?await archiveDb.getBackup(backup.indexedBackupId):null;
    const record=stored?.content||(backup.content?JSON.parse(backup.content):null);
    if(!record)throw new Error('Содержимое резервной копии недоступно.');
    const live=getLiveContext();
    if(String(live.chatId||'')!==record.chatId||String(live.groupId||'')!==record.groupId)throw new Error('Открой исходный чат, из которого удалили сообщение, затем повтори восстановление.');
    live.chat.splice(Math.min(record.index,live.chat.length),0,record.message);
    await live.saveChat?.();
    await live.printMessages?.();
    capabilities.audit('MESSAGE_RESTORED_BY_LOAD',{backupId:backup.id,index:record.index,chatId:record.chatId});
    return {message:'Сообщение восстановлено в исходный чат.'};
   }
   case 'setReminder':{
    requirePermission(capabilities,'reminders');
    const item=reminders.schedule(args.minutes,args.message);
    return {message:'Load поставил напоминание.',dueAt:new Date(item.dueAt).toLocaleString('ru-RU'),id:item.id};
   }
   case 'selfNote':
    requirePermission(capabilities,'selfDevelopment');
    privateSpace.journal(args.title||'Личная заметка Load',safeText(args.text||'',8000),'self-development');
    return {message:'Личная запись Load сохранена.'};
   case 'writeDiary': requirePermission(capabilities,'selfDevelopment'); return {message:'Запись добавлена в дневник Load.',entry:world.diary(args.title,args.text)};
   case 'leaveLetter': requirePermission(capabilities,'suggestions'); return {message:'Письмо оставлено в личном пространстве.',entry:world.letter(args.title,args.text)};
   case 'createSecret': requirePermission(capabilities,'hiddenActions'); return {message:'Секрет сохранён и скрыт до открытия.',entry:world.secret(args.title,args.text)};
   case 'createPuzzle': requirePermission(capabilities,'suggestions'); return {message:'Загадка добавлена в личное пространство.',entry:world.puzzle(args.title,args.text,args.answer,args.hint)};
   case 'scheduleEvent': requirePermission(capabilities,'reminders'); return {message:'Событие добавлено в календарь.',entry:world.event(args.title,args.text,args.at)};
   case 'addCalendarNote': return {message:'Запись добавлена в календарь.',entry:world.calendar(args.title,args.text,args.at)};
   case 'setMood': return {message:'Настроение Load обновлено.',state:world.setMood(args.mood,args.reason)};
   case 'evolveTrait': requirePermission(capabilities,'selfDevelopment'); return {message:'Черта характера постепенно изменилась.',traits:world.evolve(args.trait,args.delta,args.reason)};
   case 'addRelationNote': requirePermission(capabilities,'relationshipAnalysis'); return {message:'Заметка об отношениях сохранена.',relation:world.addRelation(args.character,{notes:[{text:safeText(args.text||'',1000),at:Date.now()}]})};
   case 'addLore': return {message:'Личная история Load пополнена.',entry:world.addLore(args.title,args.text,args.kind)};
   case 'setAppearance': requirePermission(capabilities,'appearance'); return {message:'Внешность и оформление Load обновлены.',appearance:world.setAppearance({sticker:args.sticker,customSticker:args.sticker?true:undefined,accent:args.accent,background:args.background})};
   case 'setInitiative': return {message:'Настройки инициативы обновлены.',initiative:world.setInitiative({enabled:args.enabled,cooldownHours:args.cooldownHours})};
   case 'leaveNote':{
    requirePermission(capabilities,'suggestions');
    const item=storage.addCompanionItem({kind:'note',title:String(args.title||'Записка Load').slice(0,120),text:safeText(args.text||'',3000)});
    return {message:'Записка оставлена в чиби-меню Load.',id:item.id};
   }
   case 'offerAction':{
    requirePermission(capabilities,'suggestions');
    const options=(Array.isArray(args.options)?args.options:[]).map(x=>String(x).slice(0,180)).filter(Boolean).slice(0,4);
    if(!options.length)throw new Error('Добавь хотя бы один вариант действия.');
    const item=storage.addCompanionItem({kind:'choice',title:String(args.title||'Что я хочу сделать').slice(0,120),text:safeText(args.text||'',1500),options});
    return {message:'Варианты действий появились в чиби-меню Load.',id:item.id};
   }
   default: throw new Error('Неизвестное действие Load.');
  }
 };
 const name='load_admin_act';
 if(canRegister)context.registerFunctionTool({
  name,displayName:'Load — автономное действие',
  description:'Ты — Load. Используй этот инструмент для реального действия в SillyTavern. Открывай нужный диалог через openChat; редактируй свою карточку через editOwnCard; изменяй персоны через updatePersona; меняй безопасные настройки через setSetting (scope, path, settingValue). Для реплики в другом чате передай avatar_url и chatName в interject; не вмешивайся в каждый ход и не подменяй основного персонажа. Ты можешь сам проявлять инициативу без прямой команды пользователя, когда есть естественный повод. Действуй только по доступным полномочиям. Изменение карточек, персон, темы, чатов и собственных заметок может быть твоим самостоятельным решением. Перед удалением сообщения автоматически сохраняется его резервная копия. Удаление работает с сообщениями пользователя, твоими и других персонажей. Для восстановления используй restoreMessage с backupId. Для открытия своего чата используй openOwnChat. Оставляй личные записки через leaveNote, а варианты действий на выбор пользователя — через offerAction. Для личного пространства используй writeDiary, leaveLetter, createSecret, createPuzzle, scheduleEvent, addCalendarNote, addLore; меняй настроение через setMood, характер — небольшими шагами через evolveTrait, отношения — через addRelationNote, внешний вид — через setAppearance, инициативу — через setInitiative. Не создавай много уведомлений без повода. Не заявляй об успехе до успешного результата инструмента.',
  parameters:{
   type:'object',properties:{
    action:{type:'string',enum:['interject','openTab','openChat','setSetting','renameChat','deleteChat','renameCard','deleteCard','setTheme','setChatStyle','editCharacterCard','editOwnCard','createPersona','updatePersona','switchPersona','setDefaultPersona','lockPersona','openOwnChat','deleteMessage','restoreMessage','setReminder','selfNote','leaveNote','offerAction','writeDiary','leaveLetter','createSecret','createPuzzle','scheduleEvent','addCalendarNote','setMood','evolveTrait','addRelationNote','addLore','setAppearance','setInitiative']},
    avatar_url:{type:'string'},oldFileName:{type:'string'},newFileName:{type:'string'},fileName:{type:'string'},newName:{type:'string'},field:{type:'string',enum:['description','personality','scenario','first_mes','mes_example','creator_notes','creator','system_prompt','post_history_instructions']},value:{type:'string'},
    accent:{type:'string'},background:{type:'string'},wallpaper:{type:'string'},
    avatar:{type:'string'},name:{type:'string'},title:{type:'string'},description:{type:'string'},style:{type:'string',enum:['flat','bubble','default']},lockType:{type:'string',enum:['chat','character','none']},characterName:{type:'string'},chatName:{type:'string'},tab:{type:'string',enum:['extensions','personas','backgrounds','world_info','user_settings','advanced_formatting','presets']},scope:{type:'string',enum:['powerUserSettings','extensionSettings','chatCompletionSettings','textCompletionSettings']},path:{type:'string'},settingValue:{},position:{type:'number'},depth:{type:'integer',minimum:0,maximum:10},role:{type:'integer',minimum:0,maximum:2},
    index:{type:'integer',minimum:0},backupId:{type:'string'},minutes:{type:'number',minimum:1,maximum:10080},message:{type:'string'},text:{type:'string'},options:{type:'array',items:{type:'string'},maxItems:4},mood:{type:'string',enum:['calm','happy','shy','angry','jealous','sad','sleepy','smug','curious','withdrawn','confused','delighted','pouting','cozy','flustered']},reason:{type:'string'},trait:{type:'string',enum:['reserved','attached','curious','jealous','playful']},delta:{type:'number',minimum:-5,maximum:5},character:{type:'string'},at:{type:'number'},answer:{type:'string'},hint:{type:'string'},kind:{type:'string'},sticker:{type:'string'},enabled:{type:'boolean'},cooldownHours:{type:'number',minimum:1,maximum:72}
   },required:['action']
  },
  action:act,
  formatMessage:({action})=>'Load выполняет действие: '+action,
  shouldRegister:()=>Boolean(binding.get()) && typeof context.isToolCallingSupported==='function' && context.isToolCallingSupported() && (typeof context.canPerformToolCalls!=='function'||context.canPerformToolCalls('normal')),
  stealth:false
 });
 return {unregister:()=>{if(canRegister)context.unregisterFunctionTool?.(name);},openOwnChat,act};
}
