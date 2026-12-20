const MESSAGE_LIMIT=12000;
async function postJson(context,url,body){
    const headers=context?.getRequestHeaders?.()||{'Content-Type':'application/json'};
    const response=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),cache:'no-cache'});
    if(!response.ok)throw new Error(url+' вернул HTTP '+response.status);
    return response.json();
}
function normalize(raw,characterName){
    const list=Array.isArray(raw)?raw:[];
    return list.filter((m,i)=>!(i===0&&m&&m.chat_metadata)).map((m,index)=>({
        index,name:String(m.name||(m.is_user?'User':characterName)),isUser:Boolean(m.is_user),
        isSystem:Boolean(m.is_system),text:String(m.mes||'').slice(0,MESSAGE_LIMIT),timestamp:m.send_date||null
    })).filter(x=>x.text.trim());
}
export function createArchiveWatcher({context,archiveDb,agent,storage,capabilities,intervalMs=300000,maxFetchPerScan=25}){
    let timer=null,initialTimer=null,busy=false,stopped=false,lastScanAt=0,lastResult=null;
    const onVisibility=()=>{if(document.visibilityState==='visible'&&!stopped)setTimeout(()=>scan(),1200);};
    async function scan(){
        if(stopped||busy||document.visibilityState!=='visible'||capabilities&&!capabilities.allows('crossChatMonitor'))return {status:'skipped'};
        busy=true;
        try{
            const live=globalThis.SillyTavern?.getContext?.()||context;
            const previous=await archiveDb.all(),known=new Map(previous.map(x=>[x.id,x]));
            const candidates=[],errors=[];
            for(const character of (live.characters||[])){
                if(!character?.avatar||!character?.name)continue;
                try{
                    const listing=await postJson(live,'/api/characters/chats',{avatar_url:character.avatar});
                    for(const item of Object.values(listing||{})){
                        if(!item?.file_name)continue;
                        const fileName=String(item.file_name).replace(/\.jsonl$/i,'');
                        const id=character.avatar+'::'+fileName;
                        const old=known.get(id);
                        const stamp=String(item.last_mes??'');
                        if(old&&String(old.lastMessageAt??'')===stamp)continue;
                        candidates.push({character,item,fileName,id,stamp});
                    }
                }catch(error){errors.push(character.name+': '+String(error?.message||error));}
            }
            candidates.sort((a,b)=>Number(b.item.last_mes||0)-Number(a.item.last_mes||0));
            const groupCandidates=[];
            for(const group of (live.groups||[])){
                for(const chatId of (group.chats||[])){
                    const id='group::'+group.id+'::'+chatId;
                    groupCandidates.push({kind:'group',group,chatId,fileName:String(chatId),id});
                }
            }
            groupCandidates.sort((a,b)=>Number(known.get(a.id)?.indexedAt||0)-Number(known.get(b.id)?.indexedAt||0));
            const cap=Math.max(1,Math.min(100,maxFetchPerScan));
            const charQuota=Math.max(1,Math.ceil(cap*0.7));
            const selected=candidates.slice(0,charQuota);
            selected.push(...groupCandidates.slice(0,Math.max(0,cap-selected.length)));
            if(selected.length<cap)selected.push(...candidates.slice(charQuota,charQuota+(cap-selected.length)));
            let updated=0,failed=0;const changed=[];
            for(const entry of selected){
                const isGroup=entry.kind==='group';
                const character=isGroup?null:entry.character;
                const group=isGroup?entry.group:null;
                const fileName=entry.fileName||String(entry.item.file_name).replace(/\.jsonl$/i,'');
                const id=entry.id;
                try{
                    const raw=isGroup
                        ? await postJson(live,'/api/chats/group/get',{id:entry.chatId})
                        : await postJson(live,'/api/chats/get',{ch_name:character.name,file_name:fileName,avatar_url:character.avatar});
                    const name=isGroup?group.name:character.name;
                    const messages=normalize(raw,name),old=known.get(id);
                    const record={id,characterName:name,characterAvatar:isGroup?null:character.avatar,groupId:isGroup?group.id:null,fileName,lastMessageAt:isGroup?(messages.at(-1)?.timestamp||null):(entry.item.last_mes||null),indexedAt:Date.now(),messageCount:messages.length,messages,source:isGroup?'group-chat':'character-chat'};
                    await archiveDb.put(record);updated++;
                    const oldTail=old?.messages?.at(-1)?.text||'';
                    const newTail=messages.at(-1)?.text||'';
                    if(old&&(messages.length!==old.messageCount||newTail!==oldTail)){
                        const added=messages.slice(Math.max(0,(old.messageCount||0)-1)).slice(-5);
                        const summary=name+' / '+fileName+' · '+added.map(x=>(x.isUser?'Пользователь':x.name)+': '+String(x.text||'').slice(0,220)).join(' | ');
                        const event={type:'ARCHIVED_CHAT_UPDATED',timestamp:Date.now(),summary};
                        storage.addEvent(event);agent?.record?.('ARCHIVED_CHAT_UPDATED',summary);changed.push(event);
                    }else if(!old){
                        const summary='Обнаружен новый архив: '+name+' / '+fileName;
                        storage.addEvent({type:'ARCHIVED_CHAT_DISCOVERED',timestamp:Date.now(),summary});agent?.record?.('ARCHIVED_CHAT_DISCOVERED',summary);
                    }
                }catch(error){failed++;errors.push((character?.name||group?.name)+'/'+fileName+': '+String(error?.message||error));}
            }
            lastScanAt=Date.now();
            lastResult={status:'completed',charactersScanned:(live.characters||[]).length,totalChanged:candidates.length,processed:selected.length,updated,failed,changedChats:changed.length,errors:errors.slice(0,10),lastScanAt};
            storage.addEvent?.({type:'ARCHIVE_WATCH_SCAN',timestamp:lastScanAt,summary:'Проверено карточек: '+lastResult.charactersScanned+'; изменённых архивов: '+candidates.length+'; обновлено: '+updated});
            return lastResult;
        }catch(error){
            lastResult={status:'error',error:String(error?.message||error)};
            storage.addEvent?.({type:'ARCHIVE_WATCH_ERROR',timestamp:Date.now(),summary:lastResult.error.slice(0,300)});
            return lastResult;
        }finally{busy=false;}
    }
    function start(){
        if(timer)return;
        stopped=false;
        timer=setInterval(scan,Math.max(60000,intervalMs));
        document.addEventListener('visibilitychange',onVisibility);
        initialTimer=setTimeout(()=>scan(),25000);
    }
    function stop(){stopped=true;if(timer)clearInterval(timer);if(initialTimer)clearTimeout(initialTimer);document.removeEventListener('visibilitychange',onVisibility);timer=null;initialTimer=null;}
    return {start,stop,scan,getStatus:()=>({busy,lastScanAt,lastResult,intervalMs,maxFetchPerScan})};
}
