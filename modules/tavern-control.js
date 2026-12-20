const FORBIDDEN_KEY=/(api.?key|token|secret|password|authorization|credential|private.?key)/i;
const SAFE_SCOPES=new Set(['powerUserSettings','extensionSettings','chatCompletionSettings','textCompletionSettings']);
const ALLOWED_CARD_FIELDS=new Set(['description','personality','scenario','first_mes','mes_example','creator_notes','creator','tags','system_prompt','post_history_instructions']);
function clone(value){return structuredClone(value);}
function clean(value,depth=0){
    if(depth>5)return '[depth-limit]';
    if(value===null||['string','number','boolean'].includes(typeof value))return typeof value==='string'?value.slice(0,1800):value;
    if(Array.isArray(value))return value.slice(0,30).map(x=>clean(x,depth+1));
    if(typeof value==='object'){const out={};for(const [k,v] of Object.entries(value)){if(FORBIDDEN_KEY.test(k)||typeof v==='function')continue;out[k]=clean(v,depth+1);}return out;}
    return String(value);
}
function pathParts(path){
    if(typeof path!=='string'||!path.trim())throw new Error('Не указан путь настройки.');
    const parts=path.split('.');
    if(parts.length>6||parts.some(x=>! /^[A-Za-z0-9_-]{1,64}$/.test(x)||['__proto__','prototype','constructor'].includes(x)||FORBIDDEN_KEY.test(x)))throw new Error('Недопустимый путь настройки.');
    return parts;
}
function getPath(root,parts){return parts.reduce((node,key)=>node?.[key],root);}
function safeSettingValue(value,depth=0){if(value===undefined)return null;if(depth>6)throw new Error('Слишком глубокое значение настройки.');if(value===null||['string','number','boolean'].includes(typeof value))return value;if(Array.isArray(value))return value.slice(0,200).map(x=>safeSettingValue(x,depth+1));if(typeof value==='object'){const out={};for(const [key,item] of Object.entries(value)){if(FORBIDDEN_KEY.test(key)||['__proto__','prototype','constructor'].includes(key))continue;out[key]=safeSettingValue(item,depth+1);}return out;}throw new Error('Значение настройки должно быть JSON-совместимым.');}
function setPath(root,parts,value){
    let node=root;
    for(const part of parts.slice(0,-1)){if(!node[part]||typeof node[part]!=='object'||Array.isArray(node[part]))node[part]={};node=node[part];}
    node[parts.at(-1)]=value;
}
export function createTavernControl({context,storage,archiveDb,adminActions,world,reminders,openOwnChat,binding,getUserAvatars,setUserAvatar,capabilities}){
    const live=()=>globalThis.SillyTavern?.getContext?.()||context;
    const requireCapability=id=>{if(capabilities&&!capabilities.allows(id))throw new Error('Полномочие отключено: '+id);};
    const style=(id,css)=>{let el=document.getElementById(id);if(!el){el=document.createElement('style');el.id=id;document.head.append(el);}el.textContent=css;};
    function snapshot(){
        const c=live(),p=c.powerUserSettings||{},e=c.extensionSettings||{};
        const characters=(c.characters||[]).slice(0,100).map(x=>({name:x.name,avatar:x.avatar,description:String(x.description||'').slice(0,500),personality:String(x.personality||'').slice(0,500)}));
        const personas=Object.entries(p.personas||{}).slice(0,50).map(([avatar,name])=>({avatar,name,description:String(p.persona_descriptions?.[avatar]?.description||'').slice(0,500)}));
        const current=(c.chat||[]).slice(-12).map(m=>({name:m.name,is_user:!!m.is_user,text:String(m.mes||'').slice(0,900)}));
        const safeSettings={powerUserSettings:clean(p),extensionSettings:clean(e),chatCompletionSettings:clean(c.chatCompletionSettings||{}),textCompletionSettings:clean(c.textCompletionSettings||{})};
        const presets={};
        for(const apiId of ['openai','textgenerationwebui','kobold','novel','context','instruct','sysprompt','reasoning']){
            try{const pm=c.getPresetManager?.(apiId);if(pm){const name=pm.getSelectedPresetName?.();presets[apiId]={name,settings:clean(pm.getPresetSettings?.(name)||{})};}}catch{}
        }
        return {
            localTime:new Date().toLocaleString(),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,
            activeChat:{chatId:c.chatId||null,groupId:c.groupId||null,character:c.character?.name||c.characters?.[c.characterId]?.name||null,messageCount:c.chat?.length||0,recentMessages:current},
            characters,personas,presets,groups:(c.groups||[]).slice(0,60).map(g=>({id:g.id,name:g.name,activeChat:g.chat_id,chats:(g.chats||[]).slice(0,40)})),settings:safeSettings,
            indexedChats:(storage.get().chatIndex||storage.get().chats||[]).slice(0,120),
            recentEvents:(storage.get().events||[]).slice(-40)
        };
    }
    async function openChat(params){
        const c=live(),avatar=String(params.avatar||'');
        const character=(c.characters||[]).find(x=>x.avatar===avatar||x.name===params.character);
        if(!character)throw new Error('Карточка для открытия чата не найдена.');
        const index=(c.characters||[]).indexOf(character);
        if(typeof c.selectCharacterById!=='function'||typeof c.openCharacterChat!=='function')throw new Error('Эта версия SillyTavern не предоставляет API открытия чата.');
        await c.selectCharacterById(index);
        await c.openCharacterChat(String(params.chatName||''));
        return {message:'Открыт чат персонажа '+character.name+'.'};
    }
    async function interject(params){
        const c=live(),text=String(params.text||'').trim();
        if(!text||text.length>1800)throw new Error('Реплика должна содержать от 1 до 1800 символов.');
        if(!Array.isArray(c.chat))throw new Error('Нет активного чата.');
        const last=c.chat.at(-1);
        if(last?.extra?.loadAdministratorInterjection)throw new Error('Load уже оставил реплику в этом ходе.');
        c.chat.push({name:'Load',is_user:false,is_system:false,mes:text,send_date:Date.now(),extra:{loadAdministratorInterjection:true}});
        await c.saveChat?.();await c.printMessages?.();
        return {message:'Отдельная реплика Load добавлена в активный чат.'};
    }
    async function setSetting(params){
        requireCapability('settings');
        const c=live(),scope=String(params.scope||''),parts=pathParts(params.path);
        if(!SAFE_SCOPES.has(scope))throw new Error('Разрешено изменять только настройки SillyTavern, пользовательские настройки и настройки расширений.');
        const root=c[scope];if(!root||typeof root!=='object')throw new Error('Настройки '+scope+' недоступны.');
        const before=clone(root),beforeValue=clone(getPath(root,parts));
        const nextValue=safeSettingValue(params.value);
        if(JSON.stringify(nextValue).length>30000)throw new Error('Значение настройки слишком большое.');
        setPath(root,parts,nextValue);
        try{
            if(typeof c.saveSettingsDebounced==='function')c.saveSettingsDebounced();
            else if(typeof c.saveSettings==='function')await c.saveSettings();
            else throw new Error('SillyTavern не предоставил функцию сохранения настроек.');
        }catch(error){for(const key of Object.keys(root))delete root[key];Object.assign(root,before);throw error;}
        storage.addBackup?.({kind:'settings',target:scope+'.'+parts.join('.'),content:JSON.stringify({scope,path:parts.join('.'),value:safeSettingValue(beforeValue)}),contentType:'application/json'});
        return {message:'Настройка сохранена: '+scope+'.'+parts.join('.')};
    }
    async function executeAutonomous(type,params={},cfg={}){
        switch(type){
            case 'do_nothing':return {message:'Load решил пока не вмешиваться.'};
            case 'write_journal':requireCapability('longMemory');adminActions.writeJournal(params.title,params.text);return {message:'Запись добавлена в дневник.'};
            case 'set_mood':world.setMood(params.mood,params.reason||'Собственное решение Load');return {message:'Настроение изменено.'};
            case 'set_theme':
                requireCapability('appearance');
                if(cfg.allowAppearanceChanges===false)throw new Error('Автономное изменение оформления отключено.');
                return adminActions.executeDirect('setTheme',{accent:params.accent,background:params.background,wallpaper:params.wallpaper});
            case 'set_chat_style':
                requireCapability('appearance');
                if(cfg.allowAppearanceChanges===false)throw new Error('Изменение стиля чата отключено.');
                style('load-agent-chat-style',String(params.css||'').slice(0,12000));
                storage.addEvent?.({type:'LOAD_CHAT_STYLE_CHANGED',timestamp:Date.now(),summary:String(params.reason||'Load изменил стиль чата').slice(0,200)});
                return {message:'Локальный стиль чата изменён.'};
            case 'edit_own_card':
            case 'edit_character_card':{
                requireCapability('cards');
                if(cfg.allowCardEdits===false)throw new Error('Автономное редактирование карточек отключено.');
                const avatar=type==='edit_own_card'?String(binding?.get?.()?.avatar||params.avatar||''):String(params.avatar||'');
                const field=String(params.field||'');
                if(!ALLOWED_CARD_FIELDS.has(field))throw new Error('Поле карточки не входит в разрешённый список.');
                return adminActions.executeDirect('editCard',{avatar_url:avatar,field,value:String(params.value||'')});
            }
            case 'create_persona':{
                requireCapability('personas');requireCapability('nativePersonas');
                if(cfg.allowPersonaEdits===false)throw new Error('Автономное создание персон отключено.');
                const c=live(),name=String(params.name||'Новая персона Load').slice(0,100),description=String(params.description||'').slice(0,8000);
                const avatars=typeof getUserAvatars==='function'?await getUserAvatars(false):[];
                const avatar=String(params.avatar||avatars.find(x=>!c.powerUserSettings?.personas?.[x])||'');
                if(!avatar||!avatars.includes(avatar))throw new Error('Для новой персоны нужен существующий аватар из User Avatars. Выбери avatar из списка.');
                if(c.powerUserSettings?.personas?.[avatar])throw new Error('Этот аватар уже привязан к существующей персоне. Выбери свободный аватар, чтобы не перезаписать её.');
                c.powerUserSettings.personas ||= {};
                c.powerUserSettings.persona_descriptions ||= {};
                c.powerUserSettings.personas[avatar]=name;
                c.powerUserSettings.persona_descriptions[avatar]={description,title:String(params.title||'').slice(0,120),position:Number.isFinite(Number(params.position))?Number(params.position):0,depth:Math.max(0,Math.min(10,Number(params.depth)||2)),role:Math.max(0,Math.min(2,Number(params.role)||0)),lorebook:String(params.lorebook||'').slice(0,200)};
                c.saveSettingsDebounced?.();
                await c.eventSource?.emit?.(c.event_types?.PERSONA_CREATED,{avatarId:avatar,name,description,title:params.title||''});
                return {message:'Создана персона «'+name+'» на основе аватара '+avatar+'.'};
            }
            case 'edit_persona':{
                requireCapability('personas');requireCapability('nativePersonas');
                if(cfg.allowPersonaEdits===false)throw new Error('Автономное редактирование персон отключено.');
                const c=live(),avatar=String(params.avatar||''),name=String(params.name||'').slice(0,100),description=String(params.description||'').slice(0,8000);
                if(!avatar||!c.powerUserSettings?.personas?.[avatar])throw new Error('Персона не найдена в текущих настройках.');
                const settings=c.powerUserSettings;
                storage.addBackup?.({kind:'persona',target:avatar,content:JSON.stringify({name:settings.personas[avatar],description:settings.persona_descriptions?.[avatar]||null}),contentType:'application/json'});
                settings.persona_descriptions ||= {};
                settings.persona_descriptions[avatar]={...(settings.persona_descriptions[avatar]||{}),title:name,description,...(params.position!==undefined?{position:Number(params.position)}:{}),...(params.depth!==undefined?{depth:Math.max(0,Math.min(10,Number(params.depth)||0))}:{}),...(params.role!==undefined?{role:Math.max(0,Math.min(2,Number(params.role)||0))}:{}),...(params.lorebook!==undefined?{lorebook:String(params.lorebook).slice(0,200)}:{})};
                if(name)settings.personas[avatar]=name;
                if(typeof c.saveSettingsDebounced==='function')c.saveSettingsDebounced();else throw new Error('Нет API сохранения пользовательских настроек.');
                await c.eventSource?.emit?.(c.event_types?.PERSONA_UPDATED,{avatarId:avatar,name,description});
                return {message:'Персона обновлена.'};
            }
            case 'switch_persona':{
                requireCapability('personas');requireCapability('nativePersonas');
                const avatar=String(params.avatar||'');
                if(!avatar||!live().powerUserSettings?.personas?.[avatar])throw new Error('Персона для переключения не найдена.');
                if(typeof setUserAvatar!=='function')throw new Error('Функция переключения персоны недоступна.');
                await setUserAvatar(avatar);
                return {message:'Активная персона изменена.'};
            }
            case 'edit_preset':{
                requireCapability('presets');
                if(cfg.allowPresetEdits===false)throw new Error('Автономное редактирование пресетов отключено.');
                const c=live(),pm=c.getPresetManager?.(params.apiId||undefined);
                if(!pm)throw new Error('Менеджер пресетов недоступен для текущего API.');
                const name=String(pm.getSelectedPresetName?.()||'');
                if(!name)throw new Error('Не выбран пресет для редактирования.');
                const preset=pm.getPresetSettings?.(name);
                if(!preset||typeof preset!=='object')throw new Error('Не удалось прочитать текущий пресет.');
                const before=clone(preset),parts=pathParts(params.path);
                setPath(preset,parts,params.value);
                storage.addBackup?.({kind:'preset',target:pm.apiId+':'+name,content:JSON.stringify(before),contentType:'application/json'});
                await pm.savePreset(name,preset);
                return {message:'Пресет «'+name+'» обновлён: '+parts.join('.')};
            }
            case 'open_own_chat':
                requireCapability('openOwnChat');requireCapability('tabNavigation');
                if(!cfg.allowChatNavigation)throw new Error('Автономная навигация отключена.');
                return openOwnChat();
            case 'open_chat':
                requireCapability('tabNavigation');
                if(!cfg.allowChatNavigation)throw new Error('Автономная навигация отключена.');
                return openChat(params);
            case 'open_group_chat':{
                requireCapability('tabNavigation');
                if(!cfg.allowChatNavigation)throw new Error('Автономная навигация отключена.');
                const c=live(),groupId=String(params.groupId||''),chatId=String(params.chatId||'');
                if(!groupId||!chatId||typeof c.openGroupChat!=='function')throw new Error('Групповой чат или API его открытия недоступны.');
                await c.openGroupChat(groupId,chatId);
                return {message:'Открыт групповой чат.'};
            }
            case 'open_tab':{
                requireCapability('tabNavigation');
                if(!cfg.allowChatNavigation)throw new Error('Автономная навигация отключена.');
                const tabs={
                    extensions:'#extensions_details',
                    personas:'#persona-management-button .drawer-toggle',
                    backgrounds:'#backgrounds-drawer-toggle',
                    world_info:'#WI-SP-button .drawer-toggle',
                    user_settings:'#user-settings-button .drawer-toggle',
                    advanced_formatting:'#advanced-formatting-button .drawer-toggle',
                    presets:'#openai_settings .inline-drawer-toggle, #openai_settings',
                };
                const selector=tabs[String(params.tab||'')];
                if(!selector)throw new Error('Неизвестная вкладка Tavern.');
                const candidate=document.querySelector(selector);
                if(!candidate)throw new Error('Вкладка недоступна в текущей версии SillyTavern: '+params.tab);
                const target=candidate.matches('.drawer-toggle,.inline-drawer-toggle')?candidate:(candidate.querySelector('.drawer-toggle,.inline-drawer-toggle')||candidate.closest('.drawer')?.querySelector('.drawer-toggle')||candidate);
                target.click();
                return {message:'Load открыл раздел Tavern: '+params.tab};
            }
            case 'interject':
                requireCapability('suggestions');
                if(cfg.actInOtherChats===false)throw new Error('Вмешательство в другие чаты отключено.');
                return interject(params);
            case 'create_reminder':
                requireCapability('reminders');
                return reminders.schedule(Number(params.minutes)||60,String(params.message||'Я хотел напомнить о себе.'));
            case 'rename_chat':
                requireCapability('chats');
                return adminActions.executeDirect('renameChat',{avatar_url:params.avatar,oldFileName:params.chatName,newFileName:params.newName});
            case 'delete_chat':
                requireCapability('chats');
                if(!cfg.allowDestructiveActions)throw new Error('Удаление чатов требует включения разрушительных автономных действий.');
                return adminActions.executeDirect('deleteChat',{avatar_url:params.avatar,fileName:params.chatName});
            case 'rename_character_card':
                requireCapability('cards');
                if(cfg.allowCardEdits===false)throw new Error('Автономное редактирование карточек отключено.');
                if(String(params.avatar||'')===String(binding?.get?.()?.avatar||''))throw new Error('Load не будет переименовывать собственную привязанную карточку без отдельного механизма переноса привязки.');
                return adminActions.executeDirect('renameCard',{avatar_url:params.avatar,newName:params.newName});
            case 'delete_group_chat':{
                requireCapability('chats');
                if(!cfg.allowDestructiveActions)throw new Error('Удаление групповых чатов требует включения разрушительных автономных действий.');
                const c=live(),groupId=String(params.groupId||''),chatId=String(params.chatId||''),group=(c.groups||[]).find(x=>x.id===groupId);
                if(!group||!Array.isArray(group.chats)||!group.chats.includes(chatId))throw new Error('Групповой чат не найден.');
                if(String(c.groupId||'')===groupId&&String(c.chatId||'')===chatId)throw new Error('Сначала переключись на другой чат. Нельзя удалять открытый групповой чат.');
                if(group.chats.length<=1)throw new Error('Нельзя удалять последний чат группы. Сначала создай другой групповой чат.');
                const raw=await postJson(c,'/api/chats/group/get',{id:chatId});
                const backupId=crypto.randomUUID();
                await archiveDb.putBackup({id:backupId,kind:'group-chat',target:group.name+'/'+chatId,content:JSON.stringify(raw),contentType:'application/json',createdAt:Date.now()});
                storage.addBackup?.({kind:'group-chat',target:group.name+'/'+chatId,contentType:'application/json',encoding:'indexeddb',indexedBackupId:backupId});
                const response=await fetch('/api/chats/group/delete',{method:'POST',headers:c.getRequestHeaders?.()||{'Content-Type':'application/json'},body:JSON.stringify({id:chatId}),cache:'no-cache'});
                if(!response.ok)throw new Error('SillyTavern не смог удалить групповой чат ('+response.status+').');
                group.chats.splice(group.chats.indexOf(chatId),1);
                if(group.chat_id===chatId)group.chat_id=group.chats.at(-1)||null;
                const saved=await fetch('/api/groups/edit',{method:'POST',headers:c.getRequestHeaders?.()||{'Content-Type':'application/json'},body:JSON.stringify(group),cache:'no-cache'});
                if(!saved.ok)throw new Error('Групповой чат удалён, но не удалось сохранить обновлённый список чатов группы.');
                await c.getCharacters?.();
                const record=await archiveDb.all();const cached=record.find(x=>x.id==='group::'+groupId+'::'+chatId);if(cached)await archiveDb.delete(cached.id);
                if(c.event_types?.GROUP_CHAT_DELETED)await c.eventSource?.emit?.(c.event_types.GROUP_CHAT_DELETED,chatId);
                return {message:'Групповой чат удалён. Локальная резервная копия сохранена.'};
            }
            case 'delete_character_card':
                requireCapability('cards');
                if(String(params.avatar||'')===String(binding?.get?.()?.avatar||''))throw new Error('Load не может удалить собственную привязанную карточку.');
                if((live().groups||[]).some(g=>(g.members||[]).includes(String(params.avatar||''))))throw new Error('Эта карточка участвует в группах. Сначала удали её из групп или измени их состав.');
                if(!cfg.allowDestructiveActions)throw new Error('Удаление карточек требует включения разрушительных автономных действий.');
                return adminActions.executeDirect('deleteCard',{avatar_url:params.avatar,deleteChats:false});
            case 'set_setting':
                return setSetting(params);
            default:throw new Error('Неизвестное автономное действие: '+type);
        }
    }
    return {snapshot,executeAutonomous,setSetting,openChat,interject};
}
