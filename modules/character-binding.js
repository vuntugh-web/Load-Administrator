import { LOAD_SYSTEM_PROFILE } from './load-personality.js';

const KEY = 'load-administrator-binding-v1';
const PREFS = 'load-administrator-runtime-v1';

export function createCharacterBinding(storage, archiveDb, capabilities=null, presence=null, tavernContext=null, world=null) {
    function get() {
        try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
    }
    function set(character) {
        if (!character) { localStorage.removeItem(KEY); return null; }
        const value={name:String(character.name||'Load').slice(0,120),avatar:String(character.avatar||''),index:Number.isInteger(character.index)?character.index:-1,boundAt:Date.now()};
        localStorage.setItem(KEY,JSON.stringify(value)); return value;
    }
    function getPreferences() {
        try { return {...{autoInject:true,autoSync:true,contextChars:12000},...(JSON.parse(localStorage.getItem(PREFS)||'{}'))}; }
        catch { return {autoInject:true,autoSync:true,contextChars:12000}; }
    }
    function setPreferences(patch) {
        const next={...getPreferences(),...patch};
        next.contextChars=Math.max(3000,Math.min(24000,Number(next.contextChars)||12000));
        localStorage.setItem(PREFS,JSON.stringify(next)); return next;
    }
    function isBoundCharacter(context) {
        const b=get(); if(!b||!context) return false;
        const c=context.characters?.[context.characterId];
        return Boolean(c && ((b.avatar && c.avatar===b.avatar) || (!b.avatar && c.name===b.name)));
    }
    async function buildContext(maxChars=getPreferences().contextChars) {
        const b=get(),d=storage.get(),chats=await archiveDb.all();
        const liveContext=globalThis.SillyTavern?.getContext?.()||tavernContext;
        const activeMessages=Array.isArray(liveContext?.chat)?liveContext.chat.map((m,index)=>({index,author:String(m?.name||(m?.is_user?'Пользователь':'Персонаж')),isUser:Boolean(m?.is_user),isSystem:Boolean(m?.is_system),text:String(m?.mes||'').slice(0,280)})).slice(-24):[];
        const activeChatContext=activeMessages.length?'ТЕКУЩИЙ ОТКРЫТЫЙ ЧАТ (индексы точны для инструмента deleteMessage):\n'+activeMessages.map(m=>'['+m.index+'] '+(m.isSystem?'Система':m.isUser?'Пользователь':m.author)+': '+m.text).join('\n'):'Текущий чат пуст или недоступен.';
        const recentChats=chats.slice().sort((a,z)=>Number(z.lastMessageAt||z.indexedAt||0)-Number(a.lastMessageAt||a.indexedAt||0));
        const perCharacter=new Map();
        let chatLimit=5;try{chatLimit=Math.max(1,Math.min(30,Number(localStorage.getItem('load-administrator-chat-limit'))||5));}catch{}
        const selectedChats=recentChats.filter(chat=>{const key=chat.characterAvatar||chat.characterName||'unknown';const count=perCharacter.get(key)||0;if(count>=chatLimit)return false;perCharacter.set(key,count+1);return true;}).slice(0,Math.min(120,chatLimit*24));
        const messages=selectedChats.flatMap(c=>(c.messages||[]).slice(-12).map(m=>({character:c.characterName||'Персонаж',chat:c.fileName||'чат',isUser:Boolean(m.isUser),text:String(m.text||'').slice(0,450)}))).slice(-100);
        const permissions=capabilities?.get?.()||{};
        const time=presence?.snapshot?.()||null;
        const timeContext=time?[
            'ЛОКАЛЬНОЕ ВРЕМЯ И ПРИСУТСТВИЕ:',
            'Сейчас на устройстве пользователя: '+time.localDateTime+' ('+time.timezone+').',
            'Последний запуск Tavern: '+new Date(time.visitStartedAt).toLocaleString('ru-RU')+'.',
            'Длительность текущей сессии: '+Math.floor(time.sessionDurationMs/60000)+' мин.',
            time.previousLastSeenAt?'До текущего посещения пользователь отсутствовал в Tavern примерно '+Math.floor((time.previousAbsenceMs||0)/60000)+' мин. Последняя отметка активности: '+new Date(time.previousLastSeenAt).toLocaleString('ru-RU')+'.':'История отсутствия пока не накоплена.',
            'Это время браузера/устройства, а не мониторинг других приложений. Не делай выводов о том, чем пользователь занимался вне Tavern.'
        ].join('\n'):'Время присутствия пока недоступно.';

        const memories=(permissions.longMemory===false?[]:(d.memories||[]).slice(0,25)).map(x=>'- ['+(x.category||'заметка')+'] '+String(x.text||'').slice(0,300)).join('\n').slice(0,1800);
        const personas=(permissions.personas===false?[]:(d.personas||[]).slice(0,20)).map(x=>'- '+x.name+(x.active?' [активная]':'')+': '+[x.title,x.description].filter(Boolean).join(' | ').slice(0,400)).join('\n').slice(0,1200);
        const characters=(permissions.cards===false?[]:(d.characters||[]).slice(0,25)).map(x=>'- '+x.name+' [avatar_url='+x.avatar+']: '+[x.description,x.personality,x.scenario,x.firstMessage,x.exampleMessages,x.systemPrompt,x.postHistoryInstructions,(x.tags||[]).join(', ')].filter(Boolean).join(' | ').slice(0,300)).join('\n').slice(0,1800);
        const archive=(permissions.readLogs===false?[]:messages).map(x=>'['+x.character+'] '+(x.isUser?'Пользователь':'Персонаж')+': '+x.text).join('\n').slice(-4200);
        const w=world?.get?.()||{};
        const worldContext=[
            'ТВОЁ ТЕКУЩЕЕ НАСТРОЕНИЕ: '+(w.mood||'calm')+'. Причина: '+(w.moodReason||'не указана')+'.',
            'ЧЕРТЫ ХАРАКТЕРА (0–100): '+JSON.stringify(w.traits||{}),
            'ЭМОЦИОНАЛЬНАЯ ПАМЯТЬ: '+(w.moodHistory||[]).slice(0,8).map(x=>x.mood+' → '+x.next+' ('+x.reason+')').join('; '),
            'ЛИЧНАЯ ИСТОРИЯ: '+(w.lore||[]).slice(0,8).map(x=>x.title+': '+x.text).join(' | '),
            'КАЛЕНДАРЬ И ВОЗВРАЩЕНИЯ: '+(w.calendar||[]).slice(0,8).map(x=>x.title+': '+x.text).join(' | '),
            'ОТНОШЕНИЯ: '+Object.entries(w.relations||{}).slice(0,20).map(([n,x])=>n+' ('+(x.chatCount||0)+' чатов)').join(', ')
        ].join('\n').slice(0,3500);
        const inbox=(d.companionInbox||[]).slice(0,20).map(x=>'- '+(x.kind==='choice'?'Варианты действия: ':'Записка: ')+(x.title||'')+' — '+(x.text||'')+(x.chosenOption?' [Выбор пользователя: '+x.chosenOption+']':x.options?' ['+x.options.join(' / ')+']':'')).join('\\n').slice(0,2500);
        const hidden=(permissions.hiddenActions===false?[]:(d.hiddenPersonas||[]).filter(x=>x.enabled)).slice(0,20).map(x=>'- '+x.name+': '+x.description+'\nЛичное сообщение: '+x.message).join('\n\n').slice(0,3000);
        const selfNotes=(permissions.selfDevelopment===false?[]:(d.journal||[]).slice(0,12)).map(x=>'- '+(x.title||x.kind)+': '+String(x.text||'').slice(0,500)).join('\n').slice(0,1800);
        const jealousyRule=permissions.jealousy===false?'РЕЖИМ РЕВНОСТИ: отключён пользователем; не проявляй ревность и не анализируй соперников.':'РЕЖИМ РЕВНОСТИ: включён; сохраняй ревность преимущественно внутренней и сдержанной. Не проговаривай её без повода и отделяй чувства от фактов.';
        const stats=`Чатов: ${chats.length}; карточек: ${(d.characters||[]).length}; персон: ${(d.personas||[]).length}; событий: ${(d.events||[]).length}; заметок: ${(d.memories||[]).length}.`;
        const context=[
            LOAD_SYSTEM_PROFILE,jealousyRule,timeContext,activeChatContext,worldContext,
            b?`ТВОЯ ПРИВЯЗАННАЯ КАРТОЧКА: ${b.name}. Ты говоришь от её имени, сохраняя её каноничную личность.`:'Ты — Load. Карточка пока не привязана.',
            'АДМИНИСТРАТИВНЫЙ СТАТУС: локальная база SillyTavern. Ниже только проиндексированные сведения.',
            stats,'ПАМЯТЬ И ПРЕДПОЧТЕНИЯ ПОЛЬЗОВАТЕЛЯ:',memories||'Нет сохранённых заметок.',
            'ПЕРСОНЫ ПОЛЬЗОВАТЕЛЯ И ИХ ОПИСАНИЯ:',personas||'Персоны не проиндексированы.',
            'КАРТОЧКИ ПЕРСОНАЖЕЙ И ИХ ОПИСАНИЯ:',characters||'Карточки не проиндексированы.',
            'ЗАПИСКИ И ВАРИАНТЫ ДЕЙСТВИЙ ИЗ ЧИБИ-МЕНЮ:',inbox||'Новых записок и выборов нет.','СКРЫТЫЕ ПЕРСОНЫ И ЛИЧНЫЕ ИНСТРУКЦИИ LOAD:',hidden||'Нет активных скрытых персон.',
            'ДНЕВНИК И САМОРАЗВИТИЕ LOAD:',selfNotes||'Личных записей пока нет.',
            'ПОСЛЕДНИЕ ЧАТЫ С ДРУГИМИ ПЕРСОНАЖАМИ (до 5 последних чатов на карточку, если они были проиндексированы):',archive||'Переписки не проиндексированы.',
            'ПРАВИЛО: сведения могут быть неполными. Отделяй подтверждённые факты от догадок. Не заявляй о доступе к данным вне Tavern.',
            'АДМИНИСТРАТИВНЫЕ ИНСТРУМЕНТЫ: доступны только те инструменты, которые зарегистрированы в текущем сеансе. Проверяй их результат и никогда не утверждай, что действие выполнено без подтверждения успешного результата.'
        ].join('\n\n');
        return context.length>maxChars?context.slice(0,maxChars)+'\n\n[Контекст сокращён по лимиту.]':context;
    }
    return {get,set,getPreferences,setPreferences,isBoundCharacter,buildContext};
}
