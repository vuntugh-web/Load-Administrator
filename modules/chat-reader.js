export function scanCurrentChat(context) {
    const chat=Array.isArray(context.chat)?context.chat:[];
    const messages=chat.map((m,index)=>({
        index,name:String(m.name ?? (m.is_user?'User':'Character')),
        isUser:Boolean(m.is_user),isSystem:Boolean(m.is_system),
        text:String(m.mes ?? m.message ?? '').slice(0,12000),
        timestamp:m.send_date ?? null
    }));
    return {id:crypto.randomUUID(),scannedAt:Date.now(),chatId:context.chatId ?? null,
        characterId:context.characterId ?? null,
        characterName:context.character?.name ?? context.characters?.[context.characterId]?.name ?? 'Current chat',
        messageCount:messages.length,messages};
}
export function scanCharacters(context) {
    return (context.characters ?? []).map((c,index)=>({
        index,avatar:String(c.avatar ?? ''),
        name:c.name ?? c.avatar ?? `Character ${index+1}`,
        description:String(c.description ?? '').slice(0,6000),
        personality:String(c.personality ?? '').slice(0,5000),
        scenario:String(c.scenario ?? '').slice(0,5000),
        firstMessage:String(c.first_mes ?? '').slice(0,3000),
        exampleMessages:String(c.mes_example ?? '').slice(0,4000),
        systemPrompt:String(c.system_prompt ?? '').slice(0,4000),
        postHistoryInstructions:String(c.post_history_instructions ?? '').slice(0,3000),
        creator:String(c.creator ?? '').slice(0,300),
        tags:Array.isArray(c.tags)?c.tags.map(String).slice(0,40):[]
    }));
}

export function scanPersonas(context) {
    const settings=context.powerUserSettings||{};
    const names=settings.personas||{};
    const descriptions=settings.persona_descriptions||{};
    const personas=Object.entries(names).map(([avatar,name])=>{
        const descriptor=descriptions[avatar]||{};
        return {
            avatar:String(avatar),name:String(name||'Без имени'),
            title:String(descriptor.title||''),
            description:String(descriptor.description||''),
            active:String(name)===String(context.name1||'')
        };
    });
    const activeDescription=String(settings.persona_description||'');
    if(activeDescription && !personas.some(p=>p.active && p.description===activeDescription)) {
        personas.unshift({
            avatar:'active-persona',name:String(context.name1||'Активная персона'),
            title:'Активная персона',description:activeDescription,active:true
        });
    }
    return personas;
}
