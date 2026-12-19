export function createObserver(context, storage, capabilities=null) {
    let started=false;
    const handlers=[];
    function start() {
        if(started || !context.eventSource || !context.event_types) return;
        started=true;
        const names=['MESSAGE_SENT','MESSAGE_RECEIVED','CHAT_CHANGED','CHAT_CREATED','CHAT_DELETED',
            'CHARACTER_EDITED','CHARACTER_DELETED','PRESET_CHANGED','MAIN_API_CHANGED'];
        for(const name of names) {
            const type=context.event_types[name]; if(!type) continue;
            const handler=data => { if(capabilities && !capabilities.allows('changeTracking')) return; storage.addEvent({
                type:name,timestamp:Date.now(),
                chatId:SillyTavern.getContext().chatId ?? null,
                characterId:SillyTavern.getContext().characterId ?? null,
                summary:summarize(data)
            }); };
            context.eventSource.on(type,handler); handlers.push([type,handler]);
        }
    }
    function stop() {
        for(const [type,handler] of handlers) context.eventSource?.removeListener?.(type,handler);
        handlers.length=0; started=false;
    }
    return {start,stop};
}
function summarize(data) {
    if(data==null) return '';
    if(typeof data==='string') return data.slice(0,250);
    if(typeof data==='object') {
        const safe={};
        for(const k of ['message','name','character','id']) if(typeof data[k]==='string') safe[k]=data[k].slice(0,250);
        return JSON.stringify(safe).slice(0,400);
    }
    return String(data).slice(0,250);
}