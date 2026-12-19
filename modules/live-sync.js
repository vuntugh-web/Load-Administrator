import { scanCurrentChat } from './chat-reader.js';

export function createLiveSync(storage, archiveDb, binding) {
    let attached=false;
    const listeners=[];
    async function snapshot(reason) {
        const context=SillyTavern.getContext();
        const prefs=binding.getPreferences();
        if(!prefs.autoSync || !Array.isArray(context.chat) || !context.chat.length) return;
        const scan=scanCurrentChat(context);
        const character=context.characters?.[context.characterId];
        const id=`live::${context.groupId||character?.avatar||context.characterId||'chat'}::${context.chatId||'active'}`;
        const record={
            id,characterName:scan.characterName,characterAvatar:character?.avatar||null,
            fileName:'Автоматическая синхронизация текущего чата',
            lastMessageAt:scan.messages.at(-1)?.timestamp||null,indexedAt:Date.now(),
            messageCount:scan.messageCount,messages:scan.messages,source:'live-sync',syncReason:reason
        };
        await archiveDb.put(record);
        storage.addEvent({type:'LIVE_CHAT_SYNC',timestamp:Date.now(),chatId:context.chatId||null,characterId:context.characterId??null,summary:`Автоматически сохранено сообщений: ${scan.messageCount}`});
    }
    function attach() {
        if(attached)return;
        const context=SillyTavern.getContext();
        const events=context.event_types||context.eventTypes||{};
        for(const name of ['MESSAGE_SENT','MESSAGE_RECEIVED','CHAT_CHANGED','MESSAGE_EDITED','MESSAGE_DELETED']) {
            const type=events[name]; if(!type)continue;
            const handler=()=>{snapshot(name).catch(error=>console.warn('[Load] Live sync:',error));};
            context.eventSource?.on(type,handler);listeners.push([type,handler]);
        }
        attached=true;
    }
    function detach() {
        const context=SillyTavern.getContext();
        for(const [type,handler] of listeners)context.eventSource?.removeListener?.(type,handler);
        listeners.length=0;attached=false;
    }
    return {attach,detach,snapshot};
}
