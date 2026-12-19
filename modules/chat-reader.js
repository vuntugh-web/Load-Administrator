export function scanCurrentChat(context) {
    const chat=Array.isArray(context.chat)?context.chat:[];
    const messages=chat.map((m,index)=>({
        index,name:String(m.name ?? (m.is_user?'User':'Character')),
        isUser:Boolean(m.is_user),text:String(m.mes ?? m.message ?? '').slice(0,12000),
        timestamp:m.send_date ?? null
    }));
    return {id:crypto.randomUUID(),scannedAt:Date.now(),chatId:context.chatId ?? null,
        characterId:context.characterId ?? null,
        characterName:context.character?.name ?? context.characters?.[context.characterId]?.name ?? 'Current chat',
        messageCount:messages.length,messages};
}
export function scanCharacters(context) {
    return (context.characters ?? []).map((c,index)=>({
        index,name:c.name ?? c.avatar ?? `Character ${index+1}`,
        description:String(c.description ?? '').slice(0,4000),
        personality:String(c.personality ?? '').slice(0,3000),
        scenario:String(c.scenario ?? '').slice(0,3000),
        firstMessage:String(c.first_mes ?? '').slice(0,2000)
    }));
}