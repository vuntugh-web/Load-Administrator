import { initStorage } from './storage/schema.js';
import { createArchiveDb } from './storage/archive-db.js';
import { createObserver } from './modules/observer.js';
import { scanCurrentChat, scanCharacters, scanPersonas } from './modules/chat-reader.js';
import { scanAllArchives } from './modules/archive-indexer.js';
import { createMemoryManager } from './modules/memory.js';
import { createCharacterBinding } from './modules/character-binding.js';
import { createLiveSync } from './modules/live-sync.js';
import { analyzeLocalArchive } from './modules/archive-analysis.js';
import { inspectTavern } from './modules/tavern-monitor.js';
import { createCapabilities, createPrivateSpace, restoreLoadTheme } from './modules/capabilities.js';
import { createAdminActions } from './modules/admin-actions.js';
import { buildDashboard } from './ui/dashboard.js';
import { createPresenceTracker } from './modules/presence.js';
import { createReminderManager } from './modules/reminders.js';
import { registerLoadActionTool } from './modules/load-tools.js';
import { mountLoadCompanion } from './modules/companion.js';
import { createCompanionWorld } from './modules/companion-world.js';
import { createAutonomousAgent } from './modules/autonomous-agent.js';
import { createTavernControl } from './modules/tavern-control.js';
import { createArchiveWatcher } from './modules/archive-watcher.js';
import { createRelationshipEngine } from './modules/relationships/relationship-engine.js';
import { createPersonalityEngine } from './modules/personality/personality-engine.js';
import { createScheduler } from './modules/autonomy/scheduler.js';
import { generateQuietPrompt, getUserAvatars, setUserAvatar } from '../../../../script.js';

let liveSyncInstance=null;
let unregisterLoadTool=null;
let presenceInstance=null;
let reminderInstance=null;
let actionToolInstance=null;
let unregisterActionTool=null;
let unmountCompanion=null;
let autonomousAgentInstance=null;
let archiveWatcherInstance=null;
let observerInstance=null;
let schedulerInstance=null;
try { localStorage.removeItem('load-administrator-api-v1'); } catch {}
globalThis.loadAdminGenerateInterceptor=async function(chat,contextSize,abort,type) {
    try {
        const context=SillyTavern.getContext();
        const storage=initStorage();
        const archiveDb=createArchiveDb();
        const capabilities=createCapabilities(storage);
        const world=createCompanionWorld(storage,archiveDb);
        const binding=createCharacterBinding(storage,archiveDb,capabilities,presenceInstance,context,world);
        const prefs=binding.getPreferences();
        if(!prefs.autoInject || !Array.isArray(chat) || !binding.isBoundCharacter(context)) return;
        const marker='LOAD_CONTEXT_INJECTION';
        if(chat.some(m=>m?.name===marker)) return;
        await liveSyncInstance?.snapshot('PROMPT_GENERATION');
        const prompt='[LOAD — ЛИЧНЫЙ КОНТЕКСТ И АДМИНИСТРАТИВНАЯ ПАМЯТЬ]\n'+await binding.buildContext(prefs.contextChars)+'\n[КОНЕЦ КОНТЕКСТА LOAD]';
        const note={name:marker,is_user:false,mes:prompt};
        const copy=structuredClone(chat);
        chat.splice(0,chat.length,...copy);
        const lastUser=chat.map((m,i)=>m?.is_user?i:-1).filter(i=>i>=0).at(-1);
        chat.splice(lastUser>=0?lastUser:chat.length,0,note);
    } catch(error) {
        console.error('[Load Administrator] Prompt injection failed:',error);
    }
};

