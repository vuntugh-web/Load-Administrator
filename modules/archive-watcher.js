import { scanAllArchives } from './archive-indexer.js';

export function createArchiveWatcher({context,archiveDb,agent,storage,intervalMs=300000,chatLimit=30}){
    let timer=null,busy=false,stopped=false,lastScanAt=0;
    const fingerprint=record=>{
        const last=record.messages?.at(-1);
        return [record.messageCount||0,record.lastMessageAt||0,last?.timestamp||0,last?.text||''].join('|');
    };
    async function scan(){
        if(stopped||busy||document.visibilityState!=='visible')return {status:'skipped'};
        busy=true;
        try{
            const before=await archiveDb.all();
            const known=new Map(before.map(x=>[x.id,fingerprint(x)]));
            const result=await scanAllArchives(globalThis.SillyTavern?.getContext?.()||context,archiveDb,()=>{},chatLimit);
            const after=await archiveDb.all();
            const changed=[];
            for(const record of after){
                const next=fingerprint(record),previous=known.get(record.id);
                if(previous!==undefined&&previous!==next){
                    const oldCount=Number(previous.split('|')[0])||0;
                    const added=(record.messages||[]).slice(Math.max(0,oldCount-1)).slice(-5);
                    const event={type:'ARCHIVED_CHAT_UPDATED',timestamp:Date.now(),summary:record.characterName+' / '+record.fileName+' · '+added.map(x=>(x.isUser?'Пользователь':x.name)+': '+String(x.text||'').slice(0,180)).join(' | ')};
                    storage.addEvent(event);agent?.record?.('ARCHIVED_CHAT_UPDATED',event.summary);changed.push(event);
                }
            }
            lastScanAt=Date.now();
            return {status:'completed',...result,changedChats:changed.length,lastScanAt};
        }catch(error){
            storage.addEvent?.({type:'ARCHIVE_WATCH_ERROR',timestamp:Date.now(),summary:String(error?.message||error).slice(0,300)});
            return {status:'error',error:String(error?.message||error)};
        }finally{busy=false;}
    }
    function start(){
        if(timer)return;
        stopped=false;
        timer=setInterval(scan,Math.max(60000,intervalMs));
        // First scan is delayed so the extension does not block Tavern startup.
        setTimeout(()=>scan(),25000);
    }
    function stop(){stopped=true;if(timer)clearInterval(timer);timer=null;}
    return {start,stop,scan,getStatus:()=>({busy,lastScanAt,intervalMs,chatLimit})};
}
