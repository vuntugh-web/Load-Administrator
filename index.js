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

let liveSyncInstance=null;
globalThis.loadAdminGenerateInterceptor=async function(chat,contextSize,abort,type) {
    try {
        const context=SillyTavern.getContext();
        const storage=initStorage();
        const archiveDb=createArchiveDb();
        const capabilities=createCapabilities(storage);
        const binding=createCharacterBinding(storage,archiveDb,capabilities);
        const prefs=binding.getPreferences();
        if(!prefs.autoInject || !binding.isBoundCharacter(context)) return;
        if(!Array.isArray(chat) || chat.some(m=>m?.name==='LOAD_CONTEXT_INJECTION')) return;
        await liveSyncInstance?.snapshot('PROMPT_GENERATION');
        const prompt=await binding.buildContext(prefs.contextChars);
        const note={
            name:'LOAD_CONTEXT_INJECTION',
            is_user:false,
            mes:'[LOAD — ЛИЧНЫЙ КОНТЕКСТ И АДМИНИСТРАТИВНАЯ ПАМЯТЬ]\n'+prompt+'\n[КОНЕЦ КОНТЕКСТА LOAD]'
        };
        const copy=structuredClone(chat);
        chat.splice(0,chat.length,...copy);
        const lastUser=chat.map((m,i)=>m?.is_user?i:-1).filter(i=>i>=0).at(-1);
        chat.splice(lastUser>=0?lastUser:chat.length,0,note);
    } catch(error) {
        console.error('[Load Administrator] Prompt injection failed:',error);
    }
};

jQuery(async () => {
    if(document.querySelector('#load-admin-root'))return;
    const context=SillyTavern.getContext();
    const storage=initStorage();
    const archiveDb=createArchiveDb();
    const memory=createMemoryManager(storage,archiveDb);
    const capabilities=createCapabilities(storage);
    const privateSpace=createPrivateSpace(storage);
    const adminActions=createAdminActions({storage,privateSpace,capabilities,context});
    const binding=createCharacterBinding(storage,archiveDb,capabilities);
    restoreLoadTheme();
    const observer=createObserver(context,storage,capabilities);
    liveSyncInstance=createLiveSync(storage,archiveDb,binding);
    const panel=await buildDashboard({
        storage,archiveDb,memory,binding,capabilities,privateSpace,adminActions,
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
        onScanArchives:progress=>scanAllArchives(SillyTavern.getContext(),archiveDb,progress),
        onExport:async()=>storage.exportData(await archiveDb.all()),
        onClear:async()=>{storage.clear();await archiveDb.clear();},
        onAnalyze:async()=>{if(!capabilities.allows('relationshipAnalysis'))throw new Error('Анализ отношений отключён.');if(!capabilities.allows('readLogs'))throw new Error('Чтение логов отключено.');return analyzeLocalArchive(SillyTavern.getContext(),binding,storage);},
        onMonitor:async()=>inspectTavern(SillyTavern.getContext())
    });
    const host=document.querySelector('#extensions_settings2');
    if(host)host.append(panel);
    observer.start();
    liveSyncInstance.attach();
    console.info('[Load Administrator] v0.5.0 Personal Administrator online. Permission system and private space enabled.');
});

export function onDisable() {
    liveSyncInstance?.detach();
}