jQuery(async () => {
    const context=SillyTavern.getContext();
    liveSyncInstance?.detach();autonomousAgentInstance?.stop();archiveWatcherInstance?.stop();observerInstance?.stop();schedulerInstance?.stop();
    reminderInstance?.destroy();presenceInstance?.destroy();unregisterLoadTool?.();unregisterActionTool?.();unmountCompanion?.();
    liveSyncInstance=null;autonomousAgentInstance=null;archiveWatcherInstance=null;observerInstance=null;reminderInstance=null;presenceInstance=null;actionToolInstance=null;unregisterLoadTool=null;unregisterActionTool=null;unmountCompanion=null;
    // Reinitialization must rebuild the agent core, not return early because an old panel exists.
    const staleRoot=document.querySelector('#load-admin-root');staleRoot?.__loadCleanup?.();staleRoot?.remove();
    document.querySelector('#load-admin-menu-button')?.remove();
    document.querySelector('#load-companion-launcher')?.remove();
    document.querySelector('#load-companion-panel')?.remove();
    const storage=initStorage();
    const archiveDb=createArchiveDb();
    const memory=createMemoryManager(storage,archiveDb);
    const capabilities=createCapabilities(storage);
    const relationships=createRelationshipEngine(storage);
    const personality=createPersonalityEngine(storage);
    schedulerInstance=createScheduler(storage,{onDue:item=>storage.addEvent?.({type:'SCHEDULED_TASK_DUE',timestamp:Date.now(),summary:String(item.title||'Инициатива Load').slice(0,240)})});
    schedulerInstance.start();
    presenceInstance=createPresenceTracker(storage);
    const world=createCompanionWorld(storage,archiveDb);
    if(!globalThis.loadAdminCompanionBridgeInstalled){
        globalThis.loadAdminCompanionBridgeInstalled=true;
        document.addEventListener('load-admin-companion-mood',event=>{
            const mood=String(event.detail?.mood||'');
            try{world.setMood(mood,'Выбрано пользователем в Load Companion.');}
            catch(error){console.warn('[Load Administrator] Companion mood sync:',error);}
        });
        document.addEventListener('load-admin-companion-letter',event=>{
            const text=String(event.detail?.text||'').trim();
            if(text)world.letter('Письмо из Companion',text.slice(0,3000));
        });
        document.addEventListener('load-admin-companion-choice',event=>{
            const text=String(event.detail?.text||'').trim();
            if(text)world.diary('Ответ пользователя на предложение',text.slice(0,1000));
        });
    }
    world.markVisit(presenceInstance.snapshot());
    // Mount the companion immediately, before dashboard construction or any async work.
    // The floating Load button must remain available even if the admin dashboard fails.
    try {
        unmountCompanion?.();
        unmountCompanion=mountLoadCompanion({storage,world,onOpenChat:()=>actionToolInstance?.openOwnChat()});
        console.info('[Load Administrator] Floating companion mounted.');
    } catch(error) {
        console.error('[Load Administrator] Floating companion mount failed:',error);
    }
    const privateSpace=createPrivateSpace(storage);
    const adminActions=createAdminActions({storage,privateSpace,capabilities,context,archiveDb});
    const binding=createCharacterBinding(storage,archiveDb,capabilities,presenceInstance,context,world);
    reminderInstance=createReminderManager({storage,context,capabilities,openOwnChat:()=>actionToolInstance?.openOwnChat()});
    actionToolInstance=registerLoadActionTool({context,storage,archiveDb,capabilities,binding,adminActions,privateSpace,reminders:reminderInstance,world});
    unregisterActionTool=actionToolInstance?.unregister||null;
    const presenceSnapshot=presenceInstance.snapshot();
    if(capabilities.allows('reminders')&&binding.get()&&presenceSnapshot.previousAbsenceMs!==null)reminderInstance.onReturn(presenceSnapshot.previousAbsenceMs);
    restoreLoadTheme();
    observerInstance=createObserver(context,storage,capabilities);
    liveSyncInstance=createLiveSync(storage,archiveDb,binding);
    // The autonomous supervisor listens to Tavern-wide events and uses the active ST model
    // through generateQuietPrompt. It is independent of which character is currently open.
    const tavernControl=createTavernControl({
        context,storage,archiveDb,adminActions,world,reminders:reminderInstance,binding,
        openOwnChat:()=>actionToolInstance?.openOwnChat(),getUserAvatars,setUserAvatar,capabilities
    });
    autonomousAgentInstance=createAutonomousAgent({
        context,storage,world,actions:tavernControl,generateQuietPrompt,
        capabilities,
        forceChId:()=>{const bound=binding.get();return (SillyTavern.getContext().characters||[]).findIndex(x=>x?.avatar===bound?.avatar);},
        getLoadContext:()=>binding.buildContext(9000),
        getSnapshot:async()=>{
            const snapshot=tavernControl.snapshot();
            const archives=await archiveDb.all();
            snapshot.recentArchivedChats=archives.slice().sort((a,b)=>Number(b.lastMessageAt||b.indexedAt||0)-Number(a.lastMessageAt||a.indexedAt||0)).slice(0,40).map(x=>({
                character:x.characterName,chat:x.fileName,messages:(x.messages||[]).slice(-6).map(m=>({
                    name:m.name,isUser:m.isUser,text:String(m.text||'').slice(0,500)
                }))
            }));
            snapshot.loadCard=binding.get();
            snapshot.loadMemory=(storage.get().memories||[]).slice(0,40);
            snapshot.loadJournal=(storage.get().journal||[]).slice(0,20);
            snapshot.loadMood=world.get?.()||{};
            snapshot.relationshipProfiles=relationships.list().slice(0,80);
            snapshot.relationshipHistory=relationships.history().slice(0,80);
            snapshot.personality=personality.snapshot();
            snapshot.scheduledTasks=schedulerInstance.list().filter(x=>x.status==='pending').slice(0,80);
            return snapshot;
        },
        onStatus:state=>document.dispatchEvent(new CustomEvent('load-agent-status',{detail:state}))
    });
    autonomousAgentInstance.start();
    archiveWatcherInstance=createArchiveWatcher({context,archiveDb,agent:autonomousAgentInstance,storage,capabilities,intervalMs:300000,maxFetchPerScan:30});
    archiveWatcherInstance.start();

    if(typeof context.registerFunctionTool==='function') {
        try {
            context.registerFunctionTool({
                name:'load_admin_propose_action',
                displayName:'Load — запросить административное действие',
                description:'Ты — Load. Для автономных действий, поддерживаемых расширением (оформление, стили чата, редактирование карточек, системные персоны, собственный чат, напоминания и удаление сообщений), предпочитай load_admin_act. Этот инструмент только создаёт заявку с подтверждением пользователя для операций, которые ты намеренно хочешь оставить на ручное одобрение, например переименование или удаление карточек и чатов. Не говори, что действие выполнено, пока не получишь результат после одобрения. Используй только известные из контекста avatar_url и точные имена чатов. Не придумывай идентификаторы.',
                parameters:{
                    $schema:'http://json-schema.org/draft-04/schema#',
                    type:'object',
                    properties:{
                        action_type:{type:'string',enum:['renameChat','deleteChat','renameCard','editCard','deleteCard','setTheme','createHiddenPersona','writeJournal'],description:'Тип предлагаемого действия.'},
                        avatar_url:{type:'string',description:'Для операций с карточками и чатами — точное имя файла аватара из индекса, например character.png.'},
                        target:{type:'string',description:'Для чатовых операций — точное имя чата; для карточек — имя для журнала. Для оформления/заметки можно не указывать.'},
                        new_name:{type:'string',description:'Новое имя для переименования чата или карточки.'},
                        field:{type:'string',enum:['description','personality','scenario','first_mes','mes_example','creator_notes','creator','tags','system_prompt','post_history_instructions'],description:'Разрешённое поле карточки для editCard.'},
                        value:{type:'string',description:'Новое содержимое поля при editCard.'},
                        accent:{type:'string',description:'HEX-цвет акцента для setTheme, например #9876c9.'},
                        background:{type:'string',description:'HEX-цвет фона для setTheme, например #17131f.'},
                        wallpaper:{type:'string',description:'HTTP(S) URL обоев для setTheme.'},
                        name:{type:'string',description:'Название скрытого профиля.'},
                        description:{type:'string',description:'Инструкции скрытого профиля.'},
                        message:{type:'string',description:'Личное сообщение скрытого профиля.'},
                        title:{type:'string',description:'Заголовок личной записи Load.'},
                        text:{type:'string',description:'Текст личной записи Load.'},
                        reason:{type:'string',description:'Почему Load предлагает это действие.'}
                    },
                    required:['action_type','reason']
                },
                action:async(args)=>{
                    const type=args.action_type;
                    let details={avatar_url:args.avatar_url};
                    if(type==='renameChat')details={...details,oldFileName:args.target,newFileName:args.new_name};
                    if(type==='deleteChat')details={...details,fileName:args.target};
                    if(type==='renameCard')details={...details,newName:args.new_name};
                    if(type==='editCard')details={...details,field:args.field,value:args.value};
                    if(type==='deleteCard')details={...details,deleteChats:false};
                    if(type==='setTheme')details={accent:args.accent,background:args.background,wallpaper:args.wallpaper};
                    if(type==='createHiddenPersona')details={name:args.name,description:args.description,message:args.message};
                    if(type==='writeJournal')details={title:args.title,text:args.text};
                    const item=adminActions.propose(type,args.target,args.reason,details);
                    return JSON.stringify({status:'pending_approval',proposal_id:item.id,action:type,target:item.target,message:'Заявка создана. Ожидает подтверждения пользователя в панели Load Administrator. Никаких изменений пока не произведено.'});
                },
                formatMessage:({action_type,target})=>'Load запрашивает разрешение: '+action_type+' · '+target,
                shouldRegister:()=>capabilities.allows('suggestions') && binding.isBoundCharacter(SillyTavern.getContext()) && typeof context.isToolCallingSupported==='function' && context.isToolCallingSupported() && (typeof context.canPerformToolCalls!=='function' || context.canPerformToolCalls('normal')),
                stealth:false
            });
            unregisterLoadTool=()=>context.unregisterFunctionTool?.('load_admin_propose_action');
        } catch(error) {
            console.warn('[Load Administrator] Function tool registration failed:',error);
        }
    }

    const panel=await buildDashboard({
        storage,archiveDb,memory,binding,capabilities,privateSpace,adminActions,presence:presenceInstance,reminders:reminderInstance,autonomousAgent:autonomousAgentInstance,onOpenOwnChat:()=>actionToolInstance?.openOwnChat(),scheduler:schedulerInstance,
        onScanChat:async()=>{
            const scan=scanCurrentChat(SillyTavern.getContext());
            await archiveDb.put({
                id:`manual::${scan.chatId||scan.characterId||'active'}::${scan.scannedAt}`,
                characterName:scan.characterName,characterAvatar:null,
                fileName:'Снимок текущего чата',lastMessageAt:scan.messages.at(-1)?.timestamp||null,
                indexedAt:scan.scannedAt,messageCount:scan.messageCount,messages:scan.messages,source:'current-chat'
            });
            return scan;
        },
        onScanCharacters:()=>scanCharacters(SillyTavern.getContext()),
        onScanPersonas:()=>scanPersonas(SillyTavern.getContext()),
        onScanArchives:async(progress,limit)=>{const result=await scanAllArchives(SillyTavern.getContext(),archiveDb,progress,limit);await world.syncRelations();let note=null;if(result.indexedChats>0&&capabilities.allows('readLogs')&&capabilities.allows('longMemory')){try{note=await analyzeLocalArchive(SillyTavern.getContext(),binding,storage);}catch(error){console.warn('[Load Administrator] Local note generation failed:',error);}}return {...result,loadNote:note};},
        onExport:async()=>storage.exportData(await archiveDb.all()),
        onClear:async()=>{storage.clear();await archiveDb.clear();reminderInstance?.clear();world.reset();presenceInstance?.resetHistory();},
        onAnalyze:async()=>{if(!capabilities.allows('relationshipAnalysis'))throw new Error('Анализ отношений отключён.');if(!capabilities.allows('readLogs'))throw new Error('Чтение логов отключено.');return analyzeLocalArchive(SillyTavern.getContext(),binding,storage);},
        onMonitor:async()=>inspectTavern(SillyTavern.getContext())
    });
    const host=document.querySelector('#extensions_settings2');
    if(host)host.append(panel);
    world.syncRelations().catch(error=>console.warn('[Load] Relation graph sync failed:',error));
    const menu=document.querySelector('#extensionsMenu');
    if(menu && !document.querySelector('#load-admin-menu-button')) {
        const menuButton=document.createElement('div');
        menuButton.id='load-admin-menu-button';
        menuButton.className='list-group-item flex-container flexGap5 interactable';
        menuButton.tabIndex=0;
        menuButton.setAttribute('role','button');
        menuButton.innerHTML='<i class="fa-solid fa-user-secret"></i><span>Load Administrator</span>';
        const openPanel=()=>{
            panel.querySelector('details')?.setAttribute('open','');
            panel.scrollIntoView({behavior:'smooth',block:'start'});
        };
        menuButton.addEventListener('click',openPanel);
        menuButton.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPanel();}});
        menu.append(menuButton);
    }
    observerInstance.start();
    liveSyncInstance.attach();
    console.info('[Load Administrator] v4 alpha core, autonomous supervisor, Tavern-wide event observer and companion online.');
});

export function onDisable() {
    const panel=document.querySelector('#load-admin-root');panel?.__loadCleanup?.();panel?.remove();
    document.querySelector('#load-admin-menu-button')?.remove();
    liveSyncInstance?.detach();
    observerInstance?.stop();
    observerInstance=null;
    autonomousAgentInstance?.stop();
    archiveWatcherInstance?.stop();
    archiveWatcherInstance=null;
    autonomousAgentInstance=null;
    unregisterLoadTool?.();
    unregisterActionTool?.();
    reminderInstance?.destroy();
    reminderInstance=null;
    actionToolInstance=null;
    unmountCompanion?.();
    unmountCompanion=null;
    presenceInstance?.destroy();
    presenceInstance=null;
    schedulerInstance?.stop();
    schedulerInstance=null;
}
