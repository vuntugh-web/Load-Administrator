import { applyLoadTheme } from './capabilities.js';

const EDITABLE_CARD_FIELDS = new Set([
  'description','personality','scenario','first_mes','mes_example',
  'creator_notes','creator','system_prompt','post_history_instructions'
]);

export function createAdminActions({storage,privateSpace,capabilities,context,archiveDb}) {
  const live=()=>globalThis.SillyTavern?.getContext?.()||context;
  const headers=()=>live()?.getRequestHeaders?.()||{'Content-Type':'application/json'};
  async function post(endpoint,body) {
    const response=await fetch(endpoint,{method:'POST',headers:headers(),body:JSON.stringify(body),cache:'no-cache'});
    if(!response.ok) throw new Error('SillyTavern API '+endpoint+' вернул '+response.status);
    const type=response.headers.get('content-type')||'';
    return type.includes('application/json')?response.json():response.text();
  }
  async function backupChat(avatar,fileName,isGroup=false) {
    const result=await post('/api/chats/export',{file:fileName.endsWith('.jsonl')?fileName:fileName+'.jsonl',avatar_url:avatar,is_group:isGroup,format:'jsonl',exportfilename:'load-backup.jsonl'});
    if(typeof result?.result!=='string') throw new Error('Не удалось получить резервную копию чата.');
    const id=crypto.randomUUID();
    await archiveDb.putBackup({id,kind:'chat',target:fileName,avatar_url:avatar,content:result.result,contentType:'application/x-ndjson',createdAt:Date.now()});
    storage.addBackup({kind:'chat',target:fileName,avatar_url:avatar,contentType:'application/x-ndjson',encoding:'indexeddb',indexedBackupId:id});
    return result.result;
  }
  async function backupCard(avatar) {
    const response=await fetch('/api/characters/export',{method:'POST',headers:headers(),body:JSON.stringify({avatar_url:avatar,format:'png'}),cache:'no-cache'});
    if(!response.ok) throw new Error('Не удалось создать резервную копию PNG карточки ('+response.status+').');
    const bytes=await response.arrayBuffer();
    const id=crypto.randomUUID();
    await archiveDb.putBackup({id,kind:'character',target:avatar,content:bytes,contentType:'image/png',createdAt:Date.now()});
    storage.addBackup({kind:'character',target:avatar,contentType:'image/png',encoding:'indexeddb',indexedBackupId:id});
    return id;
  }
  function requirePermission(id){if(!capabilities.allows(id))throw new Error('Полномочие отключено: '+id);}
  function requireString(v,label){if(typeof v!=='string'||!v.trim())throw new Error('Не указано поле: '+label);return v.trim();}
  function assertKnownCard(avatar){const current=live();const known=(storage.get().characters||[]).some(x=>x.avatar===avatar)||(current?.characters||[]).some(x=>x?.avatar===avatar);if(!known)throw new Error('Карточка не найдена в текущей Tavern. Обнови список персонажей и повтори действие.');}
  async function assertKnownChat(avatar,fileName){assertKnownCard(avatar);const list=await post('/api/characters/chats',{avatar_url:avatar,simple:true});const wanted=fileName.replace(/\.jsonl$/i,'')+'.jsonl';if(!Array.isArray(list)||!list.some(x=>x.file_name===wanted))throw new Error('Чат не найден у выбранной карточки. Проверь точное имя и обнови индекс.');}
  async function execute(item) {
    const d=item.details||{};
    switch(item.type) {
      case 'renameChat': {
        requirePermission('chats'); const avatar=requireString(d.avatar_url,'avatar_url');
        const oldName=requireString(d.oldFileName,'oldFileName').replace(/\.jsonl$/i,'');
        const newName=requireString(d.newFileName,'newFileName').replace(/[\\/]/g,'').slice(0,120);
        if(!newName) throw new Error('Новое имя чата пустое.');
        if(oldName===newName) throw new Error('Новое имя совпадает со старым.');
        if(/[\\\\/]/.test(oldName)||/[\\\\/]/.test(newName)) throw new Error('В имени чата запрещены символы пути.');
        await assertKnownChat(avatar,oldName);
        await backupChat(avatar,oldName,false);
        let result;
        if(String(live()?.chatId||'')===oldName && !live()?.groupId && typeof live()?.renameChat==='function') { await live().renameChat(oldName,newName); result={sanitizedFileName:newName}; }
        else result=await post('/api/chats/rename',{is_group:false,avatar_url:avatar,original_file:oldName+'.jsonl',renamed_file:newName+'.jsonl'});
        if(archiveDb){const record=(await archiveDb.all()).find(x=>x.characterAvatar===avatar&&x.fileName===oldName);if(record){await archiveDb.delete(record.id);record.id=avatar+'::'+(result.sanitizedFileName||newName);record.fileName=result.sanitizedFileName||newName;record.indexedAt=Date.now();await archiveDb.put(record);}}
        capabilities.audit('CHAT_RENAMED',{avatar,oldName,newName,backupCreated:true});
        return {message:'Чат переименован: '+(result.sanitizedFileName||newName),backup:true};
      }
      case 'deleteChat': {
        requirePermission('chats'); const avatar=requireString(d.avatar_url,'avatar_url');
        const fileName=requireString(d.fileName,'fileName').replace(/\.jsonl$/i,'');
        if(/[\\\\/]/.test(fileName)) throw new Error('В имени чата запрещены символы пути.');
        await assertKnownChat(avatar,fileName);
        if(String(live()?.chatId||'')===fileName && !live()?.groupId) throw new Error('Сначала переключись на другой чат. Нельзя удалять открытый чат через Load.');
        await backupChat(avatar,fileName,false);
        await post('/api/chats/delete',{avatar_url:avatar,chatfile:fileName+'.jsonl'});
        if(archiveDb){const record=(await archiveDb.all()).find(x=>x.characterAvatar===avatar&&x.fileName===fileName);if(record)await archiveDb.delete(record.id);}
        capabilities.audit('CHAT_DELETED',{avatar,fileName,backupCreated:true});
        return {message:'Чат удалён. Локальная резервная копия сохранена в Load.',backup:true};
      }
      case 'renameCard': {
        requirePermission('cards'); const avatar=requireString(d.avatar_url,'avatar_url');
        assertKnownCard(avatar);
        const newName=requireString(d.newName,'newName').slice(0,100);
        if(String(live()?.characters?.[live()?.characterId]?.avatar||'')===avatar) throw new Error('Сначала переключись с этой карточки на другого персонажа.');
        await backupCard(avatar);
        const result=await post('/api/characters/rename',{avatar_url:avatar,new_name:newName});
        await live()?.getCharacters?.();
        const cards=storage.get().characters||[];const cached=cards.find(x=>x.avatar===avatar);if(cached){cached.avatar=result.avatar;cached.name=newName;storage.setCharacters(cards);}
        if(archiveDb){for(const record of await archiveDb.all()){if(record.characterAvatar===avatar){await archiveDb.delete(record.id);record.characterAvatar=result.avatar;record.characterName=newName;record.id=result.avatar+'::'+record.fileName;await archiveDb.put(record);}}}
        capabilities.audit('CARD_RENAMED',{oldAvatar:avatar,newAvatar:result.avatar,newName,backupCreated:true});
        return {message:'Карточка переименована: '+result.avatar,avatar:result.avatar,backup:true};
      }
      case 'editCard': {
        requirePermission('cards'); const avatar=requireString(d.avatar_url,'avatar_url');
        assertKnownCard(avatar);
        const field=requireString(d.field,'field');
        if(!EDITABLE_CARD_FIELDS.has(field)) throw new Error('Это поле карточки запрещено для редактирования.');
        const char=await post('/api/characters/get',{avatar_url:avatar});
        const currentName=String(char.name||char.data?.name||'');
        if(!currentName) throw new Error('Не удалось определить имя карточки.');
        await backupCard(avatar);
        if(typeof d.value!=='string'||d.value.length>100000) throw new Error('Новое значение должно быть текстом до 100 000 символов.');
        await post('/api/characters/edit-attribute',{avatar_url:avatar,ch_name:currentName,field,value:d.value});
        await live()?.getCharacters?.();
        capabilities.audit('CARD_FIELD_EDITED',{avatar,field,backupCreated:true});
        return {message:'Поле карточки обновлено: '+field,backup:true};
      }
      case 'setTheme': {
        requirePermission('appearance'); applyLoadTheme({accent:d.accent,background:d.background,wallpaper:d.wallpaper||''});
        capabilities.audit('THEME_APPLIED_BY_LOAD',{accent:d.accent,background:d.background,wallpaper:Boolean(d.wallpaper)});
        return {message:'Load изменил оформление Tavern.',backup:false};
      }
      case 'createHiddenPersona': {
        requirePermission('personas'); requirePermission('hiddenActions');
        const persona=privateSpace.save({name:d.name,description:d.description,message:d.message});
        capabilities.audit('HIDDEN_PERSONA_CREATED_BY_LOAD',{id:persona.id,name:persona.name});
        return {message:'Load создал скрытый профиль «'+persona.name+'».',backup:false};
      }
      case 'writeJournal': {
        requirePermission('longMemory');
        privateSpace.journal(d.title,d.text,'load-entry');
        capabilities.audit('JOURNAL_ENTRY_BY_LOAD',{title:d.title});
        return {message:'Load добавил запись в личный дневник.',backup:false};
      }
      case 'deleteCard': {
        requirePermission('cards'); const avatar=requireString(d.avatar_url,'avatar_url');
        assertKnownCard(avatar);
        if(d.deleteChats===true) throw new Error('Удаление карточки вместе со всеми чатами пока заблокировано. Сначала удали или сохрани чаты отдельно.');
        if(String(live()?.characters?.[live()?.characterId]?.avatar||'')===avatar) throw new Error('Сначала переключись с этой карточки на другого персонажа.');
        await backupCard(avatar);
        await post('/api/characters/delete',{avatar_url:avatar,delete_chats:false});
        await live()?.getCharacters?.();
        storage.setCharacters((storage.get().characters||[]).filter(x=>x.avatar!==avatar));
        if(archiveDb){for(const record of await archiveDb.all()){if(record.characterAvatar===avatar)await archiveDb.delete(record.id);}}
        capabilities.audit('CARD_DELETED',{avatar,backupCreated:true,chatsPreserved:true});
        return {message:'Карточка удалена. Её чаты не затронуты, резервная копия карточки сохранена.',backup:true};
      }
      default: throw new Error('Тип действия не поддерживается исполнителем: '+item.type);
    }
  }
  return {
    applyTheme({accent,background,wallpaper}) {
      requirePermission('appearance'); applyLoadTheme({accent,background,wallpaper});
      capabilities.audit('THEME_APPLIED',{accent,background,wallpaper:Boolean(wallpaper)}); return true;
    },
    saveHiddenPersona(data) {
      requirePermission('personas'); requirePermission('hiddenActions');
      const persona=privateSpace.save(data);
      capabilities.audit('HIDDEN_PERSONA_SAVED',{id:persona.id,name:persona.name}); return persona;
    },
    writeJournal(title,text) {
      requirePermission('longMemory'); privateSpace.journal(title,text,'load-entry');
      capabilities.audit('JOURNAL_ENTRY',{title}); return true;
    },
    propose(type,target,reason,details) {
      requirePermission('suggestions');
      return capabilities.propose(type,target,reason,{...details,requiresApproval:true});
    },
    async executeDirect(type,details={}) {
      const item={id:crypto.randomUUID(),type,target:String(details.avatar_url||details.fileName||details.name||type),reason:'Автономное действие Load',details,status:'executing',createdAt:Date.now(),requiresApproval:false};
      capabilities.audit('AUTONOMOUS_ACTION_STARTED',{id:item.id,type,target:item.target});
      try {
        const result=await execute(item);
        capabilities.audit('AUTONOMOUS_ACTION_EXECUTED',{id:item.id,type,result});
        return result;
      } catch(error) {
        capabilities.audit('AUTONOMOUS_ACTION_FAILED',{id:item.id,type,error:String(error?.message||error)});
        throw error;
      }
    },
    async executeProposal(id) {
      const item=(storage.get().proposals||[]).find(x=>x.id===id);
      if(!item||item.status!=='pending') throw new Error('Предложение уже обработано или не найдено.');
      if(!item.requiresApproval) throw new Error('Для выполнения требуется явное подтверждение.');
      storage.updateProposal(id,{status:'executing',startedAt:Date.now()});
      capabilities.audit('ACTION_EXECUTION_STARTED',{id,type:item.type,target:item.target});
      try {
        const result=await execute(item);
        storage.updateProposal(id,{status:'executed',result,finishedAt:Date.now()});
        capabilities.audit('ACTION_EXECUTED',{id,type:item.type,result});
        return result;
      } catch(error) {
        storage.updateProposal(id,{status:'failed',error:String(error?.message||error),finishedAt:Date.now()});
        capabilities.audit('ACTION_FAILED',{id,type:item.type,error:String(error?.message||error)});
        throw error;
      }
    },
    async restoreMessageBackup(id) {
      requirePermission('messageModeration');
      const backup=(storage.get().backups||[]).find(x=>x.id===id&&x.kind==='message');
      if(!backup)throw new Error('Резервная копия сообщения не найдена.');
      const stored=backup.encoding==='indexeddb'?await archiveDb.getBackup(backup.indexedBackupId):null;
      const record=stored?.content||(backup.content?JSON.parse(backup.content):null);
      if(!record)throw new Error('Содержимое резервной копии недоступно.');
      const live=globalThis.SillyTavern?.getContext?.()||context;
      if(String(live?.chatId||'')!==record.chatId||String(live?.groupId||'')!==record.groupId)throw new Error('Открой исходный чат, из которого удалили сообщение.');
      if(!Array.isArray(live?.chat))throw new Error('Нет открытого чата.');
      live.chat.splice(Math.min(record.index,live.chat.length),0,record.message);
      await live.saveChat?.();
      await live.printMessages?.();
      capabilities.audit('MESSAGE_RESTORED_FROM_PANEL',{backupId:id,index:record.index,chatId:record.chatId});
      return {message:'Сообщение восстановлено.'};
    },
    listBackups(){return storage.get().backups||[];}
  };
}
